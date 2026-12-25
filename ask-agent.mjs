// Starts one Claude agent that can only read files inside one customer's folder.
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";

const TIMEOUT_MS = 240000;
const instructions = readFileSync("agent-instructions.md", "utf8");
const text = { type: "string" };
const answerFormat = {
  type: "object",
  properties: {
    invoiceNumber: text,
    lineAmounts: { type: "array", items: { type: "number" } },
    taxAmount: { type: "number" },
    invoiceTotal: { type: "number" },
    supportedTotal: { type: ["number", "null"] },
    recommendation: { enum: ["approve", "fix", "ask_a_person"] },
    customerDispute: { type: "boolean" },
    reason: text,
    evidence: { type: "array", items: { type: "object", properties: { file: text, quote: text }, required: ["file", "quote"] } }
  }
};
answerFormat.required = Object.keys(answerFormat.properties);

// Uses Claude's own activity log, not the agent's word, to see which files were really opened.
function findFilesRead(events) {
  const parts = events.flatMap((event) => Array.isArray(event.message?.content) ? event.message.content : []);
  const succeeded = new Set(parts.filter((part) => part.type === "tool_result" && !part.is_error).map((part) => part.tool_use_id));
  return parts.filter((part) => part.type === "tool_use" && part.name === "Read" && succeeded.has(part.id)).map((part) => part.input.file_path);
}

export function askAgent(invoice, model) {
  const commandOptions = [
    "-p", "--model", model, "--tools", "Read", "--restricted", "--safe-mode", "--strict-mcp-config",
    "--no-session-persistence", "--output-format", "stream-json", "--verbose", "--json-schema", JSON.stringify(answerFormat)
  ];
  const request = `${instructions}\nInvoice to check: ${invoice.invoiceFile}\n\nFiles to compare it with:\n${invoice.supportFiles.map((file) => `- ${file}`).join("\n")}\n`;

  return new Promise((resolve, reject) => {
    const agent = spawn("claude", commandOptions, { cwd: invoice.customerPath, timeout: TIMEOUT_MS });
    let output = "";
    let errorOutput = "";
    agent.stdout.on("data", (chunk) => { output += chunk; });
    agent.stderr.on("data", (chunk) => { errorOutput += chunk; });
    agent.on("error", () => reject(new Error("Could not start Claude. Is Claude Code installed and signed in?")));
    agent.on("close", () => {
      try {
        const events = output.split("\n").filter((line) => line.trim()).map((line) => JSON.parse(line));
        const reply = events.find((event) => event.type === "result");
        if (!reply) throw new Error("No answer returned");
        if (reply.is_error || !reply.structured_output) throw new Error(reply.result || "No answer returned");
        resolve({ ...reply.structured_output, filesRead: findFilesRead(events) });
      } catch (error) {
        reject(new Error(errorOutput.trim() || error.message));
      }
    });
    agent.stdin.end(request);
  });
}
