/**
 * Source text of the registry operators that are not one function call away in
 * the export targets of `scalar-export.ts` (JavaScript, SymPy, JAX, PyTorch).
 * An operator without an entry for a target is not exportable there, unless the
 * caller gives an `extraMappings` name.
 *
 * @packageDocumentation
 */

/** An export target with operator templates. */
export type OperatorSourceTarget = 'js' | 'sympy' | 'jax' | 'torch';

type Template = (...args: readonly string[]) => string;
type TargetTemplates = Readonly<Partial<Record<OperatorSourceTarget, Template>>>;

const call =
  (fn: string): Template =>
  (...args) =>
    `${fn}(${args.join(', ')})`;

/** One template that is valid in all four targets. */
const everywhere = (template: Template): TargetTemplates => ({
  js: template,
  sympy: template,
  jax: template,
  torch: template,
});

const calls = (js: string, sympy: string, jax: string, torch: string): TargetTemplates => ({
  js: call(js),
  sympy: call(sympy),
  jax: call(jax),
  torch: call(torch),
});

/** `fn(|x|)`, or `fn(|x| + 1)`: the `*_abs` operators. */
const ofAbs = (
  fns: Readonly<Record<OperatorSourceTarget, Template>>,
  shift = ''
): TargetTemplates => ({
  js: (a) => fns.js(`Math.abs(${a})${shift}`),
  sympy: (a) => fns.sympy(`Abs(${a})${shift}`),
  jax: (a) => fns.jax(`jnp.abs(${a})${shift}`),
  torch: (a) => fns.torch(`torch.abs(${a})${shift}`),
});

/** `1` when the condition holds, else `0`. `and` / `or` join two conditions per target. */
const indicator = (
  condition: (args: readonly string[], join: string) => string,
  joins: { readonly js: string; readonly python: string } = { js: '', python: '' }
): TargetTemplates => ({
  js: (...args) => `(${condition(args, joins.js)} ? 1 : 0)`,
  sympy: (...args) => `Piecewise((1, ${condition(args, joins.python)}), (0, True))`,
  jax: (...args) => `jnp.where(${condition(args, joins.python)}, 1.0, 0.0)`,
  torch: (...args) => `torch.where(${condition(args, joins.python)}, 1.0, 0.0)`,
});

const compare = (symbol: string): TargetTemplates =>
  indicator(([left, right]) => `${left} ${symbol} ${right}`);

const HALF = 'Rational(1, 2)';

/** Templates keyed by operator name, then by target. */
const OPERATOR_SOURCE: Readonly<Record<string, TargetTemplates>> = /* @__PURE__ */ (() => ({
  inv: everywhere((a) => `(1 / ${a})`),
  square: {
    js: (a) => `Math.pow(${a}, 2)`,
    sympy: (a) => `(${a} ** 2)`,
    jax: call('jnp.square'),
    torch: call('torch.square'),
  },
  cube: {
    js: (a) => `Math.pow(${a}, 3)`,
    sympy: (a) => `(${a} ** 3)`,
    jax: (a) => `jnp.power(${a}, 3)`,
    torch: (a) => `torch.pow(${a}, 3)`,
  },
  cbrt: {
    js: call('Math.cbrt'),
    sympy: (a) => `(sign(${a}) * cbrt(Abs(${a})))`,
    jax: call('jnp.cbrt'),
    torch: (a) => `(torch.sign(${a}) * torch.pow(torch.abs(${a}), 1 / 3))`,
  },
  neg: everywhere((a) => `(-${a})`),
  asin: calls('Math.asin', 'asin', 'jnp.arcsin', 'torch.asin'),
  acos: calls('Math.acos', 'acos', 'jnp.arccos', 'torch.acos'),
  asinh: calls('Math.asinh', 'asinh', 'jnp.arcsinh', 'torch.asinh'),
  acosh: calls('Math.acosh', 'acosh', 'jnp.arccosh', 'torch.acosh'),
  atanh: calls('Math.atanh', 'atanh', 'jnp.arctanh', 'torch.atanh'),
  erf: {
    sympy: call('erf'),
    jax: call('jax.scipy.special.erf'),
    torch: call('torch.erf'),
  },
  erfc: {
    sympy: call('erfc'),
    jax: call('jax.scipy.special.erfc'),
    torch: call('torch.erfc'),
  },
  gamma: { sympy: call('gamma'), jax: call('jax.scipy.special.gamma') },
  log1p: {
    js: call('Math.log1p'),
    sympy: (a) => `log(${a} + 1)`,
    jax: call('jnp.log1p'),
    torch: call('torch.log1p'),
  },
  sqrt_abs: ofAbs({
    js: call('Math.sqrt'),
    sympy: call('sqrt'),
    jax: call('jnp.sqrt'),
    torch: call('torch.sqrt'),
  }),
  log_abs: ofAbs({
    js: call('Math.log'),
    sympy: call('log'),
    jax: call('jnp.log'),
    torch: call('torch.log'),
  }),
  log2_abs: ofAbs({
    js: call('Math.log2'),
    sympy: (a) => `log(${a}, 2)`,
    jax: call('jnp.log2'),
    torch: call('torch.log2'),
  }),
  log10_abs: ofAbs({
    js: call('Math.log10'),
    sympy: (a) => `log(${a}, 10)`,
    jax: call('jnp.log10'),
    torch: call('torch.log10'),
  }),
  log1p_abs: ofAbs({
    js: call('Math.log1p'),
    sympy: (a) => `log(${a} + 1)`,
    jax: call('jnp.log1p'),
    torch: call('torch.log1p'),
  }),
  acosh_abs: ofAbs(
    {
      js: call('Math.acosh'),
      sympy: call('acosh'),
      jax: call('jnp.arccosh'),
      torch: call('torch.acosh'),
    },
    ' + 1'
  ),
  pow_abs: {
    js: (a, b) => `Math.pow(Math.abs(${a}), ${b})`,
    sympy: (a, b) => `(Abs(${a}) ** ${b})`,
    jax: (a, b) => `jnp.power(jnp.abs(${a}), ${b})`,
    torch: (a, b) => `torch.pow(torch.abs(${a}), ${b})`,
  },
  ceil: calls('Math.ceil', 'ceiling', 'jnp.ceil', 'torch.ceil'),
  floor: calls('Math.floor', 'floor', 'jnp.floor', 'torch.floor'),
  round: {
    js: (a) => `((v) => (Math.abs(v % 1) === 0.5 ? 2 * Math.round(v / 2) : Math.round(v)))(${a})`,
    // Ties to even: down when the integer part is even, up when it is odd.
    sympy: (a) =>
      `Piecewise((ceiling(${a} - ${HALF}), Eq(Mod(floor(${a}), 2), 0)), (floor(${a} + ${HALF}), True))`,
    jax: call('jnp.round'),
    torch: call('torch.round'),
  },
  sign: calls('Math.sign', 'sign', 'jnp.sign', 'torch.sign'),
  relu: {
    js: (a) => `Math.max(0, ${a})`,
    sympy: (a) => `Piecewise((${a}, ${a} > 0), (0, True))`,
    jax: (a) => `jnp.maximum(${a}, 0)`,
    torch: call('torch.relu'),
  },
  atanh_clip: {
    js: (a) => `Math.atanh(((v) => v - 2 * Math.floor(v / 2))(${a} + 1) - 1)`,
    sympy: (a) => `atanh(Mod(${a} + 1, 2) - 1)`,
    jax: (a) => `jnp.arctanh(jnp.mod(${a} + 1, 2) - 1)`,
    torch: (a) => `torch.atanh(torch.remainder(${a} + 1, 2) - 1)`,
  },
  max: calls('Math.max', 'Max', 'jnp.maximum', 'torch.maximum'),
  min: calls('Math.min', 'Min', 'jnp.minimum', 'torch.minimum'),
  mod: {
    js: (a, b) =>
      `((u, v) => { const r = u % v; return r !== 0 && r > 0 !== v > 0 ? r + v : r; })(${a}, ${b})`,
    sympy: call('Mod'),
    jax: call('jnp.mod'),
    torch: call('torch.remainder'),
  },
  greater: compare('>'),
  greater_equal: compare('>='),
  less: compare('<'),
  less_equal: compare('<='),
  logical_and: indicator(([a, b], and) => `(${a} > 0) ${and} (${b} > 0)`, {
    js: '&&',
    python: '&',
  }),
  logical_or: indicator(([a, b], or) => `(${a} > 0) ${or} (${b} > 0)`, { js: '||', python: '|' }),
  cond: {
    js: (a, b) => `(${a} > 0 ? ${b} : 0)`,
    sympy: (a, b) => `Piecewise((${b}, ${a} > 0), (0, True))`,
    jax: (a, b) => `jnp.where(${a} > 0, ${b}, 0.0)`,
    torch: (a, b) => `torch.where(${a} > 0, ${b}, 0.0)`,
  },
  clamp: {
    js: (x, lo, hi) => `((v, lo, hi) => (v > hi ? hi : v < lo ? lo : v))(${x}, ${lo}, ${hi})`,
    sympy: (x, lo, hi) => `Piecewise((${hi}, ${x} > ${hi}), (${lo}, ${x} < ${lo}), (${x}, True))`,
    jax: (x, lo, hi) => `jnp.where(${x} > ${hi}, ${hi}, jnp.where(${x} < ${lo}, ${lo}, ${x}))`,
    torch: (x, lo, hi) =>
      `torch.where(${x} > ${hi}, ${hi}, torch.where(${x} < ${lo}, ${lo}, ${x}))`,
  },
  fma: everywhere((x, y, z) => `(${x} * ${y} + ${z})`),
  muladd: everywhere((x, y, z) => `(${x} * ${y} + ${z})`),
}))();

/** Source text of `name(args)` in `target`, or `undefined` when there is no template. */
export function operatorSource(
  target: OperatorSourceTarget,
  name: string,
  args: readonly string[]
): string | undefined {
  return Object.prototype.hasOwnProperty.call(OPERATOR_SOURCE, name)
    ? OPERATOR_SOURCE[name]![target]?.(...args)
    : undefined;
}
