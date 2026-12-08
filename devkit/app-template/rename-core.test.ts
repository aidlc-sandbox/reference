import { test } from "node:test";
import assert from "node:assert/strict";
import { type TemplateFile, checkTargetId, isExampleFile, prefixOf, renameTemplate, titleOf } from "./rename-core.ts";

const file = (path: string, content: string): TemplateFile => ({ path, content });

const TEMPLATE = [
  file("package.json", '{ "name": "app-template" }'),
  file("angular.json", '"app-template": { "prefix": "app", "outputPath": "dist/app-template" }'),
  file("eslint.config.js", "const PREFIX = 'app';"),
  file("src/index.html", "<title>App template</title><app-root></app-root>"),
  file("src/app/app.component.ts", "selector: 'app-root', template: '<router-outlet />'"),
  file("src/app/app.config.ts", "title: $localize`:@@app.title:App template`"),
  file("src/app/features/x/x.page.html", '<app-example-card [x]="y"></app-example-card>'),
  file("src/app/design-system/button/button.component.ts", "selector: 'ds-button'"),
  file("design-system/ds-kit.js", "var app = 'app-shell';"),
  file("rename.ts", "script"),
  file("rename-core.ts", "script"),
  file("rename-core.test.ts", "script"),
];

test("the prefix is the identifier's first segment and the title its words", () => {
  assert.equal(prefixOf("depreciation-app"), "depreciation");
  assert.equal(titleOf("depreciation-app"), "Depreciation app");
});

test("project, title and prefix become those of the Target; the script stays behind", () => {
  const renamed = renameTemplate(TEMPLATE, "depreciation-app");
  assert.deepEqual(
    renamed.map((f) => [f.path, f.content]),
    [
      ["angular.json", '"depreciation-app": { "prefix": "depreciation", "outputPath": "dist/depreciation-app" }'],
      ["design-system/ds-kit.js", "var app = 'app-shell';"],
      ["eslint.config.js", "const PREFIX = 'depreciation';"],
      ["package.json", '{ "name": "depreciation-app" }'],
      ["src/app/app.component.ts", "selector: 'depreciation-root', template: '<router-outlet />'"],
      ["src/app/app.config.ts", "title: $localize`:@@app.title:Depreciation app`"],
      ["src/app/design-system/button/button.component.ts", "selector: 'ds-button'"],
      ["src/app/features/x/x.page.html", '<depreciation-example-card [x]="y"></depreciation-example-card>'],
      ["src/index.html", "<title>Depreciation app</title><depreciation-root></depreciation-root>"],
    ],
  );
});

test("an identifier whose first segment is app keeps the prefix", () => {
  const renamed = renameTemplate(TEMPLATE, "app-ledger");
  assert.equal(renamed.find((f) => f.path === "src/index.html")?.content, "<title>App ledger</title><app-root></app-root>");
});

test("an identifier that cannot name an application is refused", () => {
  assert.deepEqual(checkTargetId("depreciation-app"), []);
  for (const id of ["Depreciation", "9lives", "depreciation_app", "-a", "a--b", ""]) {
    assert.equal(checkTargetId(id).length, 1, id);
  }
  assert.match(checkTargetId("app-template")[0]!, /may not be app-template/);
  assert.match(checkTargetId("ds-tools")[0]!, /reserved for the design system/);
  assert.throws(() => renameTemplate(TEMPLATE, "Bad"), /not lower-case kebab-case/);
});

test("without the example, its feature, its route and its Contract copy stay behind", () => {
  const template: TemplateFile[] = [
    { path: "package.json", content: '{ "name": "app-template" }' },
    { path: "src/app/app.routes.ts", content: "export const routes: Routes = [{ path: 'examples' }];\n" },
    { path: "src/app/core/problem.ts", content: "export class ProblemError {}" },
    { path: "src/app/features/example/example.routes.ts", content: "x" },
    { path: "src/app/features/example/pages/example-new.page.ts", content: "selector: 'app-example-new'" },
    { path: "contracts/service-template/openapi.yaml", content: "openapi: 3.1.0" },
    { path: "rename.ts", content: "script" },
  ];
  const renamed = renameTemplate(template, "depreciation-app", { withoutExample: true });
  assert.deepEqual(
    renamed.map((f) => [f.path, f.content]),
    [
      ["package.json", '{ "name": "depreciation-app" }'],
      ["src/app/app.routes.ts", "import type { Routes } from '@angular/router';\n\nexport const routes: Routes = [];\n"],
      ["src/app/core/problem.ts", "export class ProblemError {}"],
    ],
  );
  // With the example, only the script stays behind.
  assert.equal(renameTemplate(template, "depreciation-app").length, template.length - 1);
  assert.equal(isExampleFile("src/app/features/examples-list/x.ts"), false);
});
