// Executor of the index check: builds the snapshot from the files git knows about (tracked,
// or new and not ignored), runs the core and reports the findings. Exits non-zero when there
// is any. Usage: node checks/run.ts
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { CATALOG_INDEX, DEVKIT_INDEX, STANDARDS_INDEX, checkIndexes } from "./index-check.ts";

const listed = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { encoding: "utf8" });
const paths = [...new Set(listed.split("\0").filter((p) => p !== ""))].sort();
const read = paths.filter((p) => [CATALOG_INDEX, STANDARDS_INDEX, DEVKIT_INDEX].includes(p) || /^standards\/.+\.md$/.test(p));
const texts = Object.fromEntries(read.map((p) => [p, readFileSync(p, "utf8")]));

const findings = checkIndexes({ paths, texts });
for (const f of findings) {
  console.log(process.env["GITHUB_ACTIONS"] ? `::error file=${f.path}::${f.message}` : `${f.path}: ${f.message}`);
}
console.log(findings.length === 0 ? "ok   index files and folders agree" : `FAIL ${findings.length} finding(s)`);
process.exitCode = findings.length === 0 ? 0 : 1;
