// Fixed rules that turn the agents' reviews into one status. No AI here.
// The most cautious answer wins: Hold, then Fix first, then Ready for approval.
const inCents = (amount) => Math.round(amount * 100);

export function decide(invoice, reviews) {
  const holds = [];
  const fixes = [];

  for (const review of reviews) {
    if (review.customerDispute) holds.push("Customer dispute");
    if (review.recommendation === "ask_a_person") holds.push("Agent needs a person to decide");

    const readFiles = review.filesRead.map((file) => file.replaceAll("\\", "/").toLowerCase());
    const unread = [invoice.invoiceFile, ...invoice.supportFiles].filter((file) => !readFiles.some((path) => path.endsWith(file.toLowerCase())));
    if (unread.length > 0) holds.push(`Agent did not read: ${unread.join(", ")}`);

    const lineTotal = review.lineAmounts.reduce((sum, amount) => sum + amount, 0) + review.taxAmount;
    if (inCents(lineTotal) !== inCents(review.invoiceTotal)) fixes.push("Line items and tax do not add up to the total");

    const totalSupported = review.supportedTotal !== null && inCents(review.supportedTotal) === inCents(review.invoiceTotal);
    if (review.recommendation === "approve" && !totalSupported) holds.push("Agent approved a total it could not support");
    if (review.recommendation === "fix") fixes.push("Agent found something to correct");
  }

  const supportedTotals = new Set(reviews.map((review) => review.supportedTotal));
  if (supportedTotals.size > 1) holds.push("The two reviews disagree on the amount");

  const status = holds.length > 0 ? "Hold" : fixes.length > 0 ? "Fix first" : "Ready for approval";
  return { status, why: [...new Set([...holds, ...fixes])] };
}

// Skipped invoices still count, so a new invoice cannot reuse one of their numbers.
export function holdDuplicates(results, alreadyChecked = []) {
  const byNumber = Map.groupBy([...results, ...alreadyChecked].filter((result) => result.invoiceNumber), (result) => result.invoiceNumber.trim().toLowerCase());
  for (const matches of byNumber.values()) {
    if (matches.length < 2) continue;
    for (const result of matches.filter((match) => results.includes(match))) {
      result.status = "Hold";
      result.why.unshift(`Invoice number ${result.invoiceNumber} is used ${matches.length} times`);
    }
  }
}
