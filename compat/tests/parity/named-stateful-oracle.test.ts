import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

const surfaces = [compat, compat.default, mathjs] as const;

it('matches named and instance expression APIs against MathJS', () => {
  const results = surfaces.map((math) => {
    const session = math.parser();
    session.evaluate('x = 4');
    const parsed = math.parse('2 * x + 1');
    return {
      parse: parsed.toString(),
      parsedEvaluation: parsed.compile().evaluate({ x: 3 }),
      compiledEvaluation: math.compile('2 * x + 1').evaluate(new Map([['x', 3]])),
      evaluation: math.evaluate('2 * x + 1', { x: 3 }),
      sessionEvaluation: session.evaluate('2 * x + 1'),
      sessionValue: session.get('x'),
      print: math.print('x = $x', { x: 3 }),
    };
  });

  expect(results[0]).toEqual(results[2]);
  expect(results[1]).toEqual(results[2]);
});

it('matches named and instance JSON hooks against MathJS', () => {
  const results = surfaces.map((math) => {
    const value = {
      complex: math.complex(2, -3),
      fraction: math.fraction(2, 3),
      matrix: math.matrix([[1, 2]]),
    };
    const encoded = JSON.stringify(value, math.replacer);
    const decoded = JSON.parse(encoded, math.reviver);

    return {
      encoded: JSON.parse(encoded),
      types: Object.values(decoded).map((entry) => math.typeOf(entry)),
      values: Object.values(decoded).map((entry) => String(entry)),
    };
  });

  expect(results[0]).toEqual(results[2]);
  expect(results[1]).toEqual(results[2]);
});

it('matches named and instance chain evaluation against MathJS', () => {
  const expected = mathjs.chain(2).add(3).multiply(4).done();

  expect(compat.chain(2).add(3).multiply(4).done()).toEqual(expected);
  expect(compat.default.chain(2).add(3).multiply(4).done()).toEqual(expected);
});

function staticDescriptors(ctor: object) {
  return Object.entries(Object.getOwnPropertyDescriptors(ctor)).map(
    ([key, { value, writable, enumerable, configurable }]) => [
      key,
      key === 'prototype' || key === 'fromJSON' ? typeof value : value,
      writable,
      enumerable,
      configurable,
    ]
  );
}

it('preserves public Help and Parser ownership, static descriptors, and subclasses', () => {
  const exercise = (surface: (typeof surfaces)[number] | ReturnType<typeof compat.create>) => {
    // The MathJS declarations omit the runtime static revival and constructor arguments.
    const { Help, Parser, help, parser, reviver } = surface as unknown as typeof compat;
    const document = new Help({ name: 'sample', examples: ['2 + 3'] });
    const session = new Parser();
    session.evaluate('x = 4');

    class ExtendedHelp extends Help {}
    class ExtendedParser extends Parser {}
    const extendedHelp = new ExtendedHelp({ name: 'derived' });
    const extendedParser = new ExtendedParser();
    extendedParser.evaluate('x = 9');

    for (const ctor of [Help, Parser]) {
      const call = () => Reflect.apply(ctor, undefined, []);
      expect(call).toThrow(SyntaxError);
      expect(call).toThrow('Constructor must be called with the new operator');
    }

    const revive = (value: object) => JSON.parse(JSON.stringify(value), reviver) as object;
    const restore = (ctor: object, json: unknown) =>
      Reflect.apply(Reflect.get(ctor, 'fromJSON'), ctor, [json]);
    const restoredParser = restore(Parser, session.toJSON()) as typeof session;
    return {
      help: {
        owner: document.constructor === Help && document instanceof Help,
        prototype: Object.getPrototypeOf(document) === Help.prototype,
        helperOwner: help('sin').constructor === Help,
        staticOwner: (restore(Help, document.toJSON()) as object).constructor === Help,
        revivedOwner: revive(document).constructor === Help,
        subclass: extendedHelp.constructor === ExtendedHelp && extendedHelp instanceof Help,
        descriptors: staticDescriptors(Help),
      },
      parser: {
        owner: session.constructor === Parser && session instanceof Parser,
        prototype: Object.getPrototypeOf(session) === Parser.prototype,
        helperOwner: parser().constructor === Parser,
        staticOwner: restoredParser.constructor === Parser,
        staticValue: restoredParser.get('x'),
        revivedOwner: revive(session).constructor === Parser,
        subclass: extendedParser.constructor === ExtendedParser && extendedParser instanceof Parser,
        subclassValue: extendedParser.get('x'),
        descriptors: staticDescriptors(Parser),
      },
    };
  };

  const oracle = exercise(mathjs);
  const isolated = compat.create(compat.all);
  for (const surface of [compat, compat.default, isolated]) {
    expect(exercise(surface)).toEqual(oracle);
  }
  for (const key of ['Help', 'Parser'] as const) {
    expect(compat[key]).not.toBe(compat.default[key]);
    expect(compat[key]).not.toBe(isolated[key]);
  }
});
