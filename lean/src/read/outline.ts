import { decodeLeanJSON } from './schema.js';

/** A source tactic and the goal states recorded by Lean's elaborator. */
export interface LeanProofStep {
  line: number;
  kind: string;
  tactic: string;
  before: string;
  after: string;
  /** A collapsed step keeps both goal states and the first tactic token. */
  collapsed: boolean;
  children: LeanProofStep[];
}

/** Observed source events are descriptive, even when Lean reports no remaining goals. */
export interface LeanProofOutline {
  name: string;
  statement: string;
  /** Pretty-printed proof term, when available for a theorem without tactic events. */
  term?: string;
  format: 'lean';
  status: 'unchecked';
  outline: LeanProofStep[] | null;
  outlineReason: string | null;
}

function requireData(ok: unknown): asserts ok {
  if (!ok) throw new TypeError('Invalid Lean outline');
}

function shape(data: unknown, keys: string): asserts data is Record<string, unknown> {
  const fields = keys.split(' ');
  requireData(
    data !== null &&
      typeof data === 'object' &&
      !Array.isArray(data) &&
      Object.keys(data).length === fields.length &&
      fields.every((key) => Object.hasOwn(data, key))
  );
}

function text(value: unknown): string {
  requireData(typeof value === 'string' && value.length > 0 && value.length <= 65536);
  return value;
}

/** Validate the display option independently of whether the input has steps. */
export function proofDepth(depth = 4): number {
  requireData(Number.isInteger(depth) && depth >= 1 && depth <= 12);
  return depth;
}

function hasHiddenSteps(step: LeanProofStep): boolean {
  return step.collapsed || step.children.some(hasHiddenSteps);
}

/**
 * Validate a recorded Lean 4.37.1 source event document without executing Lean.
 * All source text remains untrusted. A depth cutoff hides events only after validation.
 *
 * @param raw - JSON from the isolated outline extractor.
 * @param options - An optional comma-separated list of expected declarations in order,
 *   and a display depth from 1 to 12 (default 4).
 * @returns One outline per requested theorem, including those without tactic events.
 */
export function parseLeanProofs(
  raw: string,
  options: { depth?: number; decl?: string } = {}
): LeanProofOutline[] {
  return validateProofs(decodeLeanJSON(raw), options);
}

/** Validate every row of a freshly decoded event document. */
export function validateProofs(
  data: unknown,
  options: { depth?: number; decl?: string }
): LeanProofOutline[] {
  const { decl } = options;
  const depth = proofDepth(options.depth);
  requireData(decl === undefined || typeof decl === 'string');
  const expected = decl?.split(',', 9);
  shape(data, 'leanVersion rows');
  requireData(
    data.leanVersion === '4.37.1' &&
      Array.isArray(data.rows) &&
      data.rows.length > 0 &&
      data.rows.length <= 8 &&
      (!expected || expected.length === data.rows.length)
  );
  let count = 0;
  function steps(rows: unknown, level: number): LeanProofStep[] {
    requireData(Array.isArray(rows));
    return rows.map((step: unknown) => {
      requireData(++count <= 256 && level <= 32);
      shape(step, 'after before children kind line tactic');
      const { line } = step;
      requireData(typeof line === 'number' && Number.isSafeInteger(line) && line > 0);
      const kind = text(step.kind);
      requireData(kind.startsWith('Lean.Parser.Tactic.') || kind === 'Lean.calcTactic');
      const children = steps(step.children, level + 1);
      const collapsed = level >= depth && children.length > 0;
      const tactic = text(step.tactic);
      // Lean records the full nested source in each parent, including inline
      // tactics. Abbreviate the whole path to a folded subtree.
      const abbreviate = collapsed || children.some(hasHiddenSteps);
      return {
        line,
        kind,
        tactic: abbreviate ? tactic.trimStart().split(/\s/u, 1)[0] : tactic,
        before: text(step.before),
        after: text(step.after),
        collapsed,
        children: collapsed ? [] : children,
      };
    });
  }
  const seen = new Set<string>();
  return data.rows.map((row: unknown, index) => {
    const hasTerm = row !== null && typeof row === 'object' && Object.hasOwn(row, 'term');
    shape(row, hasTerm ? 'name statement steps term' : 'name statement steps');
    const name = text(row.name);
    requireData(!seen.has(name) && (!expected || name === expected[index]));
    seen.add(name);
    const outline = steps(row.steps, 1);
    requireData(!hasTerm || !outline.length);
    return {
      name,
      statement: text(row.statement),
      ...(hasTerm ? { term: text(row.term) } : {}),
      format: 'lean',
      status: 'unchecked',
      outline: outline.length ? outline : null,
      outlineReason: outline.length ? null : 'No supported tactic events in the source info tree.',
    };
  });
}
