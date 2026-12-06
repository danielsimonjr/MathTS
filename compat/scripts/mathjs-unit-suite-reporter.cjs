/**
 * mocha reporter of `run-mathjs-unit-suite.mjs`: writes the tally and every failure of one
 * run as JSON to the file of `--reporter-option output=<file>`.
 *
 * mocha's own `json` reporter cannot stand in: it serialises `err.actual` and
 * `err.expected` with `JSON.stringify`, which throws on a bigint, so a file with one failed
 * bigint assertion ends without a report. This reporter renders both sides with
 * `util.inspect`.
 *
 * It is CommonJS because mocha loads a reporter with `require`.
 */
'use strict';

const { writeFileSync } = require('node:fs');
const { inspect } = require('node:util');

/**
 * Renders one side of a failed assertion as text.
 * @param {unknown} value One side of a failed assertion.
 * @returns {string}
 */
function render(value) {
  return typeof value === 'string' ? value : inspect(value, { depth: 4, breakLength: 120 });
}

/**
 * Describes what a failed test threw.
 * @param {unknown} err What a failed test threw.
 * @returns {{ name: string, message: string, operator?: string, actual?: string, expected?: string }}
 */
function describeError(err) {
  if (err === null || typeof err !== 'object') {
    return { name: typeof err, message: String(err) };
  }
  const out = {
    name: String(err.name ?? err.constructor?.name ?? 'Error'),
    message: String(err.message ?? ''),
  };
  if (typeof err.operator === 'string') out.operator = err.operator;
  if ('actual' in err) out.actual = render(err.actual);
  if ('expected' in err) out.expected = render(err.expected);
  return out;
}

module.exports = class MathjsUnitSuiteReporter {
  /**
   * Attaches the reporter to a mocha runner.
   * @param {import('node:events').EventEmitter} runner The mocha runner.
   * @param {{ reporterOptions?: { output?: string }, reporterOption?: { output?: string } }} options
   */
  constructor(runner, options) {
    const output = options?.reporterOptions?.output ?? options?.reporterOption?.output;
    if (!output)
      throw new Error('mathjs-unit-suite-reporter needs --reporter-option output=<file>');
    let passes = 0;
    let pending = 0;
    const failures = [];
    runner.on('pass', () => {
      passes += 1;
    });
    runner.on('pending', () => {
      pending += 1;
    });
    // A failed hook ("before each" ...) arrives here too, with the title of the hook.
    runner.on('fail', (test, err) => {
      failures.push({ fullTitle: test.fullTitle(), err: describeError(err) });
    });
    runner.once('end', () => {
      const stats = {
        tests: passes + pending + failures.length,
        passes,
        pending,
        failures: failures.length,
      };
      writeFileSync(output, JSON.stringify({ stats, failures }));
    });
  }
};
