import type { AxiomaticTheoryResult, EquationalProofResult } from '@danielsimonjr/mathts-functions';

interface Term {
  name: string;
  args: Term[];
}

interface Rule {
  lhs: Term;
  rhs: Term;
  vars: Map<string, string>;
}

/** Lean theorem signature, explicit proof term, and the names of the parameters. */
export interface LeanEquationalProof {
  statement: string;
  solution: string;
  symbols: ReadonlyArray<{ lean: string; name: string; arity: number }>;
  hypotheses: ReadonlyArray<{ lean: string; name: string }>;
}

function equal(a: Term, b: Term): boolean {
  return (
    a.name === b.name &&
    a.args.length === b.args.length &&
    a.args.every((v, i) => equal(v, b.args[i]))
  );
}

// Return the exact node to abstract in the context, even for a trivial rewrite.
function occurrence(from: Term, to: Term, left: Term, right: Term): Term | undefined {
  if (equal(from, left) && equal(to, right)) return from;
  if (from.name !== to.name || from.args.length !== to.args.length) return;
  let changed = -1;
  for (let i = 0; i < from.args.length; i++) {
    if (equal(from.args[i], to.args[i])) continue;
    if (changed !== -1) return;
    changed = i;
  }
  if (changed !== -1) return occurrence(from.args[changed], to.args[changed], left, right);
  if (equal(left, right)) {
    for (const a of from.args) {
      const found = occurrence(a, a, left, right);
      if (found) return found;
    }
  }
}

/**
 * Export a first-order proof under only its used hypotheses. The theory supplies
 * operator arities and axiom names, which the proof's equation strings omit.
 * All identifiers in generated source come from counters.
 */
export function toLeanEquationalProof(
  proof: Pick<EquationalProofResult, 'theorem' | 'steps' | 'axioms'>,
  theory: Pick<AxiomaticTheoryResult, 'operators' | 'axioms'>
): LeanEquationalProof {
  if (
    !Array.isArray(proof.steps) ||
    proof.steps.length > 512 ||
    !Array.isArray(proof.axioms) ||
    !Array.isArray(theory.axioms) ||
    proof.axioms.length !== theory.axioms.length ||
    proof.axioms.length > 256
  )
    throw new TypeError('Invalid proof or theory size');
  const ops = new Map(Object.entries(theory.operators));
  let budget = 65536;
  function parse(src: string): Term {
    if (typeof src !== 'string' || src.length > 4096)
      throw new TypeError('Expected a short first-order term');
    const tokens = src.match(/[A-Za-z0-9_]+|\S/g) ?? [];
    let i = 0;
    function term(depth: number): Term {
      if (depth > 64 || --budget < 0) throw new RangeError('Equational proof too large');
      const name = tokens[i++];
      if (!name || !/^[A-Za-z0-9_]+$/.test(name)) throw new SyntaxError('Expected identifier');
      const args: Term[] = [];
      if (tokens[i] === '(') {
        i++;
        if (tokens[i] !== ')') {
          args.push(term(depth + 1));
          while (tokens[i] === ',') {
            i++;
            args.push(term(depth + 1));
          }
        }
        if (tokens[i++] !== ')') throw new SyntaxError('Expected closing parenthesis');
      }
      if (args.length !== (ops.get(name) ?? 0)) throw new TypeError('Unexpected operator arity');
      return { name, args };
    }
    const t = term(0);
    if (i !== tokens.length) throw new SyntaxError('Unexpected trailing tokens');
    return t;
  }
  function equation(src: string): [Term, Term] {
    if (typeof src !== 'string' || src.length > 8192) throw new TypeError('Expected equation');
    const sides = src.split('==');
    if (sides.length !== 2) throw new SyntaxError('Expected exactly one equality');
    return [parse(sides[0]), parse(sides[1])];
  }
  const rules = new Map<string, Rule>();
  for (const [i, ax] of theory.axioms.entries()) {
    const [lhs, rhs] = equation(proof.axioms[i]);
    if (
      typeof ax.name !== 'string' ||
      rules.has(ax.name) ||
      !equal(lhs, parse(ax.lhs)) ||
      !equal(rhs, parse(ax.rhs))
    )
      throw new TypeError('Axiom list does not match named theory');
    const vars = new Map<string, string>();
    function collect(t: Term) {
      if (!ops.has(t.name) && !vars.has(t.name)) vars.set(t.name, 'v' + vars.size);
      t.args.forEach(collect);
    }
    collect(lhs);
    collect(rhs);
    rules.set(ax.name, { lhs, rhs, vars });
  }

  const symbols = new Map<string, string>();
  const hypotheses = new Map<string, string>();
  const assumptions: string[] = [];
  function render(t: Term, hole?: Term, vars?: Map<string, string>): string {
    if (t === hole) return 'z';
    const v = vars?.get(t.name);
    if (v) return v;
    if (!symbols.has(t.name)) symbols.set(t.name, 'x' + symbols.size);
    const head = symbols.get(t.name)!;
    return t.args.length
      ? '(' + [head, ...t.args.map((a) => render(a, hole, vars))].join(' ') + ')'
      : head;
  }
  const [lhs, rhs] = equation(proof.theorem);
  const goal = render(lhs) + ' = ' + render(rhs);
  let current = lhs;
  const lines: string[] = [];
  for (const [i, step] of proof.steps.entries()) {
    const rule = rules.get(step.axiom);
    if (!rule || step.index !== i + 1 || !['forward', 'backward'].includes(step.direction))
      throw new TypeError('Invalid step or unknown axiom');
    const from = parse(step.from),
      to = parse(step.to);
    if (!equal(current, from)) throw new Error('Disconnected rewrite step');
    if (
      !step.substitution ||
      typeof step.substitution !== 'object' ||
      Array.isArray(step.substitution) ||
      Object.keys(step.substitution).length !== rule.vars.size
    )
      throw new TypeError('Expected exactly the axiom variables');
    const subst = new Map<string, Term>();
    for (const key of rule.vars.keys()) {
      if (!Object.hasOwn(step.substitution, key)) throw new TypeError('Missing substitution');
      subst.set(key, parse(step.substitution[key]));
    }
    function instantiate(t: Term): Term {
      return subst.get(t.name) ?? { name: t.name, args: t.args.map(instantiate) };
    }
    const a = instantiate(rule.lhs),
      b = instantiate(rule.rhs);
    const backward = step.direction === 'backward';
    const hole = backward ? occurrence(from, to, b, a) : occurrence(from, to, a, b);
    if (!hole) throw new Error('Expected one rewrite by the recorded instance');
    if (!hypotheses.has(step.axiom)) {
      const name = 'h' + hypotheses.size;
      hypotheses.set(step.axiom, name);
      const vars = rule.vars;
      const binder = vars.size ? '∀ ' + [...vars.values()].join(' ') + ' : G, ' : '';
      assumptions.push(
        '(' +
          name +
          ' : ' +
          binder +
          render(rule.lhs, undefined, vars) +
          ' = ' +
          render(rule.rhs, undefined, vars) +
          ')'
      );
    }
    const instance =
      '(' +
      [hypotheses.get(step.axiom), ...[...subst.values()].map((t) => render(t))].join(' ') +
      ')';
    const equality = backward ? '(Eq.symm ' + instance + ')' : instance;
    const justification =
      hole === from ? equality : 'congrArg (fun z : G => ' + render(from, hole) + ') ' + equality;
    lines.push(
      '    ' + (i === 0 ? render(from) : '_') + ' = ' + render(to) + ' := ' + justification
    );
    current = to;
  }
  if (!equal(current, rhs)) throw new Error('Incomplete proof');
  const names = [...symbols].map(([name, lean]) => ({ name, lean, arity: ops.get(name) ?? 0 }));
  const binders = names.map(({ lean, arity }) => '(' + lean + ' : ' + 'G → '.repeat(arity) + 'G)');
  return {
    statement: ['{G : Type}', ...binders, ...assumptions, ':', goal].join(' '),
    solution: lines.length ? '(calc\n' + lines.join('\n') + ')' : 'rfl',
    symbols: names,
    hypotheses: [...hypotheses].map(([name, lean]) => ({ name, lean })),
  };
}
