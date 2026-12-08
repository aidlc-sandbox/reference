// Core of the rename script of app-template: turns the template's files into those of a named
// application (FCO-002: the project, the prefix and the application title). Pure: it reads only
// the files and the Target identifier it is given. The executor (rename.ts) reads the template
// folder and writes the result.
//
// From the Target identifier `depreciation-app` it derives:
// - the project, package and output names: `depreciation-app`, replacing every `app-template`;
// - the application title `Depreciation app`, replacing `App template`;
// - the component prefix `depreciation`, the identifier's first segment (FCO-009), replacing the
//   prefix `app` in angular.json, in the lint configuration and in the selectors of src/. The
//   prefix `ds` is the design system's, so an identifier may not start with it.

export type TemplateFile = { path: string; content: string };

export const TEMPLATE_NAME = "app-template";
export const TEMPLATE_TITLE = "App template";
export const TEMPLATE_PREFIX = "app";
const RESERVED_PREFIX = "ds";

// Files of the template folder that belong to the rename script, not to the application.
export function isScriptFile(path: string): boolean {
  return /^rename(-core)?(\.test)?\.ts$/.test(path);
}

const TARGET_ID = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

export function prefixOf(targetId: string): string {
  return targetId.split("-")[0]!;
}

export function titleOf(targetId: string): string {
  const words = targetId.replaceAll("-", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

// The problems that keep the identifier from naming an application; empty when it can.
export function checkTargetId(targetId: string): string[] {
  if (!TARGET_ID.test(targetId)) {
    return [`the Target identifier ${JSON.stringify(targetId)} is not lower-case kebab-case starting with a letter`];
  }
  if (targetId === TEMPLATE_NAME) return [`the Target identifier may not be ${TEMPLATE_NAME}`];
  if (prefixOf(targetId) === RESERVED_PREFIX) {
    return [`the Target identifier ${targetId} gives the component prefix ${RESERVED_PREFIX}, reserved for the design system`];
  }
  return [];
}

export function renameTemplate(files: readonly TemplateFile[], targetId: string): TemplateFile[] {
  const problems = checkTargetId(targetId);
  if (problems.length > 0) throw new Error(problems.join("; "));
  const prefix = prefixOf(targetId);
  const title = titleOf(targetId);
  return files
    .filter((file) => !isScriptFile(file.path))
    .map((file) => ({
      path: file.path,
      content: renamePrefix(
        file.path,
        file.content.replaceAll(TEMPLATE_NAME, targetId).replaceAll(TEMPLATE_TITLE, title),
        prefix,
      ),
    }))
    .sort((a, b) => a.path.localeCompare(b.path));
}

// Replaces the component prefix where it is configured and where selectors use it.
export function renamePrefix(path: string, content: string, prefix: string): string {
  if (prefix === TEMPLATE_PREFIX) return content;
  if (path === "angular.json") return content.replaceAll(`"prefix": "${TEMPLATE_PREFIX}"`, `"prefix": "${prefix}"`);
  if (path === "eslint.config.js") return content.replace(`const PREFIX = '${TEMPLATE_PREFIX}';`, `const PREFIX = '${prefix}';`);
  if (/^src\/.+\.(ts|html)$/.test(path)) {
    return content.replace(new RegExp(`(['"\`]|</?)${TEMPLATE_PREFIX}-(?=[a-z])`, "g"), `$1${prefix}-`);
  }
  return content;
}
