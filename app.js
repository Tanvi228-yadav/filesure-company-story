const SAMPLE_URL = "data/filings.json";
const MAX_FILE_BYTES = 2 * 1024 * 1024;
const MAX_FILINGS = 2000;
const state = { data: null, issues: [], years: [] };

const $ = (selector) => document.querySelector(selector);
const formatter = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
const inr = (value) => `₹${formatter.format(value)}L`;
const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[character]);

function parseDate(value) {
  if (typeof value !== "string") return null;
  const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const slash = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  let year, month, day;
  if (iso) [, year, month, day] = iso;
  else if (slash) [, day, month, year] = slash;
  else return null;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  if (date.getUTCFullYear() !== Number(year) || date.getUTCMonth() !== Number(month) - 1 || date.getUTCDate() !== Number(day)) return null;
  return date;
}

function dateLabel(value) {
  const date = parseDate(value);
  return date ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date) : "Date not provided";
}

function fiscalYearForDate(value) {
  const date = parseDate(value);
  if (!date) return null;
  const year = date.getUTCFullYear();
  const start = date.getUTCMonth() >= 3 ? year : year - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
}

function fiscalStart(year) {
  const match = /^(\d{4})-(\d{2})$/.exec(year || "");
  return match ? Number(match[1]) : null;
}

function toLakhs(value, unit) {
  if (!Number.isFinite(value)) return null;
  const normalized = String(unit || "").toLowerCase().trim();
  if (normalized === "rupees" || normalized === "inr" || normalized === "₹") return value / 100000;
  if (normalized === "crores" || normalized === "crore") return value * 100;
  if (normalized === "lakhs" || normalized === "lakh") return value;
  return null;
}

function canonicalFiling(filing) {
  const normalized = { ...filing, filed: parseDate(filing.filed)?.toISOString().slice(0, 10) || filing.filed };
  return JSON.stringify(Object.fromEntries(Object.keys(normalized).sort().map((key) => [key, normalized[key]])));
}

function analyze(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("The file must contain one JSON object with a company name and filings array.");
  if (typeof input.company !== "string" || !input.company.trim()) throw new Error("Add a non-empty “company” name to the JSON.");
  if (!Array.isArray(input.filings)) throw new Error("The JSON needs a “filings” array.");
  if (input.filings.length > MAX_FILINGS) throw new Error(`This file has ${formatter.format(input.filings.length)} filings. The limit is ${formatter.format(MAX_FILINGS)}.`);
  if (input.filings.some((filing) => !filing || typeof filing !== "object" || Array.isArray(filing) || typeof filing.form !== "string")) {
    throw new Error("Every filing must be an object with a form name.");
  }

  const unique = [];
  const seen = new Set();
  let duplicateCount = 0;
  for (const filing of input.filings) {
    const key = canonicalFiling(filing);
    if (seen.has(key)) duplicateCount++;
    else {
      seen.add(key);
      unique.push(filing);
    }
  }

  const accounts = unique.filter((filing) => filing.form.toLowerCase() === "accounts" && typeof filing.financial_year === "string");
  const byYear = new Map();
  for (const filing of accounts) {
    const revenue = toLakhs(filing.revenue, filing.unit);
    const profit = toLakhs(filing.profit, filing.unit);
    if (revenue === null || profit === null || revenue < 0) continue;
    const previous = byYear.get(filing.financial_year);
    const currentDate = parseDate(filing.filed)?.getTime() ?? -Infinity;
    const previousDate = parseDate(previous?.filed)?.getTime() ?? -Infinity;
    if (!previous || currentDate > previousDate || /revis/i.test(filing.note || "")) {
      byYear.set(filing.financial_year, { ...filing, revenue, profit });
    }
  }

  const years = [...byYear.entries()]
    .map(([year, filing]) => ({ year, start: fiscalStart(year), ...filing }))
    .filter((entry) => entry.start !== null)
    .sort((a, b) => a.start - b.start);
  if (!years.length) throw new Error("No usable Accounts filings found. Add revenue, profit, financial_year and a supported unit (rupees, lakhs or crores).");

  const issues = [];
  if (duplicateCount) {
    issues.push({
      title: `${duplicateCount} exact duplicate ${duplicateCount === 1 ? "filing" : "filings"} removed from the story`,
      detail: "The duplicate record has the same filing details and date as another entry. We count it once in the timeline and chart; both source entries remain in the downloadable JSON."
    });
  }
  const yearsByStart = new Map(years.map((entry) => [entry.start, entry]));
  const firstYear = years[0].start, lastYear = years.at(-1).start;
  const missingYears = [];
  for (let year = firstYear; year <= lastYear; year++) if (!yearsByStart.has(year)) missingYears.push(`${year}-${String((year + 1) % 100).padStart(2, "0")}`);
  if (missingYears.length) {
    issues.push({
      title: `No Accounts filing found for ${missingYears.join(", ")}`,
      detail: "We leave these years blank in the chart and timeline. Missing filings are not treated as zero revenue or zero profit."
    });
  }

  const jumps = [];
  for (let index = 1; index < years.length; index++) {
    const earlier = years[index - 1], later = years[index];
    if (later.start - earlier.start !== 1 || earlier.revenue <= 0 || later.revenue <= 0) continue;
    const ratio = later.revenue / earlier.revenue;
    if (ratio > 10 || ratio < 0.1) jumps.push({ earlier, later });
  }
  if (jumps.length) {
    const detail = jumps.map(({ earlier, later }) => `${earlier.year} to ${later.year}: ${inr(earlier.revenue)} to ${inr(later.revenue)}`).join("; ");
    issues.push({
      title: "Large year-on-year revenue swings may reflect a unit or reporting change",
      detail: `${detail}. We used each filing’s stated unit for conversion and did not “correct” any amount. Check the original accounts before relying on these comparisons.`
    });
  }

  const loansRegistered = unique.filter((f) => f.form.toLowerCase() === "loan registered");
  const loanRepayments = unique.filter((f) => f.form.toLowerCase() === "loan repaid");
  for (const repayment of loanRepayments) {
    const registration = loansRegistered.find((loan) => loan.lender === repayment.lender && loan.amount_inr === repayment.amount_inr);
    if (registration && parseDate(repayment.filed) && parseDate(registration.filed) && parseDate(repayment.filed) < parseDate(registration.filed)) {
      issues.push({
        title: "A loan repayment is dated before the matching loan registration",
        detail: `${repayment.lender || "The lender"} repayment (${dateLabel(repayment.filed)}) appears before the registration (${dateLabel(registration.filed)}) for ${inr((repayment.amount_inr || 0) / 100000)}. Both dates are shown as filed; verify them against the source documents.`
      });
    }
  }

  const malformedDates = unique.filter((f) => f.filed && !parseDate(f.filed)).length;
  if (malformedDates) issues.push({
    title: `${malformedDates} filing ${malformedDates === 1 ? "date could not" : "dates could not"} be read`,
    detail: "These filing dates are retained in the JSON but excluded from date-based ordering and comparisons."
  });

  return { data: { ...input, company: input.company.trim(), filings: input.filings }, unique, years, issues };
}

function displaySigned(value) {
  return `${value < 0 ? "−" : ""}₹${formatter.format(Math.abs(value))}L`;
}

function percentChange(current, prior) {
  if (!prior || prior === 0) return null;
  return ((current - prior) / Math.abs(prior)) * 100;
}

function hasLargeSwing(current, prior) {
  return prior > 0 && current / prior > 10 || current > 0 && prior / current > 10;
}

function setChange(selector, change) {
  const element = $(selector);
  if (change === null || !Number.isFinite(change)) {
    element.textContent = "No comparable prior year";
    element.className = "metric-change quiet";
    return;
  }
  if (Math.abs(change) >= 500) {
    element.textContent = "Large swing · check unit";
    element.className = "metric-change warning";
    return;
  }
  element.textContent = `${change >= 0 ? "↑" : "↓"} ${Math.abs(change).toFixed(1)}% vs prior year`;
  element.className = `metric-change ${change >= 0 ? "positive" : "negative"}`;
}

function renderOverview() {
  const { data, years, issues } = state;
  const latest = years.at(-1);
  const comparable = years.length > 1 && latest.start - years.at(-2).start === 1 ? years.at(-2) : null;
  $("#company-name").textContent = data.company;
  $("#company-name").classList.toggle("long-name", data.company.length > 34);
  $("#filing-count").textContent = `${data.filings.length} filing${data.filings.length === 1 ? "" : "s"} reviewed`;
  const filedDates = state.unique.map((f) => parseDate(f.filed)).filter(Boolean).sort((a, b) => a - b);
  $("#date-span").textContent = filedDates.length ? `${filedDates[0].getUTCFullYear()} – ${filedDates.at(-1).getUTCFullYear()}` : "Dates unavailable";
  $("#latest-year").textContent = `FY ${latest.year.replace("-", "–")}`;
  const trend = comparable
    ? hasLargeSwing(latest.revenue, comparable.revenue)
      ? `Reported revenue is much ${latest.revenue >= comparable.revenue ? "higher" : "lower"} than ${comparable.year.replace("-", "–")}; this comparison is flagged for review.`
      : `Revenue ${percentChange(latest.revenue, comparable.revenue) >= 0 ? "grew" : "fell"} ${Math.abs(percentChange(latest.revenue, comparable.revenue)).toFixed(1)}% from ${comparable.year.replace("-", "–")}.`
    : "There is no consecutive prior year to compare.";
  const first = years[0];
  const startStory = first.profit < 0
    ? `Its first reported year showed a loss of ${inr(Math.abs(first.profit))}.`
    : `Its first reported year showed a profit of ${inr(first.profit)}.`;
  const caveat = issues.some((issue) => issue.title.includes("revenue swings"))
    ? "Large revenue swings make the latest figures worth checking against the original accounts."
    : "Read the filing notes below for any gaps or records that need context.";
  $("#hero-summary").textContent = `${startStory} ${trend} ${caveat}`;
  $("#latest-revenue").textContent = inr(latest.revenue);
  $("#latest-profit").textContent = displaySigned(latest.profit);
  $("#latest-margin").textContent = latest.revenue ? `${(latest.profit / latest.revenue * 100).toFixed(1)}%` : "—";
  setChange("#revenue-change", comparable ? percentChange(latest.revenue, comparable.revenue) : null);
  setChange("#profit-change", comparable && comparable.profit !== 0 ? percentChange(latest.profit, comparable.profit) : null);
  $("#issue-count").textContent = issues.length;
  $("#issue-heading").textContent = issues.length ? "Worth a closer look" : "No data flags found";
  $("#issue-summary").textContent = issues.length
    ? `${issues.length} ${issues.length === 1 ? "point needs" : "points need"} context. We have kept the source figures visible and explain our treatment below.`
    : "The filings passed basic consistency checks. This is not a verification of the original documents.";
  $("#chart-footnote").textContent = issues.some((issue) => issue.title.startsWith("No Accounts filing"))
    ? "One or more financial years have no Accounts filing. The chart leaves a visible gap rather than estimating missing figures."
    : "Bars show revenue on the left scale; the profit line uses its own centered scale. Amounts are in ₹ lakh.";
}

function renderChart() {
  const years = state.years;
  const chart = $("#financial-chart");
  const width = Math.max(640, chart.clientWidth || 900);
  const height = 265, left = 58, right = 42, top = 14, bottom = 38;
  const plotWidth = width - left - right, plotHeight = height - top - bottom;
  const maxRevenue = Math.max(...years.map((item) => item.revenue), 1);
  const maxProfit = Math.max(...years.map((item) => Math.abs(item.profit)), 1);
  const allYears = [];
  for (let year = years[0].start; year <= years.at(-1).start; year++) allYears.push(year);
  const step = plotWidth / allYears.length;
  const scaleMax = Math.ceil(maxRevenue / 100) * 100 || maxRevenue;
  const barW = Math.min(34, step * 0.48);
  const points = [];
  const grid = [0, 0.25, 0.5, 0.75, 1].map((fraction) => {
    const y = top + plotHeight * (1 - fraction);
    return `<line x1="${left}" y1="${y}" x2="${width - right}" y2="${y}" class="grid-line"/><text x="${left - 10}" y="${y + 4}" text-anchor="end" class="axis-label">${formatter.format(scaleMax * fraction)}</text>`;
  }).join("");
  const bars = allYears.map((year, index) => {
    const entry = years.find((item) => item.start === year);
    const x = left + step * (index + 0.5);
    if (!entry) {
      points.push(null);
      return `<rect x="${x - barW / 2}" y="${top + 8}" width="${barW}" height="${plotHeight - 8}" rx="5" class="missing-band"/><text x="${x}" y="${top + plotHeight / 2}" text-anchor="middle" class="missing-label">No data</text><text x="${x}" y="${height - 10}" text-anchor="middle" class="axis-label">${String(year).slice(2)}–${String(year + 1).slice(2)}</text>`;
    }
    const barHeight = entry.revenue / scaleMax * plotHeight;
    const y = top + plotHeight - barHeight;
    const pointY = top + plotHeight / 2 - (entry.profit / maxProfit) * (plotHeight * 0.38);
    points.push({ x, y: pointY, entry });
    return `<rect x="${x - barW / 2}" y="${y}" width="${barW}" height="${Math.max(1, barHeight)}" rx="5" class="revenue-bar" tabindex="0" data-year="${entry.year}" aria-label="FY ${entry.year}, revenue ${inr(entry.revenue)}, profit ${displaySigned(entry.profit)}"><title>FY ${entry.year}: revenue ${inr(entry.revenue)}</title></rect><text x="${x}" y="${height - 10}" text-anchor="middle" class="axis-label">${String(year).slice(2)}–${String(year + 1).slice(2)}</text>`;
  }).join("");
  const lineSegments = [];
  let segment = [];
  for (const point of points) {
    if (point) segment.push(point);
    else if (segment.length) { lineSegments.push(segment); segment = []; }
  }
  if (segment.length) lineSegments.push(segment);
  const paths = lineSegments.map((pointsInLine) => pointsInLine.length > 1
    ? `<path d="${pointsInLine.map((point, index) => `${index ? "L" : "M"}${point.x},${point.y}`).join(" ")}" class="profit-line"/>`
    : "").join("");
  const dots = points.filter(Boolean).map(({ x, y, entry }) =>
    `<circle cx="${x}" cy="${y}" r="5" class="profit-point" tabindex="0" data-year="${entry.year}" aria-label="FY ${entry.year}, profit ${displaySigned(entry.profit)}"><title>FY ${entry.year}: profit ${displaySigned(entry.profit)}</title></circle>`
  ).join("");
  const profitZero = top + plotHeight / 2;
  chart.innerHTML = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="chart-svg-title chart-svg-desc" preserveAspectRatio="none"><title id="chart-svg-title">Revenue and profit by financial year</title><desc id="chart-svg-desc">Revenue is shown with bars using the left scale in lakh rupees. Profit or loss is a line using a separate centered scale. Missing years are marked.</desc>${grid}<line x1="${left}" y1="${profitZero}" x2="${width - right}" y2="${profitZero}" class="profit-zero"/><text x="${width - right - 4}" y="${profitZero - 4}" text-anchor="end" class="profit-zero-label">zero profit</text>${bars}${paths}${dots}</svg>`;
  if (window.matchMedia("(max-width: 470px)").matches) chart.scrollLeft = chart.scrollWidth;

  const tooltip = $("#chart-tooltip");
  chart.querySelectorAll("[data-year]").forEach((mark) => {
    const item = years.find((entry) => entry.year === mark.dataset.year);
    const show = () => {
      tooltip.innerHTML = `<strong>FY ${item.year.replace("-", "–")}</strong><span>Revenue <b>${inr(item.revenue)}</b></span><span>${item.profit < 0 ? "Loss" : "Profit"} <b>${displaySigned(item.profit)}</b></span>`;
      tooltip.hidden = false;
      const rect = mark.getBoundingClientRect();
      const wrapRect = $("#chart-wrap").getBoundingClientRect();
      tooltip.style.left = `${Math.max(8, Math.min(rect.left - wrapRect.left, wrapRect.width - tooltip.offsetWidth - 8))}px`;
      tooltip.style.top = `${Math.max(0, rect.top - wrapRect.top - tooltip.offsetHeight - 10)}px`;
    };
    mark.addEventListener("mouseenter", show);
    mark.addEventListener("focus", show);
    mark.addEventListener("mouseleave", () => { tooltip.hidden = true; });
    mark.addEventListener("blur", () => { tooltip.hidden = true; });
  });
}

function renderTimeline() {
  const years = state.years;
  const filingsByYear = new Map();
  for (const filing of state.unique) {
    const year = filing.financial_year || fiscalYearForDate(filing.filed);
    if (!year) continue;
    if (!filingsByYear.has(year)) filingsByYear.set(year, []);
    filingsByYear.get(year).push(filing);
  }
  const first = Math.min(...years.map((item) => item.start));
  const last = Math.max(...years.map((item) => item.start));
  const cards = [];
  for (let start = first; start <= last; start++) {
    const year = `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
    const financial = years.find((item) => item.year === year);
    const filings = (filingsByYear.get(year) || []).sort((a, b) => (parseDate(a.filed)?.getTime() || 0) - (parseDate(b.filed)?.getTime() || 0));
    const bulletLines = [];
    if (financial) {
      const prev = years.find((item) => item.start === start - 1);
      const revenueText = prev
        ? hasLargeSwing(financial.revenue, prev.revenue)
          ? `Reported revenue is much ${financial.revenue >= prev.revenue ? "higher" : "lower"} than the prior year; see the data note about a possible unit or reporting shift`
          : `${percentChange(financial.revenue, prev.revenue) >= 0 ? "Revenue rose" : "Revenue fell"} ${Math.abs(percentChange(financial.revenue, prev.revenue)).toFixed(1)}% from the prior year`
        : start === years[0].start ? "First reported financial year" : "No consecutive prior year for comparison";
      const earningsText = financial.profit < 0 ? `reported a loss of ${inr(Math.abs(financial.profit))}` : `reported a profit of ${inr(financial.profit)}`;
      bulletLines.push(`<strong>Business:</strong> Revenue ${inr(financial.revenue)}; ${earningsText}. ${revenueText}.`);
    } else {
      bulletLines.push("<strong>Business:</strong> No accounts filing found; performance is unknown, not zero.");
    }
    if (filings.some((f) => f.form === "Incorporation")) {
      const form = filings.find((f) => f.form === "Incorporation");
      bulletLines.push(`<strong>Started:</strong> Incorporated on ${dateLabel(form.filed)}${Array.isArray(form.directors) && form.directors.length ? ` with ${form.directors.map(escapeHtml).join(" and ")}` : ""}.`);
    }
    const usedRevisions = new Set();
    for (const filing of filings) {
      const form = filing.form.toLowerCase();
      if (form === "accounts") {
        const key = filing.financial_year;
        const revised = /revis/i.test(filing.note || "");
        if (revised && !usedRevisions.has(key)) {
          usedRevisions.add(key);
          bulletLines.push(`<strong>Accounts:</strong> Revised figures filed ${dateLabel(filing.filed)}; these are used instead of the earlier FY ${year} accounts.`);
        }
      } else if (form === "annual return" && Number.isFinite(filing.shareholders)) {
        bulletLines.push(`<strong>Ownership:</strong> Annual return lists ${formatter.format(filing.shareholders)} shareholders.`);
      } else if (form === "share allotment") {
        bulletLines.push(`<strong>Funding:</strong> ${formatter.format(filing.shares || 0)} shares allotted; ${inr((filing.raised_inr || 0) / 100000)} raised.`);
      } else if (form === "director joined") {
        bulletLines.push(`<strong>Leadership:</strong> ${escapeHtml(filing.name)} joined as a director.`);
      } else if (form === "director left") {
        bulletLines.push(`<strong>Leadership:</strong> ${escapeHtml(filing.name)} left as a director.`);
      } else if (form === "loan registered") {
        bulletLines.push(`<strong>Borrowing:</strong> ${escapeHtml(filing.lender || "A lender")} loan registered for ${inr((filing.amount_inr || 0) / 100000)}.`);
      } else if (form === "loan repaid") {
        bulletLines.push(`<strong>Borrowing:</strong> Repayment of ${inr((filing.amount_inr || 0) / 100000)} to ${escapeHtml(filing.lender || "a lender")} reported.`);
      }
    }
    cards.push(`<article class="timeline-card ${financial ? "" : "timeline-missing"}"><div class="timeline-year"><span class="timeline-dot"></span><h3>FY ${year.replace("-", "–")}</h3>${financial ? "" : '<span class="missing-pill">No accounts</span>'}</div><div class="timeline-content">${bulletLines.map((line) => `<p>${line}</p>`).join("")}</div></article>`);
  }
  $("#timeline").innerHTML = cards.join("");
}

function renderIssues() {
  $("#issue-list").innerHTML = state.issues.length
    ? state.issues.map((issue, index) => `<article class="issue-item"><span class="issue-index">${String(index + 1).padStart(2, "0")}</span><div><h3>${escapeHtml(issue.title)}</h3><p>${escapeHtml(issue.detail)}</p></div><span class="issue-badge">DATA NOTE</span></article>`).join("")
    : `<p class="no-issues">No issues were identified by these basic checks. Always check official source documents for confirmation.</p>`;
}

function render() {
  renderOverview();
  renderChart();
  renderTimeline();
  renderIssues();
  $("#message").hidden = true;
}

async function loadSample() {
  const response = await fetch(SAMPLE_URL);
  if (!response.ok) throw new Error("Could not load the sample filings. Refresh the page to try again.");
  loadData(await response.json());
}

function loadData(input) {
  const result = analyze(input);
  state.data = result.data;
  state.unique = result.unique;
  state.years = result.years;
  state.issues = result.issues;
  render();
}

function showError(message) {
  const region = $("#message");
  region.textContent = message;
  region.className = "message error-message";
  region.hidden = false;
  region.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

$("#upload-trigger").addEventListener("click", () => $("#file-input").click());
$("#file-input").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  if (file.size > MAX_FILE_BYTES) {
    showError(`This file is ${formatter.format(file.size / 1024 / 1024)} MB. Choose a JSON file smaller than 2 MB.`);
    event.target.value = "";
    return;
  }
  try {
    const text = await file.text();
    if (!text.trim()) throw new Error("The selected file is empty. Choose a JSON file with company and filings data.");
    loadData(JSON.parse(text));
  } catch (error) {
    showError(error instanceof SyntaxError ? "This file is not valid JSON. Check for missing commas, quotes or brackets." : error.message);
  } finally {
    event.target.value = "";
  }
});

function downloadData() {
  const blob = new Blob([`${JSON.stringify(state.data, null, 2)}\n`], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "filings.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$("#download-button").addEventListener("click", downloadData);
$("#download-bottom").addEventListener("click", downloadData);
$("#reset-button").addEventListener("click", () => loadSample().catch((error) => showError(error.message)));

let resizeFrame;
window.addEventListener("resize", () => {
  cancelAnimationFrame(resizeFrame);
  resizeFrame = requestAnimationFrame(renderChart);
});

loadSample().catch((error) => showError(error.message));
