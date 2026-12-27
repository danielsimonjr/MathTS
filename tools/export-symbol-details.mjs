/** Public class members and object types from the same declarations as function usage. */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript-parser';
import { declarationPath } from './function-pages/usage.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const printer = ts.createPrinter({ removeComments: true });

/**
 * Read a declaration once per build. Keep just the display strings, so even a
 * re-exported class does not keep the entire TypeScript syntax tree alive.
 */
function declarations(file) {
  const source = ts.createSourceFile(
    file,
    readFileSync(file, 'utf8'),
    ts.ScriptTarget.ESNext,
    true
  );
  const display = (node) =>
    printer
      .printNode(ts.EmitHint.Unspecified, node, source)
      .replace(/import\([^)]*\)\./g, '')
      .replace(/\s+/g, ' ')
      .replace(/;$/, '')
      .trim();
  const symbols = new Map();
  for (const node of source.statements) {
    if (ts.isClassDeclaration(node) && node.name) {
      const members = [];
      for (const member of node.members) {
        if (!member.name || !ts.isIdentifier(member.name)) continue;
        if (
          member.modifiers?.some(
            (mod) =>
              mod.kind === ts.SyntaxKind.PrivateKeyword ||
              mod.kind === ts.SyntaxKind.ProtectedKeyword
          )
        )
          continue;
        if (ts.getJSDocTags(member).some((tag) => tag.tagName.text === 'internal')) continue;
        const signature = display(member);
        if (!signature) continue;
        // Use the opening paragraph only. Preserve long explanations and
        // examples at the source link instead of clipping them mid-sentence.
        const first =
          ts.getTextOfJSDocComment(member.jsDoc?.[0]?.comment)?.split(/\n\s*\n/)[0] ?? '';
        const summary = first
          .replace(/\{@link (\w+)\}/g, '$1')
          .replace(/\s+/g, ' ')
          .trim();
        const concise = summary.length <= 180 && !/TODO|FIXME|\{@|```|#\d+|https?:/.test(summary);
        members.push({ signature, summary: concise ? summary : '' });
      }
      symbols.set(node.name.text, { members });
    } else if (ts.isVariableStatement(node)) {
      for (const decl of node.declarationList.declarations) {
        if (!ts.isIdentifier(decl.name) || !decl.type) continue;
        const type = display(decl.type);
        if (type && type !== 'any' && type !== 'unknown' && type.length <= 240) {
          symbols.set(decl.name.text, { type });
        }
      }
    }
  }
  return symbols;
}

/** Look up a public symbol by its exact declaring file and identifier. */
export function declarationReader() {
  const files = new Map();
  return ({ record, detail, name }) => {
    if (
      detail.keys ||
      detail.value !== undefined ||
      !record?.sourceFile ||
      !['class', 'constant'].includes(record.kind)
    )
      return {};
    // Compatibility physical constants are emitted from a .generated.ts file.
    const path = join(
      root,
      record.sourceFile === 'compat/src/units/named-physical-constants.generated.ts'
        ? 'compat/dist/units/named-physical-constants.generated.d.ts'
        : declarationPath(record)
    );
    if (!existsSync(path)) return {};
    if (!files.has(path)) files.set(path, declarations(path));
    return files.get(path).get(name) ?? {};
  };
}
