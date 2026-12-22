import type { ScalarNode } from '@danielsimonjr/mathts-expression';

/**
 * Injection slot for the algebraic scalar simplifier used by
 * `searchScalars({ simplify: 'algebraic' })`. `native/` must not import
 * `factories/` (functions/ARCHITECTURE.md rule 5), so `factories/index.ts`
 * registers its `simplifyScalar` (the scalar bridge bound to the factory
 * `simplify`) here when it loads. This module has no runtime imports, so it is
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
