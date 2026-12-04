import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

type Factory = {
  (scope: Record<string, unknown>): unknown;
  dependencies: readonly string[];
};

function productMetadata(factory: Factory, instance: object, typed?: unknown) {
  const injected = { math: instance, mathWithTransform: instance, classes: instance };
  const dependencies = factory.dependencies.map((dependency) => {
    const name = dependency.replace(/^\?/, '');
    const value = Object.hasOwn(injected, name)
      ? Reflect.get(injected, name)
      : Reflect.get(instance, name);
    return [name, value];
  });
  const scope = Object.fromEntries(dependencies);
  if (typed !== undefined) scope.typed = typed;
  const product = factory(scope);
  return {
    type: typeof product,
    name: typeof product === 'function' ? product.name : undefined,
    length: typeof product === 'function' ? product.length : undefined,
    signatures: Object.keys(Reflect.get(Object(product), 'signatures') ?? {}),
  };
}

it('matches the return type, function name, arity and signature order of every MathJS factory', () => {
  const actualInstance = compat.create(compat.all);
  const expectedInstance = mathjs.create(mathjs.all);

  for (const [name, expectedFactory] of Object.entries(mathjs.all)) {
    const actualFactory: Factory = Reflect.get(compat.all, name);
    expect(typeof actualFactory, name).toBe('function');
    expect(Reflect.get(compat, name), name).toBe(actualFactory);
    // The parser factory registers a conversion on the supplied registry.
    const actualTyped =
      name === 'createParse' ? compat.createTyped(actualInstance as never) : undefined;
    const expectedTyped =
      name === 'createParse' ? Reflect.get(mathjs, 'createTyped')(expectedInstance) : undefined;
    expect(productMetadata(actualFactory, actualInstance, actualTyped), name).toEqual(
      productMetadata(expectedFactory as unknown as Factory, expectedInstance, expectedTyped)
    );
  }
});
