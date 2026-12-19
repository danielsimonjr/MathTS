import { requireMembers } from '../../helpers/runtime-surface.js';
import { expect, it } from 'vitest';
import * as compat from '../../../src/index.js';
import * as mathjs from 'mathjs';

type Registry = { convert(value: string, target: string): { toString(): string } };
type Scope = Record<string, unknown> & { typed: Registry; parse: unknown };
type Library = {
  create(factories: unknown): Scope;
  all: unknown;
  createParse(scope: Scope): (text: string) => { toString(): string };
};

function observe(lib: Library, load: string) {
  const scope = lib.create(lib.all);
  function sample(read: () => unknown) {
    try {
      return read();
    } catch (error) {
      return [(error as Error).name, (error as Error).message];
    }
  }
  const convert = () => scope.typed.convert('2 + 3', 'Node').toString();
  const initial = sample(convert);
  if (load !== 'direct') void scope[load];
  return [
    initial,
    sample(() => lib.createParse(scope)('2 + 3').toString()),
    sample(convert),
    sample(() => lib.createParse(scope)('4').toString()),
    sample(() => typeof scope.parse),
  ];
}

it.each(['direct', 'parse', 'evaluate', 'simplifyCore', 'help', 'simplifyConstant', 'Node'])(
  'matches parser registration order when %s loads first',
  (load) => {
    expect(observe(requireMembers<Library>(compat, 'create', 'all', 'createParse'), load)).toEqual(
      observe(requireMembers<Library>(mathjs, 'create', 'all', 'createParse'), load)
    );
  }
);

it('registers the returned parser on a registry supplied directly by the caller', () => {
  function probe(lib: Library & { createTyped(source: Scope): Registry }) {
    const source = lib.create(lib.all);
    const typed = lib.createTyped(source);
    const scope = Object.assign(Object.create(source), { typed });
    const parse = lib.createParse(scope);
    const parsed = parse('2 + 3');
    const converted = typed.convert('2 + 3', 'Node');
    let duplicate;
    try {
      lib.createParse(scope);
    } catch (error) {
      duplicate = [(error as Error).name, (error as Error).message];
    }
    return [parsed.toString(), converted.toString(), duplicate];
  }
  expect(probe(compat as never)).toEqual(probe(mathjs as never));
});

it('preserves direct createParse diagnostics for absent and partial dependencies', () => {
  function failures(library: Library) {
    const dependencies = Reflect.get(library.createParse, 'dependencies') as string[];
    const source = library.create(library.all);
    const pick = (names: string[]) => Object.fromEntries(names.map((key) => [key, source[key]]));
    const cases: unknown[][] = [[], [undefined], [null], [{}]];
    for (const key of dependencies) {
      cases.push([pick([key])], [pick(dependencies.filter((other) => other !== key))]);
    }
    return cases.map((args) => {
      try {
        Reflect.apply(library.createParse, undefined, args);
      } catch (error) {
        return [(error as Error).name, (error as Error).message];
      }
      throw new Error('Expected missing parser dependencies');
    });
  }
  expect(failures(requireMembers<Library>(compat, 'create', 'all', 'createParse'))).toEqual(
    failures(requireMembers<Library>(mathjs, 'create', 'all', 'createParse'))
  );
});
