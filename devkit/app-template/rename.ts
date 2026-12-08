// Executor of the rename script of app-template: copies the template into a new folder as the
// application named by a Target identifier. Installed packages, build and test output and the
// script's own files are left out. With --without-example, the example feature and its Contract
// copy are left out too (rename-core.ts).
// Usage: node devkit/app-template/rename.ts [--without-example] <target-id> <destination>
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { type TemplateFile, checkTargetId, renameTemplate } from "./rename-core.ts";

const args = process.argv.slice(2);
const withoutExample = args[0] === "--without-example";
const [targetId, destination, extra] = withoutExample ? args.slice(1) : args;
if (targetId === undefined || destination === undefined || extra !== undefined) {
  console.error("usage: node devkit/app-template/rename.ts [--without-example] <target-id> <destination>");
  process.exit(2);
}
const problems = checkTargetId(targetId);
if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(2);
}
if (existsSync(destination) && readdirSync(destination).length > 0) {
  console.error(`${destination} exists and is not empty`);
  process.exit(2);
}

const template = dirname(fileURLToPath(import.meta.url));
const SKIPPED = new Set(["node_modules", "dist", "coverage", "out-tsc", ".angular", ".idea", ".vscode"]);

function walk(folder: string): TemplateFile[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return SKIPPED.has(entry.name) ? [] : walk(path);
    return [{ path: relative(template, path).split("\\").join("/"), content: readFileSync(path, "utf8") }];
  });
}

const files = renameTemplate(walk(template), targetId, { withoutExample });
for (const file of files) {
  const path = join(destination, file.path);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, file.content);
}
console.log(`ok   ${files.length} files of ${targetId}${withoutExample ? ", without the example," : ""} written to ${destination}`);
