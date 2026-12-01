/* Crane status rules and decision code.
   Shared by crane_status.html (the status page) and tests.html (the tests),
   so both always use exactly the same rules.
   Keep this file in the same folder as those two pages. */

/* =====================================================================
   STATUS RULES
   ---------------------------------------------------------------------
   This is the only place that decides a crane's status.
   Each line says: if this check has this result, the crane gets this
   status, with this reason and this next step.

   How the rules combine:
   - If any check gives "Act now", the crane is "Act now".
   - Otherwise, if any check gives "Monitor", the crane is "Monitor".
   - Otherwise the crane is "OK".
   - All reasons are listed. The next step comes from the most serious
     problem. If two problems are equally serious, the one higher up in
     this list wins.

   To change a rule, edit the text below. Results must be spelled
   exactly as they appear in the CSV file.
   ===================================================================== */
const STATUS_RULES = [
  // ---- Act now ----
  { check: "brake_check",          result: "Fail",              status: "Act now",
    reason:   "The brake did not hold the load.",
    nextStep: "Stop using the crane and call the service team to repair the brake." },

  { check: "limit_switch_check",   result: "Fail",              status: "Act now",
    reason:   "The safety stop at the top or bottom of the lift did not work.",
    nextStep: "Stop using the crane and call the service team to fix the safety stop." },

  { check: "rope_chain_condition", result: "Worn - replace",    status: "Act now",
    reason:   "The rope or chain is worn past the safe limit.",
    nextStep: "Stop using the crane until a new rope or chain has been fitted." },

  { check: "hook_condition",       result: "Damaged - replace", status: "Act now",
    reason:   "The hook is damaged.",
    nextStep: "Stop using the crane until the hook has been replaced." },

  // ---- Monitor ----
  { check: "brake_check",          result: "Adjustment needed", status: "Monitor",
    reason:   "The brake needed adjusting.",
    nextStep: "Check that the brake works normally at the next service." },

  { check: "rope_chain_condition", result: "Minor wear",        status: "Monitor",
    reason:   "The rope or chain shows early signs of wear.",
    nextStep: "Book a recheck of the rope or chain within 3 months." },

  { check: "hook_condition",       result: "Minor wear",        status: "Monitor",
    reason:   "The hook shows early signs of wear.",
    nextStep: "Look at the hook again at the next service." },
];

// Results that mean "this check is fine".
const OK_RESULTS = ["Good", "Pass"];

// Shown when every check is fine.
const ALL_CLEAR = {
  reason:   "All checks passed.",
  nextStep: "No action needed. Keep to the normal service schedule.",
};

// Safety net: a result that is not listed above and is not an OK result
// (for example a typo or an empty cell) is never treated as fine.
const UNKNOWN_RESULT = {
  status:   "Monitor",
  reason:   (checkName, value) => value
    ? `The ${checkName.toLowerCase()} result "${value}" is not one this page knows.`
    : `The ${checkName.toLowerCase()} result is missing from the report.`,
  nextStep: "Ask the technician what the result means before relying on this status.",
};

// Plain names for the checks, used on the page.
const CHECK_NAMES = {
  rope_chain_condition: "Rope or chain",
  brake_check:          "Brake",
  hook_condition:       "Hook",
  limit_switch_check:   "Safety stop (limit switch)",
};

// Most serious first. Also the order cranes are listed on the page.
const STATUS_ORDER = ["Act now", "Monitor", "OK"];
/* ======================= END OF STATUS RULES ======================== */


const REQUIRED_COLUMNS = [
  "report_date", "crane_id", "crane_type", "manufacturer", "capacity_tons",
  "operating_hours", "rope_chain_condition", "brake_check", "hook_condition",
  "limit_switch_check", "technician_note",
];

// ---------- Reading the CSV ----------

// Splits CSV text into rows of cells. Handles quoted cells with commas,
// doubled quotes ("") and line breaks inside quotes.
function parseCsv(text) {
  text = text.replace(/^\uFEFF/, "");
  const rows = [];
  let row = [], cell = "", inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') { inQuotes = false; }
      else { cell += ch; }
    } else if (ch === '"') { inQuotes = true; }
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else { cell += ch; }
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(c => c.trim() !== ""));
}

// Turns rows into report objects keyed by column name.
// Returns { reports, skipped } or throws an Error with a plain message.
function toReports(rows) {
  if (rows.length < 2) throw new Error("The file is empty or has no reports in it.");
  const header = rows[0].map(h => h.trim());
  const missing = REQUIRED_COLUMNS.filter(c => !header.includes(c));
  if (missing.length) {
    throw new Error("This doesn't look like a crane service report file. " +
      "It is missing these columns: " + missing.join(", ") + ".");
  }
  const reports = [];
  let skipped = 0;
  for (const cells of rows.slice(1)) {
    const r = {};
    header.forEach((name, i) => { r[name] = (cells[i] ?? "").trim(); });
    if (!r.crane_id || !/^\d{4}-\d{2}-\d{2}$/.test(r.report_date)) { skipped++; continue; }
    reports.push(r);
  }
  if (!reports.length) throw new Error("No usable reports were found in the file.");
  return { reports, skipped };
}

// Keeps only the newest report for each crane.
// If two reports have the same date, the one further down the file wins.
function latestPerCrane(reports) {
  const latest = new Map();
  for (const r of reports) {
    const current = latest.get(r.crane_id);
    if (!current || r.report_date >= current.report_date) latest.set(r.crane_id, r);
  }
  return [...latest.values()];
}

// ---------- Applying the rules ----------

function assess(report) {
  const findings = [];
  for (const check of Object.keys(CHECK_NAMES)) {
    const value = report[check];
    const rule = STATUS_RULES.find(x => x.check === check && x.result === value);
    if (rule) {
      findings.push({ status: rule.status, reason: rule.reason, nextStep: rule.nextStep,
                      order: STATUS_RULES.indexOf(rule) });
    } else if (!OK_RESULTS.includes(value)) {
      findings.push({ status: UNKNOWN_RESULT.status,
                      reason: UNKNOWN_RESULT.reason(CHECK_NAMES[check], value),
                      nextStep: UNKNOWN_RESULT.nextStep,
                      order: STATUS_RULES.length });
    }
  }
  if (!findings.length) return { status: "OK", reasons: [ALL_CLEAR.reason], nextStep: ALL_CLEAR.nextStep };

  findings.sort((a, b) =>
    STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) || a.order - b.order);
  return {
    status: findings[0].status,
    reasons: findings.map(f => f.reason),
    nextStep: findings[0].nextStep,
  };
}

