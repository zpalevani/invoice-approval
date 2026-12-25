import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

export function loadSettings() {
  let settings;
  try {
    settings = JSON.parse(readFileSync("config.json", "utf8"));
  } catch {
    throw new Error("config.json could not be read. Use forward slashes in folder paths, like G:/My Drive/Invoice Review");
  }
  settings.reviewFolder = resolve(settings.reviewFolder);
  if (!existsSync(settings.reviewFolder)) throw new Error(`Folder not found: ${settings.reviewFolder}`);
  return settings;
}
