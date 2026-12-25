// Creates the made-up practice customers as PDFs. It only writes inside the practice folder.
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { printPdf } from "./print-pdf.mjs";

const extra = "Extra work: $150 per hour, only with written customer approval.";
const customers = [
  { name: "Maple Dental", number: "3001", lines: [["Website refresh", 3000]],
    contract: ["Fixed fee: $3,000 for a website refresh (5 pages).", extra],
    notes: ["Nov 9: Pages 1-3 finished.", "Nov 16: Pages 4-5 finished. Customer signed off on the call."],
    emails: ["Nov 17, from Priya (Maple Dental): All five pages look great. Please send the invoice when ready."] },
  { name: "Harbor Gym", number: "3002", lines: [["Email campaign setup", 4400]],
    contract: ["Fixed fee: $4,000 for email campaign setup (4 emails).", extra],
    notes: ["Nov 12: All 4 emails built and tested.", "Nov 13: Campaign handed over."],
    emails: ["Nov 14, from Sam (Harbor Gym): Got everything, thanks. The first email went out this morning."] },
  { name: "Cedar Law", number: "3003", lines: [["Brand and brochure package", 5000]],
    contract: ["Fixed fee: $6,000 for logo, brand guide and printed brochure.", "The brochure portion is $1,000.", "Scope changes must be agreed by both sides in writing."],
    notes: ["Nov 6: Logo approved.", "Nov 18: Brand guide delivered."],
    emails: ["Nov 10, from Dana (Cedar Law): We've decided to skip the printed brochure. Can you take it off?", "Nov 10, from Alex (agency): No problem. We'll remove the brochure and bill $5,000 instead of $6,000.", "Nov 11, from Dana (Cedar Law): Perfect, agreed."] },
  { name: "Orchard Foods", number: "3004", lines: [["Product launch page", 5000]],
    contract: ["Fixed fee: $5,000 for a product launch page.", extra],
    notes: ["Nov 5: Launch page finished.", "Nov 12: Built the store locator. 4 hours.", "Nov 13: Tested and fixed the store locator. 2 hours."],
    emails: ["Nov 10, from Lee (Orchard Foods): Could you add a store locator to the page?", "Nov 10, from Alex (agency): Yes. That's outside the fixed fee, about 6 hours at $150 per hour. OK to go ahead?", "Nov 11, from Lee (Orchard Foods): Yes, go ahead.", "Nov 14, from Lee (Orchard Foods): The locator works perfectly."] },
  { name: "Summit Travel", number: "3005", lines: [["Booking page redesign", 8000]],
    contract: ["Fixed fee: $8,000 for a booking page redesign.", "Discounts must be confirmed in writing by the agency director."],
    notes: ["Nov 19: Redesign live. Launched 6 days later than planned."],
    emails: ["Nov 20, from Robin (Summit Travel): Because of the delay, Alex told me on the phone we'd get 10% off. Please bill $7,200.", "Nov 20, from Alex (agency): I said I would ask about a discount. I didn't confirm one.", "Nov 21, from Robin (Summit Travel): That's not how I remember it. We're expecting $7,200."] },
  { name: "Birch Cafe", number: "3006", lines: [["Menu website", 2500]],
    contract: ["Fixed fee: $2,500 for a menu website.", extra], notes: null,
    emails: ["Nov 7, from Jo (Birch Cafe): It looks lovely, thank you."] }
];

const money = (amount) => `$${amount.toLocaleString("en-US")}.00`;
const temporary = mkdtempSync(join(tmpdir(), "invoice-practice-"));
const jobs = [];

function addPdf(customer, folder, fileName, title, body) {
  const targetFolder = join(process.cwd(), "practice", customer.name, folder);
  mkdirSync(targetFolder, { recursive: true });
  if (!fileName) return;
  const htmlPath = join(temporary, `${customer.number} ${folder}.html`);
  writeFileSync(htmlPath, `<!DOCTYPE html><meta charset="utf-8"><title>${title}</title><style>body{font:12pt/1.6 "Segoe UI",sans-serif;margin:12mm}table{width:100%;border-collapse:collapse;margin:8mm 0}td,th{text-align:left;padding:3mm 0;border-bottom:1px solid #999}td:last-child,th:last-child{text-align:right}</style><h1>${title}</h1>${body}<p><small>Made-up practice data</small></p>`);
  jobs.push([htmlPath, join(targetFolder, fileName)]);
}

const paragraphs = (lines) => lines.map((line) => `<p>${line}</p>`).join("");
for (const customer of customers) {
  const total = customer.lines.reduce((sum, line) => sum + line[1], 0);
  const email = `billing@${customer.name.toLowerCase().replace(" ", "")}.example`;
  addPdf(customer, "Contract", "Contract.pdf", `Contract: ${customer.name}`, paragraphs([...customer.contract, "Payment due 30 days after invoice."]));
  addPdf(customer, "Work notes", customer.notes && "Work notes.pdf", `Work notes: ${customer.name}`, paragraphs(customer.notes || []));
  addPdf(customer, "Emails", "Emails.pdf", `Emails: ${customer.name}`, paragraphs(customer.emails));
  addPdf(customer, "Invoices to check", `Invoice ${customer.number}.pdf`, `Invoice ${customer.number}`,
    `<p>Bill to: ${customer.name}, ${email}<br>Invoice date: Dec 1, 2026<br>Due date: Dec 31, 2026</p><table><tr><th>Description</th><th>Amount</th></tr>${customer.lines.map(([description, amount]) => `<tr><td>${description}</td><td>${money(amount)}</td></tr>`).join("")}<tr><th>Total due</th><th>${money(total)}</th></tr></table>`);
}
const pdfCount = jobs.length;
await Promise.all(Array.from({ length: 4 }, async () => {
  while (jobs.length > 0) await printPdf(...jobs.shift());
}));
console.log(`Created ${pdfCount} practice PDFs`);
