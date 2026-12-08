import { test } from "node:test";
import assert from "node:assert/strict";
import { declaredStates, mockFindings, renderedFindings, withKit } from "./static-kit-check.ts";

const MOCK = `<!doctype html><html><head><meta name="mock-states" content="ready  posted"></head>
<body><ds-page-layout pageTitle="Batch"><div slot="content"><p data-when="posted">Posted</p></div></ds-page-layout></body></html>`;

test("the states are those of the meta tag, in order", () => {
  assert.deepEqual(declaredStates(MOCK), ["ready", "posted"]);
  assert.deepEqual(declaredStates("<html></html>"), []);
});

test("a mock with a script, a style or no states is refused before rendering", () => {
  assert.deepEqual(mockFindings(MOCK), []);
  const bad = '<html><head><style>p{}</style></head><body><p style="color: red">x</p><script>1</script></body></html>';
  assert.deepEqual(
    mockFindings(bad).map((f) => f.message),
    [
      "the mock has a script",
      "the mock has a style attribute",
      "the mock has a style element",
      'the mock declares no state in <meta name="mock-states">',
    ],
  );
});

test("the kit is added before the end of head and of body", () => {
  const page = withKit(MOCK, "file:///kit/ds-kit.css", "file:///kit/ds-kit.js");
  assert.match(page, /<link rel="stylesheet" href="file:\/\/\/kit\/ds-kit.css">\n<\/head>/);
  assert.match(page, /<script src="file:\/\/\/kit\/ds-kit.js"><\/script>\n<\/body>/);
  assert.throws(() => withKit("<p>x</p>", "a", "b"), /no <\/head>/);
});

test("the dumped DOM says whether the kit drew the state", () => {
  const ready = '<html lang="en" class="ds-kit-render" data-ds-kit-state="posted" data-ds-kit="ready"><head>';
  assert.deepEqual(renderedFindings(ready, "posted"), []);
  assert.deepEqual(renderedFindings("<html><head>", "posted"), [{ state: "posted", message: "the static kit did not run" }]);
  assert.deepEqual(
    renderedFindings(ready.replace('data-ds-kit-state="posted"', 'data-ds-kit-state="ready"'), "posted").map((f) => f.message),
    ["the kit showed the state ready"],
  );
  const problems = '<html data-ds-kit-state="ready" data-ds-kit-problems="unknown tag ds-card; state x is declared but unused" data-ds-kit="ready">';
  assert.deepEqual(
    renderedFindings(problems, "ready").map((f) => f.message),
    ["unknown tag ds-card", "state x is declared but unused"],
  );
});
