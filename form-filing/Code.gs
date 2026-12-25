/** @OnlyCurrentDoc */
// Files form uploads into the right client folder. Attached to the "Send invoice documents" form.
// It can use this form and your Google Drive. It has no access to Gmail.

// ---- Settings: change these ----
const FOLDER_ID = "PASTE_YOUR_FOLDER_ID_HERE"; // The last part of your review folder's web address in Google Drive
const APPROVED_SENDERS = ["you@example.com", "teammate@example.com"];
// --------------------------------

// These must match the form's upload questions and the folder names.
const SUBFOLDERS = ["Contract", "Work notes", "Emails", "Invoices to check"];
const CLIENT_QUESTION = "Client";
const NEW_NAME_QUESTION = "New client name (only if you picked New client)";
const NEW_CLIENT = "New client";
const NEEDS_SORTING = "_Needs sorting";

// Run this once by hand. It fills the client list and turns on filing.
function setup() {
  const form = FormApp.getActiveForm();
  const root = DriveApp.getFolderById(FOLDER_ID);
  const titles = form.getItems().map((item) => item.getTitle());
  const missing = [CLIENT_QUESTION, NEW_NAME_QUESTION, ...SUBFOLDERS].filter((title) => !titles.includes(title));
  if (missing.length > 0) throw new Error(`The form is missing: ${missing.join(", ")}`);
  updateClientList(form, root);
  stop();
  ScriptApp.newTrigger("fileSubmission").forForm(form).onFormSubmit().create();
  console.log(`Ready. Form uploads will be filed into "${root.getName()}".`);
}

// Run this to turn filing off.
function stop() {
  ScriptApp.getProjectTriggers().forEach((trigger) => ScriptApp.deleteTrigger(trigger));
}

function updateClientList(form, root) {
  const clients = listFolders(root).map((folder) => folder.getName())
    .filter((name) => !name.startsWith("_") && name !== NEW_CLIENT);
  const question = form.getItems().find((item) => item.getTitle() === CLIENT_QUESTION);
  question.asListItem().setChoiceValues([...new Set(clients)].sort().concat(NEW_CLIENT));
}

// Runs each time someone submits the form.
// If it fails, Google emails the form owner and the uploads stay in the form's own folder.
function fileSubmission(event) {
  const sender = (event.response.getRespondentEmail() || "").toLowerCase();
  if (!APPROVED_SENDERS.includes(sender)) {
    console.log("Not filed: the sender is not on the approved list.");
    return;
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(60000); // Two people may submit at once.
  try {
    const answers = {};
    event.response.getItemResponses().forEach((answer) => { answers[answer.getItem().getTitle()] = answer.getResponse(); });
    const root = DriveApp.getFolderById(FOLDER_ID);
    const isNew = answers[CLIENT_QUESTION] === NEW_CLIENT;
    const name = (isNew ? answers[NEW_NAME_QUESTION] || "" : answers[CLIENT_QUESTION]).replace(/\s+/g, " ").trim();
    const client = isNew ? createClient(root, name) : findClient(root, name);

    for (const subfolder of SUBFOLDERS) {
      for (const fileId of answers[subfolder] || []) {
        const file = DriveApp.getFileById(fileId);
        if (client) moveFile(file, getSubfolder(client, subfolder), file.getName());
        else moveFile(file, getSubfolder(root, NEEDS_SORTING), `${name || "No client name"} - ${subfolder} - ${file.getName()}`);
      }
    }
    if (client && isNew) updateClientList(FormApp.getActiveForm(), root);
    console.log(client ? `Filed for ${client.getName()}.` : `Put in ${NEEDS_SORTING}: the client name was missing, unclear or too close to an existing one.`);
  } finally {
    lock.releaseLock();
  }
}

// Returns nothing if the name is unusable or could be an existing client, so a person can decide.
function createClient(root, name) {
  if (!/^[\p{L}\p{N}][\p{L}\p{N} &'(),.\-]{0,58}[\p{L}\p{N})]$/u.test(name)) return null;
  const isTaken = listFolders(root).map((folder) => folder.getName())
    .some((existing) => !existing.startsWith("_") && isSimilar(existing, name));
  if (isTaken) return null;
  const client = root.createFolder(name);
  SUBFOLDERS.forEach((subfolder) => client.createFolder(subfolder));
  return client;
}

function listFolders(parent) {
  const folders = [];
  const iterator = parent.getFolders();
  while (iterator.hasNext()) folders.push(iterator.next());
  return folders;
}

function findClient(root, name) {
  if (name.startsWith("_")) return null;
  const matches = listFolders(root).filter((folder) => folder.getName().trim().toLowerCase() === name.toLowerCase());
  return matches.length === 1 ? matches[0] : null; // Two folders with the same name is unclear, so do not guess.
}

function isSimilar(first, second) {
  const simplify = (name) => name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const [a, b] = [simplify(first), simplify(second)];
  // Longer names are allowed more different letters before they count as separate clients.
  const allowedEdits = Math.max(1, Math.floor(Math.max(a.length, b.length) / 3));
  return a.includes(b) || b.includes(a) || countEdits(a, b) <= allowedEdits;
}

// Counts how many letters must change to turn one name into the other.
function countEdits(a, b) {
  let previous = Array.from({ length: b.length + 1 }, (unused, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    previous = current;
  }
  return previous[b.length];
}

function getSubfolder(parent, name) {
  const existing = listFolders(parent).find((folder) => folder.getName().trim().toLowerCase() === name.toLowerCase());
  return existing || parent.createFolder(name);
}

function timestamp() {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd HHmmss");
}

// Never overwrites: a repeated name gets the date and time added.
function moveFile(file, folder, wantedName) {
  const safeName = wantedName.replace(/[\\/:*?"<>|]/g, "-");
  const dot = safeName.lastIndexOf(".");
  const [base, ending] = dot > 0 ? [safeName.slice(0, dot), safeName.slice(dot)] : [safeName, ""];
  let name = safeName;
  for (let copy = 1; folder.getFilesByName(name).hasNext(); copy++) {
    name = `${base} (${timestamp()}${copy > 1 ? ` ${copy}` : ""})${ending}`;
  }
  file.setName(name);
  file.moveTo(folder);
}
