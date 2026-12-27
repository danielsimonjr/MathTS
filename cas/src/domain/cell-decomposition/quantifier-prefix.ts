/**
 * Formulas with quantifiers as text, and their prenex form.
 *
 * @packageDocumentation
 */

import {
  type BoolNode,
  negateRelOp,
  parseBooleanFormula,
} from '../symbolic-logic/boolean-formula.js';
import { readVariables } from './real-decomposition.js';

/** One quantified variable. */
export interface Quantified {
  readonly kind: 'exists' | 'forall';
  readonly name: string;
}

/** A formula with all quantifiers in front. */
export interface PrenexFormula {
  readonly prefix: readonly Quantified[];
  /** The formula without quantifiers. */
  readonly matrix: BoolNode;
}

/** A quantified part of a formula; its body can hold other parts. */
interface QuantifiedPart {
  readonly kind: 'exists' | 'forall';
  readonly names: readonly string[];
  readonly body: BoolNode;
}

const PLACE = 'quantified_part_';

/** The position after the closing parenthesis of the one at `open`. */
function closing(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if ('([{'.includes(text[i])) depth++;
    else if (')]}'.includes(text[i]) && --depth === 0) return i + 1;
  }
  throw new SyntaxError(`Resolve: a parenthesis is not closed in '${text}'`);
}

/** The arguments between two positions. */
function splitArguments(text: string): string[] {
  const out: string[] = [];
  let [depth, start] = [0, 0];
  for (let i = 0; i < text.length; i++) {
    if ('([{'.includes(text[i])) depth++;
    else if (')]}'.includes(text[i])) depth--;
    else if (text[i] === ',' && depth === 0) {
      out.push(text.slice(start, i));
      start = i + 1;
    }
  }
  return [...out, text.slice(start)].map((v) => v.trim());
}

/** Read `Exists(x, f)`, `ForAll([x, y], condition, f)` and formulas over them. */
class QuantifierReader {
  readonly parts: QuantifiedPart[] = [];

  read(text: string): BoolNode {
    let plain = '';
    let at = 0;
    for (;;) {
      const found = /\b(Exists|ForAll)\s*([([])/.exec(text.slice(at));
      if (found === null) break;
      const start = at + found.index;
      const open = start + found[0].length - 1;
      const end = closing(text, open);
      const args = splitArguments(text.slice(open + 1, end - 1));
      if (args.length !== 2 && args.length !== 3) {
        throw new SyntaxError(`Resolve: ${found[1]} needs the variables and a formula`);
      }
      const list = args[0].replace(/^[[{(]|[\])}]$/g, '');
      const names = readVariables(splitArguments(list), 'Resolve');
      const kind = found[1] === 'Exists' ? 'exists' : 'forall';
      const last = this.read(args[args.length - 1]);
      const body: BoolNode =
        args.length === 2
          ? last
          : { kind: kind === 'exists' ? 'and' : 'implies', left: this.read(args[1]), right: last };
      plain += `${text.slice(at, start)}${PLACE}${this.parts.length}`;
      this.parts.push({ kind, names, body });
      at = end;
    }
    return parseBooleanFormula(plain + text.slice(at));
  }

  part(node: BoolNode): QuantifiedPart | null {
    const found = node.kind === 'atom' ? new RegExp(`^${PLACE}(\\d+)$`).exec(node.text) : null;
    return found === null ? null : this.parts[Number(found[1])];
  }
}

/** Apply a change to every text in a formula. */
function mapTexts(node: BoolNode, change: (text: string) => string): BoolNode {
  switch (node.kind) {
    case 'const':
      return node;
    case 'atom':
      return { kind: 'atom', text: change(node.text) };
    case 'rel':
      return { ...node, lhs: change(node.lhs), rhs: change(node.rhs) };
    case 'not':
      return { kind: 'not', child: mapTexts(node.child, change) };
    default:
      return { ...node, left: mapTexts(node.left, change), right: mapTexts(node.right, change) };
  }
}

/** The names in a formula without function names, in the order of their first place. */
export function formulaNames(node: BoolNode): string[] {
  const out = new Set<string>();
  mapTexts(node, (text) => {
    for (const m of text.matchAll(/[A-Za-z_]\w*(?!\w*\s*\()/g)) {
      const before = text[m.index - 1] ?? '';
      if (!/[\d.]/.test(before) && !['pi', 'e', 'i', 'E', 'I'].includes(m[0])) out.add(m[0]);
    }
    return text;
  });
  return [...out];
}

/** Read a formula with quantifiers and move them to the front. */
export function readPrenex(text: string): PrenexFormula {
  const reader = new QuantifierReader();
  const root = reader.read(text);
  const used = new Set<string>();
  const collect = (node: BoolNode): void => {
    formulaNames(node).forEach((v) => used.add(v));
  };
  collect(root);
  reader.parts.forEach((p) => {
    collect(p.body);
    p.names.forEach((v) => used.add(v));
  });
  const taken = new Set<string>(formulaNames(root).filter((v) => !v.startsWith(PLACE)));
  reader.parts.forEach((p) =>
    formulaNames(p.body)
      .filter((v) => !v.startsWith(PLACE) && !reader.parts.some((q) => q.names.includes(v)))
      .forEach((v) => taken.add(v))
  );
  const fresh = (name: string): string => {
    let own = name;
    for (let k = 1; taken.has(own); k++) own = used.has(`${name}_${k}`) ? own : `${name}_${k}`;
    taken.add(own);
    return own;
  };
  const hasPart = (node: BoolNode): boolean => {
    if (node.kind === 'const' || node.kind === 'rel') return false;
    if (node.kind === 'atom') return reader.part(node) !== null;
    if (node.kind === 'not') return hasPart(node.child);
    return hasPart(node.left) || hasPart(node.right);
  };
  const negated = (node: BoolNode): BoolNode => {
    if (node.kind === 'const') return { kind: 'const', value: !node.value };
    return node.kind === 'rel'
      ? { ...node, op: negateRelOp(node.op) }
      : { kind: 'not', child: node };
  };
  /** The prenex form of a formula or of its negation, with the bound names of the parts around it. */
  const visit = (
    node: BoolNode,
    not: boolean,
    names: ReadonlyMap<string, string>
  ): PrenexFormula => {
    if (!hasPart(node)) {
      const own = mapTexts(node, (t) =>
        t.replace(/(?<![\w.])[A-Za-z_]\w*/g, (v) => names.get(v) ?? v)
      );
      return { prefix: [], matrix: not ? negated(own) : own };
    }
    if (node.kind === 'atom') {
      const part = reader.part(node) as QuantifiedPart;
      const flip = part.kind === 'exists' ? 'forall' : 'exists';
      const inner = new Map(names);
      const own = part.names.map((name): Quantified => {
        const next = fresh(name);
        inner.set(name, next);
        return { kind: not ? flip : part.kind, name: next };
      });
      const { prefix, matrix } = visit(part.body, not, inner);
      return { prefix: [...own, ...prefix], matrix };
    }
    if (node.kind === 'not') return visit(node.child, !not, names);
    if (node.kind === 'const' || node.kind === 'rel') return { prefix: [], matrix: node };
    const { kind, left, right } = node;
    if (kind === 'implies') {
      return visit({ kind: 'or', left: { kind: 'not', child: left }, right }, not, names);
    }
    if (kind === 'iff' || kind === 'xor') {
      const other: BoolNode = { kind: 'not', child: right };
      const [a, b] = kind === 'iff' ? [right, other] : [other, right];
      const both: BoolNode = {
        kind: 'or',
        left: { kind: 'and', left, right: a },
        right: { kind: 'and', left: { kind: 'not', child: left }, right: b },
      };
      return visit(both, not, names);
    }
    const [a, b] = [visit(left, not, names), visit(right, not, names)];
    // Take equal quantifiers of both sides together, so that they alternate less often.
    const prefix: Quantified[] = [];
    const queues = [[...a.prefix], [...b.prefix]];
    while (queues[0].length + queues[1].length > 0) {
      const last = prefix[prefix.length - 1]?.kind;
      const from =
        queues.find((q) => q.length > 0 && q[0].kind === last) ??
        (queues.find((q) => q.length > 0) as Quantified[]);
      prefix.push(from.shift() as Quantified);
    }
    const joined = (kind === 'and') !== not ? 'and' : 'or';
    return { prefix, matrix: { kind: joined, left: a.matrix, right: b.matrix } };
  };
  return visit(root, false, new Map());
}
