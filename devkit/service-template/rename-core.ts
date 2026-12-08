// Core of the rename script of service-template: turns the template's files into those of a
// named service (TEC-006). Pure: it reads only the files and the Target identifier it is given.
// The executor (rename.ts) reads the template folder and writes the result.
//
// From the Target identifier `depreciation-service` it derives:
// - the artifact id, application name, image, Kubernetes names and database name:
//   `depreciation-service`, replacing every `service-template`;
// - the base package `com.northwindlending.depreciationservice` (COD-002: the organisation
//   domain and the service name, without hyphens), replacing `com.northwindlending.servicetemplate`
//   in the text and in the folders of the Java sources.
// The new package can sort differently, so the imports of each Java file are sorted again the way
// the formatter sorts them (static imports first, then the others, each in ASCII order), and the
// renamed service passes the formatter check of its build.
//
// Without the example (`withoutExample`), the service starts empty, as provisioning creates a
// Target: no Java class or test whose name holds `Example`, no migration of the example table, no
// Contract (provisioning writes the Target's own in src/main/contracts/) and no example channel in
// application.properties. What stays (the error mapping, the clock, the layer and OpenAPI match
// tests) still passes `./mvnw verify`. The example stays in the Devkit as the pattern to follow.

export type TemplateFile = { path: string; content: string; executable: boolean };

export const TEMPLATE_NAME = "service-template";
export const ORGANISATION_PACKAGE = "com.northwindlending";
const TEMPLATE_PACKAGE = `${ORGANISATION_PACKAGE}.servicetemplate`;

// Files of the template folder that belong to the rename script, not to the service.
export function isScriptFile(path: string): boolean {
  return /^rename(-core)?(\.test)?\.ts$/.test(path);
}

const TARGET_ID = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

// Java keywords and literals that cannot be a package segment.
const RESERVED = new Set(
  ("abstract assert boolean break byte case catch char class const continue default do double else enum " +
    "exports extends false final finally float for goto if implements import instanceof int interface long " +
    "module native new null package private protected public requires return short static strictfp super " +
    "switch synchronized this throw throws transient true try var void volatile while yield record sealed permits")
    .split(" "),
);

export function packageOf(targetId: string): string {
  return `${ORGANISATION_PACKAGE}.${targetId.replaceAll("-", "")}`;
}

// The problems that keep the identifier from naming a service; empty when it can.
export function checkTargetId(targetId: string): string[] {
  if (!TARGET_ID.test(targetId)) {
    return [`the Target identifier ${JSON.stringify(targetId)} is not lower-case kebab-case starting with a letter`];
  }
  const segment = targetId.replaceAll("-", "");
  if (RESERVED.has(segment)) return [`the Target identifier ${targetId} gives the package segment ${segment}, a Java keyword`];
  if (targetId === TEMPLATE_NAME) return [`the Target identifier may not be ${TEMPLATE_NAME}`];
  return [];
}

export type RenameOptions = { withoutExample?: boolean };

// Files of the template that belong to its example aggregate.
export function isExampleFile(path: string): boolean {
  const name = path.split("/").pop()!;
  if (path.endsWith(".java")) return name.includes("Example");
  if (path.startsWith("src/main/resources/db/migration/")) return name.toLowerCase().includes("example");
  return path.startsWith("src/main/contracts/");
}

// A file's content without the example's lines.
export function withoutExampleLines(path: string, content: string): string {
  if (path !== "src/main/resources/application.properties") return content;
  return content
    .split("\n")
    .filter((line) => !line.includes("example-events"))
    .join("\n");
}

export function renameTemplate(files: readonly TemplateFile[], targetId: string, options: RenameOptions = {}): TemplateFile[] {
  const problems = checkTargetId(targetId);
  if (problems.length > 0) throw new Error(problems.join("; "));
  const targetPackage = packageOf(targetId);
  const templateFolder = TEMPLATE_PACKAGE.replaceAll(".", "/");
  const targetFolder = targetPackage.replaceAll(".", "/");
  return files
    .filter((file) => !isScriptFile(file.path))
    .filter((file) => !options.withoutExample || !isExampleFile(file.path))
    .map((file) => ({
      path: file.path.replaceAll(`/${templateFolder}/`, `/${targetFolder}/`),
      content: sortJavaImports(
        file.path,
        (options.withoutExample ? withoutExampleLines(file.path, file.content) : file.content)
          .replaceAll(TEMPLATE_PACKAGE, targetPackage)
          .replaceAll(TEMPLATE_NAME, targetId),
      ),
      executable: file.executable,
    }))
    .sort((a, b) => a.path.localeCompare(b.path));
}

export function sortJavaImports(path: string, content: string): string {
  if (!path.endsWith(".java")) return content;
  const lines = content.split("\n");
  const first = lines.findIndex((l) => l.startsWith("import "));
  if (first === -1) return content;
  let last = first;
  for (let i = first; i < lines.length; i++) {
    if (lines[i]!.startsWith("import ")) last = i;
    else if (lines[i]!.trim() !== "") break;
  }
  const imports = lines.slice(first, last + 1).filter((l) => l.startsWith("import "));
  const name = (l: string) => l.replace(/^import (static )?/, "").replace(/;\s*$/, "");
  const byName = (a: string, b: string) => (name(a) < name(b) ? -1 : name(a) > name(b) ? 1 : 0);
  const statics = imports.filter((l) => l.startsWith("import static ")).sort(byName);
  const others = imports.filter((l) => !l.startsWith("import static ")).sort(byName);
  const block = statics.length > 0 && others.length > 0 ? [...statics, "", ...others] : [...statics, ...others];
  return [...lines.slice(0, first), ...block, ...lines.slice(last + 1)].join("\n");
}
