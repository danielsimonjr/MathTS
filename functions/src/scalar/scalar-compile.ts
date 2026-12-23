/**
 * Batch evaluation of {@link ScalarNode} trees over `Float64Array` columns.
 *
 * {@link compileScalar} builds a register tape once; {@link CompiledScalar.evaluate}
 * runs every row with a per-row validity mask aligned with {@link evaluateScalar}.
 *
 * @packageDocumentation
 */

import {
  getScalarBinaryOperator,
  getScalarNaryOperator,
  hasScalarUnaryOperator,
  type ScalarNode,
} from '@danielsimonjr/mathts-expression';
import { derivativeBarriers } from './scalar-differentiability.js';
import { NUMERIC_LITERAL, ScalarEvalError } from './scalar-eval.js';
import {
  TapeRegisters,
  runTapeColumns,
  runTapeRow,
  type TapeInstr,
  type TapeLanes,
  type LaneSweep,
} from './tape-engine/columnwise-tape.js';
import { createReverseSweep, type ScalarAutodiffMode } from './tape-engine/reverse-sweep.js';
import { assertScalarPrecision, type ScalarPrecision } from './tape-engine/scalar-precision.js';

/**
 * Bindings for {@link compileScalar}.
 *
 * `variables` is the column order. `parameters` are free constants supplied
 * to each `evaluate` call (still `symbol` nodes in the tree).
 * `constants` are fixed numbers, for example `{ pi: Math.PI }`.
 *
 * A name may occur in only one of those three. Symbol lookup then follows
 * `evaluateScalar`: parameter, else column, else constant, else a numeric
 * literal spelling (`'2'`, `'-1'`, `'1e-3'`), else a compile-time
 * {@link ScalarEvalError}. `pi` and `e` are not literals.
 *
 * The node must already be a `ScalarNode`. A formula string, a
 * `transcendental` node, or an `abs` node is rejected; normalize with
 * `scalar.from` first.
 *
 * @example
 * ```ts
 * import { compileScalar, scalar } from '@danielsimonjr/mathts-functions';
 * const node = scalar.op('*', [scalar.symbol('x'), scalar.symbol('x')]);
 * compileScalar(node, { variables: ['x'], parameters: ['a'] }).parameters; // ['a']
 * ```
 */
export interface CompileScalarOptions {
  readonly variables: readonly string[];
  readonly parameters?: readonly string[];
  readonly constants?: Readonly<Record<string, number>>;
  /**
   * Width of the arithmetic: 64 (default), 32 or 16. With 32 or 16 every input,
   * constant and operator result is rounded once to that IEEE 754 format, and a
   * result that overflows it makes the row invalid. `+ - * /`, `sqrt` and `fma`
   * are then the correctly rounded operations of the format. Values are still
   * returned in a `Float64Array`. The gradient compilers accept only 64.
   */
  readonly precision?: ScalarPrecision;
  /**
   * Evaluate equal subexpressions once (default `false`). The values, the validity
   * mask and the gradients do not change. It pays for a tree with repeated parts,
   * such as an expanded template or graph expression.
   */
  readonly shareSubexpressions?: boolean;
}

/** Options of {@link compileScalarGradient} and {@link compileScalarVariableGradient}. */
export interface CompileScalarGradientOptions extends CompileScalarOptions {
  /**
   * How the derivatives are calculated. `'forward'` (default) carries one lane per
   * parameter or variable through the tree. `'reverse'` goes back from the result once,
   * whatever their number, and is the faster one from about four of them. The results
   * agree up to rounding.
   */
  readonly autodiff?: ScalarAutodiffMode;
}

/**
 * One batch. `values[i]` equals `evaluateScalar` for that row when `valid[i]`
 * is 1, including a stored `NaN`, `±Infinity`, or `-0` on a bare number or
 * symbol. `values[i]` is `NaN` when `valid[i]` is 0, which is exactly when
 * `evaluateScalar` throws. `allValid` is true when every `valid` byte is 1,
 * including when there are zero rows.
 *
 * @example
 * ```ts
 * import { compileScalar, scalar } from '@danielsimonjr/mathts-functions';
 * const compiled = compileScalar(scalar.call('ln', scalar.symbol('x')), { variables: ['x'] });
 * const { values, valid } = compiled.evaluate([new Float64Array([1, -1])]);
 * [...valid]; // [1, 0]
 * values[1]; // NaN
 * ```
 */
export interface ScalarBatchResult {
  readonly values: Float64Array;
  readonly valid: Uint8Array;
  readonly allValid: boolean;
}

/**
 * A compiled scalar. `variables` and `parameters` are copies made at compile time.
 *
 * @example
 * ```ts
 * import { compileScalar, scalar } from '@danielsimonjr/mathts-functions';
 * const compiled = compileScalar(
 *   scalar.op('*', [scalar.symbol('x'), scalar.symbol('x')]),
 *   { variables: ['x'] }
 * );
 * [...compiled.evaluate([new Float64Array([2, 3])]).values]; // [4, 9]
 * compiled.evaluateRow([2]); // 4
 * ```
 */
export interface CompiledScalar {
  readonly variables: readonly string[];
  readonly parameters: readonly string[];
  /**
   * Evaluate every row. Does not throw because a row is non-finite.
   * Throws {@link ScalarEvalError} for a column or parameter mismatch, a bad
   * `out` length, or a non-number parameter or row binding that is not a
   * `Float64Array` column.
   * When `out.length ===` the row count, `values` is `out` and no second value
   * buffer is allocated.
   *
   * @example
   * ```ts
   * import { compileScalar, scalar } from '@danielsimonjr/mathts-functions';
   * const compiled = compileScalar(
   *   scalar.op('*', [scalar.symbol('x'), scalar.symbol('x')]),
   *   { variables: ['x'] }
   * );
   * [...compiled.evaluate([new Float64Array([2, 3])]).values].join(','); // '4,9'
   * ```
   */
  evaluate(
    columns: readonly Float64Array[],
    params?: ArrayLike<number>,
    out?: Float64Array
  ): ScalarBatchResult;
  /**
   * One row, in `variables` order. Returns the same number `evaluateScalar`
   * would, including non-finite bare values. Throws {@link ScalarEvalError}
   * when the row is invalid or the binding is the wrong shape.
   *
   * @example
   * ```ts
   * import { compileScalar, scalar, ScalarEvalError } from '@danielsimonjr/mathts-functions';
   * const compiled = compileScalar(scalar.call('ln', scalar.symbol('x')), { variables: ['x'] });
   * try {
   *   compiled.evaluateRow([-1]);
   * } catch (e) {
   *   e instanceof ScalarEvalError; // true — 'compileScalar: row produced a non-finite value.'
   * }
   * ```
   */
  evaluateRow(row: ArrayLike<number>, params?: ArrayLike<number>): number;
}

/**
 * Batch primal values and exact parameter gradients of a compiled scalar.
 * `grad[r * nParams + p]` is ∂f/∂`parameters[p]` at row `r`. Uses the same
 * register tape as {@link compileScalar} with one forward lane per parameter.
 *
 * @example
 * ```ts
 * import { compileScalarGradient, scalar } from '@danielsimonjr/mathts-functions';
 * const node = scalar.op('+', [
 *   scalar.op('*', [scalar.symbol('a'), scalar.symbol('x')]),
 *   scalar.symbol('b'),
 * ]);
 * const g = compileScalarGradient(node, { variables: ['x'], parameters: ['a', 'b'] });
 * const { values, grad } = g.evaluate([new Float64Array([3])], [2, -1]);
 * values[0]; // 5
 * [...grad]; // 3, 1 — ∂/∂a = x, ∂/∂b = 1
 * ```
 */
export interface CompiledScalarGradient {
  readonly variables: readonly string[];
  readonly parameters: readonly string[];
  /**
   * Evaluate every row. Invalid rows store `NaN` in `values` and every
   * gradient entry for that row. The `valid` mask matches {@link compileScalar}
   * (primal evaluation only). When a parameter partial is not finite the row
   * stays valid and the affected gradient entries are `NaN`; the fitter treats
   * non-finite Jacobian entries as a failed step.
   *
   * @example
   * ```ts
   * import { compileScalarGradient, scalar } from '@danielsimonjr/mathts-functions';
   * const node = scalar.op('+', [
   *   scalar.op('*', [scalar.symbol('a'), scalar.symbol('x')]),
   *   scalar.symbol('b'),
   * ]);
   * const compiled = compileScalarGradient(node, {
   *   variables: ['x'],
   *   parameters: ['a', 'b'],
   * });
   * const outV = new Float64Array(1);
   * const outG = new Float64Array(2);
   * compiled.evaluate([new Float64Array([3])], [2, -1], { values: outV, grad: outG });
   * outV[0]; // 5
   * [...outG]; // 3, 1
   * ```
   */
  evaluate(
    columns: readonly Float64Array[],
    params: ArrayLike<number>,
    out?: { values?: Float64Array; grad?: Float64Array }
  ): ScalarBatchResult & { readonly grad: Float64Array };
}

/**
 * Batch primal values and exact input-variable gradients of a compiled scalar.
 * `grad[r * nVars + v]` is ∂f/∂`variables[v]` at row `r`. Uses the same
 * register tape as {@link compileScalar} with one forward lane per variable.
 *
 * @example
 * ```ts
 * import { compileScalarVariableGradient, scalar } from '@danielsimonjr/mathts-functions';
 * const node = scalar.op('+', [
 *   scalar.op('*', [scalar.symbol('x'), scalar.symbol('y')]),
 *   scalar.op('^', [scalar.symbol('x'), scalar.number(2)]),
 * ]);
 * const g = compileScalarVariableGradient(node, { variables: ['x', 'y'] });
 * const { values, grad } = g.evaluate([new Float64Array([3]), new Float64Array([2])]);
 * values[0]; // 15
 * [...grad]; // 8, 3 — ∂/∂x = y + 2x, ∂/∂y = x
 * ```
 */
export interface CompiledScalarVariableGradient {
  readonly variables: readonly string[];
  readonly parameters: readonly string[];
  /**
   * Evaluate every row. Invalid rows store `NaN` in `values` and every
   * gradient entry for that row. The `valid` mask matches {@link compileScalar}
   * (primal evaluation only). When a variable partial is non-finite on a valid
   * primal row (for example `sqrt(x)` at `x = 0`), the row stays valid and the
   * affected gradient entries are `NaN`.
   */
  evaluate(
    columns: readonly Float64Array[],
    params?: ArrayLike<number>,
    out?: { values?: Float64Array; grad?: Float64Array }
  ): ScalarBatchResult & { readonly grad: Float64Array };
}

/** Options for {@link evalDiffTreeArray}. */
export interface EvalDiffTreeArrayOptions extends CompileScalarGradientOptions {
  /** Parameter values aligned with `parameters`. Optional when `parameters` is empty. */
  readonly params?: ArrayLike<number>;
  /**
   * Optional 0-based variable index (SymbolicRegression.jl `direction`).
   * When provided, `grad` has length `nRows` with `grad[r] = ∂f/∂variables[direction]`.
   * When omitted, `grad` has length `nRows * variables.length` in row-major order.
   */
  readonly direction?: number;
}

function isScalarNode(value: unknown): value is ScalarNode {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const kind = (value as { kind?: unknown }).kind;
  return kind === 'number' || kind === 'symbol' || kind === 'op' || kind === 'call';
}

function assertScalarNode(node: unknown, messagePrefix: string): ScalarNode {
  if (!isScalarNode(node)) {
    const kind =
      node === null || Array.isArray(node) || typeof node !== 'object'
        ? undefined
        : (node as { kind?: unknown }).kind;
    throw new ScalarEvalError(`${messagePrefix} node kind '${String(kind)}' is not a ScalarNode`);
  }
  return node;
}

function assertNoDuplicateNames(names: readonly string[], messagePrefix: string): void {
  for (const name of names) {
    if (names.indexOf(name) !== names.lastIndexOf(name)) {
      throw new ScalarEvalError(`${messagePrefix} symbol '${name}' is listed more than once`);
    }
  }
}

/**
 * M3 kept `evaluateScalar:` on unbound-symbol / unknown-fn / `^` arity so
 * `scalar-compile.test.ts` continues to match those strings. Gradient compile
 * uses `compileScalarGradient:` for the same conditions.
 */
function evalStylePrefix(messagePrefix: string): string {
  return messagePrefix === 'compileScalar:' ? 'evaluateScalar:' : messagePrefix;
}

function isFloat64ArrayColumn(col: unknown): col is Float64Array {
  if (col instanceof Float64Array) return true;
  return ArrayBuffer.isView(col) && (col as Float64Array).constructor.name === 'Float64Array';
}

interface CompileCtx {
  readonly variables: readonly string[];
  readonly parameters: readonly string[];
  readonly constants: Readonly<Record<string, number>>;
  readonly messagePrefix: string;
  readonly tape: TapeInstr[];
  /** Register of each instruction already emitted; set when subexpressions are shared. */
  readonly emitted: Map<string, number> | undefined;
  nextReg: number;
}

type WithoutDest<T> = T extends unknown ? Omit<T, 'dest'> : never;

/**
 * Appends one instruction and returns its register. With sharing on, an equal
 * instruction on equal registers is an equal subexpression, so the register of the
 * first one is returned and nothing is appended.
 */
function emit(ctx: CompileCtx, instr: WithoutDest<TapeInstr>): number {
  let key: string | undefined;
  if (ctx.emitted !== undefined) {
    // JSON has no -0, NaN or infinity: name a constant by its text and its sign.
    key =
      instr.tag === 'const'
        ? `const ${Object.is(instr.value, -0) ? '-0' : instr.value}`
        : JSON.stringify(instr);
    const known = ctx.emitted.get(key);
    if (known !== undefined) return known;
  }
  const dest = ctx.nextReg++;
  ctx.tape.push({ ...instr, dest });
  if (key !== undefined) ctx.emitted!.set(key, dest);
  return dest;
}

function bindSymbol(ctx: CompileCtx, name: string): number {
  const inVars = ctx.variables.indexOf(name);
  const inParams = ctx.parameters.indexOf(name);
  const inConsts = Object.prototype.hasOwnProperty.call(ctx.constants, name);
  const hits = (inVars >= 0 ? 1 : 0) + (inParams >= 0 ? 1 : 0) + (inConsts ? 1 : 0);
  if (hits >= 2) {
    throw new ScalarEvalError(`${ctx.messagePrefix} symbol '${name}' is listed more than once`);
  }
  if (inParams >= 0) return emit(ctx, { tag: 'param', index: inParams });
  if (inVars >= 0) return emit(ctx, { tag: 'column', index: inVars });
  if (inConsts) {
    const value = ctx.constants[name];
    if (typeof value !== 'number') {
      throw new ScalarEvalError(`${ctx.messagePrefix} constant '${name}' is not a number`);
    }
    return emit(ctx, { tag: 'const', value });
  }
  if (NUMERIC_LITERAL.test(name)) {
    const literal = Number(name);
    if (Number.isFinite(literal)) return emit(ctx, { tag: 'const', value: literal });
  }
  throw new ScalarEvalError(
    `${evalStylePrefix(ctx.messagePrefix)} symbol '${name}' has no value (not in scope, not a numeric literal).`
  );
}

/** Emits the instructions of `node` and returns the register that holds its value. */
function compileNode(ctx: CompileCtx, node: ScalarNode): number {
  const canonical = assertScalarNode(node, ctx.messagePrefix);
  switch (canonical.kind) {
    case 'number':
      return emit(ctx, { tag: 'const', value: canonical.value });
    case 'symbol':
      return bindSymbol(ctx, canonical.name);
    case 'call': {
      if (!hasScalarUnaryOperator(canonical.fn)) {
        throw new ScalarEvalError(
          `${evalStylePrefix(ctx.messagePrefix)} unknown scalar function '${String(canonical.fn)}'.`
        );
      }
      return emit(ctx, { tag: 'unary', fn: canonical.fn, arg: compileNode(ctx, canonical.arg) });
    }
    case 'op': {
      const { op, args } = canonical;
      const spec = getScalarBinaryOperator(op) ?? getScalarNaryOperator(op);
      if (spec === undefined) {
        throw new ScalarEvalError(
          `${evalStylePrefix(ctx.messagePrefix)} unknown scalar operator '${String(op)}'.`
        );
      }
      if (spec.exactArity && args.length !== spec.arity) {
        throw new ScalarEvalError(
          `${evalStylePrefix(ctx.messagePrefix)} '${op}' needs exactly ${spec.arity} args, got ${args.length}.`
        );
      }
      if (spec.arity !== 2) {
        return emit(ctx, { tag: 'nary', op, args: args.map((arg) => compileNode(ctx, arg)) });
      }
      if (args.length === 0) {
        const value = getScalarBinaryOperator(op)?.emptyIdentity ?? 0;
        return emit(ctx, { tag: 'const', value });
      }
      if (args.length === 1) {
        if (op === '-') {
          // One-argument `-` negates, as `(-1) * x` (scalar-eval.ts evalOp).
          const left = emit(ctx, { tag: 'const', value: -1 });
          return emit(ctx, { tag: 'bin', op: '*', left, right: compileNode(ctx, args[0]!) });
        }
        return emit(ctx, { tag: 'mov', src: compileNode(ctx, args[0]!) });
      }
      let left = compileNode(ctx, args[0]!);
      for (const arg of args.slice(1)) {
        left = emit(ctx, { tag: 'bin', op, left, right: compileNode(ctx, arg) });
      }
      return left;
    }
  }
}

/**
 * Compile `node` once. Unknown symbols and a `^` that does not have two
 * arguments throw {@link ScalarEvalError} here, not per row.
 * The compiled object is synchronous and not reentrant: one `evaluate` must
 * finish before the next starts on that object (the scratch tape is reused).
 *
 * @example
 * ```ts
 * import { compileScalar, scalar } from '@danielsimonjr/mathts-functions';
 * const node = scalar.op('*', [scalar.symbol('x'), scalar.symbol('x')]);
 * const compiled = compileScalar(node, { variables: ['x'] });
 * [...compiled.evaluate([new Float64Array([2, 3])]).values]; // [4, 9]
 * ```
 */
function checkCompileParams(
  params: ArrayLike<number> | undefined,
  parameters: readonly string[],
  messagePrefix: string
): number[] {
  const nParams = parameters.length;
  if (params === undefined) {
    if (nParams > 0) {
      throw new ScalarEvalError(`${messagePrefix} expected ${nParams} parameters, got 0`);
    }
    return [];
  }
  if (params.length !== nParams) {
    throw new ScalarEvalError(
      `${messagePrefix} expected ${nParams} parameters, got ${params.length}`
    );
  }
  for (let i = 0; i < nParams; i++) {
    if (typeof params[i] !== 'number') {
      throw new ScalarEvalError(`${messagePrefix} parameter ${i} is not a number`);
    }
  }
  return params as number[];
}

function compileRowCount(
  columns: readonly Float64Array[],
  variables: readonly string[],
  messagePrefix: string
): number {
  const nVars = variables.length;
  if (columns.length !== nVars) {
    throw new ScalarEvalError(`${messagePrefix} expected ${nVars} columns, got ${columns.length}`);
  }
  for (let i = 0; i < columns.length; i++) {
    if (!isFloat64ArrayColumn(columns[i])) {
      throw new ScalarEvalError(`${messagePrefix} column ${i} must be a Float64Array`);
    }
  }
  if (nVars === 0) return 1;
  const n = columns[0]!.length;
  for (let i = 1; i < columns.length; i++) {
    if (columns[i]!.length !== n) {
      throw new ScalarEvalError(`${messagePrefix} columns must have the same length`);
    }
  }
  return n;
}

/**
 * Run a compiled register tape over every row. Shared by {@link compileScalar} and the
 * scalar batch worker (M14); not re-exported from the package barrel.
 */
export function evaluateScalarTape(
  tape: readonly TapeInstr[],
  rootReg: number,
  nRegs: number,
  columns: readonly Float64Array[],
  variables: readonly string[],
  params: ArrayLike<number>,
  parameters: readonly string[],
  messagePrefix: string,
  out?: Float64Array,
  registers: TapeRegisters = new TapeRegisters(nRegs),
  precision: ScalarPrecision = 64
): ScalarBatchResult {
  const n = compileRowCount(columns, variables, messagePrefix);
  const boundParams = checkCompileParams(params, parameters, messagePrefix);
  const values = outputBuffer(out, n, `${messagePrefix} out length`, `row count ${n}`);
  const valid = new Uint8Array(n);
  const allValid = runTapeColumns(
    tape,
    rootReg,
    registers,
    columns,
    boundParams,
    n,
    values,
    valid,
    precision
  );
  return { values, valid, allValid };
}

/** The caller's buffer after a length check, or a new one. */
function outputBuffer(
  given: Float64Array | undefined,
  length: number,
  label: string,
  expected: string
): Float64Array {
  if (given === undefined) return new Float64Array(length);
  if (given.length !== length) {
    throw new ScalarEvalError(`${label} ${given.length} does not match ${expected}`);
  }
  return given;
}

/**
 * Validates a scalar tree and compiles it to a register tape with its root register, register count, variables and parameters.
 */
export function buildTape(
  node: ScalarNode,
  options: CompileScalarOptions,
  messagePrefix: string
): {
  tape: readonly TapeInstr[];
  rootReg: number;
  nRegs: number;
  variables: string[];
  parameters: string[];
} {
  const canonical = assertScalarNode(node, messagePrefix);
  const variables = options.variables.slice();
  const parameters = (options.parameters ?? []).slice();
  const constants = options.constants ?? {};
  assertNoDuplicateNames(variables, messagePrefix);
  assertNoDuplicateNames(parameters, messagePrefix);
  const ctx: CompileCtx = {
    variables,
    parameters,
    constants,
    messagePrefix,
    tape: [],
    emitted: options.shareSubexpressions === true ? new Map() : undefined,
    nextReg: 0,
  };
  const rootReg = compileNode(ctx, canonical);
  return {
    tape: ctx.tape,
    rootReg,
    nRegs: ctx.nextReg,
    variables,
    parameters,
  };
}

/** Compiles a scalar tree into an evaluator that reads column arrays. */
export function compileScalar(node: ScalarNode, options: CompileScalarOptions): CompiledScalar {
  const messagePrefix = 'compileScalar:';
  const precision = options.precision ?? 64;
  assertScalarPrecision(precision, messagePrefix);
  const { tape, rootReg, nRegs, variables, parameters } = buildTape(node, options, messagePrefix);
  const registers = new TapeRegisters(nRegs);
  const rowRegisters = new Float64Array(nRegs);

  return {
    variables,
    parameters,
    evaluate(columns, params, out) {
      return evaluateScalarTape(
        tape,
        rootReg,
        nRegs,
        columns,
        variables,
        params ?? [],
        parameters,
        messagePrefix,
        out,
        registers,
        precision
      );
    },
    evaluateRow(row, params) {
      const nVars = variables.length;
      if (row.length !== nVars) {
        throw new ScalarEvalError(
          `compileScalar: expected ${nVars} row entries, got ${row.length}`
        );
      }
      for (let i = 0; i < nVars; i++) {
        if (typeof row[i] !== 'number') {
          throw new ScalarEvalError(`compileScalar: row entry ${i} is not a number`);
        }
      }
      const boundParams = checkCompileParams(params, parameters, messagePrefix);
      const value = runTapeRow(tape, rootReg, rowRegisters, row, boundParams, precision);
      if (value === undefined) {
        throw new ScalarEvalError('compileScalar: row produced a non-finite value.');
      }
      return value;
    },
  };
}

/** The gradient compilers work in double precision only. */
function assertDoublePrecision(options: CompileScalarOptions, messagePrefix: string): void {
  if (options.precision === undefined) return;
  assertScalarPrecision(options.precision, messagePrefix);
  if (options.precision !== 64) {
    throw new RangeError(`${messagePrefix} precision ${options.precision} has no gradient; use 64`);
  }
}

/** Throws when a gradient lane would go through an operator that has no `gradient`. */
function assertDifferentiable(
  node: ScalarNode,
  names: readonly string[],
  messagePrefix: string
): void {
  const { gradientless } = derivativeBarriers(node, names);
  if (gradientless !== undefined) {
    throw new ScalarEvalError(
      `${messagePrefix} operator '${gradientless}' has no gradient; define it with 'gradient'`
    );
  }
}

/** The reverse sweep of a tape, or `undefined` for lanes. */
function laneSweep(
  mode: ScalarAutodiffMode | undefined,
  tape: readonly TapeInstr[],
  rootReg: number,
  target: TapeLanes['target'],
  messagePrefix: string
): LaneSweep | undefined {
  if (mode === undefined || mode === 'forward') return undefined;
  if (mode !== 'reverse') {
    throw new RangeError(
      `${messagePrefix} autodiff must be 'forward' or 'reverse', got '${String(mode)}'`
    );
  }
  return createReverseSweep(tape, rootReg, target);
}

function evaluateGradientTape(
  tape: readonly TapeInstr[],
  registers: TapeRegisters,
  rootReg: number,
  columns: readonly Float64Array[],
  variables: readonly string[],
  params: ArrayLike<number> | undefined,
  parameters: readonly string[],
  target: TapeLanes['target'],
  sweep: LaneSweep | undefined,
  messagePrefix: string,
  out?: { values?: Float64Array; grad?: Float64Array }
): ScalarBatchResult & { readonly grad: Float64Array } {
  const n = compileRowCount(columns, variables, messagePrefix);
  const boundParams = checkCompileParams(params, parameters, messagePrefix);
  const count = target === 'param' ? parameters.length : variables.length;
  const values = outputBuffer(
    out?.values,
    n,
    `${messagePrefix} out values length`,
    `row count ${n}`
  );
  const grad = outputBuffer(
    out?.grad,
    n * count,
    `${messagePrefix} out grad length`,
    `${n * count}`
  );
  const valid = new Uint8Array(n);
  const allValid = runTapeColumns(
    tape,
    rootReg,
    registers,
    columns,
    boundParams,
    n,
    values,
    valid,
    64,
    count === 0
      ? undefined
      : { count, target, out: grad, ...(sweep === undefined ? {} : { sweep }) }
  );
  return { values, valid, allValid, grad };
}

/**
 * Compile `node` once for batch primal values and exact parameter gradients.
 * Shares the M3 register tape; adds one forward lane per parameter via
 * the unified scalar operator registry. Not reentrant.
 *
 * @example
 * ```ts
 * import { compileScalarGradient, scalar } from '@danielsimonjr/mathts-functions';
 * const node = scalar.op('+', [
 *   scalar.op('*', [scalar.symbol('a'), scalar.symbol('x')]),
 *   scalar.symbol('b'),
 * ]);
 * const g = compileScalarGradient(node, { variables: ['x'], parameters: ['a', 'b'] });
 * const { values, grad } = g.evaluate([new Float64Array([3])], [2, -1]);
 * values[0]; // 5
 * [...grad]; // 3, 1
 * ```
 */
export function compileScalarGradient(
  node: ScalarNode,
  options: CompileScalarGradientOptions
): CompiledScalarGradient {
  const messagePrefix = 'compileScalarGradient:';
  assertDoublePrecision(options, messagePrefix);
  assertDifferentiable(node, options.parameters ?? [], messagePrefix);
  const { tape, rootReg, nRegs, variables, parameters } = buildTape(node, options, messagePrefix);
  const registers = new TapeRegisters(nRegs);
  const sweep = laneSweep(options.autodiff, tape, rootReg, 'param', messagePrefix);

  return {
    variables,
    parameters,
    evaluate(columns, params, out) {
      return evaluateGradientTape(
        tape,
        registers,
        rootReg,
        columns,
        variables,
        params,
        parameters,
        'param',
        sweep,
        messagePrefix,
        out
      );
    },
  };
}

/**
 * Compile `node` once for batch primal values and exact analytical gradients
 * with respect to input feature `variables`. Shares the M3 register tape and
 * {@link DUAL_UNARY_RULES}; one forward tangent lane per variable. Not reentrant.
 *
 * @param node - Canonical {@link ScalarNode} expression tree.
 * @param options - Variable, parameter, and constant bindings.
 * @returns A compiled evaluator returning primal `values`, `valid`, `allValid`,
 *   and row-major input Jacobian `grad` (`grad[r * nVars + v] = ∂f/∂variables[v]`).
 *
 * @example
 * ```ts
 * import { compileScalarVariableGradient, scalar } from '@danielsimonjr/mathts-functions';
 * const node = scalar.call('sin', scalar.op('*', [scalar.symbol('a'), scalar.symbol('x')]));
 * const g = compileScalarVariableGradient(node, { variables: ['x'], parameters: ['a'] });
 * const { values, grad } = g.evaluate([new Float64Array([0])], [2]);
 * values[0]; // 0
 * grad[0]; // 2 — a * cos(a * x)
 * ```
 */
export function compileScalarVariableGradient(
  node: ScalarNode,
  options: CompileScalarGradientOptions
): CompiledScalarVariableGradient {
  const messagePrefix = 'compileScalarVariableGradient:';
  assertDoublePrecision(options, messagePrefix);
  assertDifferentiable(node, options.variables, messagePrefix);
  const { tape, rootReg, nRegs, variables, parameters } = buildTape(node, options, messagePrefix);
  const registers = new TapeRegisters(nRegs);
  const sweep = laneSweep(options.autodiff, tape, rootReg, 'variable', messagePrefix);

  return {
    variables,
    parameters,
    evaluate(columns, params, out) {
      return evaluateGradientTape(
        tape,
        registers,
        rootReg,
        columns,
        variables,
        params ?? [],
        parameters,
        'variable',
        sweep,
        messagePrefix,
        out
      );
    },
  };
}

/**
 * Evaluate a scalar tree and its analytical derivative(s) with respect to input
 * variables over columnar `Float64Array` data (`eval_diff_tree_array`).
 *
 * When `options.direction` is omitted, `grad` is the full row-major Jacobian
 * (`nRows * variables.length`). When `options.direction` is a valid variable
 * index `0 <= direction < variables.length`, `grad` has length `nRows` with
 * `grad[r] = ∂f/∂variables[direction]`.
 *
 * @param node - Canonical {@link ScalarNode} expression tree.
 * @param columns - Input feature columns aligned with `options.variables`.
 * @param options - Bindings, optional `params`, and optional `direction` index.
 * @returns Primal batch values, validity mask, and variable derivative array.
 * @throws TypeError when `options.direction` is defined and not a number.
 * @throws RangeError when `options.direction` is not an integer in `[0, variables.length)`.
 *
 * @example
 * ```ts
 * import { evalDiffTreeArray, scalar } from '@danielsimonjr/mathts-functions';
 * const node = scalar.op('+', [
 *   scalar.op('^', [scalar.symbol('x'), scalar.number(2)]),
 *   scalar.op('*', [scalar.number(3), scalar.symbol('y')]),
 * ]);
 * const res = evalDiffTreeArray(node, [new Float64Array([2, 4]), new Float64Array([1, 5])], {
 *   variables: ['x', 'y'],
 *   direction: 0,
 * });
 * [...res.grad]; // [4, 8] — ∂/∂x = 2x
 * ```
 */
export function evalDiffTreeArray(
  node: ScalarNode,
  columns: readonly Float64Array[],
  options: EvalDiffTreeArrayOptions
): ScalarBatchResult & { readonly grad: Float64Array } {
  const { direction, params, ...compileOpts } = options;
  if (direction !== undefined) {
    if (typeof direction !== 'number') {
      throw new TypeError(
        `evalDiffTreeArray: direction must be an integer variable index, got ${typeof direction}`
      );
    }
    if (
      !Number.isInteger(direction) ||
      direction < 0 ||
      direction >= compileOpts.variables.length
    ) {
      throw new RangeError(
        `evalDiffTreeArray: direction must be an integer in [0, ${compileOpts.variables.length}), got ${direction}`
      );
    }
  }
  const compiled = compileScalarVariableGradient(node, compileOpts);
  const full = compiled.evaluate(columns, params);
  if (direction === undefined) {
    return full;
  }
  const nVars = compileOpts.variables.length;
  const nRows = full.values.length;
  const directional = new Float64Array(nRows);
  for (let r = 0; r < nRows; r++) {
    directional[r] = full.grad[r * nVars + direction]!;
  }
  return {
    values: full.values,
    valid: full.valid,
    allValid: full.allValid,
    grad: directional,
  };
}
