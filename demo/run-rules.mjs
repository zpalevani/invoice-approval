// The "workflow only" half: fixed checks, no AI.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const requiredFields = ["invoiceNumber", "customer", "billingEmail", "issueDate", "dueDate", "total"];

export function checkInvoices(folder) {
  const seenNumbers = new Set();
  return readdirSync(folder).sort().map((id) => {
    const invoice = JSON.parse(readFileSync(`${folder}/${id}/invoice.json`, "utf8"));
    const flags = [];
    for (const field of requiredFields) {
      if (!invoice[field]) flags.push(`Missing ${field}`);
    }
    if (seenNumbers.has(invoice.invoiceNumber)) flags.push("Duplicate invoice number");
    seenNumbers.add(invoice.invoiceNumber);
    const lineTotal = invoice.lines.reduce((sum, line) => sum + line.amount, 0);
    if (lineTotal !== invoice.total) flags.push("Line items do not add up to the total");
    const difference = invoice.total - invoice.contractAmount;
    if (difference !== 0) {
      flags.push(`$${Math.abs(difference).toLocaleString("en-US")} ${difference > 0 ? "above" : "below"} contract`);
    }
    return { id, customer: invoice.customer, total: invoice.total, contractAmount: invoice.contractAmount, passed: flags.length === 0, flags };
  });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const results = checkInvoices("cases");
  writeFileSync("results/rules.json", JSON.stringify(results, null, 2));
  console.table(results.map(({ id, total, passed, flags }) => ({ id, total, passed, flags: flags.join("; ") })));
}
