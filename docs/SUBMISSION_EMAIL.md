# Draft Submission Email

**To**: Jai Agrawal `<jai@trynetr.com>`  
**Subject**: Netr Founding Engineer Take-Home Submission — Netr Shelf Intelligence

Hi Jai,

Please find my submission for the Netr Founding Engineer take-home assignment (**Netr Shelf Intelligence**):

- **GitHub Repository**: `<GITHUB_REPO_URL>`
- **Optional Archive / Drive Link**: `<OPTIONAL_DRIVE_OR_ZIP_LINK>`

### Summary of What Was Built (Part 2 — QuickShelf)
- **Resumable Crawler & Validation**: Async `httpx` crawler with shared `AdaptiveRateLimiter`, `429 Retry-After` cooldown, exponential backoff, per-page atomic SQLite WAL checkpoints (`SIGKILL` recovery verified with `0` duplicates), soft-failure detection, and `store_id` mismatch quarantining.
- **Data Quality & Analytics**: `1/log2(rank+1)` first-screen visibility keeping organic (`25.04%`) and sponsored (`1.41%`) separate (`26.45%` total, `-2.31 pp` matched WoW decline), search-volume weighting, deduplicated search-observed stock (`93.3%`, `262` multi-keyword conflicts excluded), and `100%` first-screen / `97.27%` full-search coverage (`55` partial `502`s on `2026-11-09` isolated).
- **Dashboard & Grounded AI Analyst**: React + TypeScript + Tailwind + Recharts enterprise UI with a 12-tool read-only Gemini (`gemini-3.1-flash-lite`) Ask-box and deterministic offline fallback.
- **Verification**: `26/26` backend pytest and `6/6` frontend tests passing, `tsc -b && vite build` passing, `30/30` deterministic AI evaluations, 29/30 strict live AI with all three independent numerical probes passing, clean-copy reproducibility verified, and sanitized Antigravity and Codex logs in `ai_chat_logs/`.

### Part 1 (Zepto) — Honest Blocker Disclosure
- Normal Chrome search works, and I observed the search and address-resolution flows. All three area candidates were selected, with exact postal-to-store mappings still unverified. Direct HTTP coverage remains 0/30 pending approved access. The collector scaffold, methodology, and access evidence are included in `part1_zepto/`. I would welcome an approved location and search API or an official alternative for the data requirement.

Looking forward to discussing the architecture and trade-offs.

Best,  
`<YOUR_NAME>`
