# Nevada CORE.NV — October–November 2025 slice: source manifest

Fetched 2026-12-27 from https://prod.core.nv.gov. Originals preserved unmodified in git-ignored `.data/objects/<sha256>.pdf`.
OCR as in the September slice (tesseract 5.3.4, 300 dpi, pages under 60 native words).

| Key | Party | Document | SHA-256 | Bytes | Pages | OCR pages |
|---|---|---|---|---|---|---|
| cgi-2025-10 | CGI | Monthly Status Report #025, submitted 11/04/2025 | ad78380b6f16223a988efd566af09d4deed4415bfe006485f48a52cf3d8a3ffa | 579335 | 15 | 2 |
| bd-2025-10 | BerryDunn | Monthly Status Report, October 2025 | 060112352cbb90e9077a4964034e95c4c1a6ff3163b92165858f02829e11cba5 | 6791288 | 33 | 32 |
| cgi-2025-11 | CGI | Monthly Status Report #026, submitted 12/02/2025 | a5a55a566489e2a848e162d873983884c04c369c938f66a60e8434b1ce860d53 | 506781 | 12 | 2 |
| bd-2025-11 | BerryDunn | Monthly Status Report, November 2025, submitted Dec 2 2025 | e788c16415c09985b08a1d1f0e8e6458ab36fbef141079947d240f6c1a4e4876 | 5607924 | 26 | 25 |
| pm-2025-11 | Plante Moran | Final Monthly IV&V Report, as of November 2025 | a3d572ce139ead9c480653fd4b51e38165acbfb7c19d46ecf5393478d0c7a8f2 | 1420361 | 17 | 9 |

Paths under /siteassets/content/reports/: `cgi-monthly-status-report-25_october-2025-remediated.pdf`,
`berrydunn-monthly-status-report---october-2025-remediated.pdf`, `cgi-monthly-status-report-26_november-2025-remediated.pdf`,
`berrydunn-monthly-status-report---november-2025-remediated.pdf`, `plante-moran-report-out-corenv-project-november-2025-remediated.pdf`.

Check: `node content/investigation/erp/nevada-core-nv/validate-quotes.mjs content/investigation/erp/nevada-core-nv/2025-10-11`
(also resolves `2025-09:` references into the prior slice).
