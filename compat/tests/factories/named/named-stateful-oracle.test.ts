import { members } from '../../parity/runtime.js';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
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
    const { Help, Parser, help, parser, reviver } = surface as typeof compat;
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

const undefinedFunction = 'onUndefinedFunction';

function exerciseUndefinedFunction(
  ctor: typeof compat.FunctionNode,
  ConstantNode: typeof compat.ConstantNode,
  evaluate: () => unknown
) {
  const descriptor = Object.getOwnPropertyDescriptor(ctor, undefinedFunction)!;
  const callback = descriptor.value;
  expect(() => evaluate()).toThrow('Undefined function compatMissing');

  const observed: unknown[] = [];
  function replacement(this: unknown, name: string) {
    observed.push([name, this === ctor]);
    return (value: number) => value + 20;
  }

  const callable = new Proxy(replacement, {
    get(target, key, receiver) {
      if (key === 'name' || key === 'length') throw new Error('Callback metadata was read');
      return Reflect.get(target, key, receiver);
    },
  });

  try {
    Reflect.set(ctor, undefinedFunction, callable);
    const assigned = evaluate();
    const property = Reflect.get(ctor, undefinedFunction) === callable;
    class Derived extends ctor {}
    Reflect.set(Derived, undefinedFunction, () => () => 99);
    const inherited = Reflect.get(ctor, undefinedFunction) === callable;
    const derivedResult = new Derived('compatMissing', [new ConstantNode(3)]).evaluate();

    Object.defineProperty(ctor, undefinedFunction, {
      configurable: true,
      get() {
        observed.push(['get', this === ctor]);
        return callable;
      },
      set(value: unknown) {
        observed.push(['set', this === ctor, value === callable]);
      },
    });
    Reflect.set(ctor, undefinedFunction, callable);
    const fromAccessor = evaluate();
    Reflect.deleteProperty(ctor, undefinedFunction);
    expect(evaluate).toThrow(TypeError);

    return {
      metadata: staticDescriptors(callback),
      functionPrototype: Object.getPrototypeOf(callback) === Function.prototype,
      callbackOwner: callback.prototype.constructor === callback,
      assigned,
      property,
      inherited,
      derivedResult,
      fromAccessor,
      observed,
    };
  } finally {
    Object.defineProperty(ctor, undefinedFunction, descriptor);
  }
}

it('routes undefined function callbacks through each owning AST constructor', () => {
  const inspect = (surface: object) => {
    const { FunctionNode, ConstantNode, evaluate } = surface as typeof compat;
    return exerciseUndefinedFunction(FunctionNode, ConstantNode, () =>
      evaluate('compatMissing(2)')
    );
  };
  const expected = inspect(mathjs);
  for (const surface of [compat, compat.default, compat.create(compat.all)]) {
    expect(inspect(surface)).toEqual(expected);
  }
});

it('gives direct FunctionNode factories isolated MathJS callback metadata and behavior', () => {
  const inspect = (surface: object) => {
    const { Node, SymbolNode, ConstantNode } = surface as typeof compat;
    const create = Reflect.get(surface, 'createFunctionNode');
    const scope = { math: {}, Node, SymbolNode };
    const ctor = create(scope) as typeof compat.FunctionNode;
    const other = create(scope) as typeof compat.FunctionNode;
    expect(Reflect.get(ctor, undefinedFunction)).not.toBe(Reflect.get(other, undefinedFunction));
    return exerciseUndefinedFunction(ctor, ConstantNode, () =>
      new ctor('compatMissing', [new ConstantNode(2)]).evaluate()
    );
  };

  const native = factory_compatBridge.constructors.FunctionNode;
  const nativeCallback = Reflect.get(native, undefinedFunction);
  expect(inspect(compat)).toEqual(inspect(mathjs));
  expect(Reflect.get(native, undefinedFunction)).toBe(nativeCallback);
  expect(nativeCallback.name).toBe('onUndefinedFunction');
});

it('resolves previously compiled symbols through their owning constructor', () => {
  function inspect(surface: typeof compat, direct: boolean) {
    const ctor = direct
      ? surface.createSymbolNode({ math: {}, Node: surface.Node, Unit: surface.Unit })
      : surface.SymbolNode;
    const name = 'compatMissingSymbol';
    const compiled = direct ? new ctor(name).compile() : surface.compile(name);
    const isolated = direct
      ? new (surface.createSymbolNode({ math: {}, Node: surface.Node, Unit: surface.Unit }))(
          name
        ).compile()
      : surface.create(surface.all).compile(name);
    const key = 'onUndefinedSymbol';
    const original = Object.getOwnPropertyDescriptor(ctor, key)!;
    const seen: unknown[] = [];
    function replacement(this: unknown, symbol: string) {
      seen.push([symbol, this === ctor]);
      return null;
    }
    try {
      expect(() => compiled.evaluate()).toThrow(name);
      expect(Reflect.set(ctor, key, replacement)).toBe(true);
      expect(Object.getOwnPropertyDescriptor(ctor, key)?.value).toBe(replacement);
      expect(compiled.evaluate({ [name]: 17 })).toBe(17);
      expect(seen).toEqual([]);
      expect(compiled.evaluate()).toBeNull();
      expect(() => isolated.evaluate()).toThrow(name);
      class Derived extends ctor {}
      Reflect.set(Derived, key, () => 7);
      expect(Reflect.get(ctor, key)).toBe(replacement);
      const derived = new Derived(name);
      expect(Reflect.get(derived, 'evaluate').call(derived)).toBeNull();
      Object.defineProperty(ctor, key, {
        configurable: true,
        get() {
          seen.push(['getter', this === ctor]);
          return replacement;
        },
      });
      expect(compiled.evaluate()).toBeNull();
      Reflect.deleteProperty(ctor, key);
      expect(() => compiled.evaluate()).toThrow(TypeError);
    } finally {
      Object.defineProperty(ctor, key, original);
    }
    expect(() => compiled.evaluate()).toThrow(name);
    return [original.configurable, original.enumerable, original.writable, seen];
  }
  const oracle = members(mathjs, 'parser', 'help') as typeof compat;
  const expected = inspect(oracle, false);
  for (const surface of [compat, compat.default, compat.create(compat.all)]) {
    expect(inspect(surface as typeof compat, false)).toEqual(expected);
  }
  expect(inspect(compat, true)).toEqual(inspect(oracle, true));
});
