import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { isolatedOutline } from '../Extract/extract.mjs';

function requireData(ok) {
  if (!ok) throw new TypeError('Invalid Lean outline');
}
function shape(data, keys) {
  requireData(
    data &&
      typeof data === 'object' &&
      !Array.isArray(data) &&
      Object.keys(data).sort().join(' ') === keys &&
      keys.split(' ').every((k) => Object.hasOwn(data, k))
  );
}
function text(value) {
  requireData(typeof value === 'string' && value.length > 0 && value.length <= 65536);
  return value;
}

/** Validate all events, including collapsed branches. Source output is always untrusted. */
export function parseOutline(raw, decl, depth = 4) {
  requireData(Number.isInteger(depth) && depth >= 1 && depth <= 12);
  requireData(typeof raw === 'string' && Buffer.byteLength(raw) <= 2097152);
  const data = JSON.parse(raw);
  shape(data, 'leanVersion rows');
  const names = decl.split(',');
  requireData(
    data.leanVersion === '4.37.1' &&
      Array.isArray(data.rows) &&
      names.length <= 8 &&
      new Set(names).size === names.length &&
      names.length === data.rows.length
  );
  let count = 0;
  function steps(rows, level) {
    requireData(Array.isArray(rows) && level <= 33);
    return rows.map((step) => {
      requireData(++count <= 256 && level <= 32);
      shape(step, 'after before children kind line tactic');
      const { line, kind } = step;
      requireData(Number.isSafeInteger(line) && line > 0);
      requireData(text(kind).startsWith('Lean.Parser.Tactic.') || kind === 'Lean.calcTactic');
      const children = steps(step.children, level + 1);
      const collapsed = level >= depth && children.length > 0;
      const tactic = text(step.tactic);
      return {
        line,
        kind,
        tactic: collapsed ? tactic.split(/\s/u, 1)[0] : tactic,
        before: text(step.before),
        after: text(step.after),
        collapsed,
        children: collapsed ? [] : children,
      };
    });
  }
  return data.rows.map((row, i) => {
    shape(row, 'name statement steps');
    requireData(text(row.name) === names[i]);
    const outline = steps(row.steps, 1);
    return {
      name: row.name,
      statement: text(row.statement),
      format: 'lean',
      status: 'unchecked',
      outline: outline.length ? outline : null,
      outlineReason: outline.length ? null : 'No supported tactic events in the source info tree.',
    };
  });
}

/** With a stored extraction only, keep the rendered statement and explain the absent tree. */
export async function withoutSource(json) {
  const { parseLeanExtraction, renderLeanStatement } = await import('../../dist/index.js');
  return parseLeanExtraction(json)
    .declarations.filter((d) => d.kind === 'theorem')
    .map((d) => ({
      ...renderLeanStatement(d),
      format: 'markdown',
      name: d.name,
      outlineReason: 'No source supplied. Stored declarations have no tactic info trees.',
    }));
}

/** Re-elaborate one module only after explicit consent. No fallback to host execution. */
export function proofOutlines(options) {
  const { decl, depth = 4 } = options;
  requireData(Number.isInteger(depth) && depth >= 1 && depth <= 12);
  return parseOutline(isolatedOutline(options), decl, depth);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({
    options: {
      json: { type: 'string' },
      module: { type: 'string' },
      source: { type: 'string' },
      decl: { type: 'string' },
      depth: { type: 'string' },
      'allow-external-code': { type: 'boolean' },
    },
  });
  const output = values.json
    ? await withoutSource(readFileSync(values.json, 'utf8'))
    : proofOutlines({
        module: values.module,
        decl: values.decl,
        source: values.source,
        allowExternalCode: values['allow-external-code'],
        depth: Number(values.depth ?? 4),
      });
  console.log(JSON.stringify(output, null, 2));
}
