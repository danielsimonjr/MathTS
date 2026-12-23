/**
 * A worksheet: text that is read from top to bottom, in which each statement is a region with a
 * result of its own, as in Mathcad.
 *
 * @packageDocumentation
 */

import { compile } from '../compiler/compile.js';
import { WORKSHEET_INDEXING } from '../compiler/index-origin.js';
import { getDefaultMathScope } from '../evaluator/default-math-scope.js';
import { validateAst } from '../evaluator/evaluate.js';
import { isFunctionNode, isSymbolNode } from '../guards/is.js';
import type { MathNode } from '../node/Node.js';
import { isWorksheetNode } from '../node/worksheet-node-shape.js';
import { createParse, type ParseOptions } from '../parsing/parse.js';
import { MAX_WORKSHEET_ITERATIONS } from '../sandbox/limits.js';
import { sanitizeEvaluateResult, trustedMathFunctions } from '../sandbox/safe-result.js';
import { LIST_INDEXING } from './array-functions.js';
import { singleValueNames } from './free-names.js';
import { installWorksheetHost, worksheetHooks, type WorksheetHost } from './hooks.js';
import { countedLoop, withIterationBudget } from './iteration-limit.js';
import { worksheetOperators } from './operators.js';
import { RangeVariable } from './range-variable.js';
import { readRegions, type Region } from './regions.js';
import {
  DEFAULT_SYSTEM_VARIABLES,
  SYSTEM_VARIABLE_NAMES,
  type SystemVariables,
} from './system-variables.js';
import { WorksheetError, WorksheetScope, type TraceStep } from './worksheet-scope.js';

/** Files that include each other can nest this deep. */
const MAX_INCLUDE_DEPTH = 32;

/** Options of a {@link Worksheet}. */
export interface WorksheetOptions {
  /** Values for the system variables. `ORIGIN: 0` counts indexes from 0, as Mathcad does. */
  readonly system?: Partial<SystemVariables>;
  /** Definitions that are there before the first region. */
  readonly variables?: Readonly<Record<string, unknown>>;
  /** Iterations that all loops of one `run` may take together. Default 1,000,000. */
  readonly maxIterations?: number;
  /** Gives the text of the worksheet that `include("name")` asks for. */
  readonly include?: (name: string) => string;
  /** The functions and constants that expressions use. Default: the scope of `evaluate`. */
  readonly math?: Readonly<Record<string, unknown>>;
  /** More functions for the namespace; they replace functions of the same name. */
  readonly functions?: Readonly<Record<string, unknown>>;
  /** Derivatives, integrals, limits and symbolic evaluation of the host. */
  readonly host?: WorksheetHost;
  /** The parse function. Default: a parser with the default node classes. */
  readonly parse?: (text: string, options: ParseOptions) => MathNode;
}

/** The values of a region that uses range variables: one row per combination of their values. */
export interface RangeTable {
  /** The names of the range variables, in the order they appear. */
  readonly variables: readonly string[];
  /** The values of the range variables, followed by the value of the expression. */
  readonly rows: ReadonlyArray<readonly unknown[]>;
}

/** The result of one region. */
export interface RegionResult {
  /** The text of the region. */
  readonly source: string;
  readonly kind: 'definition' | 'value' | 'include' | 'syntax';
  /** The name that a definition gives a value. */
  readonly name?: string;
  /** False when a `;` ends the region, which asks not to show it. */
  readonly visible: boolean;
  /** The value. For a range variable, or an expression that uses one, the list of its values. */
  readonly value?: unknown;
  /** The values with those of the range variables. */
  readonly table?: RangeTable;
  /** Why the region has no value. */
  readonly error?: Error;
  /** For an error: the way from this region back to the region where the error started. */
  readonly trace?: readonly TraceStep[];
  /** For an `include`: the results of its regions. */
  readonly regions?: readonly RegionResult[];
}

/** The results of {@link Worksheet.run}. */
export interface WorksheetReport {
  /** True when no region failed. */
  readonly ok: boolean;
  readonly regions: readonly RegionResult[];
}

/** The definition in a region, without the `global` around it. */
function definitionIn(node: MathNode): { node: MathNode; name?: string } {
  if (isWorksheetNode(node)) {
    if (node.kind === 'global') return definitionIn(node.args[0] as MathNode);
    if (node.kind === 'element') return { node, name: node.name };
    return { node };
  }
  const n = node as {
    isAssignmentNode?: boolean;
    isFunctionAssignmentNode?: boolean;
    object?: { name?: unknown };
    name?: unknown;
  };
  const name =
    n.isAssignmentNode === true
      ? n.object?.name
      : n.isFunctionAssignmentNode === true
        ? n.name
        : undefined;
  return typeof name === 'string' ? { node, name } : { node };
}

/** The file name in `include("name")`, or `undefined` for another region. */
function includedName(node: MathNode): string | undefined {
  if (!isFunctionNode(node) || !isSymbolNode(node.fn) || node.fn.name !== 'include') {
    return undefined;
  }
  const { value } = (node.args[0] ?? {}) as { value?: unknown };
  if (node.args.length !== 1 || typeof value !== 'string') {
    throw new TypeError('include takes the name of a worksheet: include("name")');
  }
  return value;
}

/** A copy of a namespace that keeps the getters of the live constants. */
function copyNamespace(math: Readonly<Record<string, unknown>>): Record<string, unknown> {
  const copy: Record<string, unknown> = Object.defineProperties(
    {},
    Object.getOwnPropertyDescriptors(math)
  );
  for (const name of Object.keys(copy)) {
    Object.defineProperty(copy, name, { configurable: true });
  }
  return copy;
}

/**
 * Definitions, programs and results in the notation of Mathcad.
 *
 * A worksheet keeps its definitions from one `run` to the next. Every expression runs in the
 * sandbox of `evaluate`: it can define names, but it cannot build code, write to a property or
 * reach a host object. The syntax is that of `evaluate` with these additions:
 *
 * - `x := 2`, `f(x) := x^2`, `v[i] := 2 i` define; `x ≡ 2` or `global x := 2` defines for the whole
 *   worksheet, also for the regions above it.
 * - `i := 1..5` and `t := 0, 0.1..1` are range variables: a region that uses one runs once per
 *   value.
 * - `program { ... }` has local variables, `if`/`else`, `for i ∈ 1..n`, `while`, `break`,
 *   `continue`, `return` and `try ... on error ...`. A loop or a branch on its own is a program.
 * - `∑(e, k, 1, n)`, `∏(...)`, `∫(e, x, a, b)`, `∂(e, x)`, `lim(e, x, a)`, `f'(x)`, `x ∈ S`, `r∠φ`,
 *   `vectorize(e)`, and `e → simplify` for a symbolic result.
 * - `include("name")` runs another worksheet in place.
 *
 * Indexes count from `ORIGIN`, which is 1 unless the worksheet sets it.
 *
 * @example
 * ```ts
 * const sheet = createWorksheet();
 * sheet.evaluate('i := 1..4; x[i] := i^2; ∑(x[k], k, 1, 4)'); // 30
 * sheet.get('x'); // [1, 4, 9, 16]
 * ```
 */
export class Worksheet {
  readonly #math: Record<string, unknown>;
  readonly #scope = new WorksheetScope();
  readonly #parse: (text: string) => MathNode;
  readonly #include: ((name: string) => string) | undefined;
  readonly #maxIterations: number;
  readonly #trusted: Set<unknown>;
  readonly #system: SystemVariables;
  readonly #variables: Readonly<Record<string, unknown>>;
  readonly #including: string[] = [];

  constructor(options: WorksheetOptions = {}) {
    const {
      math,
      functions,
      host,
      parse,
      include,
      maxIterations = MAX_WORKSHEET_ITERATIONS,
    } = options;
    if (!Number.isInteger(maxIterations) || maxIterations < 1) {
      throw new RangeError('maxIterations must be a positive integer');
    }
    const namespace = copyNamespace(math ?? { ...getDefaultMathScope(), ...LIST_INDEXING });
    const add = (more: Readonly<Record<string, unknown>>): void => {
      for (const [name, value] of Object.entries(more)) {
        Object.defineProperty(namespace, name, {
          value,
          enumerable: true,
          configurable: true,
          writable: true,
        });
      }
    };
    add(worksheetOperators(copyNamespace(namespace)));
    if (functions !== undefined) add(functions);
    Object.defineProperty(namespace, WORKSHEET_INDEXING, { value: true });
    installWorksheetHost(namespace, host ?? {});

    const parser = parse ?? createParse();
    this.#math = namespace;
    this.#parse = (text) => parser(text, { worksheet: true });
    this.#include = include;
    this.#maxIterations = maxIterations;
    this.#trusted = trustedMathFunctions(namespace);
    this.#system = { ...DEFAULT_SYSTEM_VARIABLES, ...options.system };
    for (const name of Object.keys(this.#system)) {
      if (!SYSTEM_VARIABLE_NAMES.has(name)) {
        throw new TypeError(`unknown system variable "${name}"`);
      }
    }
    this.#variables = { ...options.variables };
    this.clear();
  }

  /** The value of a name, or `undefined`. A range variable gives the list of its values. */
  get(name: string): unknown {
    return this.#scope.has(name) ? this.#publicValue(this.#scope.get(name)) : undefined;
  }

  /** Define a name from the host. */
  set(name: string, value: unknown): void {
    if (typeof name !== 'string' || !/^[\p{L}_$][\p{L}\p{N}_$]*$/u.test(name)) {
      throw new TypeError(`invalid variable name "${String(name)}"`);
    }
    this.#scope.set(name, value);
  }

  /** The names that have a value, without the system variables. */
  names(): string[] {
    return [...this.#scope.keys()].filter((name) => !SYSTEM_VARIABLE_NAMES.has(name));
  }

  /** Go back to the state before the first region: the system variables and the option `variables`. */
  clear(): void {
    this.#scope.clear();
    for (const [name, value] of Object.entries(this.#system)) this.#scope.set(name, value);
    for (const [name, value] of Object.entries(this.#variables)) this.set(name, value);
  }

  /**
   * Run every region of a worksheet, in order, after its global definitions. An error stays in its
   * region: the regions that do not depend on it still run.
   *
   * @param text - The worksheet
   * @returns One result per region
   */
  run(text: string): WorksheetReport {
    if (typeof text !== 'string') throw new TypeError('a worksheet is a text');
    const regions = withIterationBudget(this.#maxIterations, () => this.#runRegions(text));
    const isOk = (region: RegionResult): boolean =>
      region.error === undefined && (region.regions ?? []).every(isOk);
    return { ok: regions.every(isOk), regions };
  }

  /**
   * Run a worksheet and return the value of its last region.
   *
   * @param text - The worksheet
   * @throws WorksheetError at the first region that fails, with the trace to its origin
   */
  evaluate(text: string): unknown {
    const firstError = (regions: readonly RegionResult[]): Error | undefined => {
      for (const region of regions) {
        const error = region.error ?? firstError(region.regions ?? []);
        if (error !== undefined) return error;
      }
      return undefined;
    };
    const { regions } = this.run(text);
    const error = firstError(regions);
    if (error !== undefined) throw error;
    return regions.at(-1)?.value;
  }

  #runRegions(text: string): RegionResult[] {
    const regions = readRegions(text, this.#parse);
    const results: RegionResult[] = [];
    const isGlobal = (region: Region): boolean =>
      'node' in region && isWorksheetNode(region.node) && region.node.kind === 'global';
    for (const globals of [true, false]) {
      regions.forEach((region, i) => {
        if (isGlobal(region) === globals) results[i] = this.#runRegion(region);
      });
    }
    return results;
  }

  #runRegion(region: Region): RegionResult {
    const { source } = region;
    if ('error' in region) {
      return { source, kind: 'syntax', visible: true, ...this.#failure(region.error, source) };
    }
    const { visible } = region;
    const { node, name } = definitionIn(region.node);
    let kind: RegionResult['kind'] = name === undefined ? 'value' : 'definition';
    try {
      const file = includedName(node);
      if (file !== undefined) {
        kind = 'include';
        return { source, kind: 'include', visible, regions: this.#runInclude(file) };
      }
      validateAst(node, true);
      const result = worksheetHooks(this.#math).during(this.#scope, () =>
        name === undefined ? this.#value(node) : this.#define(node)
      );
      return name === undefined
        ? { source, kind: 'value', visible, ...result }
        : { source, kind: 'definition', name, visible, ...result };
    } catch (error) {
      const failure = this.#failure(error, source, name);
      // A system variable keeps its last valid value: every region depends on it.
      if (name !== undefined && !SYSTEM_VARIABLE_NAMES.has(name)) {
        this.#scope.fail(name, failure.error);
      }
      return { source, kind, visible, ...(name === undefined ? {} : { name }), ...failure };
    }
  }

  #failure(
    error: unknown,
    source: string,
    name?: string
  ): { error: WorksheetError; trace: readonly TraceStep[] } {
    const message = error instanceof Error ? error.message : String(error);
    const rest = error instanceof WorksheetError ? error.trace : [];
    const trace = [{ ...(name === undefined ? {} : { name }), source, message }, ...rest];
    return { error: new WorksheetError(message, trace, error), trace };
  }

  #runInclude(file: string): RegionResult[] {
    if (this.#include === undefined) {
      throw new Error('include needs the option include, which gives the text of a worksheet');
    }
    if (this.#including.includes(file)) {
      throw new Error(`worksheets include each other: ${[...this.#including, file].join(' → ')}`);
    }
    if (this.#including.length >= MAX_INCLUDE_DEPTH) {
      throw new RangeError(`worksheets include each other more than ${MAX_INCLUDE_DEPTH} deep`);
    }
    const text = this.#include(file);
    if (typeof text !== 'string') throw new TypeError(`include found no text for "${file}"`);
    this.#including.push(file);
    try {
      return this.#runRegions(text);
    } finally {
      this.#including.pop();
    }
  }

  /** The range variables that an expression needs one value of, in order of appearance. */
  #drivers(node: MathNode): string[] {
    return [...singleValueNames(node)].filter((name) => this.#scope.isRange(name));
  }

  /** Run `body` once per combination of the values of the named range variables. */
  #eachValue(names: readonly string[], body: (values: readonly unknown[]) => void): void {
    const scope = this.#scope;
    const ranges = names.map((name) => scope.get(name) as RangeVariable);
    const values: unknown[] = [];
    const walk = (depth: number, step: () => void): void => {
      const range = ranges[depth];
      if (range === undefined) {
        step();
        body(values.slice());
        return;
      }
      for (let i = 0; i < range.length; i++) {
        values[depth] = range.at(i);
        scope.set(names[depth] as string, values[depth]);
        walk(depth + 1, step);
      }
    };
    try {
      countedLoop((step) => walk(0, step));
    } finally {
      names.forEach((name, i) => scope.set(name, ranges[i]));
    }
  }

  #define(node: MathNode): Pick<RegionResult, 'value'> {
    const compiled = compile(node, this.#math);
    const { name } = definitionIn(node);
    if (isWorksheetNode(node)) {
      // An element definition: with range variables it fills the array, one element at a time.
      const drivers = this.#drivers(node).filter((driver) => driver !== name);
      this.#eachValue(drivers, () => compiled.evaluate(this.#scope));
      return { value: this.#publicValue(this.#scope.get(name as string)) };
    }
    const { isAssignmentNode, value } = node as { isAssignmentNode?: boolean; value?: MathNode };
    if (isAssignmentNode === true && value !== undefined && !isSymbolNode(value)) {
      const [driver] = this.#drivers(value);
      if (driver !== undefined) {
        throw new TypeError(
          `${name as string} would have one value per value of the range variable ${driver}: ` +
            `define ${name as string}[${driver}] := ... instead, or use a vector a:b`
        );
      }
    }
    return { value: this.#publicValue(compiled.evaluate(this.#scope)) };
  }

  #value(node: MathNode): Pick<RegionResult, 'value' | 'table'> {
    const compiled = compile(node, this.#math);
    const drivers = this.#drivers(node);
    if (drivers.length === 0) {
      return { value: this.#publicValue(compiled.evaluate(this.#scope)) };
    }
    const rows: unknown[][] = [];
    this.#eachValue(drivers, (values) => {
      rows.push([...values, this.#publicValue(compiled.evaluate(this.#scope))]);
    });
    return { value: rows.map((row) => row.at(-1)), table: { variables: drivers, rows } };
  }

  /** A value for the host: a range as its values, and nothing that the sandbox keeps inside. */
  #publicValue(value: unknown): unknown {
    const plain = value instanceof RangeVariable ? value.values() : value;
    return sanitizeEvaluateResult(plain, new WeakSet(), this.#trusted);
  }
}

/**
 * Create a {@link Worksheet}.
 *
 * @param options - System variables, first definitions, the `include` resolver, and the namespace
 *   and calculus of the host
 *
 * @example
 * ```ts
 * const sheet = createWorksheet({ system: { ORIGIN: 0 } });
 * sheet.evaluate('v := [10, 20, 30]; v[0]'); // 10
 * ```
 */
export function createWorksheet(options?: WorksheetOptions): Worksheet {
  return new Worksheet(options);
}
