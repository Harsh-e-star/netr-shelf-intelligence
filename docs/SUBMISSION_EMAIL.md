# Draft Submission Email

**To**: Jai Agrawal `<jai@trynetr.com>`  
**Subject**: Netr Founding Engineer Take-Home Submission — Netr Shelf Intelligence

Hi Jai,

Please find my submission for the Netr Founding Engineer take-home assignment (**Netr Shelf Intelligence**):

- **GitHub Repository**: [Source repository](https://github.com/Harsh-e-star/netr-shelf-intelligence)
- **Deployed dashboard**: [Render](https://netr-shelf-intelligence.onrender.com/)
- **Local review package**: `submission/netr-shelf-intelligence.zip`

### Summary of What Was Built (Part 2 — QuickShelf)
- **Resumable Crawler & Validation**: Async `httpx` crawler with shared `AdaptiveRateLimiter`, `429 Retry-After` cooldown, exponential backoff, per-page atomic SQLite WAL checkpoints (`SIGKILL` recovery verified with `0` duplicates), soft-failure detection, and `store_id` mismatch quarantining.
- **Data Quality & Analytics**: `1/log2(rank+1)` first-screen visibility keeping organic (`25.04%`) and sponsored (`1.41%`) separate (`26.45%` total, `-2.31 pp` matched WoW decline), search-volume weighting, deduplicated search-observed stock (`93.3%`, `262` multi-keyword conflicts excluded), and `100%` first-screen / `97.27%` full-search coverage (`55` partial `502`s on `2026-11-09` isolated).
- **Dashboard & Grounded AI Analyst**: The latest measured day was November 14 at 23.95%, down 0.26 percentage points from November 13 across 144 matched store-keyword pairs. React + TypeScript + Tailwind + Recharts enterprise UI with a 12-tool read-only Gemini (`gemini-3.1-flash-lite`) Ask-box and deterministic offline fallback.
- **Verification**: `27/27` backend pytest and `6/6` frontend tests passing, `tsc -b && vite build` passing, `30/30` deterministic AI evaluations, 5/30 on the latest strict live run (25 HTTP 429 fallbacks), with the earlier 29/30 strict run preserved, clean-copy reproducibility verified, and sanitized Antigravity and Codex logs in `ai_chat_logs/`.

### Part 1 (Zepto) — Honest Blocker Disclosure
- Normal Chrome search works, and I observed the search and address-resolution flows. All three area candidates were selected, with exact postal-to-store mappings still unverified. Amul remains the selected brand. Direct HTTP coverage remains 0/30 pending approved access. The collector scaffold, methodology, and access evidence are included in `part1_zepto/`. I would welcome an approved location and search API or an official alternative for the data requirement.

Looking forward to discussing the architecture and trade-offs.

Best,  
`<YOUR_NAME>`
