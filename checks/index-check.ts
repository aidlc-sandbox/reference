// Core of the index check: every row of the three index files points at files that exist, and
// every folder (or Standards file) has its row. Pure: it reads only the snapshot it is given.
// The executor (run.ts) builds the snapshot from the tracked files of the working tree.

import { parse } from "yaml";

export type Snapshot = {
  // Every tracked path, relative to the repository root, with `/` separators.
  paths: readonly string[];
  // The text of the three index files and of every Markdown file under standards/.
  texts: Readonly<Record<string, string>>;
};

export type Finding = { path: string; message: string };

export const CATALOG_INDEX = "catalog/index.yaml";
export const STANDARDS_INDEX = "standards/index.yaml";
export const DEVKIT_INDEX = "devkit/index.yaml";

type Field = { name: string; pattern?: RegExp };

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const CATALOG_FIELDS: Field[] = [
  { name: "id", pattern: ID },
  { name: "name" },
  { name: "purpose" },
  { name: "status", pattern: ID },
  { name: "capabilities" },
  { name: "integration" },
];
const STANDARDS_FIELDS: Field[] = [
  { name: "area", pattern: ID },
  { name: "group", pattern: /^(backend|frontend)$/ },
  { name: "file" },
  { name: "prefix", pattern: /^[A-Z]{3}$/ },
];
const DEVKIT_FIELDS: Field[] = [{ name: "id", pattern: ID }, { name: "kind", pattern: ID }, { name: "path" }];

export function checkIndexes(snapshot: Snapshot): Finding[] {
  return [...checkCatalog(snapshot), ...checkStandards(snapshot), ...checkDevkit(snapshot)];
}

function checkCatalog(snapshot: Snapshot): Finding[] {
  const { rows, findings } = readRows(snapshot, CATALOG_INDEX, CATALOG_FIELDS);
  findings.push(...duplicates(CATALOG_INDEX, rows, (r) => r["id"]!, "id"));
  for (const row of rows) {
    for (const key of ["capabilities", "integration"]) {
      const path = row[key]!;
      if (!isFile(snapshot, path)) findings.push(at(CATALOG_INDEX, `entry ${row["id"]}: ${key} ${path} does not exist`));
      else if (!path.startsWith("catalog/")) findings.push(at(CATALOG_INDEX, `entry ${row["id"]}: ${key} ${path} is outside catalog/`));
    }
  }
  for (const folder of subfolders(snapshot, "catalog")) {
    const covered = rows.some((r) => [r["capabilities"], r["integration"]].some((p) => p!.startsWith(`${folder}/`)));
    if (!covered) findings.push(at(folder, `has no row in ${CATALOG_INDEX}`));
  }
  return findings;
}

function checkStandards(snapshot: Snapshot): Finding[] {
  const { rows, findings } = readRows(snapshot, STANDARDS_INDEX, STANDARDS_FIELDS);
  findings.push(...duplicates(STANDARDS_INDEX, rows, (r) => r["file"]!, "file"));
  findings.push(...duplicates(STANDARDS_INDEX, rows, (r) => `${r["group"]}.${r["area"]}`, "group and area"));
  findings.push(...duplicates(STANDARDS_INDEX, rows, (r) => r["prefix"]!, "prefix"));
  for (const row of rows) {
    const file = row["file"]!;
    const text = snapshot.texts[file];
    if (!isFile(snapshot, file) || text === undefined) {
      findings.push(at(STANDARDS_INDEX, `file ${file} does not exist`));
      continue;
    }
    if (!/^standards\/.+\.md$/.test(file)) findings.push(at(STANDARDS_INDEX, `file ${file} is not a Markdown file under standards/`));
    const ids = [...text.matchAll(/^#{2,4} ([A-Z]{3})-\d{3}\b/gm)].map((m) => m[1]!);
    if (ids.length === 0) findings.push(at(file, `defines no rule ${row["prefix"]}-nnn`));
    for (const other of new Set(ids.filter((p) => p !== row["prefix"]))) {
      findings.push(at(file, `defines rules with prefix ${other}, but its row says ${row["prefix"]}`));
    }
  }
  const indexed = new Set(rows.map((r) => r["file"]));
  for (const path of snapshot.paths) {
    if (/^standards\/.+\.md$/.test(path) && !indexed.has(path)) findings.push(at(path, `has no row in ${STANDARDS_INDEX}`));
  }
  return findings;
}

function checkDevkit(snapshot: Snapshot): Finding[] {
  const { rows, findings } = readRows(snapshot, DEVKIT_INDEX, DEVKIT_FIELDS);
  findings.push(...duplicates(DEVKIT_INDEX, rows, (r) => r["id"]!, "id"));
  for (const row of rows) {
    const path = row["path"]!.replace(/\/$/, "");
    if (!path.startsWith("devkit/")) findings.push(at(DEVKIT_INDEX, `entry ${row["id"]}: path ${path} is outside devkit/`));
    else if (!isFile(snapshot, path) && !isFolder(snapshot, path)) {
      findings.push(at(DEVKIT_INDEX, `entry ${row["id"]}: path ${path} does not exist`));
    }
  }
  for (const folder of subfolders(snapshot, "devkit")) {
    const covered = rows.some((r) => {
      const path = r["path"]!.replace(/\/$/, "");
      return path === folder || path.startsWith(`${folder}/`);
    });
    if (!covered) findings.push(at(folder, `has no row in ${DEVKIT_INDEX}`));
  }
  return findings;
}

// Reads an index file into rows of string fields. A row with a missing, unknown or malformed
// field is reported and left out, so later findings never run on half a row.
function readRows(snapshot: Snapshot, index: string, fields: Field[]): { rows: Record<string, string>[]; findings: Finding[] } {
  const findings: Finding[] = [];
  const text = snapshot.texts[index];
  if (text === undefined) return { rows: [], findings: [at(index, "does not exist")] };
  let document: unknown;
  try {
    document = parse(text);
  } catch (error) {
    return { rows: [], findings: [at(index, `is not valid YAML: ${(error as Error).message.split("\n")[0]}`)] };
  }
  if (!isRecord(document) || !Array.isArray(document["entries"]) || Object.keys(document).length !== 1) {
    return { rows: [], findings: [at(index, "must hold one key, `entries`, with a list of rows")] };
  }
  const rows: Record<string, string>[] = [];
  document["entries"].forEach((entry: unknown, i: number) => {
    const where = `row ${i + 1}`;
    if (!isRecord(entry)) {
      findings.push(at(index, `${where} is not a mapping`));
      return;
    }
    const problems: string[] = [];
    for (const key of Object.keys(entry)) {
      if (!fields.some((f) => f.name === key)) problems.push(`unknown field ${key}`);
    }
    for (const field of fields) {
      const value = entry[field.name];
      if (typeof value !== "string" || value.trim() === "") problems.push(`missing ${field.name}`);
      else if (field.pattern && !field.pattern.test(value)) problems.push(`${field.name} "${value}" does not match ${field.pattern}`);
    }
    if (problems.length > 0) findings.push(at(index, `${where}: ${problems.join("; ")}`));
    else rows.push(entry as Record<string, string>);
  });
  return { rows, findings };
}

function duplicates(index: string, rows: Record<string, string>[], key: (r: Record<string, string>) => string, what: string): Finding[] {
  const seen = new Set<string>();
  const findings: Finding[] = [];
  for (const row of rows) {
    const k = key(row);
    if (seen.has(k)) findings.push(at(index, `${what} ${k} appears in more than one row`));
    seen.add(k);
  }
  return findings;
}

// The folders directly under `top`, as `top/name`, that hold at least one tracked file.
function subfolders(snapshot: Snapshot, top: string): string[] {
  const folders = new Set<string>();
  for (const path of snapshot.paths) {
    const parts = path.split("/");
    if (parts[0] === top && parts.length > 2) folders.add(`${top}/${parts[1]}`);
  }
  return [...folders].sort();
}

function isFile(snapshot: Snapshot, path: string): boolean {
  return snapshot.paths.includes(path);
}

function isFolder(snapshot: Snapshot, path: string): boolean {
  return snapshot.paths.some((p) => p.startsWith(`${path}/`));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function at(path: string, message: string): Finding {
  return { path, message };
}
