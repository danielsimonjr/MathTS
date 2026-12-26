/** The carrier and decimal interpretation must both be explicit. */
export interface LeanExportOptions {
  type: 'Rat' | 'Int' | 'CommRing';
  decimals: 'exact' | 'reject';
}

/** Generated source and its external symbol map. Conditions remain even after cancellation. */
export interface LeanTerm {
  term: string;
  variables: ReadonlyArray<{ lean: string; name: string }>;
  nonzero: readonly string[];
}

/** Structural subset of expression nodes. Children are checked recursively at runtime. */
interface Input {
  type: string;
  name?: unknown;
  value?: unknown;
  op?: unknown;
  fn?: unknown;
  args?: unknown;
  content?: unknown;
  params?: unknown;
  expr?: unknown;
  isPercentage?: unknown;
}

function checked(node: unknown): Input {
  if (!node || typeof node !== 'object' || !('type' in node) || typeof node.type !== 'string')
    throw new TypeError('Expected a MathTS node');
  return node as Input;
}

function exponent(input: unknown): number {
  const n = checked(input);
  if (n.type === 'ParenthesisNode') return exponent(n.content);
  if (n.type === 'ConstantNode' && typeof n.value === 'number' && Number.isSafeInteger(n.value))
    return n.value;
  if (
    n.type === 'OperatorNode' &&
    n.op === '-' &&
    n.fn === 'unaryMinus' &&
    !n.isPercentage &&
    Array.isArray(n.args) &&
    n.args.length === 1
  )
    return -exponent(n.args[0]);
  throw new TypeError('Expected a literal integer exponent');
}

// Only numbers and bigints reach this routine. Decimal tokens have already been
// rounded by the parser, so exact means the shortest stored decimal spelling.
function numeral(value: unknown, carrier: string, decimals: string): string {
  if (typeof value === 'bigint' || (typeof value === 'number' && Number.isSafeInteger(value)))
    return `(${value} : ${carrier})`;
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    Number.isInteger(value) ||
    carrier !== 'Rat' ||
    decimals !== 'exact'
  )
    throw new TypeError('Unsupported ConstantNode');
  const match = /^(-?\d+)(?:\.(\d+))?(?:e(-?\d+))?$/.exec(String(value));
  if (!match) throw new TypeError('Invalid decimal');
  const [, whole, part = '', power = '0'] = match;
  const places = part.length - Number(power);
  return `((${BigInt(whole + part)} : Rat) / (${10n ** BigInt(places)} : Rat))`;
}

function render(node: unknown, options: LeanExportOptions, params?: readonly unknown[]): LeanTerm {
  const { type, decimals } = options;
  if (type !== 'Rat' && type !== 'Int' && type !== 'CommRing')
    throw new TypeError('Invalid carrier');
  if (decimals !== 'exact' && decimals !== 'reject') throw new TypeError('Invalid decimal policy');
  const carrier = type === 'CommRing' ? 'R' : type;
  const variables = new Map<string, string>();
  const nonzero: string[] = [];
  function bind(name: unknown): string {
    if (typeof name !== 'string') throw new TypeError('Invalid SymbolNode');
    const id = 'x' + variables.size;
    variables.set(name, id);
    return id;
  }
  if (params) {
    for (const name of params) bind(name);
    if (variables.size !== params.length) throw new TypeError('Duplicate parameter');
  }
  function visit(input: unknown): string {
    const n = checked(input);
    if (n.type === 'ConstantNode') return numeral(n.value, carrier, decimals);
    if (n.type === 'ParenthesisNode') return visit(n.content);
    if (n.type === 'SymbolNode') {
      const id = typeof n.name === 'string' ? variables.get(n.name) : undefined;
      if (id) return id;
      if (params) throw new TypeError('Unbound SymbolNode in definition');
      return bind(n.name);
    }
    if (n.type !== 'OperatorNode') throw new TypeError('Unsupported node ' + n.type);
    const { op, fn, args } = n;
    if (!n.isPercentage && Array.isArray(args)) {
      if (args.length === 1) {
        if (op === '-' && fn === 'unaryMinus') return `(-${visit(args[0])})`;
        if (op === '+' && fn === 'unaryPlus') return visit(args[0]);
      }
      if (args.length === 2) {
        const a = visit(args[0]);
        if (op === '^' && fn === 'pow') {
          const k = exponent(args[1]);
          const power = `(${a} ^ (${Math.abs(k)} : Nat))`;
          if (k >= 0) return power;
          if (carrier !== 'Rat') throw new TypeError('Negative power requires Rat');
          nonzero.push(a);
          return `((1 : Rat) / ${power})`;
        }
        const b = visit(args[1]);
        if (op === '/' && fn === 'divide' && carrier === 'Rat') {
          nonzero.push(b);
          return `(${a} / ${b})`;
        }
        if (
          (op === '+' && fn === 'add') ||
          (op === '-' && fn === 'subtract') ||
          (op === '*' && fn === 'multiply')
        )
          return `(${a} ${op} ${b})`;
      }
    }
    throw new TypeError('Unsupported OperatorNode');
  }
  const term = visit(node);
  return { term, variables: Array.from(variables, ([name, lean]) => ({ lean, name })), nonzero };
}

/** Serialize a parsed arithmetic tree. CommRing terms require a type R with Lean.Grind.CommRing. */
export function toLeanTerm(node: Input, options: LeanExportOptions): LeanTerm {
  return render(node, options);
}

/** Generate a closed definition, retaining the original name only in metadata. */
export function toLeanDefinition(
  node: Input,
  options: LeanExportOptions
): LeanTerm & { fn: { lean: string; name: string } } {
  const { type, name, params, expr } = checked(node);
  if (type !== 'FunctionAssignmentNode' || typeof name !== 'string' || !Array.isArray(params))
    throw new TypeError('Expected FunctionAssignmentNode');
  const config = { ...options };
  const body = render(expr, config, params);
  const ring = config.type === 'CommRing';
  const carrier = ring ? 'R' : config.type;
  const binders = body.variables.map((v) => ` (${v.lean} : ${carrier})`).join('');
  const generic = ring ? ' {R : Type} [Lean.Grind.CommRing R]' : '';
  return {
    ...body,
    fn: { lean: 'f0', name },
    term: `def f0${generic}${binders} : ${carrier} := ${body.term}`,
  };
}
