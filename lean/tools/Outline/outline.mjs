import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { isolatedOutline } from '../Extract/extract.mjs';

import {
  parseLeanProofs,
  parseLeanExtraction,
  renderLeanProof,
  renderLeanStatement,
} from '../../dist/index.js';
import { extractLeanProofs } from '../../dist/node.js';

/** Validate all events, including collapsed branches. Source output is always untrusted. */
export function parseOutline(raw, decl, depth = 4) {
  return parseLeanProofs(raw, { decl, depth });
}

/** With a stored extraction only, keep the rendered statement and explain the absent tree. */
export async function withoutSource(json) {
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
  if (!Number.isInteger(depth) || depth < 1 || depth > 12)
    throw new TypeError('Invalid Lean outline');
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
      format: { type: 'string' },
      'allow-external-code': { type: 'boolean' },
    },
  });
  const request = {
    module: values.module,
    decl: values.decl,
    source: values.source,
    allowExternalCode: values['allow-external-code'],
    depth: Number(values.depth ?? 4),
  };
  if (values.format !== undefined) {
    if (!['latex', 'mathml'].includes(values.format) || !values.decl || values.decl.includes(','))
      throw new TypeError('Expected --format latex or mathml and one theorem in --decl');
    if (!Number.isInteger(request.depth) || request.depth < 1 || request.depth > 12)
      throw new RangeError('Expected --depth from 1 to 12');
    const json =
      values.json !== undefined
        ? readFileSync(values.json, 'utf8')
        : await extractLeanProofs(request);
    console.log(
      renderLeanProof(json, values.decl, values.format, { depth: request.depth }).content
    );
  } else {
    const output =
      values.json !== undefined
        ? await withoutSource(readFileSync(values.json, 'utf8'))
        : proofOutlines(request);
    console.log(JSON.stringify(output, null, 2));
  }
}
