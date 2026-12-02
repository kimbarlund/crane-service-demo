# Crane service demo

## What this project does

A learning demo that reads fictional service reports for a fleet of industrial overhead cranes. It uses each crane's latest visit to give the crane a status (OK, Monitor or Act now) and shows the reason and one next step in plain English for service staff. Everything runs by double-clicking a file in Finder. Nothing needs to be installed.

## Files

| File | Purpose |
|---|---|
| `crane_service_reports.csv` | 30 fictional service reports (the data). |
| `crane_rules.js` | The only copy of the status rules, plus the code that reads the data and applies the rules. |
| `crane_status.html` | The status page: choose the CSV (or click "Load example data", which only works when the page comes from a web server), see the fleet overview and each crane's status. Click a status box to show only those cranes. "Show visit history" on a crane lists all its visits, newest first (the status still comes only from the latest visit). "Print work list" prints all Act now and Monitor cranes, most urgent first, readable in black and white. "How this works" explains the steps and shows the rules as a table built from `crane_rules.js`. |
| `tests.html` | Runs the rules on 5 fixed test cases and shows PASS or FAIL. |
| `CLAUDE.md` | These house rules. |
| `.gitignore` | Tells git which files never to save (Finder's hidden `.DS_Store` files). |
| `index.html` | Start page for the online version (GitHub Pages). Sends visitors straight on to `crane_status.html`. |
| `.nojekyll` | Empty file. Tells GitHub Pages to publish the files exactly as they are. |

`crane_rules.js`, `crane_status.html` and `tests.html` must stay in the same folder. Both pages load the rules from `crane_rules.js`.

## House rules

1. **Fictional data only.** This is a learning demo. Never use real company names, real customer names or real crane data.
2. **Plan first.** Always make a plan and wait for approval before creating or changing files. This includes small fixes found while testing: stop and ask first.
3. **Rules live only in `crane_rules.js`.** Never copy them anywhere else. Tests must read expected values, such as next steps, from the rules file instead of retyping them.
4. **Test after rule changes.** After any change to the rules, run `tests.html` and report the result (see below).
5. **Unknown never shows OK.** If a check result is unknown, unclear, missing or empty, the crane must never show OK. Flag it for a person to check.
6. **Plain English.** Write all text for service staff in plain English, not engineering language.
7. **Explain honestly.** Explain what was done in plain terms, and say clearly what could not be tested.

## How to run the tests

- **The user:** double-click `tests.html` in Finder. The top line says whether all tests passed.
- **Claude:** the browser panel cannot load `crane_rules.js` from a page it opens directly, and this Mac has no Python or Node. Instead, write a small static file server for `/usr/bin/ruby` (it comes with macOS) in the scratchpad, never in this folder. Run it in the background on `127.0.0.1`, open `http://localhost:<port>/tests.html` in the browser panel, read the result, then stop the server.
- If the tests could not be run, say so plainly. Never assume they pass.
