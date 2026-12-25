// Saves a PDF report to read and a spreadsheet file for the team's feedback.
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { printPdf } from "./print-pdf.mjs";

const order = ["Hold", "Fix first", "Ready for approval"];
const clean = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;");
const money = (amount) => typeof amount === "number" ? amount.toLocaleString("en-US", { style: "currency", currency: "USD" }) : "Unclear";

function csvCell(value) {
  let cell = String(value ?? "");
  // Stops a spreadsheet from treating invoice text as a formula.
  if (/^[=+\-@]/.test(cell)) cell = `'${cell}`;
  return `"${cell.replaceAll('"', '""')}"`;
}

export async function writeReport(reviewFolder, results) {
  const now = new Date();
  const pad = (number) => String(number).padStart(2, "0");
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const reportFolder = join(reviewFolder, "_Reports");
  mkdirSync(reportFolder, { recursive: true });
  const sorted = [...results].sort((first, second) => order.indexOf(first.status) - order.indexOf(second.status));

  const sections = sorted.map((result) => `<section><h2>${clean(result.status)}: ${clean(result.customer)}, invoice ${clean(result.invoiceNumber || result.invoiceFile)}</h2>
    ${result.invoiceTotal === undefined ? "" : `<p>Invoice says <b>${money(result.invoiceTotal)}</b>. Evidence supports <b>${money(result.supportedTotal)}</b>.</p>`}
    ${result.why.length ? `<p>${result.why.map(clean).join(". ")}.</p>` : ""}
    ${(result.reasons || []).map((reason) => `<p>${clean(reason)}</p>`).join("")}
    ${result.evidence?.length ? `<ul>${result.evidence.map((item) => `<li>${clean(item.file)}: “${clean(item.quote)}”</li>`).join("")}</ul>` : ""}</section>`).join("");
  const html = `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><title>Invoice review</title><style>
    @page { margin: 16mm; } body { font: 11pt/1.45 "Segoe UI", sans-serif; color: #17252a; }
    h1 { font-size: 20pt; margin: 0 0 4pt; } h2 { font-size: 13pt; margin: 0 0 4pt; } p { margin: 0 0 5pt; }
    section { border-top: 1px solid #b9c4c1; padding: 10pt 0; break-inside: avoid; } ul { margin: 0; padding-left: 16pt; color: #43534f; }
    </style><h1>Invoice review</h1><p>${now.toLocaleString("en-US")}. ${order.map((status) => `${status}: ${results.filter((result) => result.status === status).length}`).join(" | ")}</p>
    <p>These are recommendations. Check the evidence, then a person decides. Nothing has been sent or changed.</p>${sections}</html>`;

  const header = ["Customer", "Invoice", "File", "Status", "Invoice total", "Supported total", "Why", "Was the tool right? (yes/no)", "Your decision", "Comment"];
  const rows = sorted.map((result) => [result.customer, result.invoiceNumber, result.invoiceFile, result.status, result.invoiceTotal, result.supportedTotal, [...result.why, ...(result.reasons || [])].join(" | "), "", "", ""]);
  // The leading marker makes Excel read accents and symbols correctly.
  writeFileSync(join(reportFolder, `${stamp} feedback.csv`), `\uFEFF${[header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n")}\r\n`);

  const htmlPath = join(mkdtempSync(join(tmpdir(), "invoice-report-")), "report.html");
  const pdfPath = join(reportFolder, `${stamp} report.pdf`);
  writeFileSync(htmlPath, html);
  try {
    await printPdf(htmlPath, pdfPath);
    return pdfPath;
  } catch (error) {
    const fallbackPath = pdfPath.replace(/pdf$/, "html");
    writeFileSync(fallbackPath, html);
    console.log(`Could not make a PDF (${error.message}), so the report was saved as a web page.`);
    return fallbackPath;
  }
}
