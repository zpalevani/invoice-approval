// Runs the whole workflow: fixed rules, then one agent per invoice, then the dispute rule.
// Usage: node run.mjs          (the 5 demo invoices)
//        node run.mjs test     (the 20 test invoices, scored)
//        node run.mjs demo 1005  (one invoice)
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { checkInvoices } from "./run-rules.mjs";

const setName = process.argv[2] === "test" ? "test" : "demo";
const onlyId = process.argv[3];
const folder = setName === "test" ? "test-cases" : "cases";
const AGENTS_AT_ONCE = 3;
const TIMEOUT_MS = 180000;
const instructions = readFileSync("agent-instructions.md", "utf8");

const answerFormat = {
  type: "object",
  properties: {
    recommendation: { enum: ["approve", "fix", "ask_a_person"] },
    supportedTotal: { type: ["number", "null"] },
    customerDispute: { type: "boolean" },
    reason: { type: "string" },
    evidence: {
      type: "array",
      items: {
        type: "object",
        properties: { file: { type: "string" }, quote: { type: "string" } },
        required: ["file", "quote"]
      }
    }
  },
  required: ["recommendation", "supportedTotal", "customerDispute", "reason", "evidence"]
};

function askAgent(id) {
  // The agent gets only the Read tool, so it cannot change files or send anything.
  const settings = [
    "-p", "--model", "sonnet", "--tools", "Read", "--restricted", "--safe-mode", "--strict-mcp-config",
    "--no-session-persistence", "--output-format", "json", "--json-schema", JSON.stringify(answerFormat)
  ];
  return new Promise((resolve, reject) => {
    const agent = spawn("claude", settings, { cwd: `${folder}/${id}`, timeout: TIMEOUT_MS });
    let output = "";
    let problem = "";
    agent.stdout.on("data", (chunk) => { output += chunk; });
    agent.stderr.on("data", (chunk) => { problem += chunk; });
    agent.on("error", () => reject(new Error("Could not start Claude. Is Claude Code installed and signed in?")));
    agent.on("close", () => {
      try {
        const reply = JSON.parse(output);
        if (reply.is_error || !reply.structured_output) throw new Error(reply.result || "No answer returned");
        resolve({ ...reply.structured_output, model: Object.keys(reply.modelUsage || {}).join(", ") });
      } catch (error) {
        reject(new Error(problem.trim() || error.message));
      }
    });
    agent.stdin.end(instructions);
  });
}

function decideStatus(review) {
  // Fixed rule: a dispute always goes on hold, whatever the agent recommends.
  if (review.customerDispute) return "Hold: customer dispute";
  return { approve: "Ready for approval", fix: "Fix first", ask_a_person: "Hold: needs a person" }[review.recommendation];
}

async function reviewInvoice(rule) {
  try {
    const review = await askAgent(rule.id);
    const quotesFound = review.evidence.every(({ file, quote }) => {
      const path = `${folder}/${rule.id}/${file.split(/[\\/]/).pop()}`;
      return existsSync(path) && readFileSync(path, "utf8").includes(quote);
    });
    const status = decideStatus(review);
    console.log(`${rule.id}  ${status}`);
    return { ...rule, ...review, quotesFound, status };
  } catch (error) {
    // A failed review must never look like an approval.
    console.log(`${rule.id}  Hold: agent failed (${error.message})`);
    return { ...rule, evidence: [], reason: error.message, status: "Hold: agent failed" };
  }
}

function score(result, expected) {
  const kind = result.status.startsWith("Hold") ? "hold" : result.status === "Fix first" ? "fix" : "approve";
  const amountMatters = kind !== "hold" && expected.total !== null;
  return result.status !== "Hold: agent failed" && expected.accept.includes(kind) && (!amountMatters || result.supportedTotal === expected.total);
}

function writeReport(results) {
  const clean = (value) => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const rows = results.map((result) => `<tr><td>${result.id}</td><td>${clean(result.customer)}</td><td>$${result.total.toLocaleString("en-US")}</td>
    <td>${result.passed ? "Passed" : clean(result.flags.join(", "))}</td><td>${clean(result.status)}</td><td>${clean(result.reason)}</td>
    ${setName === "test" ? `<td>${result.correct ? "Yes" : "<strong>No</strong>"}</td>` : ""}</tr>`).join("");
  writeFileSync(`results/latest-${setName}.html`, `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><title>Invoice review results</title>
    <link rel="stylesheet" href="../style.css"><main><h1>Invoice review results</h1>
    <p>Made-up data. Run ${new Date().toLocaleString("en-US")}. A person still approves every invoice.</p>
    <table><tr><th>Invoice</th><th>Customer</th><th>Draft</th><th>Rules</th><th>Status</th><th>Agent's reason</th>${setName === "test" ? "<th>As expected?</th>" : ""}</tr>${rows}</table></main></html>`);
}

const queue = checkInvoices(folder).filter((rule) => !onlyId || rule.id === onlyId);
if (queue.length === 0) {
  console.log(`No invoice called ${onlyId} in ${folder}`);
  process.exit(1);
}
console.log(`Reviewing ${queue.length} invoice(s) from ${folder}...`);
const results = [];
await Promise.all(Array.from({ length: AGENTS_AT_ONCE }, async () => {
  while (queue.length > 0) results.push(await reviewInvoice(queue.shift()));
}));
results.sort((first, second) => first.id.localeCompare(second.id));

if (setName === "test") {
  const expectedAnswers = JSON.parse(readFileSync("test-expected.json", "utf8"));
  for (const result of results) result.correct = score(result, expectedAnswers[result.id]);
  console.log(`As expected: ${results.filter((result) => result.correct).length} of ${results.length}`);
}
mkdirSync("results", { recursive: true });
writeFileSync(`results/latest-${setName}.json`, JSON.stringify(results, null, 2));
writeReport(results);
console.log(`Report: results/latest-${setName}.html`);
