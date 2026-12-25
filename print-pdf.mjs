// Uses the Chrome already on this computer to turn a web page into a PDF.
import { execFile } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";

const chromePath = [process.env.ProgramFiles, process.env["ProgramFiles(x86)"], process.env.LOCALAPPDATA]
  .filter(Boolean).map((folder) => join(folder, "Google/Chrome/Application/chrome.exe")).find(existsSync);

export async function printPdf(htmlPath, pdfPath) {
  if (!chromePath) throw new Error("Chrome was not found");
  const profile = mkdtempSync(join(tmpdir(), "invoice-review-"));
  try {
    await promisify(execFile)(chromePath, [
      "--headless=new", "--disable-gpu", `--user-data-dir=${profile}`, "--no-pdf-header-footer",
      `--print-to-pdf=${pdfPath}`, pathToFileURL(htmlPath).href
    ], { timeout: 60000 });
  } finally {
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}
