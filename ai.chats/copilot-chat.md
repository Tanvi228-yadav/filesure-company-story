# A company’s story
Thank you for applying to FileSure. This is your take-home project: one task, about 3 hours.

FileSure (filesure.in) holds the official records of every Indian company and LLP: master data, directors, financials, filings and the original MCA documents. A small team builds it with the best AI tools available.

Use AI. We expect it. Claude, ChatGPT, Cursor, Copilot, anything you like. We are not testing whether you can work without AI. We are testing how well you work with it: ho...

**User:** @Tanvi228-yadav

## @Tanvi228-yadav

A company’s story
Thank you for applying to FileSure. This is your take-home project: one task, about 3 hours.

FileSure (filesure.in) holds the official records of every Indian company and LLP: master data, directors, financials, filings and the original MCA documents. A small team builds it with the best AI tools available.

Use AI. We expect it. Claude, ChatGPT, Cursor, Copilot, anything you like. We are not testing whether you can work without AI. We are testing how well you work with it: how you prompt it, how you check it, and what you make with it.

There is one task. It takes about 3 hours. Send everything from the Send your work tab by Friday, 1 January at 11:59 pm India time.

The task: tell a company’s story
Companies file forms every year, and the raw list is hard to read. Build a page that turns one made-up company’s filings into a story a business owner understands in a minute. It should:

Show what happened to the company, year by year
Show how revenue and profit changed
Find the problems hidden in the data, and tell the reader how you handled them
Make it work as well on a phone as on a laptop
Download the filings (JSON)

Then put the page online on any free host (GitHub Pages, Vercel, Netlify, …).

How we assess the project. AI steering 35 points, system architecture 20, functionality 20, presentation 15 and design 10. We use automated checks and AI to assess submissions and rank qualified projects for interview slots. Design it as if it were going live on filesure.in tomorrow, for CAs, lawyers and business owners. We will judge:

How clear and pleasant it is to use, the first time, with no instructions
Layout, typography, spacing and colour
How it looks and works on a phone as well as on a laptop
What it shows when the input is empty, wrong, or very long
What to send
Live link to the page. It must open for anyone, without signing in.
Code repository. A public GitHub link, with all your code pushed.
Your full AI chats. Every conversation you had with AI for this task, unedited. We read them to see how you prompt. For Claude.ai or ChatGPT, share links to the chats, and also save each chat as a Markdown file (.md) in a folder named ai-chats in your repository. Use a chat-export browser extension: it saves the whole chat as Markdown in one click. We need Markdown, not PDF or screenshots. Open the file and check it shows your own messages in full. Don’t ask the AI to write out the chat for you: that is a rewrite, not the chat. We can’t always open share links, and a chat we can’t read counts as not sent. For Claude Code, Cursor or another editor, export the chat history into that same folder.
A video where you show us your project, as you would in a live interview. About 5 minutes, 10 at most. How to make it is just below.
Without the AI chats and the video, the project is not reviewed.

The video: show us your project, as you would in a live interview
Imagine we are sitting across from you and we say, “Show us what you built.” Share your screen, turn your camera on, and talk us through it. About 5 minutes is enough, 10 at most.

We’d like to hear the story of your project:

What you built. Open the page and use it, the way a customer would.
How the parts connect. Trace one example from input to result. What could go wrong and how would you check it? You can use AI throughout. You don’t need to write or explain individual lines of code.
The decisions you made. What did you choose, and why? What did you decide against?
How you steered the AI. What did you ask for, and where did you have to change its direction?
What the AI got wrong. Show us a real example.
How you fixed it. How did you notice, and what did you do?
Talk to us, don’t read to us. In an interview you wouldn’t read your answers from a page, so please don’t do it here, and don’t ask AI to write a script. A few points on paper are fine. So are pauses, small mistakes and simple English. You built this, so nobody can explain it better than you.

If you read from a script, we can’t take your project forward, because we can’t tell what you understand.

The next round: live, with your AI tools
If we shortlist you, we meet for 30 minutes on a video call. You share your screen, and we ask you to change something in your own page, live, using whatever AI tools you like, while you talk us through it.

What we look at
Does it work? We know every problem we put in the data. We’ll check which ones you found.
Is it well designed? Would a first-time visitor understand it and enjoy it?
How do you prompt? Clear asks, good context, steering the AI when it goes wrong, not just accepting its first answer.
Do you understand what you built? Can you explain it simply?

## Copilot

I found an empty public repository for this project. I’m building the story page as a dependency-free static app, including careful handling of duplicate, revised, missing, unit-shifted, and chronologically inconsistent filings.

The first browser pass surfaced two issues: the initial render was missing the deduplicated filing state, and the revised-accounts note was being skipped. Both are fixed; I’m checking the responsive view and upload/download behavior before publishing.

The responsive filings-story page is built and pushed to the public repository shown above. It includes the revenue/profit story, annual filing timeline, data-quality notes, JSON upload/download, and empty/invalid/oversized input handling. Browser checks covered the sample’s duplicate, revised accounts, missing year, revenue swings, and loan-date inconsistency.

**Not fully submitted yet:** GitHub Pages is not enabled. This session’s GitHub App cannot create the Pages site, although it could push the code. In repository **Settings → Pages**, choose **GitHub Actions** as the build source; the workflow can then deploy to `https://tanvi228-yadav.github.io/filesure-company-story/`. The repository also still needs your genuine, unedited AI-chat export in `ai-chats/` and your interview-style video. I did not fabricate either deliverable.

## @Tanvi228-yadav

is my project ready?

## Copilot

**The app and public code are ready, but the submission isn’t complete yet.** GitHub Pages still needs enabling in the repo’s Settings → Pages (choose **GitHub Actions**). You also need to add the genuine AI-chat export under `ai-chats/` and record the requested video. After Pages is enabled, the workflow should publish the site.

## @Tanvi228-yadav

guide me one by one

## Copilot

1. Open the [repository’s Pages settings](https://github.com/Tanvi228-yadav/filesure-company-story/settings/pages). Under **Build and deployment**, set **Source** to **GitHub Actions**.

Stop there and tell me when it’s done; I’ll give you the next step.

## @Tanvi228-yadav

done

## Copilot

Step 1 is complete. GitHub reports the Pages deployment succeeded; the live site is shown above. My browser checker couldn’t resolve the hostname yet, so if it doesn’t open for you, wait a couple of minutes and retry.

**Step 2:** Export this conversation as an unedited Markdown file using your chat-export extension. Save the genuine export in the repository as `ai-chats/filesure-company-story.md`—don’t have AI reconstruct it. Tell me when you’ve done that, and I’ll guide you to the next step.

## @Tanvi228-yadav

guide me

## Copilot

First, open the **••• menu** for this Copilot conversation. Look for **Export** or **Download** and tell me what options you see. We need a Markdown export, not just a share link.

## Copilot

That menu doesn’t have an export option. **Next:** open the Chrome Web Store and search for `GitHub Copilot chat export Markdown`. Choose a reputable extension whose listing explicitly supports GitHub Copilot and Markdown. Tell me its name before installing it, and I’ll guide you through the export.

## @Tanvi228-yadav




## Copilot

The **first result** looks like the best match: it explicitly says it exports GitHub Copilot chats to Markdown. Click it and check the publisher and requested permissions before installing—especially whether access is limited to GitHub. Tell me when you’re on its details page.

## @Tanvi228-yadav

what next

## Copilot

If you’ve checked the publisher and permissions and are comfortable with them, click **Add to Chrome** and confirm the install. Don’t export yet—tell me once it’s installed.

## @Tanvi228-yadav

installed

## Copilot

Click Chrome’s **Extensions** icon, open **Exporter for GitHub Copilot**, and choose **Markdown** for this conversation. Save the downloaded `.md` unchanged. Then open it briefly and confirm it includes your full messages; tell me when you have the file.
