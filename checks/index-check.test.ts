import { test } from "node:test";
import assert from "node:assert/strict";
import { CATALOG_INDEX, DEVKIT_INDEX, STANDARDS_INDEX, checkIndexes, type Snapshot } from "./index-check.ts";

const CATALOG = `entries:
  - id: asset-register
    name: Asset Register
    purpose: Holds the fixed asset master.
    status: production
    capabilities: catalog/asset-register/capabilities.md
    integration: catalog/asset-register/integration.md
`;
const STANDARDS = `entries:
  - area: coding
    group: backend
    file: standards/coding.md
    prefix: COD
  - area: coding
    group: frontend
    file: standards/frontend/coding.md
    prefix: FCO
`;
const DEVKIT = `entries:
  - id: service-template
    kind: scaffolder
    path: devkit/service-template/
`;

function snapshot(change: { paths?: (p: string[]) => string[]; texts?: Record<string, string | undefined> } = {}): Snapshot {
  const paths = [
    CATALOG_INDEX,
    "catalog/asset-register/capabilities.md",
    "catalog/asset-register/integration.md",
    STANDARDS_INDEX,
    "standards/coding.md",
    "standards/frontend/coding.md",
    DEVKIT_INDEX,
    "devkit/service-template/pom.xml",
    "devkit/service-template/rename.sh",
  ];
  const texts: Record<string, string | undefined> = {
    [CATALOG_INDEX]: CATALOG,
    [STANDARDS_INDEX]: STANDARDS,
    [DEVKIT_INDEX]: DEVKIT,
    "standards/coding.md": "# Coding\n\n### COD-001 Formatting\n\nCites TEC-003.\n",
    "standards/frontend/coding.md": "# Frontend coding\n\n### FCO-001 Framework version\n",
    ...change.texts,
  };
  const defined = Object.fromEntries(Object.entries(texts).filter((e): e is [string, string] => e[1] !== undefined));
  return { paths: (change.paths ?? ((p) => p))(paths), texts: defined };
}

const messages = (s: Snapshot) => checkIndexes(s).map((f) => `${f.path}: ${f.message}`);

test("indexes that agree with the folders pass", () => {
  assert.deepEqual(messages(snapshot()), []);
});

test("an empty Devkit index passes when devkit/ holds nothing else", () => {
  const s = snapshot({ paths: (p) => p.filter((x) => !x.startsWith("devkit/service-template/")), texts: { [DEVKIT_INDEX]: "entries: []\n" } });
  assert.deepEqual(messages(s), []);
});

test("a Catalog row that points at a missing file fails", () => {
  const s = snapshot({ paths: (p) => p.filter((x) => x !== "catalog/asset-register/integration.md") });
  assert.deepEqual(messages(s), [
    "catalog/index.yaml: entry asset-register: integration catalog/asset-register/integration.md does not exist",
  ]);
});

test("a Catalog folder with no row fails", () => {
  const s = snapshot({ paths: (p) => [...p, "catalog/ledger-postings/capabilities.md"] });
  assert.deepEqual(messages(s), ["catalog/ledger-postings: has no row in catalog/index.yaml"]);
});

test("a Standards file with no row fails, and so does a row pointing at a missing file", () => {
  const s = snapshot({
    paths: (p) => [...p.filter((x) => x !== "standards/frontend/coding.md"), "standards/security.md"],
    texts: { "standards/frontend/coding.md": undefined, "standards/security.md": "### SEC-001 OIDC\n" },
  });
  assert.deepEqual(messages(s), [
    "standards/index.yaml: file standards/frontend/coding.md does not exist",
    "standards/security.md: has no row in standards/index.yaml",
  ]);
});

test("a Standards file whose rules do not carry its row's prefix fails", () => {
  const s = snapshot({ texts: { "standards/coding.md": "### COD-001 Formatting\n### CDE-002 Naming\n" } });
  assert.deepEqual(messages(s), ["standards/coding.md: defines rules with prefix CDE, but its row says COD"]);
  const none = snapshot({ texts: { "standards/coding.md": "# Coding\n\nNo rules yet.\n" } });
  assert.deepEqual(messages(none), ["standards/coding.md: defines no rule COD-nnn"]);
});

test("a Devkit folder with no row, or a row with a missing path, fails", () => {
  const s = snapshot({ paths: (p) => [...p, "devkit/app-template/package.json"] });
  assert.deepEqual(messages(s), ["devkit/app-template: has no row in devkit/index.yaml"]);
  const missing = snapshot({ paths: (p) => p.filter((x) => !x.startsWith("devkit/service-template/")) });
  assert.deepEqual(messages(missing), ["devkit/index.yaml: entry service-template: path devkit/service-template does not exist"]);
});

test("rows with missing, unknown or malformed fields are reported", () => {
  const s = snapshot({
    texts: {
      [CATALOG_INDEX]: CATALOG.replace("    status: production\n", "    owner: Finance\n"),
      [STANDARDS_INDEX]: STANDARDS.replace("group: frontend", "group: web"),
    },
  });
  assert.deepEqual(messages(s), [
    "catalog/index.yaml: row 1: unknown field owner; missing status",
    "catalog/asset-register: has no row in catalog/index.yaml",
    "standards/index.yaml: row 2: group \"web\" does not match /^(backend|frontend)$/",
    "standards/frontend/coding.md: has no row in standards/index.yaml",
  ]);
});

test("duplicate identifiers, prefixes and group-area pairs are reported", () => {
  const s = snapshot({ texts: { [STANDARDS_INDEX]: STANDARDS.replace("prefix: FCO", "prefix: COD").replace("group: frontend", "group: backend") } });
  assert.deepEqual(messages(s), [
    "standards/index.yaml: group and area backend.coding appears in more than one row",
    "standards/index.yaml: prefix COD appears in more than one row",
    "standards/frontend/coding.md: defines rules with prefix FCO, but its row says COD",
  ]);
});

test("a missing or malformed index file is reported", () => {
  assert.deepEqual(messages(snapshot({ texts: { [DEVKIT_INDEX]: undefined } })).slice(0, 1), ["devkit/index.yaml: does not exist"]);
  assert.deepEqual(messages(snapshot({ texts: { [DEVKIT_INDEX]: "- id: x\n" } })).slice(0, 1), [
    "devkit/index.yaml: must hold one key, `entries`, with a list of rows",
  ]);
});

