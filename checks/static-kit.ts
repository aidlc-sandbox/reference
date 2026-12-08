// Executor of the static kit check: renders every declared state of a mock with the Devkit's
// static kit in headless Chrome, checks each state's DOM with the core, and writes one PNG per
// state at 1280 pixels. Exits non-zero on any finding.
// Usage: node checks/static-kit.ts [mock] [screens folder]
// The mock defaults to the kit's example; Chrome is $CHROME, or found on the PATH.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { type Finding, declaredStates, mockFindings, renderedFindings, withKit } from "./static-kit-check.ts";

const KIT = resolve("devkit/app-template/design-system");
const mockPath = resolve(process.argv[2] ?? join(KIT, "example-mock.html"));
const screens = resolve(process.argv[3] ?? mkdtempSync(join(tmpdir(), "screens-")));
const WIDTH = 1280;
const HEIGHT = 1000;

function chrome(): string {
  if (process.env["CHROME"]) return process.env["CHROME"];
  const candidates = ["google-chrome", "google-chrome-stable", "chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"];
  for (const candidate of candidates) {
    try {
      execFileSync(candidate, ["--version"], { stdio: "ignore" });
      return candidate;
    } catch {
      // try the next one
    }
  }
  throw new Error("no Chrome found: set CHROME");
}

function report(findings: Finding[]): void {
  for (const f of findings) {
    const where = f.state === null ? basename(mockPath) : `${basename(mockPath)}#${f.state}`;
    console.log(process.env["GITHUB_ACTIONS"] ? `::error::${where}: ${f.message}` : `${where}: ${f.message}`);
  }
}

const mock = readFileSync(mockPath, "utf8");
const findings = mockFindings(mock);
if (findings.length === 0) {
  const browser = chrome();
  const page = join(mkdtempSync(join(tmpdir(), "mock-")), basename(mockPath));
  writeFileSync(page, withKit(mock, pathToFileURL(join(KIT, "ds-kit.css")).href, pathToFileURL(join(KIT, "ds-kit.js")).href));
  mkdirSync(screens, { recursive: true });
  const common = ["--headless", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files", `--window-size=${WIDTH},${HEIGHT}`];
  // On a CI runner, Chrome's sandbox may lack the user namespaces it needs; the pages are our own.
  if (process.env["CI"]) common.push("--no-sandbox");
  for (const state of declaredStates(mock)) {
    const url = `${pathToFileURL(page).href}?render#${encodeURIComponent(state)}`;
    const dom = execFileSync(browser, [...common, "--dump-dom", url], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    const found = renderedFindings(dom, state);
    const png = join(screens, `${basename(mockPath, ".html")}--${state}.png`);
    execFileSync(browser, [...common, `--screenshot=${png}`, url], { stdio: "ignore" });
    if (!existsSync(png) || statSync(png).size < 10_000) found.push({ state, message: `no screenshot was written to ${png}` });
    findings.push(...found);
    if (found.length === 0) console.log(`ok   ${basename(mockPath)}#${state} → ${png}`);
  }
}
report(findings);
console.log(findings.length === 0 ? "ok   the static kit draws every state" : `FAIL ${findings.length} finding(s)`);
process.exitCode = findings.length === 0 ? 0 : 1;
