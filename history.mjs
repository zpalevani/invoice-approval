// Remembers which invoices were already checked, so they are not checked twice.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const HISTORY_FILE = "history.json";

export function loadHistory() {
  if (!existsSync(HISTORY_FILE)) return {};
  try {
    return JSON.parse(readFileSync(HISTORY_FILE, "utf8"));
  } catch {
    console.log("history.json could not be read, so every invoice will be checked again.");
    return {};
  }
}

export const saveHistory = (history) => writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2));
export const historyKey = (invoice) => join(invoice.customerPath, invoice.invoiceFile).toLowerCase();

// The fingerprint changes when the invoice or any file it is compared with is added, edited or removed.
export function getFingerprint(invoice) {
  const hash = createHash("sha256");
  for (const file of [invoice.invoiceFile, ...invoice.supportFiles].toSorted()) {
    hash.update(`${file}\n`).update(createHash("sha256").update(readFileSync(join(invoice.customerPath, file))).digest());
  }
  return hash.digest("hex");
}

export function splitByHistory(invoices, history) {
  const toCheck = [];
  const alreadyChecked = [];
  for (const invoice of invoices) {
    const past = history[historyKey(invoice)];
    const fingerprint = getFingerprint(invoice);
    if (past?.fingerprint === fingerprint) alreadyChecked.push({ ...invoice, invoiceNumber: past.invoiceNumber });
    else toCheck.push({ ...invoice, fingerprint });
  }
  return { toCheck, alreadyChecked };
}

export function remember(history, results) {
  for (const result of results) {
    // A failed check is not remembered, so the next run tries it again.
    if (result.failed) continue;
    history[historyKey(result)] = { fingerprint: result.fingerprint, invoiceNumber: result.invoiceNumber, status: result.status, checkedAt: new Date().toISOString() };
  }
}
