import { mathMLDocument } from '@danielsimonjr/mathts-expression';
import { proofDepth, validateProofs, type LeanProofStep } from './outline.js';
import { proofMath, proofText } from './proof-math.js';
import { renderStatementBody } from './render.js';
import { decodeLeanJSON, validateExtraction, type LeanDeclaration } from './schema.js';
import { leanText } from './text.js';

/** Use an amsmath fragment inside math mode or a complete Presentation MathML document. */
export type LeanProofFormat = 'latex' | 'mathml';

/** A display of observations, never a verification verdict. */
export interface LeanProof {
  name: string;
  format: LeanProofFormat;
  content: string;
  status: LeanDeclaration['status'];
  /** Number of visible tactic events, excluding hidden descendants and proof terms. */
  stepCount: number;
  /** At least one step has hidden descendants. */
  collapsed: boolean;
  /** Why no tactic outline is available, even when an elaborated term can be shown. */
  outlineReason: string | null;
}

// A parent may mix direct term justifications and child tactics (notably
// in calc). Keep all lines and refer to the children by their display number.
function tacticSource(step: LeanProofStep, number: string): string {
  let start = 0;
  let result = '';
  for (const [i, child] of step.children.entries()) {
    const at = step.tactic.indexOf(child.tactic, start);
    if (at < 0 || child.tactic === step.tactic || child.collapsed) return step.tactic;
    result += step.tactic.slice(start, at) + '[step ' + number + '.' + (i + 1) + ']';
    start = at + child.tactic.length;
  }
  return result + step.tactic.slice(start);
}

/**
 * Typeset a theorem and its recorded reasoning without executing Lean.
 * Source events preserve their nesting and goal order. A schema-v1 declaration
 * has no proof data, so its statement is shown with an explicit omission.
 *
 * @param json - Saved proof event JSON from extractLeanProofs, or a declaration extraction.
 * @param name - Full theorem name, as recorded by Lean.
 * @param format - 'latex' or 'mathml'.
 * @param options - Tactic display depth from 1 through 12, default 4.
 * @returns The rendered content, source status and visible step count.
 */
export function renderLeanProof(
  json: string,
  name: string,
  format: LeanProofFormat,
  options: { depth?: number } = {}
): LeanProof {
  if (format !== 'latex' && format !== 'mathml') throw new TypeError('Unknown Lean proof format');
  const data = decodeLeanJSON(json);
  const xml = format === 'mathml';
  const rows: string[] = [];
  let remaining = 4 * 1024 * 1024;
  let stepCount = 0;
  let collapsed = false;
  let status: LeanProof['status'] = 'unchecked';
  let outlineReason: string | null = null;

  // Only internally produced fragments enter this layout. Each line is a
  // separate cell, so source newlines can never introduce alignment commands.
  function row(label: string, fragment: string) {
    const heading = label ? leanText(label, format) : '';
    const output = xml
      ? '<mtr><mtd>' + heading + '</mtd><mtd><mrow>' + fragment + '</mrow></mtd></mtr>'
      : heading + ' & ' + fragment;
    remaining -= output.length;
    if (remaining < 0 || rows.length >= 4096)
      throw new RangeError('Lean proof exceeds rendering budget');
    rows.push(output);
  }
  function lines(label: string, value: string, render = proofMath) {
    for (const line of value.split(/\r\n?|\n/u)) {
      row(label, render(line, format));
      label = '';
    }
  }

  function steps(events: LeanProofStep[], prefix = '') {
    for (const [i, step] of events.entries()) {
      const number = prefix + (i + 1);
      stepCount++;
      lines('Step ' + number + ', line ' + step.line, tacticSource(step, number), proofText);
      lines('Before ' + number, step.before);
      if (step.collapsed) {
        collapsed = true;
        row('', leanText('Nested steps hidden at the requested depth.', format));
      } else {
        steps(step.children, number + '.');
      }
      lines('After ' + number, step.after);
    }
  }

  if (data !== null && typeof data === 'object' && Object.hasOwn(data, 'schemaVersion')) {
    proofDepth(options.depth);
    const decl = validateExtraction(data).declarations.find((item) => item.name === name);
    if (!decl || decl.kind !== 'theorem') throw new RangeError('Expected a known Lean theorem');
    status = decl.status;
    const statement = renderStatementBody(decl, format);
    row('Theorem', proofText(decl.name, format));
    row('Statement', statement.statement);
    for (const note of statement.notes) row('Note', leanText(note, format));
    outlineReason = 'Stored declarations contain no proof events or terms.';
    row('Proof', leanText(outlineReason, format));
  } else {
    const proof = validateProofs(data, options).find((item) => item.name === name);
    if (!proof) throw new RangeError('Expected a known Lean theorem');
    row('Theorem', proofText(proof.name, format));
    lines('Statement', proof.statement);
    outlineReason = proof.outlineReason;
    if (proof.outline) steps(proof.outline);
    else if (proof.term) lines('Proof term', proof.term);
    else row('Proof', leanText(proof.outlineReason!, format));
  }
  row('Status', leanText(status, format));
  const content = xml
    ? mathMLDocument({
        toMathML: () => '<mtable columnalign="right left">' + rows.join('') + '</mtable>',
      })
    : '\\begin{array}{rl}\n' + rows.join(' \\\\\n') + '\n\\end{array}';
  return { name, format, content, status, stepCount, collapsed, outlineReason };
}
