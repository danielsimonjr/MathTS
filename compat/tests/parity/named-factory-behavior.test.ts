import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

const readOracleConfig = (mathjs as unknown as Pick<typeof compat, 'config'>).config;
const oracleHelp = mathjs.help as (search: unknown) => ReturnType<typeof mathjs.help>;

it('matches named config reads and configured child instance behavior', () => {
  expect(compat.config()).toEqual(readOracleConfig());
  expect(compat.default.config()).toEqual(readOracleConfig());

  const config = { randomSeed: 'named-factory-oracle' };
  const oracle = mathjs.create(mathjs.all, config);
  const expected = [oracle.random(), oracle.randomInt(10), oracle.pickRandom([2, 4, 6])];

  for (const math of [compat.create(compat.all, config), compat.default.create(config)]) {
    expect([math.random(), math.randomInt(10), math.pickRandom([2, 4, 6])]).toEqual(expected);
  }
});

it('matches help output for names and function references', () => {
  for (const math of [compat, compat.default]) {
    expect(JSON.stringify(math.help('sin'))).toEqual(JSON.stringify(oracleHelp('sin')));
    expect(math.help(math.sin).toString()).toEqual(oracleHelp(mathjs.sin).toString());
  }
});

it('matches named and instance typed dispatch', () => {
  const signatures = {
    number: (value: number) => value * 2,
    string: (value: string) => value + value,
  };
  const oracle = mathjs.typed('twice', signatures) as ReturnType<typeof compat.typed>;

  for (const math of [compat, compat.default]) {
    const twice = math.typed('twice', signatures);
    expect(twice.name).toBe(oracle.name);
    expect(Object.keys(twice.signatures)).toEqual(Object.keys(oracle.signatures));
    expect(twice(2)).toBe(oracle(2));
    expect(twice('a')).toBe(oracle('a'));
  }
});
