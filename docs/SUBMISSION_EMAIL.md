# Submission email

**To** Jai Agrawal <jai@trynetr.com>
**Subject** Netr Founding Engineer Take-Home Submission — Netr Shelf Intelligence

Hi Jai,

Here’s my Netr Shelf Intelligence submission. The repository includes setup instructions, a portable data snapshot, test and evaluation reports, and sanitized AI conversation logs. [GitHub repository](https://github.com/Harsh-e-star/netr-shelf-intelligence) · [Deployed dashboard](https://netr-shelf-intelligence.onrender.com/)

**Part 1 — Blinkit.** Thanks for approving the switch. A normal Chrome search for paneer and its continuation both returned HTTP 200 at `POST /v1/layout/search`. A direct request to the public homepage received a Cloudflare challenge. The three locality candidates were serviceable, but the postal-code fields were blank and I could not tie the merchant identifier to a fulfillment store. I did not establish permitted direct access, so all 30 direct searches are unattempted. The package includes the header-only CSV, collector scaffold and sanitized browser evidence. [Part 1 investigation](https://github.com/Harsh-e-star/netr-shelf-intelligence/blob/main/part1_blinkit/WAF_INVESTIGATION.md)

**Part 2 — QuickShelf.** The implementation includes a resumable crawler, quality checks, and a dashboard with a grounded AI assistant. The crawl covered 100% of first screens and 97.27% of full searches. The deterministic assistant evaluation passed 30/30. The latest live strict run passed 5/30 after 25 rate-limit fallbacks, and an earlier run passed 29/30. [Release report](https://github.com/Harsh-e-star/netr-shelf-intelligence/blob/main/docs/FINAL_RELEASE_REPORT.md)

Best,
Harsh
