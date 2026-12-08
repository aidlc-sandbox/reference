// Core of the static kit check: the Devkit's static kit draws a mock written only with ds- tags,
// state by state, in headless Chrome. Pure: it reads only the mock's text and the DOM Chrome
// dumped after the kit ran. The executor (static-kit.ts) runs Chrome.
//
// A mock (design proposal, "How a mock is written") has no script and no style attribute, and
// declares its states in <meta name="mock-states">. The kit's stylesheet and script are added
// by the renderer, never by the mock. After the kit ran, <html> carries data-ds-kit="ready",
// the state shown in data-ds-kit-state, and in data-ds-kit-problems what the kit could not draw.

export type Finding = { state: string | null; message: string };

const META_STATES = /<meta\s+name=["']mock-states["']\s+content=["']([^"']*)["']\s*\/?>/i;

/** The states a mock declares, in order. */
export function declaredStates(mock: string): string[] {
  const match = META_STATES.exec(mock);
  return match ? match[1]!.split(/\s+/).filter((s) => s !== "") : [];
}

/** What makes a mock unfit to render, before Chrome runs. */
export function mockFindings(mock: string): Finding[] {
  const findings: Finding[] = [];
  if (/<script\b/i.test(mock)) findings.push({ state: null, message: "the mock has a script" });
  if (/<[a-z][^>]*\sstyle\s*=/i.test(mock)) findings.push({ state: null, message: "the mock has a style attribute" });
  if (/<style\b/i.test(mock)) findings.push({ state: null, message: "the mock has a style element" });
  if (declaredStates(mock).length === 0) findings.push({ state: null, message: 'the mock declares no state in <meta name="mock-states">' });
  return findings;
}

/** The mock with the kit's stylesheet and script added, as the renderer adds them. */
export function withKit(mock: string, stylesheet: string, script: string): string {
  if (!/<\/head>/i.test(mock) || !/<\/body>/i.test(mock)) throw new Error("the mock has no </head> or no </body>");
  return mock
    .replace(/<\/head>/i, `<link rel="stylesheet" href="${stylesheet}">\n</head>`)
    .replace(/<\/body>/i, `<script src="${script}"></script>\n</body>`);
}

/** What the DOM that Chrome dumped for one state says about the kit's drawing. */
export function renderedFindings(dom: string, state: string): Finding[] {
  const html = /<html\b[^>]*>/i.exec(dom)?.[0] ?? "";
  const attribute = (name: string) => new RegExp(`\\s${name}="([^"]*)"`).exec(html)?.[1];
  if (attribute("data-ds-kit") !== "ready") return [{ state, message: "the static kit did not run" }];
  const findings: Finding[] = [];
  const shown = attribute("data-ds-kit-state");
  if (shown !== state) findings.push({ state, message: `the kit showed the state ${shown ?? "none"}` });
  const problems = attribute("data-ds-kit-problems");
  if (problems) for (const problem of problems.split("; ")) findings.push({ state, message: problem });
  return findings;
}
