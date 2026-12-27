# Nevada CORE.NV — September 2025 pilot: source manifest

Fetched 2026-12-27 from https://prod.core.nv.gov (public reports page). Originals are preserved, unmodified, in the
git-ignored object store `.data/objects/<sha256>.pdf`. Only derived page text is committed (`text/`).

| Key | Party / role | Document | SHA-256 | Bytes | Pages | Text layer |
|---|---|---|---|---|---|---|
| cgi-2025-09 | CGI (system integrator) | Monthly Status Report #024, Sept 2025, submitted 10/02/2025 | 7f93bf8bc5abbcbaf026ef20d0a7defbf20744f23ea67d17bd9fa76879617e64 | 413373 | 13 | native; p13 OCR |
| bd-2025-09 | BerryDunn (PMO) | CORE.NV Project Monthly Status Report, Sept 2025, submitted Oct 6 2025 | 1b3d4b139a450d97003eb5875ff3908a5e6192c3b6cfe299e671281b6ba53b46 | 19703315 | 37 | image pages; tesseract 5.3.4 OCR (36 pages) |
| pm-2025-09 | Plante Moran (IV&V) | Report Out, September 2025 | 73e7eb7eb5c87a68329ec4fd74ec8b83275f7d6dbff6092b801c16eab345d045 | 6506902 | 36 | native; 9 pages also OCR |
| rubric | CGI & BerryDunn | Project Health Assessment Rubric | 05e9da41bcd4547df564aca13a755936206448ebf88f846b7fc8a9d2b643b59d | 176821 | 2 | native |

Paths:
- cgi: /siteassets/content/reports/cgi---monthly-status-report-september-2025_remediated.pdf
- bd: /siteassets/content/reports/berrydunn-monthly-status-report---september-2025-remediated.pdf
- pm: /siteassets/content/reports/plante-moran---monthly-status-report---september-2025_remediated.pdf
- rubric: /siteassets/content/reports/CGI_and_BerryDunn_Project_Health_Assessment_Rubric_Remediated.pdf

OCR: pages with fewer than 60 native words were rendered at 300 dpi (pdftoppm) and read with `tesseract --psm 3`.
LlamaParse not used; held items H1–H3 in `statements.json` are its candidates.

Check: `node content/investigation/erp/nevada-core-nv/2025-09/validate-quotes.mjs content/investigation/erp/nevada-core-nv/2025-09`
verifies every quote against its page text (whitespace and typographic quotes normalized) and every anchor/tension ref.
