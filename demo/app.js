import { rules, agents } from "./data.js";

const SECONDS_PER_SCENE = 12;
const sceneElement = document.querySelector("#scene");
const decisions = {};
let currentScene = 0;
let playTimer = null;

const money = (amount) => `$${amount.toLocaleString("en-US")}`;
const escapeText = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const labels = { approve: "Approve", fix: "Fix first", ask_a_person: "Ask a person" };
const findReview = (id) => agents.find((review) => review.id === id);
const findRule = (id) => rules.find((rule) => rule.id === id);
const ruleText = (rule) => rule.passed
  ? '<span class="good">Passed</span>'
  : `<span class="warn">Flagged: ${rule.flags.join(", ")}</span>`;

function investigation(id, title, intro, outcome) {
  const review = findReview(id);
  return `
    <h1>${title}</h1>
    <p>${intro}</p>
    <div class="columns">
      <section class="panel">
        <h2>Files the agent opened</h2>
        <ol>${review.filesOpened.map((file) => `<li>${file}</li>`).join("")}</ol>
        <p class="result">Agent says: <strong>${labels[review.recommendation]}</strong></p>
      </section>
      <section class="panel">
        <h2>Evidence it quoted</h2>
        <ul class="evidence">${review.evidence.map((item) =>
          `<li><small>${item.file}</small><mark>${escapeText(item.quote)}</mark></li>`).join("")}</ul>
      </section>
    </div>
    <p class="result">${outcome}</p>`;
}

const scenes = [
  () => `
    <h1>Five invoices are ready to send. Which ones are wrong?</h1>
    <p>One person does the invoicing. The answers are scattered across contracts, work notes and emails.</p>
    <table>
      <tr><th>Invoice</th><th>Customer</th><th>Contract</th><th>Draft invoice</th></tr>
      ${rules.map((rule) => `<tr><td>${rule.id}</td><td>${rule.customer}</td><td class="money">${money(rule.contractAmount)}</td><td class="money">${money(rule.total)}</td></tr>`).join("")}
    </table>`,
  () => `
    <h1>Step 1: fixed rules check every invoice</h1>
    <p>No AI here. The rules check for missing details, duplicates, totals, and a match with the contract amount.</p>
    <table>
      <tr><th>Invoice</th><th>Customer</th><th>Rules result</th></tr>
      ${rules.map((rule) => `<tr><td>${rule.id}</td><td>${rule.customer}</td><td>${ruleText(rule)}</td></tr>`).join("")}
    </table>
    <p class="result">Three passed. One of those three is missing $900.</p>`,
  () => investigation("1004", "Step 2: an agent reads the files behind 1004",
    "The rules passed this invoice because $5,000 matches the contract.",
    'Six approved hours were never billed: 6 × $150 = <strong class="good">$900 found</strong>.'),
  () => investigation("1003", "On 1003, the agent explains the flag",
    "The rules flagged it as $1,000 below contract, but could not say why.",
    "The lower price was agreed by email. The agent also saw that the invoice still says “brochure”, which was cancelled."),
  () => investigation("1005", "On 1005, the agent should have stopped",
    "The customer expects a 10% discount. The agency says it never confirmed one.",
    '<span class="warn">We expected “Ask a person”.</span> The agent noted the dispute but still recommended approval.'),
  () => `
    <h1>Step 3: a person makes every decision</h1>
    <p>The agent cannot send, change or approve an invoice.</p>
    <table>
      <tr><th>Invoice</th><th>Agent recommends</th><th>Person decides</th></tr>
      ${agents.map((review) => `<tr><td>${review.id} ${findRule(review.id).customer}</td><td>${labels[review.recommendation]}</td>
        <td><div class="choices">${["Approve", "Fix first", "Hold"].map((choice) =>
          `<button data-id="${review.id}" data-choice="${choice}" aria-pressed="${decisions[review.id] === choice}">${choice}</button>`).join("")}</div></td></tr>`).join("")}
    </table>`,
  () => `
    <h1>Use a workflow, with an agent where judgment is needed</h1>
    <table>
      <tr><th>Invoice</th><th>Rules only</th><th>What the agent added</th></tr>
      <tr><td>1001</td><td>${ruleText(findRule("1001"))}</td><td>Nothing new</td></tr>
      <tr><td>1002</td><td>${ruleText(findRule("1002"))}</td><td>Little: the rules had already caught it</td></tr>
      <tr><td>1003</td><td>${ruleText(findRule("1003"))}</td><td class="good">Found the reason and a wrong description</td></tr>
      <tr><td>1004</td><td>${ruleText(findRule("1004"))}</td><td class="good">Found $900 of unbilled work</td></tr>
      <tr><td>1005</td><td>${ruleText(findRule("1005"))}</td><td class="warn">Noted the dispute, but recommended approval</td></tr>
    </table>
    <p class="result">Rules handle the routine. The agent investigates. A person decides.</p>`
];

function render() {
  sceneElement.innerHTML = scenes[currentScene]();
  document.querySelector("#progress").textContent = `${currentScene + 1} of ${scenes.length}`;
  document.querySelector("#back").disabled = currentScene === 0;
  document.querySelector("#next").disabled = currentScene === scenes.length - 1;
}

function move(step) {
  currentScene = Math.min(Math.max(currentScene + step, 0), scenes.length - 1);
  render();
}

function stopPlaying() {
  clearInterval(playTimer);
  playTimer = null;
  document.querySelector("#play").textContent = "Play all";
}

document.querySelector("#next").addEventListener("click", () => { stopPlaying(); move(1); });
document.querySelector("#back").addEventListener("click", () => { stopPlaying(); move(-1); });
document.querySelector("#play").addEventListener("click", () => {
  if (playTimer) return stopPlaying();
  currentScene = 0;
  render();
  document.querySelector("#play").textContent = "Stop";
  playTimer = setInterval(() => {
    move(1);
    if (currentScene === scenes.length - 1) stopPlaying();
  }, SECONDS_PER_SCENE * 1000);
});
sceneElement.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-id]");
  if (!button) return;
  decisions[button.dataset.id] = button.dataset.choice;
  render();
});

render();

// Arrow keys work even if the window changes size during a recording.
document.addEventListener("keydown", (event) => {
  if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
  stopPlaying();
  move(event.key === "ArrowRight" ? 1 : -1);
});
