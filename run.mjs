// Usage: node run.mjs        checks new or changed invoices
//        node run.mjs all    checks every invoice again
// The folder to check is set in config.json.
import { askAgent } from "./ask-agent.mjs";
import { decide, holdDuplicates } from "./decide.mjs";
import { countUnsorted, findInvoices } from "./find-invoices.mjs";
import { loadHistory, remember, saveHistory, splitByHistory } from "./history.mjs";
import { loadSettings } from "./settings.mjs";
import { writeReport } from "./write-report.mjs";

const INVOICES_AT_ONCE = 3;

async function reviewInvoice(invoice, settings) {
  const label = `${invoice.customer} / ${invoice.invoiceFile}`;
  let result;
  if (invoice.problems.length > 0) {
    // No agent is started when files are missing, because it could not check the invoice properly.
    result = { ...invoice, status: "Hold", why: invoice.problems };
  } else {
    try {
      const reviews = await Promise.all(Array.from({ length: settings.reviewsPerInvoice }, () => askAgent(invoice, settings.model)));
      const decision = decide(invoice, reviews);
      // Show the most cautious review's facts, so the report matches the status.
      const caution = (review) => review.customerDispute || review.recommendation === "ask_a_person" ? 2 : review.recommendation === "fix" ? 1 : 0;
      const main = reviews.toSorted((first, second) => caution(second) - caution(first))[0];
      const disagree = new Set(reviews.map(caution)).size > 1;
      result = { ...invoice, ...main, ...decision, reasons: disagree ? reviews.map((review, index) => `Review ${index + 1}: ${review.reason}`) : [main.reason] };
    } catch (error) {
      // A failed review must never look like an approval.
      result = { ...invoice, status: "Hold", failed: true, why: [`The check failed: ${error.message}`] };
    }
  }
  console.log(`${result.status.padEnd(20)}${label}`);
  return result;
}

try {
  const settings = loadSettings();
  const checkAll = process.argv[2] === "all";
  const history = loadHistory();
  const invoices = findInvoices(settings.reviewFolder);
  if (invoices.length === 0) throw new Error(`No invoices found in any "Invoices to check" folder in ${settings.reviewFolder}`);
  const unsorted = countUnsorted(settings.reviewFolder);
  if (unsorted > 0) console.log(`NOTE: ${unsorted} file(s) in "_Needs sorting" are waiting for you to move them to the right client.`);
  const { toCheck: queue, alreadyChecked } = splitByHistory(invoices, checkAll ? {} : history);
  console.log(`Folder: ${settings.reviewFolder}`);
  console.log(`To check: ${queue.length}. Already checked, so skipped: ${alreadyChecked.length}.\n`);
  const results = [];
  await Promise.all(Array.from({ length: INVOICES_AT_ONCE }, async () => {
    while (queue.length > 0) results.push(await reviewInvoice(queue.shift(), settings));
  }));
  if (results.length === 0) {
    console.log("Nothing new to check.");
  } else {
    holdDuplicates(results, alreadyChecked);
    console.log(`\nReport: ${await writeReport(settings.reviewFolder, results)}`);
    remember(history, results);
    saveHistory(history);
  }
} catch (error) {
  console.error(`Stopped: ${error.message}`);
  process.exitCode = 1;
}
