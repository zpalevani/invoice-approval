// Creates the made-up case files. All names, emails and amounts are fictional.
import { mkdirSync, writeFileSync } from "node:fs";

const cases = [
  {
    id: "1001", customer: "Maple Dental", email: "billing@mapledental.example", contractAmount: 3000,
    lines: [["Website refresh", 3000]],
    contract: "Fixed fee: $3,000 for a website refresh (5 pages).\nExtra work: $150 per hour, only with written customer approval.\nPayment due 30 days after invoice.",
    notes: "Nov 9: Pages 1-3 finished.\nNov 16: Pages 4-5 finished. Customer signed off on the call.",
    emails: "Nov 17, from Priya (Maple Dental): All five pages look great. Please send the invoice when ready."
  },
  {
    id: "1002", customer: "Harbor Gym", email: "accounts@harborgym.example", contractAmount: 4000,
    lines: [["Email campaign setup", 4400]],
    contract: "Fixed fee: $4,000 for email campaign setup (4 emails).\nExtra work: $150 per hour, only with written customer approval.\nPayment due 30 days after invoice.",
    notes: "Nov 12: All 4 emails built and tested.\nNov 13: Campaign handed over.",
    emails: "Nov 14, from Sam (Harbor Gym): Got everything, thanks. The first email went out this morning."
  },
  {
    id: "1003", customer: "Cedar Law", email: "office@cedarlaw.example", contractAmount: 6000,
    lines: [["Brand and brochure package", 5000]],
    contract: "Fixed fee: $6,000 for logo, brand guide and printed brochure.\nThe brochure portion is $1,000.\nScope changes must be agreed by both sides in writing.\nPayment due 30 days after invoice.",
    notes: "Nov 6: Logo approved.\nNov 18: Brand guide delivered.",
    emails: "Nov 10, from Dana (Cedar Law): We've decided to skip the printed brochure. Can you take it off?\nNov 10, from Alex (agency): No problem. We'll remove the brochure and bill $5,000 instead of $6,000.\nNov 11, from Dana (Cedar Law): Perfect, agreed."
  },
  {
    id: "1004", customer: "Orchard Foods", email: "ap@orchardfoods.example", contractAmount: 5000,
    lines: [["Product launch page", 5000]],
    contract: "Fixed fee: $5,000 for a product launch page.\nExtra work: $150 per hour, only with written customer approval.\nPayment due 30 days after invoice.",
    notes: "Nov 5: Launch page finished.\nNov 12: Built the store locator. 4 hours.\nNov 13: Tested and fixed the store locator. 2 hours.",
    emails: "Nov 10, from Lee (Orchard Foods): Could you add a store locator to the page?\nNov 10, from Alex (agency): Yes. That's outside the fixed fee, about 6 hours at $150 per hour. OK to go ahead?\nNov 11, from Lee (Orchard Foods): Yes, go ahead.\nNov 14, from Lee (Orchard Foods): The locator works perfectly."
  },
  {
    id: "1005", customer: "Summit Travel", email: "finance@summittravel.example", contractAmount: 8000,
    lines: [["Booking page redesign", 8000]],
    contract: "Fixed fee: $8,000 for a booking page redesign.\nDiscounts must be confirmed in writing by the agency director.\nPayment due 30 days after invoice.",
    notes: "Nov 19: Redesign live. Launched 6 days later than planned.",
    emails: "Nov 20, from Robin (Summit Travel): Because of the delay, Alex told me on the phone we'd get 10% off. Please bill $7,200.\nNov 20, from Alex (agency): I said I would ask about a discount. I didn't confirm one.\nNov 21, from Robin (Summit Travel): That's not how I remember it. We're expecting $7,200."
  }
];

for (const item of cases) {
  const folder = `cases/${item.id}`;
  mkdirSync(folder, { recursive: true });
  const invoice = {
    invoiceNumber: item.id, customer: item.customer, billingEmail: item.email,
    issueDate: "2026-12-01", dueDate: "2026-12-31",
    lines: item.lines.map(([description, amount]) => ({ description, amount })),
    total: item.lines.reduce((sum, line) => sum + line[1], 0),
    contractAmount: item.contractAmount
  };
  writeFileSync(`${folder}/invoice.json`, JSON.stringify(invoice, null, 2));
  writeFileSync(`${folder}/contract.md`, `# Contract: ${item.customer}\n\n${item.contract}\n`);
  writeFileSync(`${folder}/work-notes.md`, `# Work notes: ${item.customer}\n\n${item.notes}\n`);
  writeFileSync(`${folder}/emails.md`, `# Emails: ${item.customer}\n\n${item.emails}\n`);
}
console.log(`Created ${cases.length} cases`);
