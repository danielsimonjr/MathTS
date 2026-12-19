import { callable } from '../../parity/runtime.js';
import { getJsonTypeKey, setJsonTypeKey } from '@danielsimonjr/mathts-core/internal';
import { help as nativeHelp } from '@danielsimonjr/mathts-functions';
import { create as createOracle, all as oracleAll } from 'mathjs';
import { describe, expect, it } from 'vitest';
import { create, all, help } from '../../../src/index.js';
import { createHelpClass } from '../../../src/factories/native-factory-exports.js';

describe('JSON tags for compatibility Help values', () => {
  it('preserves MathJS field order across direct, expression and revived Help', () => {
    const math = create(all);
    const oracle = createOracle(oracleAll);
    const previousKey = getJsonTypeKey();
    setJsonTypeKey('mathts');
    try {
      const oracleHelp = callable(oracle.help) as (name: string) => unknown;
      const expected = JSON.stringify(oracleHelp('sin'));
      expect(JSON.stringify(math.help('sin'))).toBe(expected);
      expect(JSON.stringify(help('sin'))).toBe(expected);
      expect(JSON.stringify(math.evaluate('help("sin")'))).toBe(expected);
      expect(JSON.stringify(JSON.parse(expected, math.reviver))).toBe(expected);
      const SelectedHelp = createHelpClass({
        evaluate: (text: unknown) => math.evaluate(String(text)),
      });
      expect(JSON.stringify(SelectedHelp.fromJSON(JSON.parse(expected)))).toBe(expected);
      expect(JSON.stringify(nativeHelp('sin'))).toContain('"mathts":"Help"');
      expect(getJsonTypeKey()).toBe('mathts');
    } finally {
      setJsonTypeKey(previousKey);
    }
  });
});
