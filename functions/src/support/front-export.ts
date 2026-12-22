/**
 * LaTeX tabular and JSON export for a scored Pareto front.
 *
 * Formula cells use {@link scalarToTex}; canonical keys use {@link scalarCanonicalKey}.
 *
 * @packageDocumentation
 */

import type { ScalarNode } from '@danielsimonjr/mathts-expression';
import { createScalarBuilder, scalarCanonicalKey } from '@danielsimonjr/mathts-expression';
import { scalarToTex } from '../factories/index.js';
import type { ScoredCandidate } from '../scalar/pareto-front.js';
import { renderFrontLatexTable, scalarToEquationString } from '../scalar/scalar-export.js';

const DEFAULT_PRECISION = 6;
const frontBuilder = createScalarBuilder();

/**
 * A number in a {@link FrontJson} report. JSON has no `Infinity` or `NaN`:
 * `JSON.stringify` writes both as `null`, which would be read as the linear-scale
 * "no score" value. A finite value stays a number. A non-finite value is its
 * `String(value)` spelling, so the report survives `JSON.stringify` and `JSON.parse` unchanged.
 */
export type FrontJsonNumber = number | 'Infinity' | '-Infinity' | 'NaN';

/** One row of {@link frontToJson}. `score` is `null` only on the linear loss scale. */
export interface FrontJsonRow {
  readonly complexity: number;
  readonly loss: FrontJsonNumber;
  readonly score: FrontJsonNumber | null;
  readonly key: string;
  readonly tex: string;
  /** Validated `ScalarNode` tree, present when `options.includeNodes` is `true`. */
  readonly node?: ScalarNode;
  /** Fitted parameter values aligned with `FrontJson.parameterNames`, when supplied. */
  readonly parameters?: readonly number[];
  /** Human-readable equation string, present when `options.includeEquation` is `true`. */
  readonly equation?: string;
}

/** JSON report from {@link frontToJson}. */
export interface FrontJson {
  readonly schemaVersion: 1;
  readonly rows: readonly FrontJsonRow[];
  /** Variable names metadata when supplied via {@link FrontJsonOptions}. */
  readonly variables?: readonly string[];
  /** Parameter names metadata when supplied via {@link FrontJsonOptions}. */
  readonly parameterNames?: readonly string[];
}

/** Optional extended persistence fields for {@link frontToJson}. */
export interface FrontJsonOptions {
  /** Include the validated `ScalarNode` tree on every row so the front can be reloaded. */
  readonly includeNodes?: boolean;
  /** Include input variable names on the top-level report. */
  readonly variables?: readonly string[];
  /** Include parameter names on the top-level report (and for equation formatting). */
  readonly parameterNames?: readonly string[];
  /** Fitted parameter vectors aligned with `scored` rows. */
  readonly fittedParameters?: readonly ArrayLike<number>[];
  /** Include human-readable equation text on each row. */
  readonly includeEquation?: boolean;
  /** Significant digits for formatted equation constants (integer 1..100). */
  readonly precision?: number;
}

/** Options for {@link frontToLatexTable}. */
export interface FrontLatexTableOptions {
  /**
   * Significant digits of the loss and score cells, an integer from 1 to 100, passed to
   * `Number.prototype.toPrecision`. Default 6.
   */
  readonly precision?: number;
}

function checkComplexity(fn: string, row: ScoredCandidate<ScalarNode>, index: number): void {
  if (!Number.isFinite(row.complexity)) {
    throw new RangeError(
      `${fn}: row ${index} has complexity ${String(row.complexity)}; it must be finite`
    );
  }
}

function jsonNumber(value: number): FrontJsonNumber {
  return Number.isFinite(value) ? value : (String(value) as FrontJsonNumber);
}

/**
 * Render a scored front as a LaTeX `tabular` with columns complexity, loss, score, equation
 * and one header row.
 *
 * Every equation cell is `$` + {@link scalarToTex} + `$`: the printer's output holds commands
 * such as `\cdot`, `\frac` and `\sin`, which LaTeX rejects outside math mode, and a `tabular`
 * cell is text mode. The infinity symbol is wrapped the same way. A `null` score (the linear
 * loss scale) is an empty cell. Loss and score are `toPrecision(precision)` text, so a value
 * far from 1 appears as `3.00000e-16`.
 *
 * @throws RangeError when `precision` is not an integer from 1 to 100, or a row's complexity is
 * not finite.
 *
 * @example
 * ```ts
 * import { frontToLatexTable, scoreFront, paretoFront, scalar } from '@danielsimonjr/mathts-functions';
 * const scored = scoreFront(
 *   paretoFront([{ loss: 0.5, complexity: 1, item: scalar.symbol('x') }]),
 * );
 * frontToLatexTable(scored);
 * // '\\begin{tabular}{cccc}\ncomplexity & loss & score & equation \\\\\n' +
 * // '1 & 0.500000 & 0.00000 & $ x$ \\\\\n\\end{tabular}'
 * ```
 */
export function frontToLatexTable(
  scored: readonly ScoredCandidate<ScalarNode>[],
  options?: FrontLatexTableOptions
): string {
  return renderFrontLatexTable(scored, scalarToTex, options?.precision ?? DEFAULT_PRECISION);
}

/**
 * Stable JSON report for a scored front (`schemaVersion` 1). `key` is `scalarCanonicalKey(item)`
 * and `tex` is `scalarToTex(item)`, without the math-mode `$` of the table.
 *
 * When `options` is omitted, each row contains strictly `{ complexity, loss, score, key, tex }`.
 * Passing {@link FrontJsonOptions} optionally attaches `node`, `parameters`, `equation`,
 * `variables`, and `parameterNames` for reloadable persistence.
 *
 * The returned object is the same after `JSON.parse(JSON.stringify(report))`: a non-finite `loss`
 * or `score` is written as a string (see {@link FrontJsonNumber}), not as `null`. An exact fit
 * has loss 0, so its score is `Infinity`; that row must not collapse into the linear scale's `null`.
 *
 * @throws RangeError when a row's complexity is not finite or `fittedParameters` length mismatches.
 *
 * @example
 * ```ts
 * import { frontToJson, scalar } from '@danielsimonjr/mathts-functions';
 * const report = frontToJson([{ complexity: 1, loss: 0.5, score: 0, item: scalar.symbol('x') }]);
 * report.rows[0]!.key; // '{"k":"s","v":"x"}'
 * ```
 */
export function frontToJson(
  scored: readonly ScoredCandidate<ScalarNode>[],
  options?: FrontJsonOptions
): FrontJson {
  if (
    options?.fittedParameters !== undefined &&
    options.fittedParameters.length !== scored.length
  ) {
    throw new RangeError(
      `frontToJson: fittedParameters length (${options.fittedParameters.length}) must match scored length (${scored.length})`
    );
  }
  const rows = scored.map((row, index): FrontJsonRow => {
    checkComplexity('frontToJson', row, index);
    const params = options?.fittedParameters?.[index];
    const base: FrontJsonRow = {
      complexity: row.complexity,
      loss: jsonNumber(row.loss),
      score: row.score === null ? null : jsonNumber(row.score),
      key: scalarCanonicalKey(row.item),
      tex: scalarToTex(row.item),
    };
    if (options === undefined) {
      return base;
    }
    return {
      ...base,
      ...(options.includeNodes ? { node: frontBuilder.from(row.item) } : {}),
      ...(params !== undefined ? { parameters: Array.from(params) } : {}),
      ...(options.includeEquation
        ? {
            equation: scalarToEquationString(row.item, {
              parameterNames: options.parameterNames,
              parameters: params,
              precision: options.precision,
            }),
          }
        : {}),
    };
  });
  return {
    schemaVersion: 1,
    rows,
    ...(options?.variables !== undefined ? { variables: options.variables.slice() } : {}),
    ...(options?.parameterNames !== undefined
      ? { parameterNames: options.parameterNames.slice() }
      : {}),
  };
}
