import {
  ConstantNode,
  OperatorNode,
  escapeMathML,
  mathMLDocument,
} from '@danielsimonjr/mathts-expression';
import { notation, infix, texSymbols } from './notation.js';
import type { LeanApplication, LeanBinder, LeanDeclaration, LeanExpression } from './schema.js';

/** Output formats supported by the statement renderer. */
export type LeanStatementFormat = 'markdown' | 'latex' | 'mathml';
/** A statement does not certify the claim or reconstruct the tactic tree. */
export interface LeanStatement {
  statement: string;
  hypotheses: number[];
  notes: string[];
  outline: null;
  status: LeanDeclaration['status'];
}

function clean(value: string): string {
  return Array.from(value, (ch) => {
    const cp = ch.codePointAt(0)!;
    return cp < 32 ||
      (cp >= 127 && cp <= 159) ||
      (cp >= 0xd800 && cp <= 0xdfff) ||
      cp === 0xfffe ||
      cp === 0xffff ||
      (cp >= 0x2028 && cp <= 0x202e) ||
      (cp >= 0x2066 && cp <= 0x2069)
      ? '�'
      : ch;
  }).join('');
}

function texText(value: string): string {
  return value.replace(/[\\{}#$%&_~^<>]/g, (c) => {
    if (c === '<') return '\\textless{}';
    if (c === '>') return '\\textgreater{}';
    if (c === '\\') return '\\textbackslash{}';
    if (c === '~') return '\\textasciitilde{}';
    if (c === '^') return '\\textasciicircum{}';
    return '\\' + c;
  });
}

// Retain dependent binders, variable references and unsupported syntax even when
// an argument is marked implicit. Only closed type/instance scaffolding can be elided.
function mustShow(node: LeanExpression): boolean {
  if (node.tag === 'app') return node.args.some(mustShow);
  return node.tag !== 'const' && node.tag !== 'nat';
}

function literal(node: LeanExpression): string | undefined {
  if (node.tag === 'nat') return node.value;
  if (
    node.tag === 'app' &&
    node.name === 'OfNat.ofNat' &&
    node.args.length === 3 &&
    !node.args.some(mustShow) &&
    node.args[1]?.tag === 'nat' &&
    ['Nat', 'Int', 'Rat'].includes(node.resultType)
  )
    return node.args[1].value;
  return undefined;
}

/** Display a validated declaration. Only static, allowlisted operators get special syntax.
 * Unknown heads retain their arguments. Source comments never enter the output.
 */
export function renderLeanStatement(
  decl: LeanDeclaration,
  format: LeanStatementFormat = 'markdown'
): LeanStatement {
  const xml = format === 'mathml',
    tex = format === 'latex';
  const hypotheses: number[] = [];
  const notes = new Set<string>();
  const scope = new Map<number, string>();
  let remaining = 4 * 1024 * 1024;
  function word(value: string): string {
    const s = clean(value);
    if (xml) return '<mtext>' + escapeMathML(s) + '</mtext>';
    if (tex) return '\\text{' + texText(s) + '}';
    return escapeMathML(s).replace(/[\\`*_[\]{}()#+!|~$^>-]/g, '\\$&');
  }
  function op(s: string): string {
    if (xml) return '<mo>' + escapeMathML(s) + '</mo>';
    if (tex) return texSymbols.get(s) ?? s;
    return s === '<' ? '&lt;' : s === '>' ? '&gt;' : s;
  }
  const wrap = (body: string) => op('(') + body + op(')');
  const join = (values: string[]) => values.join(op(',') + ' ');
  function label(b: LeanBinder): string {
    const base = word(
      b.name.includes('._internal._hyg.') ? (b.hypothesis ? 'h' : 'x') : b.name || 'x'
    );
    if (xml) return '<msub>' + base + '<mn>' + b.id + '</mn></msub>';
    if (tex) return base + '_{' + b.id + '}';
    return base + String(b.id).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)]);
  }
  function bind(b: LeanBinder, top: boolean, exists = false): string {
    const name = label(b);
    if (b.hypothesis) hypotheses.push(b.id);
    const ring =
      top &&
      b.tag === 'forall' &&
      !b.hypothesis &&
      b.domain.tag === 'app' &&
      notation.get(b.domain.name) === 'commutative ring' &&
      b.domain.args.length === 1
        ? b.domain.args[0]
        : undefined;
    const domain = visit(ring ?? b.domain);
    scope.set(b.id, name);
    const body = visit(b.body, top && b.tag === 'forall');
    scope.delete(b.id);
    if (ring)
      return (
        word('Let ') +
        domain +
        word(' be a commutative ring with instance ') +
        name +
        word('. ') +
        body
      );
    const spec = name + ' ' + op(':') + ' ' + domain;
    if (top && b.tag === 'forall') {
      const prefix = b.hypothesis ? 'Assume ' : 'Let ';
      return word(prefix) + spec + word('. ') + body;
    }
    if (b.hypothesis && b.tag === 'forall') return wrap(spec + ' ' + op('→') + ' ' + body);
    return wrap(
      op(exists ? '∃' : b.tag === 'lambda' ? 'λ' : '∀') + ' ' + spec + op(',') + ' ' + body
    );
  }

  function application(a: LeanApplication): string {
    if (a.args.some((arg, i) => a.implicit[i] && mustShow(arg))) {
      return word(a.name) + wrap(join(a.args.map((arg) => visit(arg))));
    }
    const args = a.args.filter((_, i) => !a.implicit[i]);
    if (a.name === 'Exists' && args.length === 1 && args[0].tag === 'lambda')
      return bind(args[0], false, true);
    if (a.name === 'Not' && args.length === 1) return op('¬') + wrap(visit(args[0]));
    if (a.name === 'Neg.neg' && args.length === 1) return op('−') + wrap(visit(args[0]));
    if (
      (a.name === 'Nat.cast' || a.name === 'Int.cast' || a.name === 'Int.ofNat') &&
      args.length === 1
    ) {
      const from = a.argumentTypes[a.implicit.indexOf(false)];
      return (
        word('cast') +
        wrap(visit(args[0]) + op(',') + word(from) + ' ' + op('→') + ' ' + word(a.resultType))
      );
    }
    let symbol = infix.get(a.name);
    if (
      (symbol === '−' || symbol === '/' || symbol === 'mod') &&
      (!['Nat', 'Int', 'Rat'].includes(a.resultType) ||
        a.argumentTypes.some((type, i) => !a.implicit[i] && type !== a.resultType))
    )
      symbol = undefined;
    if (symbol && args.length === 2) {
      const [left, right] = args;
      const type = a.resultType;
      if (symbol === '−' && type === 'Nat') {
        symbol = '∸';
        notes.add('Natural subtraction stops at zero.');
      }
      if (symbol === '/' || symbol === 'mod') {
        if (type === 'Nat' || type === 'Int') {
          if (type === 'Int')
            notes.add(
              'Integer division uses floor for a positive divisor and ceiling for a negative divisor. The remainder is nonnegative for a nonzero divisor.'
            );
          if (symbol === '/') notes.add('Division by zero returns zero.');
          else notes.add('Remainder modulo zero returns the dividend.');
          symbol = (symbol === '/' ? 'div' : 'mod') + (type === 'Nat' ? 'ℕ' : 'ℤ');
        } else if (type === 'Rat' && symbol === '/') {
          notes.add('Rational division by zero returns zero.');
        } else symbol = undefined;
      }
      if (symbol) {
        const l = literal(left),
          r = literal(right);
        if (
          (xml || tex) &&
          l !== undefined &&
          r !== undefined &&
          ['+', '−', '·', '/', '^'].includes(symbol)
        ) {
          const fn = new Map([
            ['+', 'add'],
            ['−', 'subtract'],
            ['·', 'multiply'],
            ['/', 'divide'],
            ['^', 'pow'],
          ]).get(symbol)!;
          const node = new OperatorNode(symbol === '·' ? '*' : symbol === '−' ? '-' : symbol, fn, [
            new ConstantNode(BigInt(l)),
            new ConstantNode(BigInt(r)),
          ]);
          const value = xml ? node.toMathML() : node.toTex();
          return symbol === '/' ? value : wrap(value);
        }
        const x = visit(left),
          y = visit(right);
        if (symbol === '/' && tex) return '\\frac{' + x + '}{' + y + '}';
        if (symbol === '/' && xml)
          return '<mfrac><mrow>' + x + '</mrow><mrow>' + y + '</mrow></mfrac>';
        if (symbol === '^' && tex) return '{' + x + '}^{' + y + '}';
        if (symbol === '^' && xml)
          return '<msup><mrow>' + x + '</mrow><mrow>' + y + '</mrow></msup>';
        return wrap(x + ' ' + op(symbol) + ' ' + y);
      }
    }
    const name = notation.get(a.name);
    const rendered = (name ? args : a.args).map((arg) => visit(arg));
    return (name && texSymbols.has(name) ? op(name) : word(name ?? a.name)) + wrap(join(rendered));
  }

  function visit(e: LeanExpression, top = false): string {
    if (e.tag === 'forall' || e.tag === 'lambda') return bind(e, top);
    const value = literal(e);
    let result: string;
    if (value !== undefined) {
      const n = new ConstantNode(BigInt(value));
      result = xml ? n.toMathML() : tex ? n.toTex() : value;
    } else if (e.tag === 'app') result = application(e);
    else if (e.tag === 'const') {
      const name = notation.get(e.name);
      result = name && texSymbols.has(name) ? op(name) : word(name ?? e.name);
    } else if (e.tag === 'var') {
      const ref = scope.get(e.id);
      if (ref === undefined) throw new TypeError('Unbound Lean variable');
      result = ref;
    } else if (e.tag === 'unsupported') result = word('[unsupported] ' + e.text);
    else throw new TypeError('Unsupported Lean expression');
    remaining -= result.length;
    if (remaining < 0) throw new RangeError('Lean statement exceeds rendering budget');
    return top ? word('Then ') + result + word('.') : result;
  }
  const parts = [visit(decl.type, true)];
  if (decl.kind !== 'theorem' && decl.equations === null)
    notes.add('No defining equations available.');
  for (const equation of decl.equations ?? [])
    parts.push(word(' Equation. ') + visit(equation, true));
  const content = parts.join('');
  const statement = xml
    ? mathMLDocument({ toMathML: () => '<mrow>' + content + '</mrow>' })
    : content;
  return { statement, hypotheses, notes: [...notes], outline: null, status: decl.status };
}
