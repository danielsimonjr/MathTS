/**
 * Challenge for #2484 slice 3 (value/type merges). F1: the merged `ResultSet` type
 * declares `toJSON()` as `{ mathts: 'ResultSet'; mathjs?: undefined; entries }`, but
 * compat sets the JSON key to `mathjs` at load, so both runtimes return
 * `{ mathjs: 'ResultSet', entries }`. The typed read below is the mathjs 15.3.0
 * behaviour; `tsc -p compat/tsconfig.test.json` rejects it (TS2322) until the
 * declaration follows the runtime key. Refs #2484, Refs #1855.
 */
import { describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import { ResultSet, evaluate, isResultSet } from '../../../src/index.js';

describe('#2484 s3 challenge: ResultSet.toJSON key', () => {
  it('types and returns the mathjs JSON tag', () => {
    const results: ResultSet = new ResultSet([2]);
    const json: { mathjs: 'ResultSet'; entries: unknown[] } = results.toJSON();
    expect(json).toEqual(mathjs.evaluate('1; 2').toJSON());
    expect(Object.hasOwn(json, 'mathts')).toBe(false);
    const blocks: unknown = evaluate('1; 2');
    expect(isResultSet(blocks)).toBe(true);
  });
});
