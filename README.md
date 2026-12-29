# FileSure company story

A responsive, dependency-free page that turns a fictional Indian company's filings into a year-by-year business story. It runs entirely in the browser; uploaded files are not sent to a server.

## Run locally

From this directory, start any static file server, for example:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000`.

## Data handling

The sample is `data/filings.json`. Upload another JSON file using the same top-level shape:

```json
{
  "company": "Example Private Limited",
  "filings": [
    {
      "form": "Accounts",
      "filed": "2025-10-30",
      "financial_year": "2024-25",
      "unit": "lakhs",
      "revenue": 125,
      "profit": 12
    }
  ]
}
```

Supported account units are `rupees`, `lakhs`, and `crores`. The page deduplicates identical records for the story, uses the latest filing for a repeated financial year (including revised filings), and flags missing financial years, large revenue jumps, unreadable dates, and a repayment dated before a matching loan registration. It never fills gaps or changes source amounts. Downloads preserve the uploaded JSON as supplied.

Files are limited to 2 MB and 2,000 filings. Unsupported account units are not charted; if no usable accounts remain, the page explains what the input needs.

## Publish

The GitHub Actions workflow in `.github/workflows/pages.yml` publishes the repository root to GitHub Pages on pushes to `main`. Enable Pages with **Build and deployment → GitHub Actions** in repository settings if it is not already enabled.

## AI conversation export

The assignment requires complete, unedited Markdown exports of the AI conversation. This repository does not contain a generated or reconstructed transcript; add the genuine export(s) to `ai-chats/` before submitting.
