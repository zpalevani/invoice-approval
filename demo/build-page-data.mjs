// Checks every agent quote against its source file, then packs the results for the page.
import { readFileSync, writeFileSync } from "node:fs";

const rules = JSON.parse(readFileSync("results/rules.json", "utf8"));
const agents = JSON.parse(readFileSync("results/agents.json", "utf8"));
let quoteCount = 0;

for (const review of agents) {
  for (const { file, quote } of review.evidence) {
    const source = readFileSync(`cases/${review.id}/${file}`, "utf8");
    if (!source.includes(quote)) throw new Error(`Quote not found in ${review.id}/${file}: ${quote}`);
    quoteCount += 1;
  }
}

writeFileSync("data.js", `export const rules = ${JSON.stringify(rules, null, 2)};\nexport const agents = ${JSON.stringify(agents, null, 2)};\n`);
console.log(`${quoteCount} of ${quoteCount} quotes found in the source files`);
