// Checks the fixed rules without using any AI. Run with: node --test
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { decide, holdDuplicates } from "./decide.mjs";
import { findInvoices } from "./find-invoices.mjs";
import { remember, splitByHistory } from "./history.mjs";

const invoice = { invoiceFile: "Invoices to check/A.pdf", supportFiles: ["Contract/C.pdf"] };
const good = {
  recommendation: "approve", customerDispute: false, lineAmounts: [100.1, 200.2], taxAmount: 39.04, invoiceTotal: 339.34, supportedTotal: 339.34,
  filesRead: ["C:\\x\\Invoices to check\\A.pdf", "C:\\x\\Contract\\C.pdf"]
};
const statusOf = (...reviews) => decide(invoice, reviews).status;

test("two clean reviews are ready", () => assert.equal(statusOf(good, good), "Ready for approval"));
test("one fix beats one approve", () => assert.equal(statusOf(good, { ...good, recommendation: "fix" }), "Fix first"));
test("a dispute always holds", () => assert.equal(statusOf(good, { ...good, customerDispute: true }), "Hold"));
test("an unread file holds", () => assert.equal(statusOf({ ...good, filesRead: good.filesRead.slice(0, 1) }), "Hold"));
test("different amounts hold", () => assert.equal(statusOf(good, { ...good, recommendation: "fix", supportedTotal: 500 }), "Hold"));
test("bad arithmetic needs a fix", () => assert.equal(statusOf({ ...good, taxAmount: 0 }), "Fix first"));
test("approving an unclear total holds", () => assert.equal(statusOf({ ...good, supportedTotal: null }), "Hold"));
test("repeated invoice numbers hold", () => {
  const results = ["INV-1", "inv-1 ", "INV-2"].map((invoiceNumber) => ({ invoiceNumber, status: "Ready for approval", why: [] }));
  holdDuplicates(results);
  assert.deepEqual(results.map((result) => result.status), ["Hold", "Hold", "Ready for approval"]);
});
test("finds invoices, missing files and unreadable files", () => {
  const root = mkdtempSync(join(tmpdir(), "invoice-test-"));
  const add = (...parts) => { mkdirSync(join(root, ...parts.slice(0, -1)), { recursive: true }); writeFileSync(join(root, ...parts), "x"); };
  add("Good Co", "contract", "c.pdf"); add("Good Co", "Work Notes", "n.pdf"); add("Good Co", "Invoices to check", "1.pdf"); add("Good Co", "Invoices to check", "2.pdf");
  add("Bad Co", "Work notes", "hours.xlsx"); add("Bad Co", "Invoices to check", "3.pdf"); add("Bad Co", "Invoices to check", "desktop.ini");
  add("_Reports", "Invoices to check", "old.pdf");
  const found = findInvoices(root);
  assert.deepEqual(found.map((item) => item.problems.length), [2, 0, 0]);
});
test("a new invoice cannot reuse a skipped invoice's number", () => {
  const results = [{ invoiceNumber: "7", status: "Ready for approval", why: [] }];
  holdDuplicates(results, [{ invoiceNumber: "7" }]);
  assert.equal(results[0].status, "Hold");
});
test("checks an invoice once, then again only if something changes", () => {
  const root = mkdtempSync(join(tmpdir(), "invoice-test-"));
  const write = (folder, name, content) => { mkdirSync(join(root, "Good Co", folder), { recursive: true }); writeFileSync(join(root, "Good Co", folder, name), content); };
  write("Contract", "c.pdf", "a"); write("Invoices to check", "1.pdf", "a");
  const history = {};
  const waiting = () => splitByHistory(findInvoices(root), history).toCheck;
  const checkNow = (extra = {}) => remember(history, waiting().map((invoice) => ({ ...invoice, ...extra })));
  assert.equal(waiting().length, 1);
  checkNow({ failed: true });
  assert.equal(waiting().length, 1, "a failed check is retried");
  checkNow();
  assert.equal(waiting().length, 0, "unchanged invoices are skipped");
  write("Work notes", "n.pdf", "a");
  assert.equal(waiting().length, 1, "an added file triggers a new check");
  checkNow();
  write("Invoices to check", "1.pdf", "corrected");
  assert.equal(waiting().length, 1, "an edited invoice triggers a new check");
  checkNow();
  write("Invoices to check", "2.pdf", "new");
  assert.deepEqual(waiting().map((invoice) => invoice.invoiceFile), ["Invoices to check/2.pdf"]);
  rmSync(root, { recursive: true });
});
