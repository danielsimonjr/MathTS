import { FACTORY_DIAGNOSTIC_ORDER } from './factory-diagnostic-order.generated.js';

/** Order the reported subset without reading the factory scope again. */
export function diagnosticDependencies(
  factory: object,
  missing: readonly unknown[]
): string[] | undefined {
  const name: string = Reflect.get(factory, 'fn');
  const key = 'create' + name[0].toUpperCase() + name.slice(1);
  const permutation = Reflect.get(factory, 'meta')?.isTransformFunction
    ? FACTORY_DIAGNOSTIC_ORDER[key + 'Transform']
    : (FACTORY_DIAGNOSTIC_ORDER[key] ?? FACTORY_DIAGNOSTIC_ORDER[key + 'Class']);
  if (typeof permutation !== 'string') return;
  const dependencies = Reflect.get(factory, 'dependencies') as string[];
  const ordered = Array.from(permutation, (index) => dependencies[parseInt(index, 36)]).filter(
    (name) => missing.includes(name)
  );
  return ordered.length === missing.length ? ordered : undefined;
}
