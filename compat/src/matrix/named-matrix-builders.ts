import type { CompatVectorBuilder } from '../types/collection-types.js';
import { setFunctionMetadata } from '../function-metadata.js';
import {
  matrixFromColumns as nativeMatrixFromColumns,
  matrixFromRows as nativeMatrixFromRows,
} from '@danielsimonjr/mathts-functions';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import { compatMatrixConstructors } from '../instance/instance-symbols.js';
import { createCompatMatrixFromRows } from '../parity/parity-1785-surfaces.js';
import {
  installMathjsTypedErrors,
  isMathjsIdentifierValue,
  type TypedRegistryLike,
} from '../errors/typed-errors.js';
import { matrix } from '../factories/shims.js';

function createVectorBuilder<T extends object>(name: string, native: T): CompatVectorBuilder & T;
function createVectorBuilder(name: string, native: object): unknown {
  const typed = factory_compatBridge.createCompatTyped();
  typed.addTypes([{ name: 'identifier', test: isMathjsIdentifierValue }], 'string');
  installMathjsTypedErrors(typed as typeof typed & TypedRegistryLike);
  // With mixed operands, MathJS converts the matrices to arrays.
  typed.clearConversions();
  typed.addConversion({
    from: 'Matrix',
    to: 'Array',
    convert: (value) => (value as { toArray(): unknown }).toArray(),
  });
  const signatures = Reflect.get(native, 'signatures') as {
    '...any': (vectors: unknown[]) => unknown;
  };
  const assemble = createCompatMatrixFromRows(
    (...vectors) => signatures['...any'](vectors),
    matrix,
    compatMatrixConstructors
  );
  const buildVectors = (vectors: unknown[]) => assemble(...vectors);
  const build = typed(name, { '...Array': buildVectors, '...Matrix': buildVectors });
  return setFunctionMetadata(build, 'length', 2);
}

/** Assemble rows using the native implementation and the MathJS result storage policy. */
export const namedCompatMatrixFromRows: CompatVectorBuilder & typeof nativeMatrixFromRows =
  /* #__PURE__ */ createVectorBuilder('matrixFromRows', nativeMatrixFromRows);

/** Assemble columns using the native implementation and the MathJS result storage policy. */
export const namedCompatMatrixFromColumns: CompatVectorBuilder & typeof nativeMatrixFromColumns =
  /* #__PURE__ */ createVectorBuilder('matrixFromColumns', nativeMatrixFromColumns);
