export { runLake } from './node/toolchain.js';

import { toLeanIdentity, type LeanIdentity } from './write/identity.js';

/**
 * Preview. Reconstruct every challenge from arithmetic trees, then check the whole
 * batch with the isolated comparator. Never accept caller-supplied proof text.
 */
export async function checkLeanIdentities(
  claims: readonly LeanIdentity[]
): Promise<'proved' | 'not proved' | 'timed out'> {
  if (!Array.isArray(claims) || !claims.length || claims.length > 64)
    throw new RangeError('Expected 1 to 64 identity claims');
  const items = Array.from(claims, (claim, i) => toLeanIdentity(claim, i));
  if (items.reduce((s, x) => s + x.source.length, 0) > 1024 * 1024)
    throw new RangeError('Identity batch size limit');
  const { replay } = await import(new URL('../scripts/replay.mjs', import.meta.url).href);
  const status: unknown = replay(items);
  if (status !== 'proved' && status !== 'not proved' && status !== 'timed out')
    throw new Error('Invalid comparator response');
  return status;
}

import { leanCertificate } from './api.js';
import { parse } from '@danielsimonjr/mathts-functions';
import type { LeanExtraction } from './read/schema.js';
import { parseLeanProofs } from './read/outline.js';

/** Recompute the call and theorem from the operation and input. Never execute a supplied source field. */
export async function checkLean(proposal: ReturnType<typeof leanCertificate>) {
  const fresh = leanCertificate(proposal.operation, proposal.input);
  if (
    fresh.source !== proposal.source ||
    fresh.statement !== proposal.statement ||
    fresh.result !== proposal.result
  )
    throw new TypeError('Certificate does not match the reconstructed call');
  const status = await checkLeanIdentities([
    { left: parse(fresh.input), right: parse(fresh.result) },
  ]);
  return { status, statement: fresh.statement, hypotheses: fresh.hypotheses };
}

/** Compiles and runs external Lean code inside the isolated extractor. Explicit consent is mandatory. */
export async function extractLean(options: {
  allowExternalCode: true;
  module: string;
  source: string;
  decl: string;
  dependencies?: boolean;
}): Promise<LeanExtraction> {
  if (options?.allowExternalCode !== true || typeof options.source !== 'string' || !options.source)
    throw new TypeError('External code needs an explicit source directory and consent');
  const { extract } = await import(new URL('../tools/Extract/extract.mjs', import.meta.url).href);
  return extract({
    module: options.module,
    source: options.source,
    decl: options.decl,
    dependencies: options.dependencies,
  });
}

/**
 * Re-elaborate a local Lean module in the isolated extractor with explicit consent.
 * Returns validated event JSON for renderLeanProof, preserving every tactic depth.
 * The text remains untrusted and does not certify any of the named theorems.
 */
export async function extractLeanProofs(options: {
  allowExternalCode: true;
  module: string;
  source: string;
  decl: string;
}): Promise<string> {
  if (
    !options ||
    !Object.hasOwn(options, 'allowExternalCode') ||
    options.allowExternalCode !== true
  )
    throw new TypeError('External code requires explicit consent');
  const { module, source, decl } = options;
  const { isolatedOutline } = await import(
    new URL('../tools/Extract/extract.mjs', import.meta.url).href
  );
  const raw: string = isolatedOutline({ module, source, decl, allowExternalCode: true });
  parseLeanProofs(raw, { decl });
  return raw;
}
