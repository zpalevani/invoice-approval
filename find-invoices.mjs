// Finds each invoice waiting for review, plus the files it should be compared with.
import { readdirSync } from "node:fs";
import { extname, join } from "node:path";

const readableTypes = [".pdf", ".txt", ".md", ".png", ".jpg", ".jpeg"];
const ignoredFiles = ["desktop.ini", "thumbs.db", ".ds_store"];

function listFiles(customerPath, folderName) {
  // Folder names are matched loosely so "work notes" and "Work Notes" both work.
  const match = readdirSync(customerPath, { withFileTypes: true })
    .find((entry) => entry.isDirectory() && entry.name.trim().toLowerCase() === folderName.toLowerCase());
  if (!match) return [];
  return readdirSync(join(customerPath, match.name), { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && !ignoredFiles.includes(entry.name.toLowerCase()) && !entry.name.startsWith("~$"))
    .map((entry) => join(entry.parentPath, entry.name).slice(customerPath.length + 1).replaceAll("\\", "/"));
}

export function findInvoices(reviewFolder) {
  const customers = readdirSync(reviewFolder, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("_") && !entry.name.startsWith("."));
  return customers.flatMap((customer) => {
    const customerPath = join(reviewFolder, customer.name);
    const contracts = listFiles(customerPath, "Contract");
    const workNotes = listFiles(customerPath, "Work notes");
    const emails = listFiles(customerPath, "Emails");
    const supportFiles = [...contracts, ...workNotes, ...emails];

    const missing = [];
    if (contracts.length === 0) missing.push("No contract in the Contract folder");
    if (workNotes.length === 0) missing.push("No file in the Work notes folder");

    return listFiles(customerPath, "Invoices to check").map((invoiceFile) => {
      const unreadable = [invoiceFile, ...supportFiles].filter((file) => !readableTypes.includes(extname(file).toLowerCase()));
      return {
        customer: customer.name, customerPath, invoiceFile, supportFiles,
        problems: [...missing, ...unreadable.map((file) => `Save as PDF first: ${file}`)]
      };
    });
  });
}

// Counts uploads the filing script could not match to a client.
export const countUnsorted = (reviewFolder) => listFiles(reviewFolder, "_Needs sorting").length;
