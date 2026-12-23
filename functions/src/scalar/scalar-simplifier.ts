import {
  getScalarOperator,
  type MathNode,
  type ScalarNode,
} from '@danielsimonjr/mathts-expression';

/**
 * Injection slot for the algebraic scalar simplifier used by
 * `searchScalars({ simplify: 'algebraic' })`. `native/` must not import
 * `factories/` (functions/ARCHITECTURE.md rule 5), so `factories/index.ts`
 * registers its `simplifyScalar` (the scalar bridge bound to the factory
 * `simplify`) here when it loads. The only runtime import is the operator registry
 * of the expression package, which does not import `functions`, so this module is
 * initialized before any import cycle through `factories/` can read it.
 */
let scalarSimplifier: (node: ScalarNode) => ScalarNode = () => {
  throw new Error('searchScalars: the algebraic simplifier is not registered');
};

/** Register the algebraic scalar simplifier (called by `factories/index.ts`). */
export function setScalarSimplifier(simplifier: (node: ScalarNode) => ScalarNode): void {
  scalarSimplifier = simplifier;
}

/** Simplify `node` with the registered algebraic scalar simplifier. */
export function simplifyScalarAlgebraic(node: ScalarNode): ScalarNode {
  return scalarSimplifier(node);
}

/** The parser and the tree conversion behind `defineScalarOperatorFromFormula`. */
export interface ScalarFormulaTools {
  readonly parse: (source: string) => MathNode;
  /** Expression node to scalar tree; a function name means the scalar operator of that name. */
  readonly toScalar: (
    node: MathNode,
    intercept?: (node: MathNode, convert: (child: MathNode) => ScalarNode) => ScalarNode | undefined
  ) => ScalarNode;
}

let formulaTools: ScalarFormulaTools | undefined;

/** Register the expression parser for formula operators (called by `factories/tiers/tier-14.ts`). */
export function setScalarFormulaTools(tools: ScalarFormulaTools): void {
  formulaTools = tools;
}

/** The registered parser and tree conversion. */
export function requireFormulaTools(): ScalarFormulaTools {
  if (formulaTools === undefined) {
    throw new Error('scalar formula: the expression parser is not registered');
  }
  return formulaTools;
}

/** Parses `name(a, b) = expression`; `prefix` starts every error message. */
export function parseScalarFormula(
  source: string,
  prefix: string
): { readonly name: string; readonly params: readonly string[]; readonly expr: MathNode } {
  let node: unknown;
  try {
    node = requireFormulaTools().parse(source);
  } catch (err) {
    if (!(err instanceof Error) || err.message.startsWith('scalar formula:')) throw err;
    throw new RangeError(`${prefix} cannot parse '${source}': ${err.message}`);
  }
  const { type, name, params, expr } = node as {
    readonly type?: string;
    readonly name?: string;
    readonly params?: readonly string[];
    readonly expr?: MathNode;
  };
  if (type !== 'FunctionAssignmentNode' || name === undefined || !params || expr === undefined) {
    throw new RangeError(`${prefix} expected 'name(arguments) = expression', got '${source}'`);
  }
  return { name, params, expr };
}

/** Converts the parsed body of a formula to a scalar tree. */
export function formulaToScalar(node: MathNode): ScalarNode {
  return requireFormulaTools().toScalar(node);
}

const FALLBACK_TEX_FN: Readonly<Record<string, string>> = {
  exp: '\\exp',
  log: '\\ln',
  log10: '\\log_{10}',
  log2: '\\log_{2}',
  sin: '\\sin',
  cos: '\\cos',
  tan: '\\tan',
  sinh: '\\sinh',
  cosh: '\\cosh',
  tanh: '\\tanh',
  atan: '\\arctan',
};

function fallbackScalarToTex(node: ScalarNode): string {
  switch (node.kind) {
    case 'number':
      return String(node.value);
    case 'symbol':
      return ` ${node.name}`;
    case 'call': {
      const arg = fallbackScalarToTex(node.arg);
      if (node.fn === 'abs') return `\\left|${arg}\\right|`;
      if (node.fn === 'sqrt') return `\\sqrt{${arg}}`;
      const cmd = FALLBACK_TEX_FN[node.fn] ?? `\\operatorname{${node.fn}}`;
      return `${cmd}\\left(${arg}\\right)`;
    }
    case 'op': {
      const spec = getScalarOperator(node.op);
      if (spec?.customTex === true && node.args.length === spec.arity) {
        return (spec.tex as (...args: readonly string[]) => string)(
          ...node.args.map((child) => fallbackScalarToTex(child))
        );
      }
      if (node.args.length === 0) return node.op === '*' || node.op === '/' ? '1' : '0';
      if (node.args.length === 1) {
        const inner = fallbackScalarToTex(node.args[0]!);
        return node.op === '-' ? `-${inner}` : inner;
      }
      if (node.op === '^') {
        return `{${fallbackScalarToTex(node.args[0]!)}}^{${fallbackScalarToTex(node.args[1]!)}}`;
      }
      if (node.op === '/') {
        let acc = fallbackScalarToTex(node.args[0]!);
        for (let i = 1; i < node.args.length; i += 1) {
          acc = `\\frac{${acc}}{${fallbackScalarToTex(node.args[i]!)}}`;
        }
        return acc;
      }
      const sep = node.op === '*' ? '\\cdot' : node.op;
      return node.args.map((child) => fallbackScalarToTex(child)).join(sep);
    }
  }
}

let scalarTexRenderer: (node: ScalarNode) => string = fallbackScalarToTex;

/** Register the factory-backed `scalarToTex` renderer (called by `factories/tiers/tier-14.ts`). */
export function setScalarTexRenderer(renderer: (node: ScalarNode) => string): void {
  scalarTexRenderer = renderer;
}

/** Render `node` as LaTeX using the registered `scalarToTex` (or pure-tree fallback). */
export function renderScalarTex(node: ScalarNode): string {
  return scalarTexRenderer(node);
}
