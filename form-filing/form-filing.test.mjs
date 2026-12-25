// Tests Code.gs with a pretend form and Drive. No real files are used.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const TESTER = "teammate@example.com";
const NAME_QUESTION = "New client name (only if you picked New client)";
const SUBFOLDERS = ["Contract", "Work notes", "Emails", "Invoices to check"];
const iterate = (items) => { let index = 0; return { hasNext: () => index < items.length, next: () => items[index++] }; };

function makeFolder(name) {
  const folder = { folders: [], files: [], getName: () => name };
  folder.getFolders = () => iterate(folder.folders);
  folder.createFolder = (child) => { const made = makeFolder(child); folder.folders.push(made); return made; };
  folder.getFilesByName = (wanted) => iterate(folder.files.filter((file) => file.getName() === wanted));
  return folder;
}

function start({ titles = ["Client", NAME_QUESTION, ...SUBFOLDERS] } = {}) {
  const root = makeFolder("Invoice Review");
  for (const name of ["Maple Dental", "_New customer", "_Reports"]) root.createFolder(name);
  const uploads = {};
  const state = { choices: null, triggers: [] };
  const form = { getItems: () => titles.map((title) => ({ getTitle: () => title, asListItem: () => ({ setChoiceValues: (values) => { state.choices = [...values]; } }) })) };
  const context = vm.createContext({
    console: { log() {} },
    FormApp: { getActiveForm: () => form },
    DriveApp: { getFolderById: () => root, getFileById: (id) => uploads[id] },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    Session: { getScriptTimeZone: () => "UTC" }, Utilities: { formatDate: () => "2026-12-24 120000" },
    ScriptApp: {
      getProjectTriggers: () => [...state.triggers], deleteTrigger: (trigger) => state.triggers.splice(state.triggers.indexOf(trigger), 1),
      newTrigger: (name) => ({ forForm: () => ({ onFormSubmit: () => ({ create: () => state.triggers.push(name) }) }) })
    }
  });
  vm.runInContext(readFileSync(new URL("./Code.gs", import.meta.url), "utf8"), context);
  const submit = (answers, email = TESTER) => {
    const responses = Object.entries(answers).map(([title, value]) => ({
      getItem: () => ({ getTitle: () => title }),
      getResponse: () => !Array.isArray(value) ? value : value.map((fileName) => {
        const id = `id${Object.keys(uploads).length}`;
        let current = fileName;
        uploads[id] = { getName: () => current, setName: (next) => { current = next; }, moveTo: (folder) => folder.files.push(uploads[id]) };
        return id;
      })
    }));
    context.fileSubmission({ response: { getRespondentEmail: () => email, getItemResponses: () => responses } });
  };
  const files = (...path) => (path.reduce((folder, name) => folder?.folders.find((child) => child.getName() === name), root)?.files ?? []).map((file) => file.getName());
  return { root, state, context, submit, files };
}

test("setup fills the client list and starts filing once", () => {
  const { context, state } = start();
  context.setup(); context.setup();
  assert.deepEqual(state.choices, ["Maple Dental", "New client"]);
  assert.equal(state.triggers.length, 1);
});
test("setup explains a missing question", () => assert.throws(() => start({ titles: ["Client"] }).context.setup(), /missing: .*Contract/));
test("files each upload in its matching subfolder", () => {
  const { submit, files } = start();
  submit({ Client: "Maple Dental", Contract: ["a.pdf"], "Work notes": ["b.pdf"], Emails: ["c.pdf"], "Invoices to check": ["d.pdf", "e.pdf"] });
  assert.deepEqual(SUBFOLDERS.map((name) => files("Maple Dental", name)), [["a.pdf"], ["b.pdf"], ["c.pdf"], ["d.pdf", "e.pdf"]]);
});
test("creates a new client, files its uploads and adds it to the list", () => {
  const { submit, files, state, root } = start();
  submit({ Client: "New client", [NAME_QUESTION]: " Pine  Physio ", Contract: ["a.pdf"] });
  assert.deepEqual(files("Pine Physio", "Contract"), ["a.pdf"]);
  assert.equal(root.folders.find((folder) => folder.getName() === "Pine Physio").folders.length, 4);
  assert.deepEqual(state.choices, ["Maple Dental", "Pine Physio", "New client"]);
});
test("similar, missing or unsafe new names go to Needs sorting", () => {
  for (const name of ["Maple Dentist", "maple dental", "", "../Secret", "_Reports"]) {
    const { submit, files, root } = start();
    submit({ Client: "New client", [NAME_QUESTION]: name, Contract: ["a.pdf"] });
    assert.equal(files("_Needs sorting").length, 1, name);
    assert.equal(root.folders.length, 4, name);
  }
});
test("ignores people who are not approved", () => {
  const { submit, files } = start();
  submit({ Client: "Maple Dental", Contract: ["a.pdf"] }, "x@example.com");
  submit({ Client: "Maple Dental", Contract: ["a.pdf"] }, "");
  assert.deepEqual(files("Maple Dental", "Contract"), []);
});
test("never overwrites a file with the same name", () => {
  const { submit, files } = start();
  for (let count = 0; count < 3; count++) submit({ Client: "Maple Dental", Contract: ["a.pdf"] });
  assert.equal(new Set(files("Maple Dental", "Contract")).size, 3);
});
