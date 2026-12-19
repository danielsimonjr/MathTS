import { members } from '../../parity/runtime.js';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

const readOracleConfig = (members(mathjs, 'config') as Pick<typeof compat, 'config'>).config;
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

it('matches named and default random exports with deterministic inputs', () => {
  const results = [compat, compat.default, mathjs].map((math) => ({
    random: math.random(4, 4),
    randomInt: math.randomInt(4, 5),
    pickRandom: Reflect.apply(math.pickRandom, math, [
      ['red', 'green', 'blue'],
      { weights: [0, 1, 0] },
    ]),
  }));

  expect(results[0]).toEqual(results[2]);
  expect(results[1]).toEqual(results[2]);
});

it('matches help output for names and function references', () => {
  const unrelated = function sin() {};
  expect(() => oracleHelp(unrelated)).toThrow('No documentation found on "sin"');

  for (const math of [compat, compat.default]) {
    expect(() => math.help(unrelated)).toThrow('No documentation found on "sin"');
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

it('matches help lookup by identity for every MathJS callable export', () => {
  const outcome = (help: (search: unknown) => { toJSON(): unknown }, fn: unknown) => {
    try {
      const json = help(fn).toJSON();
      return typeof json === 'object' && json !== null ? Reflect.get(json, 'name') : json;
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      return { name: error.name, message: error.message };
    }
  };

  for (const [name, fn] of Object.entries(mathjs)) {
    if (typeof fn !== 'function') continue;
    expect(outcome(compat.help, Reflect.get(compat, name)), name).toEqual(outcome(oracleHelp, fn));
  }
});
