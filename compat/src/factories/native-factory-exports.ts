import { createCompatFilledShape } from '../matrix/compat-filled-shape.js';
import { createCompatResultSet } from '../serialization/compat-result-set.js';
import { setFunctionMetadata } from '../function-metadata.js';
import { withParseSignatureErrors } from '../expression/compat-parse-signatures.js';
import { diagnosticDependencies } from './factory-diagnostic-dependencies.js';
import { createParse as createExpressionParse } from '@danielsimonjr/mathts-expression';
import { createProjectedFactory as factory, projectFactory } from './compat-factory-boundary.js';
import { withCompatTypedArity } from '../dispatch/compat-typed-arity.js';
import { createCompatArg } from '../parity/parity-g02.js';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import { BigNumber } from '../bignumber/bignumber.js';
import {
  createInstanceBigNumberClass,
  selectedSelfScopedConstructors,
} from '../bignumber/compat-bignumber-instance.js';
import type { CompatConfig } from '../types/config-types.js';
import { compatFractionClass } from '../fraction/fraction-class.js';
import { compatFractionFnExport } from '../fraction/compat-fraction.js';
import { createTyped as createCompatRegistry } from '../linear-algebra/typed.js';
import {
  installCompatFactoryTypedErrors,
  toCompatTypedError,
  createCompatTypedError,
  compatRegistryTests,
  type TypedRegistryLike,
  type DispatchSignature,
} from '../errors/typed-errors.js';
import { CompatComplexBase } from '../complex/complex-prototype.js';
import { type BigNumber as NativeBigNumber, type Complex } from '@danielsimonjr/mathts-core';
import { compatTrigSignatures } from '../complex/complex-trig-signatures.js';
import {
  editSignatureTable,
  isEmptyStatisticsInput,
  type SignatureContext,
} from '../dispatch/dispatch-signatures.js';
import { createCompatSymbolicEqual } from '../parity/parity-1585.js';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import { compatHelpDocForSearch, createCompatHelpClass } from '../help/compat-help.js';
import { assertDependencies, type JsonTypeTag } from '@danielsimonjr/mathts-core/internal';
import { runWithCompatErrors } from '../errors/error-mapping.js';
import {
  ownSelectedImmutableDenseResults,
  wrapCompatFibonacciHeapClass,
} from '../matrix/compat-matrix-model.js';
import {
  namedDenseFactoryParents,
  withMatrixOwnership,
} from '../matrix/compat-matrix-ownership.js';
import { wrapCompatSpa } from '../matrix/compat-spa.js';
import { compatJsonTag } from '../serialization/json-type-key.js';
import { instanceSymbols } from '../instance/instance-symbols.js';
import { withQuantileTransformSignatures } from '../expression/g13-transforms.js';
import { createCompatPartitionSelect } from '../matrix/compat-partition-select.js';
import { createCompatFlatten } from '../matrix/compat-flatten.js';
import { createDet as scopedDet } from '../linear-algebra/det-inv.js';
import {
  createLusolve as scopedLusolve,
  createUsolve as scopedUsolve,
} from '../linear-algebra/solve.js';
import { createCompatMedian, createCompatQuantileSeq } from '../statistics/statistics.js';
import { createCompatSolveODE } from '../ode/solveode.js';

import { compatReplacer as replacer, reviveWithClasses } from '../serialization/serialization.js';
import { compatSignalFactory } from '../dispatch/compat-signal-dispatch.js';
import { createConcatForShim } from '../dispatch/compat-concat-typed.js';
import { nameUndefinedFunction } from '../expression/compat-function-node-callback.js';

const fractionPart: typeof factory_compatBridge.fractionPart = factory_compatBridge.fractionPart;
function projectedFactories() {
  const catalog = factory_compatBridge.compatFactoryExports();
  for (const [name, native] of Object.entries(catalog)) {
    Reflect.set(catalog, name, projectFactory(native));
  }
  return catalog;
}

const factories = /* #__PURE__ */ projectedFactories();
type ConstructorFactory<T> = ReturnType<typeof factory<Record<string, unknown>, T>>;
type CompatFactoryExports = ReturnType<typeof factory_compatBridge.compatFactoryExports>;

/** Require the declared dependencies before a native expression factory supplies its defaults. */
function strictExpressionFactory<
  T extends {
    (scope?: Record<string, unknown>): unknown;
    fn: string;
  },
>(native: T, dependencies: string[], project?: (product: ReturnType<T>) => ReturnType<T>): T {
  function assertAndCreate(scope?: Record<string, unknown>): unknown {
    return runWithCompatErrors(() => {
      assertDependencies(native.fn, dependencies, scope ?? {});
      const product = native(scope) as ReturnType<T>;
      return project ? project(product) : product;
    });
  }
  return Object.assign(assertAndCreate, native);
}

type CompatTrigName = Parameters<typeof compatTrigSignatures>[0];

function compatTrigFactory<T extends CompatFactoryExports['createAcosh']>(
  native: T,
  name: CompatTrigName
): T;
function compatTrigFactory(
  native: CompatFactoryExports['createAcosh'],
  name: CompatTrigName
): unknown {
  return factory(native.fn, native.dependencies, (scope: Record<string, unknown>) => {
    const typed = scope.typed as ReturnType<typeof factory_compatBridge.createCompatTyped>;
    return typed(
      name,
      compatTrigSignatures(
        name,
        native(scope),
        (scope.Complex as typeof Complex | undefined) ?? CompatComplexBase
      )
    );
  });
}

const compatCreateAcos: CompatFactoryExports['createAcos'] = factories.createAcos;
const compatCreateAcosh: CompatFactoryExports['createAcosh'] = /* #__PURE__ */ compatTrigFactory(
  factories.createAcosh,
  'acosh'
);
const compatCreateAcot: CompatFactoryExports['createAcot'] = factories.createAcot;
const compatCreateAcoth: CompatFactoryExports['createAcoth'] = factories.createAcoth;
const compatCreateAcsc: CompatFactoryExports['createAcsc'] = factories.createAcsc;
const compatCreateAcsch: CompatFactoryExports['createAcsch'] = /* #__PURE__ */ compatTrigFactory(
  factories.createAcsch,
  'acsch'
);
const compatCreateAsec: CompatFactoryExports['createAsec'] = factories.createAsec;
const compatCreateAsech: CompatFactoryExports['createAsech'] = /* #__PURE__ */ compatTrigFactory(
  factories.createAsech,
  'asech'
);
const compatCreateAsin: CompatFactoryExports['createAsin'] = factories.createAsin;
const compatCreateAsinh: CompatFactoryExports['createAsinh'] = /* #__PURE__ */ compatTrigFactory(
  factories.createAsinh,
  'asinh'
);
const compatCreateAtan: CompatFactoryExports['createAtan'] = factories.createAtan;
const compatCreateAtanh: CompatFactoryExports['createAtanh'] = factories.createAtanh;
const compatCreateCos: CompatFactoryExports['createCos'] = /* #__PURE__ */ compatTrigFactory(
  factories.createCos,
  'cos'
);
const compatCreateCosh: CompatFactoryExports['createCosh'] = /* #__PURE__ */ compatTrigFactory(
  factories.createCosh,
  'cosh'
);
const compatCreateCot: CompatFactoryExports['createCot'] = factories.createCot;
const compatCreateCoth: CompatFactoryExports['createCoth'] = factories.createCoth;
const compatCreateCsc: CompatFactoryExports['createCsc'] = factories.createCsc;
const compatCreateCsch: CompatFactoryExports['createCsch'] = factories.createCsch;
const compatCreateSec: CompatFactoryExports['createSec'] = factories.createSec;
const compatCreateSech: CompatFactoryExports['createSech'] = factories.createSech;
const compatCreateSin: CompatFactoryExports['createSin'] = /* #__PURE__ */ compatTrigFactory(
  factories.createSin,
  'sin'
);
const compatCreateSinh: CompatFactoryExports['createSinh'] = /* #__PURE__ */ compatTrigFactory(
  factories.createSinh,
  'sinh'
);
const compatCreateTan: CompatFactoryExports['createTan'] = factories.createTan;
const compatCreateTanh: CompatFactoryExports['createTanh'] = factories.createTanh;

const compatCreateAbs: CompatFactoryExports['createAbs'] = factories.createAbs;
const compatCreateAddScalar: CompatFactoryExports['createAddScalar'] = factories.createAddScalar;
const compatCreateArg = /* #__PURE__ */ factory(
  factories.createArg.fn,
  factories.createArg.dependencies,
  ({ typed }: Parameters<CompatFactoryExports['createArg']>[0]) =>
    createCompatArg(
      instanceSymbols.BigNumber,
      () => typed as ReturnType<typeof factory_compatBridge.createCompatTyped>
    )
) as CompatFactoryExports['createArg'];
const compatCreateBitNot: CompatFactoryExports['createBitNot'] = factories.createBitNot;
const compatCreateClone: CompatFactoryExports['createClone'] = factories.createClone;
const compatCreateConj: CompatFactoryExports['createConj'] = factories.createConj;
const compatCreateCube: CompatFactoryExports['createCube'] = factories.createCube;
const compatCreateEqualScalar: CompatFactoryExports['createEqualScalar'] =
  factories.createEqualScalar;
const compatCreateErf: CompatFactoryExports['createErf'] = factories.createErf;
const compatCreateExp: CompatFactoryExports['createExp'] = factories.createExp;
const compatCreateExpm1: CompatFactoryExports['createExpm1'] = factories.createExpm1;
const compatCreateIm: CompatFactoryExports['createIm'] = factories.createIm;
const compatCreateIsBounded: CompatFactoryExports['createIsBounded'] = factories.createIsBounded;
const compatCreateIsNaN: CompatFactoryExports['createIsNaN'] = factories.createIsNaN;
const compatCreateIsNegative: CompatFactoryExports['createIsNegative'] = factories.createIsNegative;
const compatCreateIsNumeric: CompatFactoryExports['createIsNumeric'] = factories.createIsNumeric;
const compatCreateIsPositive: CompatFactoryExports['createIsPositive'] = factories.createIsPositive;
const compatCreateIsPrime: CompatFactoryExports['createIsPrime'] = factories.createIsPrime;
const compatCreateLgamma: CompatFactoryExports['createLgamma'] =
  /* #__PURE__ */ withSelectedSignatureEdits(factories.createLgamma);
function withSelectedSignatureEdits<
  Factory extends {
    (scope: Record<string, unknown>): unknown;
    fn: string;
    dependencies: string[];
    meta?: Record<string, unknown>;
  },
>(
  native: Factory,
  dependencies = native.dependencies,
  construct: (scope: Record<string, unknown>) => unknown = native
): Factory {
  return factory(
    native.fn,
    dependencies,
    (scope: Record<string, unknown>) => {
      const context: SignatureContext = {
        call: (name, ...args) =>
          Reflect.apply(scope[name] as (...a: unknown[]) => unknown, scope, args),
        resolve: (name) => scope[name],
        construct: (name, ...args) =>
          Reflect.construct(scope[name] as new (...a: unknown[]) => object, args),
        config: (key) => (scope.config as Record<string, unknown>)[key],
      };
      if (typeof scope.typed !== 'function') return construct(scope);
      const typed = new Proxy(scope.typed as (...args: unknown[]) => unknown, {
        apply: (target, receiver, args) =>
          Reflect.apply(target, receiver, editSignatureTable(args, context)),
      });
      return native.fn === 'rightLogShift'
        ? createDirectLogicalShift(native, scope, typed)
        : construct({ ...scope, typed });
    },
    native.meta
  ) as ReturnType<typeof factory> & Factory;
}

const compatCreateLog10: CompatFactoryExports['createLog10'] =
  /* #__PURE__ */ withSelectedSignatureEdits(factories.createLog10);
const compatCreateLog2: CompatFactoryExports['createLog2'] = factories.createLog2;
const compatCreateMultiplyScalar: CompatFactoryExports['createMultiplyScalar'] =
  factories.createMultiplyScalar;
const compatCreateNot: CompatFactoryExports['createNot'] = factories.createNot;
const compatCreateRe: CompatFactoryExports['createRe'] = factories.createRe;
const compatCreateSquare: CompatFactoryExports['createSquare'] = factories.createSquare;
const compatCreateSubtractScalar: CompatFactoryExports['createSubtractScalar'] =
  factories.createSubtractScalar;

const compatCreateSqrt: CompatFactoryExports['createSqrt'] =
  /* #__PURE__ */ withSelectedSignatureEdits(factories.createSqrt);
const compatCreateUnaryMinus: CompatFactoryExports['createUnaryMinus'] =
  /* #__PURE__ */ withSelectedSignatureEdits(factories.createUnaryMinus);

const compatCreateFormat: CompatFactoryExports['createFormat'] =
  /* #__PURE__ */ withSelectedSignatureEdits(factories.createFormat);
const compatCreatePrint: CompatFactoryExports['createPrint'] = factories.createPrint;
const compatCreatePickRandom: CompatFactoryExports['createPickRandom'] = factories.createPickRandom;
const compatCreateRandom: CompatFactoryExports['createRandom'] = factories.createRandom;
const compatCreateMap: CompatFactoryExports['createMap'] = factories.createMap;
const compatCreateFilter: CompatFactoryExports['createFilter'] = factories.createFilter;
const compatCreateForEach: CompatFactoryExports['createForEach'] = factories.createForEach;
const compatCreateSize: CompatFactoryExports['createSize'] = /* #__PURE__ */ new Proxy(
  factories.createSize,
  {
    apply(target, receiver, [scope]) {
      const sizeOf = Reflect.apply(target, receiver, [scope]);
      const typed = scope.typed as (
        name: string,
        signatures: unknown
      ) => (...args: unknown[]) => unknown;
      const sizeDispatch = setFunctionMetadata(typed('size', sizeOf.signatures), 'length', 2);
      return new Proxy(sizeDispatch, {
        apply(dispatch, context, args) {
          return Reflect.apply(args.length === 1 ? sizeOf : dispatch, context, args);
        },
      });
    },
  }
);
const compatCreateSqueeze: CompatFactoryExports['createSqueeze'] = factories.createSqueeze;
const compatCreateGetMatrixDataType: CompatFactoryExports['createGetMatrixDataType'] =
  factories.createGetMatrixDataType;
const compatCreateTypeOf: CompatFactoryExports['createTypeOf'] = factories.createTypeOf;

const compatCreateMatrix: CompatFactoryExports['createMatrix'] =
  /* #__PURE__ */ withSelectedSignatureEdits(factories.createMatrix);
const compatCreateEqual: CompatFactoryExports['createEqual'] = factories.createEqual;
const compatCreateIsInteger: CompatFactoryExports['createIsInteger'] = factories.createIsInteger;
const compatCreateConcat: CompatFactoryExports['createConcat'] = /* #__PURE__ */ factory(
  factories.createConcat.fn,
  factories.createConcat.dependencies,
  createConcatForShim
);
const compatCreateAtan2: CompatFactoryExports['createAtan2'] = factories.createAtan2;

/** Factory for the MathJS-compatible typed dispatcher. */
const compatCreateTyped = /* #__PURE__ */ factory(
  factories.createTyped.fn,
  factories.createTyped.dependencies,
  (scope: Record<string, unknown>) => {
    const typed = factories.createTyped(scope);
    installCompatFactoryTypedErrors(typed);
    return withCompatTypedArity(typed);
  }
) as CompatFactoryExports['createTyped'];

/** Factory for the BigNumber constructor in a selected dependency bundle. */
const createBigNumberClass: ConstructorFactory<(typeof instanceSymbols)['BigNumber']> =
  /* #__PURE__ */ factory(
    'BigNumber',
    ['?on', 'config'],
    ({
      config,
      on,
    }: {
      config: CompatConfig | (() => CompatConfig);
      on?: (
        event: string,
        listener: (current: CompatConfig, previous: CompatConfig) => void
      ) => void;
    }) => {
      const Decimal =
        config === factory_compatBridge.liveConfig
          ? instanceSymbols.BigNumber
          : createInstanceBigNumberClass(
              () => (typeof config === 'function' ? config() : config),
              (sync) =>
                on?.('config', (current, previous) => {
                  if (current.precision !== previous.precision) sync();
                })
            );
      selectedSelfScopedConstructors.add(Decimal);
      return Decimal;
    },
    { isClass: true }
  );

/** Factory for the Complex constructor in a selected dependency bundle. */
const createComplexClass: ConstructorFactory<(typeof instanceSymbols)['Complex']> =
  /* #__PURE__ */ factory('Complex', [], () => instanceSymbols.Complex, { isClass: true });

/** Factory for the base Matrix constructor in a selected dependency bundle. */
const createMatrixClass: ConstructorFactory<(typeof instanceSymbols)['Matrix']> =
  /* #__PURE__ */ factory('Matrix', [], () => instanceSymbols.Matrix, { isClass: true });

function createSelectedMatrixConstructor<T extends new (...args: never[]) => unknown>(
  constructor: T,
  Matrix: new () => object
): T {
  const owned = withMatrixOwnership(constructor, Reflect.construct, false, Matrix);
  selectedSelfScopedConstructors.add(owned);
  return owned;
}

/** Factory for the DenseMatrix constructor in a selected dependency bundle. */
const createDenseMatrixClass: ConstructorFactory<
  (typeof factory_compatBridge.constructors)['DenseMatrix']
> = /* #__PURE__ */ factory(
  'DenseMatrix',
  ['Matrix', 'config'],
  ({ Matrix }: { Matrix: new () => object }) =>
    createSelectedMatrixConstructor(instanceSymbols.DenseMatrix, Matrix),
  { isClass: true }
);

/** Factory for the Fraction constructor in a selected dependency bundle. */
const createFractionClass: ConstructorFactory<(typeof instanceSymbols)['Fraction']> =
  /* #__PURE__ */ factory('Fraction', [], () => instanceSymbols.Fraction, { isClass: true });

/** Factory bundle for the BigNumber constructor. */
const BigNumberDependencies: { createBigNumberClass: typeof createBigNumberClass } = {
  createBigNumberClass,
};
/** Factory bundle for the Complex constructor. */
const ComplexDependencies: { createComplexClass: typeof createComplexClass } = {
  createComplexClass,
};
/** Factory bundle for the base Matrix constructor. */
const MatrixDependencies: { createMatrixClass: typeof createMatrixClass } = { createMatrixClass };
/** Factory bundle for the dense Matrix constructor. */
const DenseMatrixDependencies: {
  MatrixDependencies: typeof MatrixDependencies;
  createDenseMatrixClass: typeof createDenseMatrixClass;
} = { MatrixDependencies, createDenseMatrixClass };
/** Factory bundle for the Fraction constructor. */
const FractionDependencies: { createFractionClass: typeof createFractionClass } = {
  createFractionClass,
};

/** Factory bundle for the typed dispatcher. */
const typedDependencies: {
  BigNumberDependencies: typeof BigNumberDependencies;
  ComplexDependencies: typeof ComplexDependencies;
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  FractionDependencies: typeof FractionDependencies;
  createTyped: typeof compatCreateTyped;
} = {
  BigNumberDependencies,
  ComplexDependencies,
  DenseMatrixDependencies,
  FractionDependencies,
  createTyped: compatCreateTyped,
};

type UnaryBundle<Key extends keyof CompatFactoryExports> = Pick<CompatFactoryExports, Key> & {
  typedDependencies: typeof typedDependencies;
};
type WithBigNumber = { BigNumberDependencies: typeof BigNumberDependencies };
type WithComplex = { ComplexDependencies: typeof ComplexDependencies };

const acosDependencies: UnaryBundle<'createAcos'> & WithComplex = {
  ComplexDependencies,
  typedDependencies,
  createAcos: compatCreateAcos,
};
const acoshDependencies: UnaryBundle<'createAcosh'> & WithComplex = {
  ComplexDependencies,
  typedDependencies,
  createAcosh: compatCreateAcosh,
};
const acotDependencies: UnaryBundle<'createAcot'> & WithBigNumber = {
  BigNumberDependencies,
  typedDependencies,
  createAcot: compatCreateAcot,
};
const acothDependencies: UnaryBundle<'createAcoth'> & WithBigNumber & WithComplex = {
  BigNumberDependencies,
  ComplexDependencies,
  typedDependencies,
  createAcoth: compatCreateAcoth,
};
const acscDependencies: UnaryBundle<'createAcsc'> & WithBigNumber & WithComplex = {
  BigNumberDependencies,
  ComplexDependencies,
  typedDependencies,
  createAcsc: compatCreateAcsc,
};
const acschDependencies: UnaryBundle<'createAcsch'> & WithBigNumber = {
  BigNumberDependencies,
  typedDependencies,
  createAcsch: compatCreateAcsch,
};
const asecDependencies: UnaryBundle<'createAsec'> & WithBigNumber & WithComplex = {
  BigNumberDependencies,
  ComplexDependencies,
  typedDependencies,
  createAsec: compatCreateAsec,
};
const asechDependencies: UnaryBundle<'createAsech'> & WithBigNumber & WithComplex = {
  BigNumberDependencies,
  ComplexDependencies,
  typedDependencies,
  createAsech: compatCreateAsech,
};
const asinDependencies: UnaryBundle<'createAsin'> & WithComplex = {
  ComplexDependencies,
  typedDependencies,
  createAsin: compatCreateAsin,
};
const asinhDependencies: UnaryBundle<'createAsinh'> = {
  typedDependencies,
  createAsinh: compatCreateAsinh,
};
const atanDependencies: UnaryBundle<'createAtan'> = {
  typedDependencies,
  createAtan: compatCreateAtan,
};
const atanhDependencies: UnaryBundle<'createAtanh'> & WithComplex = {
  ComplexDependencies,
  typedDependencies,
  createAtanh: compatCreateAtanh,
};
const cosDependencies: UnaryBundle<'createCos'> = { typedDependencies, createCos: compatCreateCos };
const coshDependencies: UnaryBundle<'createCosh'> = {
  typedDependencies,
  createCosh: compatCreateCosh,
};
const cotDependencies: UnaryBundle<'createCot'> & WithBigNumber = {
  BigNumberDependencies,
  typedDependencies,
  createCot: compatCreateCot,
};
const cothDependencies: UnaryBundle<'createCoth'> & WithBigNumber = {
  BigNumberDependencies,
  typedDependencies,
  createCoth: compatCreateCoth,
};
const cscDependencies: UnaryBundle<'createCsc'> & WithBigNumber = {
  BigNumberDependencies,
  typedDependencies,
  createCsc: compatCreateCsc,
};
const cschDependencies: UnaryBundle<'createCsch'> & WithBigNumber = {
  BigNumberDependencies,
  typedDependencies,
  createCsch: compatCreateCsch,
};
const secDependencies: UnaryBundle<'createSec'> & WithBigNumber = {
  BigNumberDependencies,
  typedDependencies,
  createSec: compatCreateSec,
};
const sechDependencies: UnaryBundle<'createSech'> & WithBigNumber = {
  BigNumberDependencies,
  typedDependencies,
  createSech: compatCreateSech,
};
const sinDependencies: UnaryBundle<'createSin'> = { typedDependencies, createSin: compatCreateSin };
const sinhDependencies: UnaryBundle<'createSinh'> = {
  typedDependencies,
  createSinh: compatCreateSinh,
};
const tanDependencies: UnaryBundle<'createTan'> = { typedDependencies, createTan: compatCreateTan };
const tanhDependencies: UnaryBundle<'createTanh'> = {
  typedDependencies,
  createTanh: compatCreateTanh,
};

const absDependencies: UnaryBundle<'createAbs'> = { typedDependencies, createAbs: compatCreateAbs };
const addScalarDependencies: UnaryBundle<'createAddScalar'> = {
  typedDependencies,
  createAddScalar: compatCreateAddScalar,
};
const argDependencies: UnaryBundle<'createArg'> = { typedDependencies, createArg: compatCreateArg };
const bitNotDependencies: UnaryBundle<'createBitNot'> = {
  typedDependencies,
  createBitNot: compatCreateBitNot,
};
const cloneDependencies: UnaryBundle<'createClone'> = {
  typedDependencies,
  createClone: compatCreateClone,
};
const conjDependencies: UnaryBundle<'createConj'> = {
  typedDependencies,
  createConj: compatCreateConj,
};
const cubeDependencies: UnaryBundle<'createCube'> = {
  typedDependencies,
  createCube: compatCreateCube,
};
const equalScalarDependencies: UnaryBundle<'createEqualScalar'> = {
  typedDependencies,
  createEqualScalar: compatCreateEqualScalar,
};
const erfDependencies: UnaryBundle<'createErf'> = { typedDependencies, createErf: compatCreateErf };
const expDependencies: UnaryBundle<'createExp'> = { typedDependencies, createExp: compatCreateExp };
const expm1Dependencies: UnaryBundle<'createExpm1'> & WithComplex = {
  ComplexDependencies,
  typedDependencies,
  createExpm1: compatCreateExpm1,
};
const imDependencies: UnaryBundle<'createIm'> = { typedDependencies, createIm: compatCreateIm };
const isBoundedDependencies: UnaryBundle<'createIsBounded'> = {
  typedDependencies,
  createIsBounded: compatCreateIsBounded,
};
const isNaNDependencies: UnaryBundle<'createIsNaN'> = {
  typedDependencies,
  createIsNaN: compatCreateIsNaN,
};
const isNegativeDependencies: UnaryBundle<'createIsNegative'> = {
  typedDependencies,
  createIsNegative: compatCreateIsNegative,
};
const isNumericDependencies: UnaryBundle<'createIsNumeric'> = {
  typedDependencies,
  createIsNumeric: compatCreateIsNumeric,
};
const isPositiveDependencies: UnaryBundle<'createIsPositive'> = {
  typedDependencies,
  createIsPositive: compatCreateIsPositive,
};
const isPrimeDependencies: UnaryBundle<'createIsPrime'> = {
  typedDependencies,
  createIsPrime: compatCreateIsPrime,
};
const lgammaDependencies: UnaryBundle<'createLgamma'> & WithComplex = {
  ComplexDependencies,
  typedDependencies,
  createLgamma: compatCreateLgamma,
};
const log10Dependencies: UnaryBundle<'createLog10'> & WithComplex = {
  ComplexDependencies,
  typedDependencies,
  createLog10: compatCreateLog10,
};
const log2Dependencies: UnaryBundle<'createLog2'> & WithComplex = {
  ComplexDependencies,
  typedDependencies,
  createLog2: compatCreateLog2,
};
const multiplyScalarDependencies: UnaryBundle<'createMultiplyScalar'> = {
  typedDependencies,
  createMultiplyScalar: compatCreateMultiplyScalar,
};
const notDependencies: UnaryBundle<'createNot'> = { typedDependencies, createNot: compatCreateNot };
const reDependencies: UnaryBundle<'createRe'> = { typedDependencies, createRe: compatCreateRe };
const squareDependencies: UnaryBundle<'createSquare'> = {
  typedDependencies,
  createSquare: compatCreateSquare,
};
const subtractScalarDependencies: UnaryBundle<'createSubtractScalar'> = {
  typedDependencies,
  createSubtractScalar: compatCreateSubtractScalar,
};

const sqrtDependencies: UnaryBundle<'createSqrt'> & WithComplex = {
  ComplexDependencies,
  typedDependencies,
  createSqrt: compatCreateSqrt,
};
const unaryMinusDependencies: UnaryBundle<'createUnaryMinus'> = {
  typedDependencies,
  createUnaryMinus: compatCreateUnaryMinus,
};

const formatDependencies: UnaryBundle<'createFormat'> = {
  typedDependencies,
  createFormat: compatCreateFormat,
};
const printDependencies: UnaryBundle<'createPrint'> = {
  typedDependencies,
  createPrint: compatCreatePrint,
};
const pickRandomDependencies: UnaryBundle<'createPickRandom'> = {
  typedDependencies,
  createPickRandom: compatCreatePickRandom,
};
const randomDependencies: UnaryBundle<'createRandom'> = {
  typedDependencies,
  createRandom: compatCreateRandom,
};
const mapDependencies: UnaryBundle<'createMap'> = { typedDependencies, createMap: compatCreateMap };
const filterDependencies: UnaryBundle<'createFilter'> = {
  typedDependencies,
  createFilter: compatCreateFilter,
};
const forEachDependencies: UnaryBundle<'createForEach'> = {
  typedDependencies,
  createForEach: compatCreateForEach,
};
const flattenDependencies: UnaryBundle<'createFlatten'> = {
  typedDependencies,
  createFlatten: createCompatFlatten,
};
const sizeDependencies: UnaryBundle<'createSize'> = {
  typedDependencies,
  createSize: compatCreateSize,
};
const squeezeDependencies: UnaryBundle<'createSqueeze'> = {
  typedDependencies,
  createSqueeze: compatCreateSqueeze,
};
const getMatrixDataTypeDependencies: UnaryBundle<'createGetMatrixDataType'> = {
  typedDependencies,
  createGetMatrixDataType: compatCreateGetMatrixDataType,
};
const typeOfDependencies: UnaryBundle<'createTypeOf'> = {
  typedDependencies,
  createTypeOf: compatCreateTypeOf,
};

const createSparseMatrixClass: ConstructorFactory<
  (typeof factory_compatBridge.constructors)['SparseMatrix']
> = /* #__PURE__ */ factory(
  'SparseMatrix',
  ['Matrix', 'isZero', 'numeric', 'typed'],
  ({ Matrix }: { Matrix: new () => object }) =>
    createSelectedMatrixConstructor(instanceSymbols.SparseMatrix, Matrix),
  { isClass: true }
);

const compatCreateIsZero: CompatFactoryExports['createIsZero'] = factories.createIsZero;
const isZeroDependencies: UnaryBundle<'createIsZero'> & {
  equalScalarDependencies: typeof equalScalarDependencies;
} = { equalScalarDependencies, typedDependencies, createIsZero: compatCreateIsZero };
const compatCreateNumeric: CompatFactoryExports['createNumeric'] = factories.createNumeric;
const compatCreateBignumber: CompatFactoryExports['createBignumber'] = factories.createBignumber;
const bignumberDependencies: UnaryBundle<'createBignumber'> & {
  BigNumberDependencies: typeof BigNumberDependencies;
} = {
  BigNumberDependencies,
  typedDependencies,
  createBignumber: compatCreateBignumber,
};
const compatCreateFraction: CompatFactoryExports['createFraction'] = /* #__PURE__ */ new Proxy(
  /* #__PURE__ */ withSelectedSignatureEdits(factories.createFraction),
  {
    apply(target, receiver, dependencies) {
      const fraction = Reflect.apply(target, receiver, dependencies);
      return new Proxy(fraction, {
        apply(convert, context, args) {
          // The native factory otherwise routes an omitted value into Fraction construction.
          if (args.length === 0 || (args.length === 1 && args[0] === undefined)) {
            return Reflect.apply(compatFractionFnExport, context, args);
          }
          try {
            return Reflect.apply(convert, context, args);
          } catch (error) {
            throw toCompatTypedError(error, compatFractionFnExport, args, () => undefined);
          }
        },
      });
    },
  }
);
const fractionDependencies: UnaryBundle<'createFraction'> & {
  FractionDependencies: typeof FractionDependencies;
} = {
  FractionDependencies,
  typedDependencies,
  createFraction: compatCreateFraction,
};
const compatCreateNumber: CompatFactoryExports['createNumber'] = factories.createNumber;
const numberDependencies: UnaryBundle<'createNumber'> = {
  typedDependencies,
  createNumber: compatCreateNumber,
};
const numericDependencies: Pick<CompatFactoryExports, 'createNumeric'> & {
  bignumberDependencies: typeof bignumberDependencies;
  fractionDependencies: typeof fractionDependencies;
  numberDependencies: typeof numberDependencies;
} = {
  bignumberDependencies,
  fractionDependencies,
  numberDependencies,
  createNumeric: compatCreateNumeric,
};
const SparseMatrixDependencies: {
  MatrixDependencies: typeof MatrixDependencies;
  isZeroDependencies: typeof isZeroDependencies;
  numericDependencies: typeof numericDependencies;
  typedDependencies: typeof typedDependencies;
  createSparseMatrixClass: typeof createSparseMatrixClass;
} = {
  MatrixDependencies,
  isZeroDependencies,
  numericDependencies,
  typedDependencies,
  createSparseMatrixClass,
};

const matrixDependencies: UnaryBundle<'createMatrix'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  MatrixDependencies: typeof MatrixDependencies;
  SparseMatrixDependencies: typeof SparseMatrixDependencies;
} = {
  DenseMatrixDependencies,
  MatrixDependencies,
  SparseMatrixDependencies,
  typedDependencies,
  createMatrix: compatCreateMatrix,
};

const equalDependencies: UnaryBundle<'createEqual'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  SparseMatrixDependencies: typeof SparseMatrixDependencies;
  equalScalarDependencies: typeof equalScalarDependencies;
  matrixDependencies: typeof matrixDependencies;
} = {
  DenseMatrixDependencies,
  SparseMatrixDependencies,
  equalScalarDependencies,
  matrixDependencies,
  typedDependencies,
  createEqual: compatCreateEqual,
};

const isIntegerDependencies: UnaryBundle<'createIsInteger'> & {
  equalDependencies: typeof equalDependencies;
} = { equalDependencies, typedDependencies, createIsInteger: compatCreateIsInteger };

const concatDependencies: UnaryBundle<'createConcat'> & {
  isIntegerDependencies: typeof isIntegerDependencies;
  matrixDependencies: typeof matrixDependencies;
} = {
  isIntegerDependencies,
  matrixDependencies,
  typedDependencies,
  createConcat: compatCreateConcat,
};

const atan2Dependencies: UnaryBundle<'createAtan2'> &
  WithBigNumber & {
    DenseMatrixDependencies: typeof DenseMatrixDependencies;
    matrixDependencies: typeof matrixDependencies;
  } = {
  BigNumberDependencies,
  DenseMatrixDependencies,
  matrixDependencies,
  typedDependencies,
  createAtan2: compatCreateAtan2,
};

const compatCreateBitAnd: CompatFactoryExports['createBitAnd'] = factories.createBitAnd;
const bitAndDependencies: UnaryBundle<'createBitAnd'> & {
  matrixDependencies: typeof matrixDependencies;
} = {
  matrixDependencies,
  typedDependencies,
  createBitAnd: compatCreateBitAnd,
};
const compatCreateBitOr: CompatFactoryExports['createBitOr'] = factories.createBitOr;
const bitOrDependencies: UnaryBundle<'createBitOr'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  matrixDependencies: typeof matrixDependencies;
} = {
  DenseMatrixDependencies,
  matrixDependencies,
  typedDependencies,
  createBitOr: compatCreateBitOr,
};
const compatCreateBitXor: CompatFactoryExports['createBitXor'] = factories.createBitXor;
const bitXorDependencies: UnaryBundle<'createBitXor'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  SparseMatrixDependencies: typeof SparseMatrixDependencies;
  matrixDependencies: typeof matrixDependencies;
} = {
  DenseMatrixDependencies,
  SparseMatrixDependencies,
  matrixDependencies,
  typedDependencies,
  createBitXor: compatCreateBitXor,
};
const compatCreateCompare: CompatFactoryExports['createCompare'] = factories.createCompare;
const compareDependencies: UnaryBundle<'createCompare'> & {
  BigNumberDependencies: typeof BigNumberDependencies;
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  FractionDependencies: typeof FractionDependencies;
  matrixDependencies: typeof matrixDependencies;
} = {
  BigNumberDependencies,
  DenseMatrixDependencies,
  FractionDependencies,
  matrixDependencies,
  typedDependencies,
  createCompare: compatCreateCompare,
};
const compatCreateCompareText: CompatFactoryExports['createCompareText'] =
  factories.createCompareText;
const compareTextDependencies: UnaryBundle<'createCompareText'> & {
  matrixDependencies: typeof matrixDependencies;
} = {
  matrixDependencies,
  typedDependencies,
  createCompareText: compatCreateCompareText,
};
const compatCreateDeepEqual: CompatFactoryExports['createDeepEqual'] = factories.createDeepEqual;
const deepEqualDependencies: UnaryBundle<'createDeepEqual'> & {
  equalDependencies: typeof equalDependencies;
} = { equalDependencies, typedDependencies, createDeepEqual: compatCreateDeepEqual };
const compatCreateDot: CompatFactoryExports['createDot'] =
  /* #__PURE__ */ withSelectedSignatureEdits(factories.createDot);
const dotDependencies: UnaryBundle<'createDot'> & {
  addScalarDependencies: typeof addScalarDependencies;
  conjDependencies: typeof conjDependencies;
  multiplyScalarDependencies: typeof multiplyScalarDependencies;
  sizeDependencies: typeof sizeDependencies;
} = {
  addScalarDependencies,
  conjDependencies,
  multiplyScalarDependencies,
  sizeDependencies,
  typedDependencies,
  createDot: compatCreateDot,
};
const compatCreateDotMultiply: CompatFactoryExports['createDotMultiply'] =
  factories.createDotMultiply;
const dotMultiplyDependencies: UnaryBundle<'createDotMultiply'> & {
  matrixDependencies: typeof matrixDependencies;
  multiplyScalarDependencies: typeof multiplyScalarDependencies;
} = {
  matrixDependencies,
  multiplyScalarDependencies,
  typedDependencies,
  createDotMultiply: compatCreateDotMultiply,
};
const compatCreateHasNumericValue: CompatFactoryExports['createHasNumericValue'] =
  factories.createHasNumericValue;
const hasNumericValueDependencies: UnaryBundle<'createHasNumericValue'> & {
  isNumericDependencies: typeof isNumericDependencies;
} = {
  isNumericDependencies,
  typedDependencies,
  createHasNumericValue: compatCreateHasNumericValue,
};
const compatCreateIsFinite: CompatFactoryExports['createIsFinite'] = factories.createIsFinite;
const isFiniteDependencies: UnaryBundle<'createIsFinite'> & {
  isBoundedDependencies: typeof isBoundedDependencies;
  mapDependencies: typeof mapDependencies;
} = {
  isBoundedDependencies,
  mapDependencies,
  typedDependencies,
  createIsFinite: compatCreateIsFinite,
};

const compatCreateLcm: CompatFactoryExports['createLcm'] = factories.createLcm;
const lcmDependencies: UnaryBundle<'createLcm'> & {
  matrixDependencies: typeof matrixDependencies;
} = {
  matrixDependencies,
  typedDependencies,
  createLcm: compatCreateLcm,
};
const compatCreateLargerEq: CompatFactoryExports['createLargerEq'] = factories.createLargerEq;
const largerEqDependencies: UnaryBundle<'createLargerEq'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  SparseMatrixDependencies: typeof SparseMatrixDependencies;
  matrixDependencies: typeof matrixDependencies;
} = {
  DenseMatrixDependencies,
  SparseMatrixDependencies,
  matrixDependencies,
  typedDependencies,
  createLargerEq: compatCreateLargerEq,
};
const compatCreateSmallerEq: CompatFactoryExports['createSmallerEq'] = factories.createSmallerEq;
const smallerEqDependencies: UnaryBundle<'createSmallerEq'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  SparseMatrixDependencies: typeof SparseMatrixDependencies;
  matrixDependencies: typeof matrixDependencies;
} = {
  DenseMatrixDependencies,
  SparseMatrixDependencies,
  matrixDependencies,
  typedDependencies,
  createSmallerEq: compatCreateSmallerEq,
};
const compatCreateUnequal: CompatFactoryExports['createUnequal'] = factories.createUnequal;
const unequalDependencies: UnaryBundle<'createUnequal'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  SparseMatrixDependencies: typeof SparseMatrixDependencies;
  equalScalarDependencies: typeof equalScalarDependencies;
  matrixDependencies: typeof matrixDependencies;
} = {
  DenseMatrixDependencies,
  SparseMatrixDependencies,
  equalScalarDependencies,
  matrixDependencies,
  typedDependencies,
  createUnequal: compatCreateUnequal,
};
const compatCreateOr: CompatFactoryExports['createOr'] = factories.createOr;
const orDependencies: UnaryBundle<'createOr'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  matrixDependencies: typeof matrixDependencies;
} = {
  DenseMatrixDependencies,
  matrixDependencies,
  typedDependencies,
  createOr: compatCreateOr,
};
const compatCreateXor: CompatFactoryExports['createXor'] = factories.createXor;
const xorDependencies: UnaryBundle<'createXor'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  SparseMatrixDependencies: typeof SparseMatrixDependencies;
  matrixDependencies: typeof matrixDependencies;
} = {
  DenseMatrixDependencies,
  SparseMatrixDependencies,
  matrixDependencies,
  typedDependencies,
  createXor: compatCreateXor,
};

const compatCreateAdd: CompatFactoryExports['createAdd'] = factories.createAdd;
const addDependencies: UnaryBundle<'createAdd'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  addScalarDependencies: typeof addScalarDependencies;
  matrixDependencies: typeof matrixDependencies;
} = {
  DenseMatrixDependencies,
  addScalarDependencies,
  matrixDependencies,
  typedDependencies,
  createAdd: compatCreateAdd,
};
const compatCreateSubtract: CompatFactoryExports['createSubtract'] = factories.createSubtract;
const subtractDependencies: UnaryBundle<'createSubtract'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  matrixDependencies: typeof matrixDependencies;
  subtractScalarDependencies: typeof subtractScalarDependencies;
} = {
  DenseMatrixDependencies,
  matrixDependencies,
  subtractScalarDependencies,
  typedDependencies,
  createSubtract: compatCreateSubtract,
};

const compatCreateDiag: CompatFactoryExports['createDiag'] = factories.createDiag;
const diagDependencies: UnaryBundle<'createDiag'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  SparseMatrixDependencies: typeof SparseMatrixDependencies;
  matrixDependencies: typeof matrixDependencies;
} = {
  DenseMatrixDependencies,
  SparseMatrixDependencies,
  matrixDependencies,
  typedDependencies,
  createDiag: compatCreateDiag,
};
const compatCreateIdentity: CompatFactoryExports['createIdentity'] =
  /* #__PURE__ */ withSelectedSignatureEdits(factories.createIdentity);
const identityDependencies: UnaryBundle<'createIdentity'> & {
  BigNumberDependencies: typeof BigNumberDependencies;
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  SparseMatrixDependencies: typeof SparseMatrixDependencies;
  matrixDependencies: typeof matrixDependencies;
} = {
  BigNumberDependencies,
  DenseMatrixDependencies,
  SparseMatrixDependencies,
  matrixDependencies,
  typedDependencies,
  createIdentity: compatCreateIdentity,
};
const compatCreateMatrixFromColumns: CompatFactoryExports['createMatrixFromColumns'] =
  factories.createMatrixFromColumns;
const matrixFromColumnsDependencies: UnaryBundle<'createMatrixFromColumns'> & {
  flattenDependencies: typeof flattenDependencies;
  matrixDependencies: typeof matrixDependencies;
  sizeDependencies: typeof sizeDependencies;
} = {
  flattenDependencies,
  matrixDependencies,
  sizeDependencies,
  typedDependencies,
  createMatrixFromColumns: compatCreateMatrixFromColumns,
};
const compatCreateMatrixFromRows: CompatFactoryExports['createMatrixFromRows'] =
  factories.createMatrixFromRows;
const matrixFromRowsDependencies: UnaryBundle<'createMatrixFromRows'> & {
  flattenDependencies: typeof flattenDependencies;
  matrixDependencies: typeof matrixDependencies;
  sizeDependencies: typeof sizeDependencies;
} = {
  flattenDependencies,
  matrixDependencies,
  sizeDependencies,
  typedDependencies,
  createMatrixFromRows: compatCreateMatrixFromRows,
};
const compatCreateOnes: CompatFactoryExports['createOnes'] =
  /* #__PURE__ */ withSelectedSignatureEdits(factories.createOnes, undefined, (scope) =>
    createCompatFilledShape('ones', 1, scope)
  );
const onesDependencies: UnaryBundle<'createOnes'> & {
  BigNumberDependencies: typeof BigNumberDependencies;
  matrixDependencies: typeof matrixDependencies;
} = { BigNumberDependencies, matrixDependencies, typedDependencies, createOnes: compatCreateOnes };
const compatCreateReshape: CompatFactoryExports['createReshape'] =
  /* #__PURE__ */ withSelectedSignatureEdits(factories.createReshape);
const reshapeDependencies: UnaryBundle<'createReshape'> & {
  isIntegerDependencies: typeof isIntegerDependencies;
  matrixDependencies: typeof matrixDependencies;
} = {
  isIntegerDependencies,
  matrixDependencies,
  typedDependencies,
  createReshape: compatCreateReshape,
};
/** Project a lazy selected factory's call errors while retaining its metadata and dependencies. */
function withSelectedCallErrors<
  Factory extends (...args: never[]) => (...args: never[]) => unknown,
>(
  native: Factory,
  project: (error: unknown) => unknown,
  projectResult?: (result: unknown, args: unknown[]) => unknown
): Factory {
  return new Proxy(native, {
    apply(target, receiver, dependencies) {
      const callable = Reflect.apply(target, receiver, dependencies);
      return new Proxy(callable, {
        apply(fn, context, args) {
          try {
            const result: unknown = Reflect.apply(fn, context, args);
            return projectResult ? projectResult(result, args) : result;
          } catch (error) {
            throw project(error);
          }
        },
      });
    },
  });
}

const compatCreateResize: CompatFactoryExports['createResize'] =
  /* #__PURE__ */ withSelectedCallErrors(factories.createResize, (error) => {
    if (!(error instanceof TypeError)) return error;
    if (error.message.endsWith(' is not iterable')) return new TypeError('Array expected');
    // JavaScriptCore includes the source expression in nullish property-read errors.
    if (error.message.endsWith("(evaluating 'sz[0]')")) {
      return new TypeError(error.message.replace("'sz[0]'", "'size[0]'"));
    }
    return error;
  });
const resizeDependencies: {
  matrixDependencies: typeof matrixDependencies;
  createResize: typeof compatCreateResize;
} = { matrixDependencies, createResize: compatCreateResize };
const compatCreateTranspose: CompatFactoryExports['createTranspose'] = factories.createTranspose;
const transposeDependencies: UnaryBundle<'createTranspose'> & {
  matrixDependencies: typeof matrixDependencies;
} = { matrixDependencies, typedDependencies, createTranspose: compatCreateTranspose };
const compatCreateZeros: CompatFactoryExports['createZeros'] =
  /* #__PURE__ */ withSelectedSignatureEdits(factories.createZeros, undefined, (scope) =>
    createCompatFilledShape('zeros', 0, scope)
  );
const zerosDependencies: UnaryBundle<'createZeros'> & {
  BigNumberDependencies: typeof BigNumberDependencies;
  matrixDependencies: typeof matrixDependencies;
} = {
  BigNumberDependencies,
  matrixDependencies,
  typedDependencies,
  createZeros: compatCreateZeros,
};

const compatCreateBin: CompatFactoryExports['createBin'] = factories.createBin;
const binDependencies: UnaryBundle<'createBin'> & {
  formatDependencies: typeof formatDependencies;
} = {
  formatDependencies,
  typedDependencies,
  createBin: compatCreateBin,
};

const compatCreateHex: CompatFactoryExports['createHex'] = factories.createHex;
const hexDependencies: UnaryBundle<'createHex'> & {
  formatDependencies: typeof formatDependencies;
} = {
  formatDependencies,
  typedDependencies,
  createHex: compatCreateHex,
};

const compatCreateOct: CompatFactoryExports['createOct'] = factories.createOct;
const octDependencies: UnaryBundle<'createOct'> & {
  formatDependencies: typeof formatDependencies;
} = {
  formatDependencies,
  typedDependencies,
  createOct: compatCreateOct,
};

const compatCreateCbrt: CompatFactoryExports['createCbrt'] =
  /* #__PURE__ */ withSelectedSignatureEdits(factories.createCbrt);
const cbrtDependencies: UnaryBundle<'createCbrt'> & {
  BigNumberDependencies: typeof BigNumberDependencies;
  ComplexDependencies: typeof ComplexDependencies;
  FractionDependencies: typeof FractionDependencies;
  isNegativeDependencies: typeof isNegativeDependencies;
  matrixDependencies: typeof matrixDependencies;
  unaryMinusDependencies: typeof unaryMinusDependencies;
} = {
  BigNumberDependencies,
  ComplexDependencies,
  FractionDependencies,
  isNegativeDependencies,
  matrixDependencies,
  typedDependencies,
  unaryMinusDependencies,
  createCbrt: compatCreateCbrt,
};

const compatCreateAnd: CompatFactoryExports['createAnd'] = factories.createAnd;
const andDependencies: UnaryBundle<'createAnd'> & {
  matrixDependencies: typeof matrixDependencies;
  notDependencies: typeof notDependencies;
  zerosDependencies: typeof zerosDependencies;
} = {
  matrixDependencies,
  notDependencies,
  typedDependencies,
  zerosDependencies,
  createAnd: compatCreateAnd,
};

const compatCreateCompareNatural: CompatFactoryExports['createCompareNatural'] =
  factories.createCompareNatural;
const compareNaturalDependencies: UnaryBundle<'createCompareNatural'> & {
  compareDependencies: typeof compareDependencies;
} = {
  compareDependencies,
  typedDependencies,
  createCompareNatural: compatCreateCompareNatural,
};

const compatCreateCtranspose: CompatFactoryExports['createCtranspose'] = factories.createCtranspose;
const ctransposeDependencies: UnaryBundle<'createCtranspose'> & {
  conjDependencies: typeof conjDependencies;
  transposeDependencies: typeof transposeDependencies;
} = {
  conjDependencies,
  transposeDependencies,
  typedDependencies,
  createCtranspose: compatCreateCtranspose,
};

const compatCreateEqualText: CompatFactoryExports['createEqualText'] = factories.createEqualText;
const equalTextDependencies: UnaryBundle<'createEqualText'> & {
  compareTextDependencies: typeof compareTextDependencies;
  isZeroDependencies: typeof isZeroDependencies;
} = {
  compareTextDependencies,
  isZeroDependencies,
  typedDependencies,
  createEqualText: compatCreateEqualText,
};

const compatCreateKron: CompatFactoryExports['createKron'] = factories.createKron;
const kronDependencies: UnaryBundle<'createKron'> & {
  matrixDependencies: typeof matrixDependencies;
  multiplyScalarDependencies: typeof multiplyScalarDependencies;
} = {
  matrixDependencies,
  multiplyScalarDependencies,
  typedDependencies,
  createKron: compatCreateKron,
};

const compatCreateLeftShift: CompatFactoryExports['createLeftShift'] =
  /* #__PURE__ */ withSelectedSignatureEdits(factories.createLeftShift);
const leftShiftDependencies: UnaryBundle<'createLeftShift'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  isZeroDependencies: typeof isZeroDependencies;
  matrixDependencies: typeof matrixDependencies;
  zerosDependencies: typeof zerosDependencies;
} = {
  DenseMatrixDependencies,
  isZeroDependencies,
  matrixDependencies,
  typedDependencies,
  zerosDependencies,
  createLeftShift: compatCreateLeftShift,
};

const compatCreateNthRoot: CompatFactoryExports['createNthRoot'] = factories.createNthRoot;
const nthRootDependencies: UnaryBundle<'createNthRoot'> & {
  BigNumberDependencies: typeof BigNumberDependencies;
  matrixDependencies: typeof matrixDependencies;
} = {
  BigNumberDependencies,
  matrixDependencies,
  typedDependencies,
  createNthRoot: compatCreateNthRoot,
};

const compatCreateNullish: CompatFactoryExports['createNullish'] = factories.createNullish;
const nullishDependencies: UnaryBundle<'createNullish'> & {
  deepEqualDependencies: typeof deepEqualDependencies;
  flattenDependencies: typeof flattenDependencies;
  matrixDependencies: typeof matrixDependencies;
  sizeDependencies: typeof sizeDependencies;
} = {
  deepEqualDependencies,
  flattenDependencies,
  matrixDependencies,
  sizeDependencies,
  typedDependencies,
  createNullish: compatCreateNullish,
};

const partitionSelectDependencies: UnaryBundle<'createPartitionSelect'> & {
  compareDependencies: typeof compareDependencies;
  isNaNDependencies: typeof isNaNDependencies;
  isNumericDependencies: typeof isNumericDependencies;
} = {
  compareDependencies,
  isNaNDependencies,
  isNumericDependencies,
  typedDependencies,
  createPartitionSelect: createCompatPartitionSelect,
};

const compatCreateRandomInt: CompatFactoryExports['createRandomInt'] = factories.createRandomInt;
const randomIntDependencies: UnaryBundle<'createRandomInt'> & {
  log2Dependencies: typeof log2Dependencies;
} = {
  log2Dependencies,
  typedDependencies,
  createRandomInt: compatCreateRandomInt,
};

const compatCreateRightArithShift: CompatFactoryExports['createRightArithShift'] =
  /* #__PURE__ */ withSelectedSignatureEdits(factories.createRightArithShift);
const rightArithShiftDependencies: UnaryBundle<'createRightArithShift'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  isZeroDependencies: typeof isZeroDependencies;
  matrixDependencies: typeof matrixDependencies;
  zerosDependencies: typeof zerosDependencies;
} = {
  DenseMatrixDependencies,
  isZeroDependencies,
  matrixDependencies,
  typedDependencies,
  zerosDependencies,
  createRightArithShift: compatCreateRightArithShift,
};

function createDirectLogicalShift(
  native: (scope: Record<string, unknown>) => unknown,
  scope: Record<string, unknown>,
  registry: (...args: unknown[]) => unknown
) {
  const numberType = Reflect.get(registry, '_findType')?.('number');
  const acceptsDecimals = numberType?.conversionsTo?.some(
    (conversion: { from: string }) => conversion.from === 'BigNumber'
  );
  if (!acceptsDecimals) return native({ ...scope, typed: registry });

  type ShiftRow = DispatchSignature & {
    test(args: unknown[]): boolean;
    implementation: (...args: unknown[]) => unknown;
  };
  const tests = compatRegistryTests(registry as typeof registry & TypedRegistryLike);
  let diagnosticRows: ShiftRow[] | undefined;
  const guard = (fn: (...args: unknown[]) => unknown) =>
    new Proxy(fn, {
      apply(target, receiver, args) {
        if (
          args.length === 2 &&
          args.some((arg) => arg?.isBigNumber === true) &&
          args.every((arg) => !Array.isArray(arg) && !arg?.isMatrix)
        ) {
          // The native dispatcher also converts BigNumber and Fraction to number.
          // Keep every caller-defined row when diagnosing this scalar decimal call.
          diagnosticRows ??= (
            Reflect.get(fn, '_typedFunctionData').signatures as ShiftRow[]
          ).filter((row) =>
            row.params.every((param) =>
              param.types.every(
                ({ conversion }) =>
                  conversion?.to !== 'number' ||
                  (conversion.from !== 'BigNumber' && conversion.from !== 'Fraction')
              )
            )
          );
          const match = diagnosticRows.find((row) => row.test(args));
          if (match) return Reflect.apply(match.implementation, receiver, args);
          const callerError = Reflect.get(registry, 'createError')(
            'rightLogShift',
            args,
            diagnosticRows
          );
          throw createCompatTypedError(
            'rightLogShift',
            args,
            diagnosticRows,
            tests,
            callerError.data
          );
        }
        return Reflect.apply(target, receiver, args);
      },
    });
  const typed = new Proxy(registry, {
    get(target, key, receiver) {
      const method = Reflect.get(target, key, receiver);
      if (key !== 'referToSelf') return method;
      return (build: (self: typeof target) => unknown) =>
        method((self: typeof target) => build(guard(self)));
    },
  });
  return guard(native({ ...scope, typed }) as typeof registry);
}

const compatCreateRightLogShift: CompatFactoryExports['createRightLogShift'] =
  /* #__PURE__ */ withSelectedSignatureEdits(factories.createRightLogShift);
const rightLogShiftDependencies: UnaryBundle<'createRightLogShift'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  isZeroDependencies: typeof isZeroDependencies;
  matrixDependencies: typeof matrixDependencies;
  zerosDependencies: typeof zerosDependencies;
} = {
  DenseMatrixDependencies,
  isZeroDependencies,
  matrixDependencies,
  typedDependencies,
  zerosDependencies,
  createRightLogShift: compatCreateRightLogShift,
};

const compatCreateRound: CompatFactoryExports['createRound'] = factories.createRound;
const roundDependencies: UnaryBundle<'createRound'> & {
  BigNumberDependencies: typeof BigNumberDependencies;
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  isZeroDependencies: typeof isZeroDependencies;
  matrixDependencies: typeof matrixDependencies;
  zerosDependencies: typeof zerosDependencies;
} = {
  BigNumberDependencies,
  DenseMatrixDependencies,
  isZeroDependencies,
  matrixDependencies,
  typedDependencies,
  zerosDependencies,
  createRound: compatCreateRound,
};

const compatCreateSubset: CompatFactoryExports['createSubset'] =
  /* #__PURE__ */ withSelectedSignatureEdits(factories.createSubset);
const subsetDependencies: UnaryBundle<'createSubset'> & {
  addDependencies: typeof addDependencies;
  matrixDependencies: typeof matrixDependencies;
  zerosDependencies: typeof zerosDependencies;
} = {
  addDependencies,
  matrixDependencies,
  typedDependencies,
  zerosDependencies,
  createSubset: compatCreateSubset,
};

const compatCreateTrace: CompatFactoryExports['createTrace'] = factories.createTrace;
const traceDependencies: UnaryBundle<'createTrace'> & {
  addDependencies: typeof addDependencies;
  matrixDependencies: typeof matrixDependencies;
} = {
  addDependencies,
  matrixDependencies,
  typedDependencies,
  createTrace: compatCreateTrace,
};

const compatCreateMapSlices: CompatFactoryExports['createMapSlices'] = factories.createMapSlices;
const mapSlicesDependencies: UnaryBundle<'createMapSlices'> & {
  isIntegerDependencies: typeof isIntegerDependencies;
} = { isIntegerDependencies, typedDependencies, createMapSlices: compatCreateMapSlices };

const compatCreateMode: CompatFactoryExports['createMode'] = factories.createMode;
const modeDependencies: UnaryBundle<'createMode'> & {
  isNaNDependencies: typeof isNaNDependencies;
  isNumericDependencies: typeof isNumericDependencies;
} = { isNaNDependencies, isNumericDependencies, typedDependencies, createMode: compatCreateMode };

const compatCreateCeil: CompatFactoryExports['createCeil'] = factories.createCeil;
const ceilDependencies: UnaryBundle<'createCeil'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  isZeroDependencies: typeof isZeroDependencies;
  matrixDependencies: typeof matrixDependencies;
  roundDependencies: typeof roundDependencies;
  zerosDependencies: typeof zerosDependencies;
} = {
  DenseMatrixDependencies,
  isZeroDependencies,
  matrixDependencies,
  roundDependencies,
  typedDependencies,
  zerosDependencies,
  createCeil: compatCreateCeil,
};

const compatCreateFloor: CompatFactoryExports['createFloor'] = factories.createFloor;
const floorDependencies: UnaryBundle<'createFloor'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  isZeroDependencies: typeof isZeroDependencies;
  matrixDependencies: typeof matrixDependencies;
  roundDependencies: typeof roundDependencies;
  zerosDependencies: typeof zerosDependencies;
} = {
  DenseMatrixDependencies,
  isZeroDependencies,
  matrixDependencies,
  roundDependencies,
  typedDependencies,
  zerosDependencies,
  createFloor: compatCreateFloor,
};

const compatCreateGcd = /* #__PURE__ */ factory(
  factories.createGcd.fn,
  factories.createGcd.dependencies,
  (scope: Record<string, unknown>) => factories.createGcd(withCompatMod(scope, true))
) as CompatFactoryExports['createGcd'];
const gcdDependencies: UnaryBundle<'createGcd'> & {
  BigNumberDependencies: typeof BigNumberDependencies;
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  concatDependencies: typeof concatDependencies;
  isZeroDependencies: typeof isZeroDependencies;
  matrixDependencies: typeof matrixDependencies;
  roundDependencies: typeof roundDependencies;
  zerosDependencies: typeof zerosDependencies;
} = {
  BigNumberDependencies,
  DenseMatrixDependencies,
  concatDependencies,
  isZeroDependencies,
  matrixDependencies,
  roundDependencies,
  typedDependencies,
  zerosDependencies,
  createGcd: compatCreateGcd,
};

/** Replace the nested native mod signature while retaining the factory's dispatch and algorithms. */
function withCompatMod(
  scope: Record<string, unknown>,
  requireProgress: boolean
): Record<string, unknown> {
  const floor = factories.createFloor(scope) as {
    (value: number): number;
    (value: NativeBigNumber): NativeBigNumber;
  };
  const numberMod = (dividend: number, divisor: number): number => {
    if (divisor === 0) return dividend;
    // The shim preserves the rounded quotient-and-product result of the public MathJS API.
    const quotient = floor(dividend / divisor);
    const remainder = dividend - divisor * quotient;
    // The GCD iteration needs a finite remainder no larger than the previous divisor.
    if (
      requireProgress &&
      (!Number.isFinite(remainder) || Math.abs(remainder) > Math.abs(divisor))
    ) {
      return Math.abs(dividend % divisor);
    }
    return remainder;
  };
  const typed = new Proxy(scope.typed as (...args: unknown[]) => unknown, {
    apply(target, receiver, args) {
      if (args[0] === 'mod') {
        const signatures = args[1] as Record<string, (...operands: never[]) => unknown>;
        const numberBigint = signatures['number, bigint'];
        const bigintNumber = signatures['bigint, number'];
        args[1] = {
          ...signatures,
          'number, number': numberMod,
          'BigNumber, BigNumber': requireProgress
            ? signatures['BigNumber, BigNumber']
            : (dividend: NativeBigNumber, divisor: NativeBigNumber) => {
                if (divisor.isZero()) return dividend;
                const quotient = floor(dividend.divide(divisor));
                return dividend.subtract(divisor.multiply(quotient));
              },
          'number, bigint': (x: number, y: bigint) =>
            Number.isInteger(x)
              ? Reflect.apply(numberBigint, undefined, [x, y])
              : numberMod(x, Number(y)),
          'bigint, number': (x: bigint, y: number) =>
            Number.isInteger(y)
              ? Reflect.apply(bigintNumber, undefined, [x, y])
              : numberMod(Number(x), y),
        };
      }
      return Reflect.apply(target, receiver, args);
    },
  });
  return { ...scope, typed };
}

const compatCreateMod = /* #__PURE__ */ factory(
  factories.createMod.fn,
  factories.createMod.dependencies,
  (scope: Record<string, unknown>) => factories.createMod(withCompatMod(scope, false))
) as CompatFactoryExports['createMod'];
const modDependencies: UnaryBundle<'createMod'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  isZeroDependencies: typeof isZeroDependencies;
  matrixDependencies: typeof matrixDependencies;
  roundDependencies: typeof roundDependencies;
  zerosDependencies: typeof zerosDependencies;
} = {
  DenseMatrixDependencies,
  isZeroDependencies,
  matrixDependencies,
  roundDependencies,
  typedDependencies,
  zerosDependencies,
  createMod: compatCreateMod,
};

const compatCreateMatrixFromFunction: CompatFactoryExports['createMatrixFromFunction'] =
  factories.createMatrixFromFunction;
const matrixFromFunctionDependencies: UnaryBundle<'createMatrixFromFunction'> & {
  isZeroDependencies: typeof isZeroDependencies;
  matrixDependencies: typeof matrixDependencies;
} = {
  isZeroDependencies,
  matrixDependencies,
  typedDependencies,
  createMatrixFromFunction: compatCreateMatrixFromFunction,
};

const compatCreateSetSize: CompatFactoryExports['createSetSize'] = factories.createSetSize;
const setSizeDependencies: UnaryBundle<'createSetSize'> & {
  compareNaturalDependencies: typeof compareNaturalDependencies;
} = {
  compareNaturalDependencies,
  typedDependencies,
  createSetSize: compatCreateSetSize,
};

const compatCreateSort: CompatFactoryExports['createSort'] = factories.createSort;
const sortDependencies: UnaryBundle<'createSort'> & {
  compareDependencies: typeof compareDependencies;
  compareNaturalDependencies: typeof compareNaturalDependencies;
  matrixDependencies: typeof matrixDependencies;
} = {
  compareDependencies,
  compareNaturalDependencies,
  matrixDependencies,
  typedDependencies,
  createSort: compatCreateSort,
};

const compatCreateChainClass: CompatFactoryExports['createChainClass'] = factories.createChainClass;
const ChainDependencies: UnaryBundle<'createChainClass'> = {
  typedDependencies,
  createChainClass: compatCreateChainClass,
};
const compatCreateChain: CompatFactoryExports['createChain'] = factories.createChain;
const chainDependencies: UnaryBundle<'createChain'> & {
  ChainDependencies: typeof ChainDependencies;
} = {
  ChainDependencies,
  typedDependencies,
  createChain: compatCreateChain,
};
const compatCreateResultSet = /* #__PURE__ */ factory(
  factories.createResultSet.fn,
  factories.createResultSet.dependencies,
  createCompatResultSet,
  factories.createResultSet.meta
) as CompatFactoryExports['createResultSet'];
const ResultSetDependencies: Pick<CompatFactoryExports, 'createResultSet'> = {
  createResultSet: compatCreateResultSet,
};

const compatCreateComplex: CompatFactoryExports['createComplex'] = factories.createComplex;
const complexDependencies: UnaryBundle<'createComplex'> & {
  ComplexDependencies: typeof ComplexDependencies;
} = {
  ComplexDependencies,
  typedDependencies,
  createComplex: compatCreateComplex,
};

const compatCreateDiff: CompatFactoryExports['createDiff'] = factories.createDiff;
const diffDependencies: UnaryBundle<'createDiff'> & {
  matrixDependencies: typeof matrixDependencies;
  numberDependencies: typeof numberDependencies;
  subtractDependencies: typeof subtractDependencies;
} = {
  matrixDependencies,
  numberDependencies,
  subtractDependencies,
  typedDependencies,
  createDiff: compatCreateDiff,
};

const compatCreateDivideScalar: CompatFactoryExports['createDivideScalar'] =
  factories.createDivideScalar;
const divideScalarDependencies: UnaryBundle<'createDivideScalar'> & {
  numericDependencies: typeof numericDependencies;
} = {
  numericDependencies,
  typedDependencies,
  createDivideScalar: compatCreateDivideScalar,
};

const compatCreateFix: CompatFactoryExports['createFix'] = factories.createFix;
const fixDependencies: UnaryBundle<'createFix'> & {
  ComplexDependencies: typeof ComplexDependencies;
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  ceilDependencies: typeof ceilDependencies;
  floorDependencies: typeof floorDependencies;
  isZeroDependencies: typeof isZeroDependencies;
  matrixDependencies: typeof matrixDependencies;
  zerosDependencies: typeof zerosDependencies;
} = {
  ComplexDependencies,
  DenseMatrixDependencies,
  ceilDependencies,
  floorDependencies,
  isZeroDependencies,
  matrixDependencies,
  typedDependencies,
  zerosDependencies,
  createFix: compatCreateFix,
};

const compatCreateLarger: CompatFactoryExports['createLarger'] = factories.createLarger;
const largerDependencies: UnaryBundle<'createLarger'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  SparseMatrixDependencies: typeof SparseMatrixDependencies;
  bignumberDependencies: typeof bignumberDependencies;
  matrixDependencies: typeof matrixDependencies;
} = {
  DenseMatrixDependencies,
  SparseMatrixDependencies,
  bignumberDependencies,
  matrixDependencies,
  typedDependencies,
  createLarger: compatCreateLarger,
};

const compatCreateSign: CompatFactoryExports['createSign'] = factories.createSign;
const signDependencies: UnaryBundle<'createSign'> & {
  BigNumberDependencies: typeof BigNumberDependencies;
  FractionDependencies: typeof FractionDependencies;
  complexDependencies: typeof complexDependencies;
} = {
  BigNumberDependencies,
  FractionDependencies,
  complexDependencies,
  typedDependencies,
  createSign: compatCreateSign,
};

const compatCreateSmaller: CompatFactoryExports['createSmaller'] = factories.createSmaller;
const smallerDependencies: UnaryBundle<'createSmaller'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  SparseMatrixDependencies: typeof SparseMatrixDependencies;
  bignumberDependencies: typeof bignumberDependencies;
  matrixDependencies: typeof matrixDependencies;
} = {
  DenseMatrixDependencies,
  SparseMatrixDependencies,
  bignumberDependencies,
  matrixDependencies,
  typedDependencies,
  createSmaller: compatCreateSmaller,
};

const compatCreateUnaryPlus: CompatFactoryExports['createUnaryPlus'] = factories.createUnaryPlus;
const unaryPlusDependencies: UnaryBundle<'createUnaryPlus'> & {
  numericDependencies: typeof numericDependencies;
} = {
  numericDependencies,
  typedDependencies,
  createUnaryPlus: compatCreateUnaryPlus,
};

const compatCreateDotDivide: CompatFactoryExports['createDotDivide'] = factories.createDotDivide;
const dotDivideDependencies: UnaryBundle<'createDotDivide'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  SparseMatrixDependencies: typeof SparseMatrixDependencies;
  divideScalarDependencies: typeof divideScalarDependencies;
  matrixDependencies: typeof matrixDependencies;
} = {
  DenseMatrixDependencies,
  SparseMatrixDependencies,
  divideScalarDependencies,
  matrixDependencies,
  typedDependencies,
  createDotDivide: compatCreateDotDivide,
};

const compatCreateHypot: CompatFactoryExports['createHypot'] = factories.createHypot;
const hypotDependencies: UnaryBundle<'createHypot'> & {
  absDependencies: typeof absDependencies;
  addScalarDependencies: typeof addScalarDependencies;
  divideScalarDependencies: typeof divideScalarDependencies;
  isPositiveDependencies: typeof isPositiveDependencies;
  multiplyScalarDependencies: typeof multiplyScalarDependencies;
  smallerDependencies: typeof smallerDependencies;
  sqrtDependencies: typeof sqrtDependencies;
} = {
  absDependencies,
  addScalarDependencies,
  divideScalarDependencies,
  isPositiveDependencies,
  multiplyScalarDependencies,
  smallerDependencies,
  sqrtDependencies,
  typedDependencies,
  createHypot: compatCreateHypot,
};

const compatCreateLog: CompatFactoryExports['createLog'] = factories.createLog;
const logDependencies: UnaryBundle<'createLog'> & {
  ComplexDependencies: typeof ComplexDependencies;
  divideScalarDependencies: typeof divideScalarDependencies;
  typeOfDependencies: typeof typeOfDependencies;
} = {
  ComplexDependencies,
  divideScalarDependencies,
  typeOfDependencies,
  typedDependencies,
  createLog: compatCreateLog,
};

const compatCreateNthRoots: CompatFactoryExports['createNthRoots'] = factories.createNthRoots;
const nthRootsDependencies: UnaryBundle<'createNthRoots'> & {
  ComplexDependencies: typeof ComplexDependencies;
  divideScalarDependencies: typeof divideScalarDependencies;
} = {
  ComplexDependencies,
  divideScalarDependencies,
  typedDependencies,
  createNthRoots: compatCreateNthRoots,
};

const compatCreateDistance: CompatFactoryExports['createDistance'] = factories.createDistance;
const distanceDependencies: UnaryBundle<'createDistance'> & {
  absDependencies: typeof absDependencies;
  addScalarDependencies: typeof addScalarDependencies;
  deepEqualDependencies: typeof deepEqualDependencies;
  divideScalarDependencies: typeof divideScalarDependencies;
  multiplyScalarDependencies: typeof multiplyScalarDependencies;
  sqrtDependencies: typeof sqrtDependencies;
  subtractScalarDependencies: typeof subtractScalarDependencies;
} = {
  absDependencies,
  addScalarDependencies,
  deepEqualDependencies,
  divideScalarDependencies,
  multiplyScalarDependencies,
  sqrtDependencies,
  subtractScalarDependencies,
  typedDependencies,
  createDistance: compatCreateDistance,
};

const compatCreateLsolve: CompatFactoryExports['createLsolve'] = factories.createLsolve;
const lsolveDependencies: UnaryBundle<'createLsolve'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  divideScalarDependencies: typeof divideScalarDependencies;
  isZeroDependencies: typeof isZeroDependencies;
  matrixDependencies: typeof matrixDependencies;
  multiplyScalarDependencies: typeof multiplyScalarDependencies;
  subtractScalarDependencies: typeof subtractScalarDependencies;
} = {
  DenseMatrixDependencies,
  divideScalarDependencies,
  isZeroDependencies,
  matrixDependencies,
  multiplyScalarDependencies,
  subtractScalarDependencies,
  typedDependencies,
  createLsolve: compatCreateLsolve,
};

const compatCreateUsolve: CompatFactoryExports['createUsolve'] = /* #__PURE__ */ projectFactory(
  scopedUsolve
) as CompatFactoryExports['createUsolve'];
const usolveDependencies: UnaryBundle<'createUsolve'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  divideScalarDependencies: typeof divideScalarDependencies;
  isZeroDependencies: typeof isZeroDependencies;
  matrixDependencies: typeof matrixDependencies;
  multiplyScalarDependencies: typeof multiplyScalarDependencies;
  subtractScalarDependencies: typeof subtractScalarDependencies;
} = {
  DenseMatrixDependencies,
  divideScalarDependencies,
  isZeroDependencies,
  matrixDependencies,
  multiplyScalarDependencies,
  subtractScalarDependencies,
  typedDependencies,
  createUsolve: compatCreateUsolve,
};

const compatCreateLsolveAll: CompatFactoryExports['createLsolveAll'] = factories.createLsolveAll;
const lsolveAllDependencies: UnaryBundle<'createLsolveAll'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  divideScalarDependencies: typeof divideScalarDependencies;
  isZeroDependencies: typeof isZeroDependencies;
  matrixDependencies: typeof matrixDependencies;
  multiplyScalarDependencies: typeof multiplyScalarDependencies;
  subtractScalarDependencies: typeof subtractScalarDependencies;
} = {
  DenseMatrixDependencies,
  divideScalarDependencies,
  isZeroDependencies,
  matrixDependencies,
  multiplyScalarDependencies,
  subtractScalarDependencies,
  typedDependencies,
  createLsolveAll: compatCreateLsolveAll,
};

const compatCreateUsolveAll: CompatFactoryExports['createUsolveAll'] = factories.createUsolveAll;
const usolveAllDependencies: UnaryBundle<'createUsolveAll'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  divideScalarDependencies: typeof divideScalarDependencies;
  isZeroDependencies: typeof isZeroDependencies;
  matrixDependencies: typeof matrixDependencies;
  multiplyScalarDependencies: typeof multiplyScalarDependencies;
  subtractScalarDependencies: typeof subtractScalarDependencies;
} = {
  DenseMatrixDependencies,
  divideScalarDependencies,
  isZeroDependencies,
  matrixDependencies,
  multiplyScalarDependencies,
  subtractScalarDependencies,
  typedDependencies,
  createUsolveAll: compatCreateUsolveAll,
};

const compatCreateLog1p: CompatFactoryExports['createLog1p'] = factories.createLog1p;
const log1pDependencies: UnaryBundle<'createLog1p'> & {
  ComplexDependencies: typeof ComplexDependencies;
  divideScalarDependencies: typeof divideScalarDependencies;
  logDependencies: typeof logDependencies;
} = {
  ComplexDependencies,
  divideScalarDependencies,
  logDependencies,
  typedDependencies,
  createLog1p: compatCreateLog1p,
};

const compatCreateRange: CompatFactoryExports['createRange'] = factories.createRange;
const rangeDependencies: UnaryBundle<'createRange'> & {
  bignumberDependencies: typeof bignumberDependencies;
  matrixDependencies: typeof matrixDependencies;
  addDependencies: typeof addDependencies;
  equalDependencies: typeof equalDependencies;
  isPositiveDependencies: typeof isPositiveDependencies;
  isZeroDependencies: typeof isZeroDependencies;
  largerDependencies: typeof largerDependencies;
  largerEqDependencies: typeof largerEqDependencies;
  smallerDependencies: typeof smallerDependencies;
  smallerEqDependencies: typeof smallerEqDependencies;
} = {
  bignumberDependencies,
  matrixDependencies,
  addDependencies,
  equalDependencies,
  isPositiveDependencies,
  isZeroDependencies,
  largerDependencies,
  largerEqDependencies,
  smallerDependencies,
  smallerEqDependencies,
  typedDependencies,
  createRange: compatCreateRange,
};

const compatCreateBernoulli: CompatFactoryExports['createBernoulli'] = factories.createBernoulli;
const bernoulliDependencies: UnaryBundle<'createBernoulli'> & {
  BigNumberDependencies: typeof BigNumberDependencies;
  FractionDependencies: typeof FractionDependencies;
  isIntegerDependencies: typeof isIntegerDependencies;
  numberDependencies: typeof numberDependencies;
} = {
  BigNumberDependencies,
  FractionDependencies,
  isIntegerDependencies,
  numberDependencies,
  typedDependencies,
  createBernoulli: compatCreateBernoulli,
};

const compatCreateNode: CompatFactoryExports['createNode'] =
  /* #__PURE__ */ strictExpressionFactory(factories.createNode, ['mathWithTransform']);
const NodeDependencies: Pick<CompatFactoryExports, 'createNode'> = {
  createNode: compatCreateNode,
};

const compatCreateConstantNode: CompatFactoryExports['createConstantNode'] =
  /* #__PURE__ */ strictExpressionFactory(factories.createConstantNode, ['Node', 'isBounded']);
const ConstantNodeDependencies: Pick<CompatFactoryExports, 'createConstantNode'> & {
  NodeDependencies: typeof NodeDependencies;
  isBoundedDependencies: typeof isBoundedDependencies;
} = {
  NodeDependencies,
  isBoundedDependencies,
  createConstantNode: compatCreateConstantNode,
};

const compatCreateParenthesisNode: CompatFactoryExports['createParenthesisNode'] =
  /* #__PURE__ */ strictExpressionFactory(factories.createParenthesisNode, ['Node']);
const ParenthesisNodeDependencies: Pick<CompatFactoryExports, 'createParenthesisNode'> & {
  NodeDependencies: typeof NodeDependencies;
} = {
  NodeDependencies,
  createParenthesisNode: compatCreateParenthesisNode,
};

const compatCreateArrayNode: CompatFactoryExports['createArrayNode'] =
  /* #__PURE__ */ strictExpressionFactory(factories.createArrayNode, ['Node']);
const ArrayNodeDependencies: Pick<CompatFactoryExports, 'createArrayNode'> & {
  NodeDependencies: typeof NodeDependencies;
} = {
  NodeDependencies,
  createArrayNode: compatCreateArrayNode,
};

const compatCreateBlockNode: CompatFactoryExports['createBlockNode'] =
  /* #__PURE__ */ strictExpressionFactory(factories.createBlockNode, ['ResultSet', 'Node']);
const BlockNodeDependencies: Pick<CompatFactoryExports, 'createBlockNode'> & {
  NodeDependencies: typeof NodeDependencies;
  ResultSetDependencies: typeof ResultSetDependencies;
} = {
  NodeDependencies,
  ResultSetDependencies,
  createBlockNode: compatCreateBlockNode,
};

const compatCreateOperatorNode: CompatFactoryExports['createOperatorNode'] =
  /* #__PURE__ */ strictExpressionFactory(factories.createOperatorNode, ['Node']);
const OperatorNodeDependencies: Pick<CompatFactoryExports, 'createOperatorNode'> & {
  NodeDependencies: typeof NodeDependencies;
} = {
  NodeDependencies,
  createOperatorNode: compatCreateOperatorNode,
};

const compatCreateRangeNode: CompatFactoryExports['createRangeNode'] =
  /* #__PURE__ */ strictExpressionFactory(factories.createRangeNode, ['Node']);
const RangeNodeDependencies: Pick<CompatFactoryExports, 'createRangeNode'> & {
  NodeDependencies: typeof NodeDependencies;
} = {
  NodeDependencies,
  createRangeNode: compatCreateRangeNode,
};

const compatCreateAccessorNode: CompatFactoryExports['createAccessorNode'] =
  /* #__PURE__ */ strictExpressionFactory(factories.createAccessorNode, ['subset', 'Node']);
const AccessorNodeDependencies: Pick<CompatFactoryExports, 'createAccessorNode'> & {
  NodeDependencies: typeof NodeDependencies;
  subsetDependencies: typeof subsetDependencies;
} = {
  NodeDependencies,
  subsetDependencies,
  createAccessorNode: compatCreateAccessorNode,
};

const compatCreateConditionalNode: CompatFactoryExports['createConditionalNode'] =
  /* #__PURE__ */ strictExpressionFactory(factories.createConditionalNode, ['Node']);
const ConditionalNodeDependencies: Pick<CompatFactoryExports, 'createConditionalNode'> & {
  NodeDependencies: typeof NodeDependencies;
} = {
  NodeDependencies,
  createConditionalNode: compatCreateConditionalNode,
};

const compatCreateFunctionAssignmentNode: CompatFactoryExports['createFunctionAssignmentNode'] =
  /* #__PURE__ */ strictExpressionFactory(factories.createFunctionAssignmentNode, [
    'typed',
    'Node',
  ]);
const FunctionAssignmentNodeDependencies: Pick<
  CompatFactoryExports,
  'createFunctionAssignmentNode'
> & {
  NodeDependencies: typeof NodeDependencies;
  typedDependencies: typeof typedDependencies;
} = {
  NodeDependencies,
  typedDependencies,
  createFunctionAssignmentNode: compatCreateFunctionAssignmentNode,
};

const compatCreateObjectNode: CompatFactoryExports['createObjectNode'] =
  /* #__PURE__ */ strictExpressionFactory(factories.createObjectNode, ['Node']);
const ObjectNodeDependencies: Pick<CompatFactoryExports, 'createObjectNode'> & {
  NodeDependencies: typeof NodeDependencies;
} = {
  NodeDependencies,
  createObjectNode: compatCreateObjectNode,
};

const compatCreateIndexNode: CompatFactoryExports['createIndexNode'] =
  /* #__PURE__ */ strictExpressionFactory(factories.createIndexNode, ['Node', 'size']);
const IndexNodeDependencies: Pick<CompatFactoryExports, 'createIndexNode'> & {
  NodeDependencies: typeof NodeDependencies;
  sizeDependencies: typeof sizeDependencies;
} = {
  NodeDependencies,
  sizeDependencies,
  createIndexNode: compatCreateIndexNode,
};

const compatCreateRelationalNode: CompatFactoryExports['createRelationalNode'] =
  /* #__PURE__ */ strictExpressionFactory(factories.createRelationalNode, ['Node']);
const RelationalNodeDependencies: Pick<CompatFactoryExports, 'createRelationalNode'> & {
  NodeDependencies: typeof NodeDependencies;
} = {
  NodeDependencies,
  createRelationalNode: compatCreateRelationalNode,
};

/** Keep each freshly generated class and its injected dependencies, including its clone and static factories. */
function withCompatClassJson<C extends { prototype: { toJSON(): JsonTypeTag } }>(
  native: ConstructorFactory<C>,
  decorate?: (prototype: object, scope: Record<string, unknown>) => void,
  prepareScope?: (scope: Record<string, unknown>) => Record<string, unknown>
): ConstructorFactory<C> {
  return factory(
    native.fn,
    native.dependencies,
    (scope: Record<string, unknown>) => {
      const deps = prepareScope ? prepareScope(scope) : scope;
      const Constructor = native(deps);
      const nativeToJSON = Constructor.prototype.toJSON;
      Constructor.prototype.toJSON = function toJSON() {
        return compatJsonTag(nativeToJSON.call(this));
      };
      decorate?.(Constructor.prototype, deps);
      return Constructor;
    },
    native.meta
  );
}

const compatCreateImmutableDenseMatrixClass: CompatFactoryExports['createImmutableDenseMatrixClass'] =
  withCompatClassJson(
    factories.createImmutableDenseMatrixClass,
    (prototype, scope) => ownSelectedImmutableDenseResults(prototype, scope.DenseMatrix),
    (scope) => {
      const parent = namedDenseFactoryParents.get(scope.DenseMatrix as object);
      return parent ? { ...scope, DenseMatrix: parent() } : scope;
    }
  );
const ImmutableDenseMatrixDependencies: Pick<
  CompatFactoryExports,
  'createImmutableDenseMatrixClass'
> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  smallerDependencies: typeof smallerDependencies;
} = {
  DenseMatrixDependencies,
  smallerDependencies,
  createImmutableDenseMatrixClass: compatCreateImmutableDenseMatrixClass,
};

const compatCreateIndexClass: CompatFactoryExports['createIndexClass'] = withCompatClassJson(
  factories.createIndexClass
);
const IndexDependencies: Pick<CompatFactoryExports, 'createIndexClass'> & {
  ImmutableDenseMatrixDependencies: typeof ImmutableDenseMatrixDependencies;
  getMatrixDataTypeDependencies: typeof getMatrixDataTypeDependencies;
} = {
  ImmutableDenseMatrixDependencies,
  getMatrixDataTypeDependencies,
  createIndexClass: compatCreateIndexClass,
};

const compatCreateIndex: CompatFactoryExports['createIndex'] = factories.createIndex;
const indexDependencies: Pick<CompatFactoryExports, 'createIndex'> & {
  IndexDependencies: typeof IndexDependencies;
  typedDependencies: typeof typedDependencies;
} = {
  IndexDependencies,
  typedDependencies,
  createIndex: compatCreateIndex,
};

const compatCreateSetDifference: CompatFactoryExports['createSetDifference'] =
  factories.createSetDifference;
const setDifferenceDependencies: Pick<CompatFactoryExports, 'createSetDifference'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  IndexDependencies: typeof IndexDependencies;
  compareNaturalDependencies: typeof compareNaturalDependencies;
  sizeDependencies: typeof sizeDependencies;
  subsetDependencies: typeof subsetDependencies;
  typedDependencies: typeof typedDependencies;
} = {
  DenseMatrixDependencies,
  IndexDependencies,
  compareNaturalDependencies,
  sizeDependencies,
  subsetDependencies,
  typedDependencies,
  createSetDifference: compatCreateSetDifference,
};

const compatCreateSetIntersect: CompatFactoryExports['createSetIntersect'] =
  factories.createSetIntersect;
const setIntersectDependencies: Pick<CompatFactoryExports, 'createSetIntersect'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  IndexDependencies: typeof IndexDependencies;
  compareNaturalDependencies: typeof compareNaturalDependencies;
  sizeDependencies: typeof sizeDependencies;
  subsetDependencies: typeof subsetDependencies;
  typedDependencies: typeof typedDependencies;
} = {
  DenseMatrixDependencies,
  IndexDependencies,
  compareNaturalDependencies,
  sizeDependencies,
  subsetDependencies,
  typedDependencies,
  createSetIntersect: compatCreateSetIntersect,
};

const compatCreateSetDistinct: CompatFactoryExports['createSetDistinct'] =
  factories.createSetDistinct;
const setDistinctDependencies: Pick<CompatFactoryExports, 'createSetDistinct'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  IndexDependencies: typeof IndexDependencies;
  compareNaturalDependencies: typeof compareNaturalDependencies;
  sizeDependencies: typeof sizeDependencies;
  subsetDependencies: typeof subsetDependencies;
  typedDependencies: typeof typedDependencies;
} = {
  DenseMatrixDependencies,
  IndexDependencies,
  compareNaturalDependencies,
  sizeDependencies,
  subsetDependencies,
  typedDependencies,
  createSetDistinct: compatCreateSetDistinct,
};

const compatCreateSetCartesian: CompatFactoryExports['createSetCartesian'] =
  factories.createSetCartesian;
const setCartesianDependencies: Pick<CompatFactoryExports, 'createSetCartesian'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  IndexDependencies: typeof IndexDependencies;
  compareNaturalDependencies: typeof compareNaturalDependencies;
  sizeDependencies: typeof sizeDependencies;
  subsetDependencies: typeof subsetDependencies;
  typedDependencies: typeof typedDependencies;
} = {
  DenseMatrixDependencies,
  IndexDependencies,
  compareNaturalDependencies,
  sizeDependencies,
  subsetDependencies,
  typedDependencies,
  createSetCartesian: compatCreateSetCartesian,
};

const compatCreateSetIsSubset: CompatFactoryExports['createSetIsSubset'] =
  factories.createSetIsSubset;
const setIsSubsetDependencies: Pick<CompatFactoryExports, 'createSetIsSubset'> & {
  IndexDependencies: typeof IndexDependencies;
  compareNaturalDependencies: typeof compareNaturalDependencies;
  sizeDependencies: typeof sizeDependencies;
  subsetDependencies: typeof subsetDependencies;
  typedDependencies: typeof typedDependencies;
} = {
  IndexDependencies,
  compareNaturalDependencies,
  sizeDependencies,
  subsetDependencies,
  typedDependencies,
  createSetIsSubset: compatCreateSetIsSubset,
};

const compatCreateSetMultiplicity: CompatFactoryExports['createSetMultiplicity'] =
  factories.createSetMultiplicity;
const setMultiplicityDependencies: Pick<CompatFactoryExports, 'createSetMultiplicity'> & {
  IndexDependencies: typeof IndexDependencies;
  compareNaturalDependencies: typeof compareNaturalDependencies;
  sizeDependencies: typeof sizeDependencies;
  subsetDependencies: typeof subsetDependencies;
  typedDependencies: typeof typedDependencies;
} = {
  IndexDependencies,
  compareNaturalDependencies,
  sizeDependencies,
  subsetDependencies,
  typedDependencies,
  createSetMultiplicity: compatCreateSetMultiplicity,
};

const compatCreateSetPowerset: CompatFactoryExports['createSetPowerset'] =
  factories.createSetPowerset;
const setPowersetDependencies: Pick<CompatFactoryExports, 'createSetPowerset'> & {
  IndexDependencies: typeof IndexDependencies;
  compareNaturalDependencies: typeof compareNaturalDependencies;
  sizeDependencies: typeof sizeDependencies;
  subsetDependencies: typeof subsetDependencies;
  typedDependencies: typeof typedDependencies;
} = {
  IndexDependencies,
  compareNaturalDependencies,
  sizeDependencies,
  subsetDependencies,
  typedDependencies,
  createSetPowerset: compatCreateSetPowerset,
};

const compatCreateColumn: CompatFactoryExports['createColumn'] = factories.createColumn;
const columnDependencies: Pick<CompatFactoryExports, 'createColumn'> & {
  IndexDependencies: typeof IndexDependencies;
  matrixDependencies: typeof matrixDependencies;
  rangeDependencies: typeof rangeDependencies;
  typedDependencies: typeof typedDependencies;
} = {
  IndexDependencies,
  matrixDependencies,
  rangeDependencies,
  typedDependencies,
  createColumn: compatCreateColumn,
};

const compatCreateRow: CompatFactoryExports['createRow'] = factories.createRow;
const rowDependencies: Pick<CompatFactoryExports, 'createRow'> & {
  IndexDependencies: typeof IndexDependencies;
  matrixDependencies: typeof matrixDependencies;
  rangeDependencies: typeof rangeDependencies;
  typedDependencies: typeof typedDependencies;
} = {
  IndexDependencies,
  matrixDependencies,
  rangeDependencies,
  typedDependencies,
  createRow: compatCreateRow,
};

const compatCreateFibonacciHeapClass: CompatFactoryExports['createFibonacciHeapClass'] = new Proxy(
  factories.createFibonacciHeapClass,
  {
    apply(target, receiver, args) {
      const Heap = wrapCompatFibonacciHeapClass(Reflect.apply(target, receiver, args));
      selectedSelfScopedConstructors.add(Heap);
      return Heap;
    },
  }
);
const FibonacciHeapDependencies: Pick<CompatFactoryExports, 'createFibonacciHeapClass'> & {
  largerDependencies: typeof largerDependencies;
  smallerDependencies: typeof smallerDependencies;
} = {
  largerDependencies,
  smallerDependencies,
  createFibonacciHeapClass: compatCreateFibonacciHeapClass,
};

const compatCreateSpaClass: CompatFactoryExports['createSpaClass'] = new Proxy(
  factories.createSpaClass,
  {
    apply(target, receiver, args) {
      const Spa = wrapCompatSpa(Reflect.apply(target, receiver, args));
      selectedSelfScopedConstructors.add(Spa);
      return Spa;
    },
  }
);
const SpaDependencies: Pick<CompatFactoryExports, 'createSpaClass'> & {
  FibonacciHeapDependencies: typeof FibonacciHeapDependencies;
  addScalarDependencies: typeof addScalarDependencies;
  isZeroDependencies: typeof isZeroDependencies;
} = {
  FibonacciHeapDependencies,
  addScalarDependencies,
  isZeroDependencies,
  createSpaClass: compatCreateSpaClass,
};

const compatCreateQr: CompatFactoryExports['createQr'] = factories.createQr;
const qrDependencies: UnaryBundle<'createQr'> & {
  addScalarDependencies: typeof addScalarDependencies;
  complexDependencies: typeof complexDependencies;
  conjDependencies: typeof conjDependencies;
  divideScalarDependencies: typeof divideScalarDependencies;
  identityDependencies: typeof identityDependencies;
  isZeroDependencies: typeof isZeroDependencies;
  matrixDependencies: typeof matrixDependencies;
  multiplyScalarDependencies: typeof multiplyScalarDependencies;
  signDependencies: typeof signDependencies;
  sqrtDependencies: typeof sqrtDependencies;
  subtractScalarDependencies: typeof subtractScalarDependencies;
  unaryMinusDependencies: typeof unaryMinusDependencies;
  zerosDependencies: typeof zerosDependencies;
} = {
  addScalarDependencies,
  complexDependencies,
  conjDependencies,
  divideScalarDependencies,
  identityDependencies,
  isZeroDependencies,
  matrixDependencies,
  multiplyScalarDependencies,
  signDependencies,
  sqrtDependencies,
  subtractScalarDependencies,
  typedDependencies,
  unaryMinusDependencies,
  zerosDependencies,
  createQr: compatCreateQr,
};

const compatCreateLup: CompatFactoryExports['createLup'] = factories.createLup;
const lupDependencies: UnaryBundle<'createLup'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  SpaDependencies: typeof SpaDependencies;
  SparseMatrixDependencies: typeof SparseMatrixDependencies;
  absDependencies: typeof absDependencies;
  addScalarDependencies: typeof addScalarDependencies;
  divideScalarDependencies: typeof divideScalarDependencies;
  isZeroDependencies: typeof isZeroDependencies;
  largerDependencies: typeof largerDependencies;
  matrixDependencies: typeof matrixDependencies;
  multiplyScalarDependencies: typeof multiplyScalarDependencies;
  subtractScalarDependencies: typeof subtractScalarDependencies;
  unaryMinusDependencies: typeof unaryMinusDependencies;
} = {
  DenseMatrixDependencies,
  SpaDependencies,
  SparseMatrixDependencies,
  absDependencies,
  addScalarDependencies,
  divideScalarDependencies,
  isZeroDependencies,
  largerDependencies,
  matrixDependencies,
  multiplyScalarDependencies,
  subtractScalarDependencies,
  typedDependencies,
  unaryMinusDependencies,
  createLup: compatCreateLup,
};

function withUndefinedExtremumError<
  Factory extends (...args: never[]) => (...args: never[]) => unknown,
>(native: Factory, name: 'max' | 'min'): Factory {
  const prefix = `Cannot calculate ${name}, unexpected type of argument (type: `;
  return withSelectedCallErrors(native, (error) => {
    if (
      error instanceof TypeError &&
      (error.message === prefix + 'undefined)' ||
        error.message === prefix + 'identifier,undefined)')
    ) {
      return new TypeError(prefix + 'undefined, value: undefined)');
    }
    return error;
  });
}

const compatCreateMax: CompatFactoryExports['createMax'] =
  /* #__PURE__ */ withUndefinedExtremumError(factories.createMax, 'max');
const maxDependencies: Pick<CompatFactoryExports, 'createMax'> & {
  isNaNDependencies: typeof isNaNDependencies;
  largerDependencies: typeof largerDependencies;
  numericDependencies: typeof numericDependencies;
  typedDependencies: typeof typedDependencies;
} = {
  isNaNDependencies,
  largerDependencies,
  numericDependencies,
  typedDependencies,
  createMax: compatCreateMax,
};

const compatCreateMin: CompatFactoryExports['createMin'] =
  /* #__PURE__ */ withUndefinedExtremumError(factories.createMin, 'min');
const minDependencies: Pick<CompatFactoryExports, 'createMin'> & {
  isNaNDependencies: typeof isNaNDependencies;
  numericDependencies: typeof numericDependencies;
  smallerDependencies: typeof smallerDependencies;
  typedDependencies: typeof typedDependencies;
} = {
  isNaNDependencies,
  numericDependencies,
  smallerDependencies,
  typedDependencies,
  createMin: compatCreateMin,
};

const compatCreateCumSum: CompatFactoryExports['createCumSum'] = factories.createCumSum;
const cumsumDependencies: Pick<CompatFactoryExports, 'createCumSum'> & {
  addDependencies: typeof addDependencies;
  typedDependencies: typeof typedDependencies;
  unaryPlusDependencies: typeof unaryPlusDependencies;
} = {
  addDependencies,
  typedDependencies,
  unaryPlusDependencies,
  createCumSum: compatCreateCumSum,
};

const compatCreateSetSymDifference: CompatFactoryExports['createSetSymDifference'] =
  factories.createSetSymDifference;
const setSymDifferenceDependencies: Pick<CompatFactoryExports, 'createSetSymDifference'> & {
  IndexDependencies: typeof IndexDependencies;
  concatDependencies: typeof concatDependencies;
  setDifferenceDependencies: typeof setDifferenceDependencies;
  sizeDependencies: typeof sizeDependencies;
  subsetDependencies: typeof subsetDependencies;
  typedDependencies: typeof typedDependencies;
} = {
  IndexDependencies,
  concatDependencies,
  setDifferenceDependencies,
  sizeDependencies,
  subsetDependencies,
  typedDependencies,
  createSetSymDifference: compatCreateSetSymDifference,
};

const compatCreateSum: CompatFactoryExports['createSum'] =
  /* #__PURE__ */ withSelectedSignatureEdits(factories.createSum);
const sumDependencies: UnaryBundle<'createSum'> & {
  addDependencies: typeof addDependencies;
  numericDependencies: typeof numericDependencies;
} = { addDependencies, numericDependencies, typedDependencies, createSum: compatCreateSum };

const compatCreateProd: CompatFactoryExports['createProd'] =
  /* #__PURE__ */ withSelectedSignatureEdits(factories.createProd);
const prodDependencies: UnaryBundle<'createProd'> & {
  multiplyScalarDependencies: typeof multiplyScalarDependencies;
  numericDependencies: typeof numericDependencies;
} = {
  multiplyScalarDependencies,
  numericDependencies,
  typedDependencies,
  createProd: compatCreateProd,
};

const compatCreateCount: CompatFactoryExports['createCount'] = factories.createCount;
const countDependencies: UnaryBundle<'createCount'> & {
  prodDependencies: typeof prodDependencies;
  sizeDependencies: typeof sizeDependencies;
} = { prodDependencies, sizeDependencies, typedDependencies, createCount: compatCreateCount };

const compatCreateMultiply: CompatFactoryExports['createMultiply'] =
  /* #__PURE__ */ withSelectedSignatureEdits(factories.createMultiply);
const multiplyDependencies: UnaryBundle<'createMultiply'> & {
  addScalarDependencies: typeof addScalarDependencies;
  dotDependencies: typeof dotDependencies;
  isZeroDependencies: typeof isZeroDependencies;
  matrixDependencies: typeof matrixDependencies;
  multiplyScalarDependencies: typeof multiplyScalarDependencies;
} = {
  addScalarDependencies,
  dotDependencies,
  isZeroDependencies,
  matrixDependencies,
  multiplyScalarDependencies,
  typedDependencies,
  createMultiply: compatCreateMultiply,
};

const compatCreateDet: CompatFactoryExports['createDet'] = /* #__PURE__ */ projectFactory(
  scopedDet
) as CompatFactoryExports['createDet'];
const detDependencies: UnaryBundle<'createDet'> & {
  divideScalarDependencies: typeof divideScalarDependencies;
  isZeroDependencies: typeof isZeroDependencies;
  matrixDependencies: typeof matrixDependencies;
  multiplyDependencies: typeof multiplyDependencies;
  subtractScalarDependencies: typeof subtractScalarDependencies;
  unaryMinusDependencies: typeof unaryMinusDependencies;
} = {
  divideScalarDependencies,
  isZeroDependencies,
  matrixDependencies,
  multiplyDependencies,
  subtractScalarDependencies,
  typedDependencies,
  unaryMinusDependencies,
  createDet: compatCreateDet,
};

const compatCreateInv: CompatFactoryExports['createInv'] = factories.createInv;
const invDependencies: UnaryBundle<'createInv'> & {
  absDependencies: typeof absDependencies;
  addScalarDependencies: typeof addScalarDependencies;
  detDependencies: typeof detDependencies;
  divideScalarDependencies: typeof divideScalarDependencies;
  identityDependencies: typeof identityDependencies;
  matrixDependencies: typeof matrixDependencies;
  multiplyDependencies: typeof multiplyDependencies;
  unaryMinusDependencies: typeof unaryMinusDependencies;
} = {
  absDependencies,
  addScalarDependencies,
  detDependencies,
  divideScalarDependencies,
  identityDependencies,
  matrixDependencies,
  multiplyDependencies,
  typedDependencies,
  unaryMinusDependencies,
  createInv: compatCreateInv,
};

const compatCreatePow: CompatFactoryExports['createPow'] = factories.createPow;
const powDependencies: UnaryBundle<'createPow'> & {
  ComplexDependencies: typeof ComplexDependencies;
  fractionDependencies: typeof fractionDependencies;
  identityDependencies: typeof identityDependencies;
  invDependencies: typeof invDependencies;
  matrixDependencies: typeof matrixDependencies;
  multiplyDependencies: typeof multiplyDependencies;
  numberDependencies: typeof numberDependencies;
} = {
  ComplexDependencies,
  fractionDependencies,
  identityDependencies,
  invDependencies,
  matrixDependencies,
  multiplyDependencies,
  numberDependencies,
  typedDependencies,
  createPow: compatCreatePow,
};

const compatCreateCross: CompatFactoryExports['createCross'] = factories.createCross;
const crossDependencies: UnaryBundle<'createCross'> & {
  matrixDependencies: typeof matrixDependencies;
  multiplyDependencies: typeof multiplyDependencies;
  subtractDependencies: typeof subtractDependencies;
} = {
  matrixDependencies,
  multiplyDependencies,
  subtractDependencies,
  typedDependencies,
  createCross: compatCreateCross,
};

const compatCreateDotPow: CompatFactoryExports['createDotPow'] = factories.createDotPow;
const dotPowDependencies: UnaryBundle<'createDotPow'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  SparseMatrixDependencies: typeof SparseMatrixDependencies;
  matrixDependencies: typeof matrixDependencies;
  powDependencies: typeof powDependencies;
} = {
  DenseMatrixDependencies,
  SparseMatrixDependencies,
  matrixDependencies,
  powDependencies,
  typedDependencies,
  createDotPow: compatCreateDotPow,
};

const compatCreateSlu: CompatFactoryExports['createSlu'] = factories.createSlu;
const sluDependencies: UnaryBundle<'createSlu'> & {
  SparseMatrixDependencies: typeof SparseMatrixDependencies;
  absDependencies: typeof absDependencies;
  addDependencies: typeof addDependencies;
  divideScalarDependencies: typeof divideScalarDependencies;
  largerDependencies: typeof largerDependencies;
  largerEqDependencies: typeof largerEqDependencies;
  multiplyDependencies: typeof multiplyDependencies;
  subtractDependencies: typeof subtractDependencies;
  transposeDependencies: typeof transposeDependencies;
} = {
  SparseMatrixDependencies,
  absDependencies,
  addDependencies,
  divideScalarDependencies,
  largerDependencies,
  largerEqDependencies,
  multiplyDependencies,
  subtractDependencies,
  transposeDependencies,
  typedDependencies,
  createSlu: compatCreateSlu,
};

const compatCreateUnitClass: CompatFactoryExports['createUnitClass'] = factories.createUnitClass;
const UnitDependencies: Pick<CompatFactoryExports, 'createUnitClass'> & {
  BigNumberDependencies: typeof BigNumberDependencies;
  ComplexDependencies: typeof ComplexDependencies;
  FractionDependencies: typeof FractionDependencies;
  absDependencies: typeof absDependencies;
  addScalarDependencies: typeof addScalarDependencies;
  divideScalarDependencies: typeof divideScalarDependencies;
  equalDependencies: typeof equalDependencies;
  fixDependencies: typeof fixDependencies;
  formatDependencies: typeof formatDependencies;
  isNumericDependencies: typeof isNumericDependencies;
  multiplyScalarDependencies: typeof multiplyScalarDependencies;
  numberDependencies: typeof numberDependencies;
  powDependencies: typeof powDependencies;
  roundDependencies: typeof roundDependencies;
  subtractScalarDependencies: typeof subtractScalarDependencies;
} = {
  BigNumberDependencies,
  ComplexDependencies,
  FractionDependencies,
  absDependencies,
  addScalarDependencies,
  divideScalarDependencies,
  equalDependencies,
  fixDependencies,
  formatDependencies,
  isNumericDependencies,
  multiplyScalarDependencies,
  numberDependencies,
  powDependencies,
  roundDependencies,
  subtractScalarDependencies,
  createUnitClass: compatCreateUnitClass,
};

const compatCreateUnitFunction: CompatFactoryExports['createUnitFunction'] =
  factories.createUnitFunction;
const unitDependencies: Pick<CompatFactoryExports, 'createUnitFunction'> & {
  UnitDependencies: typeof UnitDependencies;
  typedDependencies: typeof typedDependencies;
} = {
  UnitDependencies,
  typedDependencies,
  createUnitFunction: compatCreateUnitFunction,
};

const compatCreateCreateUnit: CompatFactoryExports['createCreateUnit'] = factories.createCreateUnit;
const createUnitDependencies: Pick<CompatFactoryExports, 'createCreateUnit'> & {
  UnitDependencies: typeof UnitDependencies;
  typedDependencies: typeof typedDependencies;
} = {
  UnitDependencies,
  typedDependencies,
  createCreateUnit: compatCreateCreateUnit,
};

const compatCreateSymbolNode: CompatFactoryExports['createSymbolNode'] =
  /* #__PURE__ */ strictExpressionFactory(factories.createSymbolNode, ['math', '?Unit', 'Node']);
const SymbolNodeDependencies: Pick<CompatFactoryExports, 'createSymbolNode'> & {
  UnitDependencies: typeof UnitDependencies;
  NodeDependencies: typeof NodeDependencies;
} = {
  UnitDependencies,
  NodeDependencies,
  createSymbolNode: compatCreateSymbolNode,
};

const compatCreateFunctionNode: CompatFactoryExports['createFunctionNode'] =
  /* #__PURE__ */ strictExpressionFactory(
    factories.createFunctionNode,
    ['math', 'Node', 'SymbolNode'],
    nameUndefinedFunction
  );
const FunctionNodeDependencies: Pick<CompatFactoryExports, 'createFunctionNode'> & {
  NodeDependencies: typeof NodeDependencies;
  SymbolNodeDependencies: typeof SymbolNodeDependencies;
} = {
  NodeDependencies,
  SymbolNodeDependencies,
  createFunctionNode: compatCreateFunctionNode,
};

const compatCreateAssignmentNode: CompatFactoryExports['createAssignmentNode'] =
  /* #__PURE__ */ strictExpressionFactory(factories.createAssignmentNode, [
    'subset',
    '?matrix',
    'Node',
  ]);
const AssignmentNodeDependencies: Pick<CompatFactoryExports, 'createAssignmentNode'> & {
  matrixDependencies: typeof matrixDependencies;
  NodeDependencies: typeof NodeDependencies;
  subsetDependencies: typeof subsetDependencies;
} = {
  matrixDependencies,
  NodeDependencies,
  subsetDependencies,
  createAssignmentNode: compatCreateAssignmentNode,
};

const compatCreateParse: CompatFactoryExports['createParse'] = /* #__PURE__ */ factory(
  'parse',
  diagnosticDependencies(factories.createParse, factories.createParse.dependencies) ??
    factories.createParse.dependencies,
  (deps: Record<string, unknown>) => {
    const parse = createExpressionParse(
      Object.assign(Object.create(deps), {
        typed: withParseSignatureErrors(
          deps.typed as Parameters<typeof withParseSignatureErrors>[0]
        ),
        compatSyntax: true,
      })
    );
    const typed = deps.typed as ReturnType<typeof factory_compatBridge.createCompatTyped>;
    typed.addConversion({
      from: 'string',
      to: 'Node',
      convert: parse as (value: unknown) => unknown,
    });
    return parse;
  }
);
const parseDependencies: Pick<CompatFactoryExports, 'createParse'> & {
  AccessorNodeDependencies: typeof AccessorNodeDependencies;
  ArrayNodeDependencies: typeof ArrayNodeDependencies;
  AssignmentNodeDependencies: typeof AssignmentNodeDependencies;
  BlockNodeDependencies: typeof BlockNodeDependencies;
  ConditionalNodeDependencies: typeof ConditionalNodeDependencies;
  ConstantNodeDependencies: typeof ConstantNodeDependencies;
  FunctionAssignmentNodeDependencies: typeof FunctionAssignmentNodeDependencies;
  FunctionNodeDependencies: typeof FunctionNodeDependencies;
  IndexNodeDependencies: typeof IndexNodeDependencies;
  ObjectNodeDependencies: typeof ObjectNodeDependencies;
  OperatorNodeDependencies: typeof OperatorNodeDependencies;
  ParenthesisNodeDependencies: typeof ParenthesisNodeDependencies;
  RangeNodeDependencies: typeof RangeNodeDependencies;
  RelationalNodeDependencies: typeof RelationalNodeDependencies;
  SymbolNodeDependencies: typeof SymbolNodeDependencies;
  numericDependencies: typeof numericDependencies;
  typedDependencies: typeof typedDependencies;
} = {
  AccessorNodeDependencies,
  ArrayNodeDependencies,
  AssignmentNodeDependencies,
  BlockNodeDependencies,
  ConditionalNodeDependencies,
  ConstantNodeDependencies,
  FunctionAssignmentNodeDependencies,
  FunctionNodeDependencies,
  IndexNodeDependencies,
  ObjectNodeDependencies,
  OperatorNodeDependencies,
  ParenthesisNodeDependencies,
  RangeNodeDependencies,
  RelationalNodeDependencies,
  SymbolNodeDependencies,
  numericDependencies,
  typedDependencies,
  createParse: compatCreateParse,
};

const compatCreateCompile: CompatFactoryExports['createCompile'] = factories.createCompile;
const compileDependencies: UnaryBundle<'createCompile'> & {
  parseDependencies: typeof parseDependencies;
} = { parseDependencies, typedDependencies, createCompile: compatCreateCompile };

const compatCreateEvaluate: CompatFactoryExports['createEvaluate'] = factories.createEvaluate;
const evaluateDependencies: UnaryBundle<'createEvaluate'> & {
  parseDependencies: typeof parseDependencies;
} = { parseDependencies, typedDependencies, createEvaluate: compatCreateEvaluate };

const selectedCreateAtomicMass: CompatFactoryExports['createAtomicMass'] =
  factories.createAtomicMass;
const selectedCreateAvogadro: CompatFactoryExports['createAvogadro'] = factories.createAvogadro;
const selectedCreateBohrMagneton: CompatFactoryExports['createBohrMagneton'] =
  factories.createBohrMagneton;
const selectedCreateBohrRadius: CompatFactoryExports['createBohrRadius'] =
  factories.createBohrRadius;
const selectedCreateBoltzmann: CompatFactoryExports['createBoltzmann'] = factories.createBoltzmann;
const selectedCreateClassicalElectronRadius: CompatFactoryExports['createClassicalElectronRadius'] =
  factories.createClassicalElectronRadius;
const selectedCreateConductanceQuantum: CompatFactoryExports['createConductanceQuantum'] =
  factories.createConductanceQuantum;
const selectedCreateCoulomb: CompatFactoryExports['createCoulomb'] = factories.createCoulomb;
const selectedCreateCoulombConstant: CompatFactoryExports['createCoulombConstant'] =
  factories.createCoulombConstant;
const selectedCreateDeuteronMass: CompatFactoryExports['createDeuteronMass'] =
  factories.createDeuteronMass;
const selectedCreateEfimovFactor: CompatFactoryExports['createEfimovFactor'] =
  factories.createEfimovFactor;
const selectedCreateElectricConstant: CompatFactoryExports['createElectricConstant'] =
  factories.createElectricConstant;
const selectedCreateElectronMass: CompatFactoryExports['createElectronMass'] =
  factories.createElectronMass;
const selectedCreateElementaryCharge: CompatFactoryExports['createElementaryCharge'] =
  factories.createElementaryCharge;
const selectedCreateFaraday: CompatFactoryExports['createFaraday'] = factories.createFaraday;
const selectedCreateFermiCoupling: CompatFactoryExports['createFermiCoupling'] =
  factories.createFermiCoupling;
const selectedCreateFineStructure: CompatFactoryExports['createFineStructure'] =
  factories.createFineStructure;
const selectedCreateFirstRadiation: CompatFactoryExports['createFirstRadiation'] =
  factories.createFirstRadiation;
const selectedCreateGasConstant: CompatFactoryExports['createGasConstant'] =
  factories.createGasConstant;
const selectedCreateGravitationConstant: CompatFactoryExports['createGravitationConstant'] =
  factories.createGravitationConstant;
const selectedCreateGravity: CompatFactoryExports['createGravity'] = factories.createGravity;
const selectedCreateHartreeEnergy: CompatFactoryExports['createHartreeEnergy'] =
  factories.createHartreeEnergy;
const selectedCreateInverseConductanceQuantum: CompatFactoryExports['createInverseConductanceQuantum'] =
  factories.createInverseConductanceQuantum;
const selectedCreateKlitzing: CompatFactoryExports['createKlitzing'] = factories.createKlitzing;
const selectedCreateLoschmidt: CompatFactoryExports['createLoschmidt'] = factories.createLoschmidt;
const selectedCreateMagneticConstant: CompatFactoryExports['createMagneticConstant'] =
  factories.createMagneticConstant;
const selectedCreateMagneticFluxQuantum: CompatFactoryExports['createMagneticFluxQuantum'] =
  factories.createMagneticFluxQuantum;
const selectedCreateMolarMass: CompatFactoryExports['createMolarMass'] = factories.createMolarMass;
const selectedCreateMolarMassC12: CompatFactoryExports['createMolarMassC12'] =
  factories.createMolarMassC12;
const selectedCreateMolarPlanckConstant: CompatFactoryExports['createMolarPlanckConstant'] =
  factories.createMolarPlanckConstant;
const selectedCreateMolarVolume: CompatFactoryExports['createMolarVolume'] =
  factories.createMolarVolume;
const selectedCreateNeutronMass: CompatFactoryExports['createNeutronMass'] =
  factories.createNeutronMass;
const selectedCreateNuclearMagneton: CompatFactoryExports['createNuclearMagneton'] =
  factories.createNuclearMagneton;
const selectedCreatePlanckCharge: CompatFactoryExports['createPlanckCharge'] =
  factories.createPlanckCharge;
const selectedCreatePlanckConstant: CompatFactoryExports['createPlanckConstant'] =
  factories.createPlanckConstant;
const selectedCreatePlanckLength: CompatFactoryExports['createPlanckLength'] =
  factories.createPlanckLength;
const selectedCreatePlanckMass: CompatFactoryExports['createPlanckMass'] =
  factories.createPlanckMass;
const selectedCreatePlanckTemperature: CompatFactoryExports['createPlanckTemperature'] =
  factories.createPlanckTemperature;
const selectedCreatePlanckTime: CompatFactoryExports['createPlanckTime'] =
  factories.createPlanckTime;
const selectedCreateProtonMass: CompatFactoryExports['createProtonMass'] =
  factories.createProtonMass;
const selectedCreateQuantumOfCirculation: CompatFactoryExports['createQuantumOfCirculation'] =
  factories.createQuantumOfCirculation;
const selectedCreateReducedPlanckConstant: CompatFactoryExports['createReducedPlanckConstant'] =
  factories.createReducedPlanckConstant;
const selectedCreateRydberg: CompatFactoryExports['createRydberg'] = factories.createRydberg;
const selectedCreateSackurTetrode: CompatFactoryExports['createSackurTetrode'] =
  factories.createSackurTetrode;
const selectedCreateSecondRadiation: CompatFactoryExports['createSecondRadiation'] =
  factories.createSecondRadiation;
const selectedCreateSpeedOfLight: CompatFactoryExports['createSpeedOfLight'] =
  factories.createSpeedOfLight;
const selectedCreateStefanBoltzmann: CompatFactoryExports['createStefanBoltzmann'] =
  factories.createStefanBoltzmann;
const selectedCreateThomsonCrossSection: CompatFactoryExports['createThomsonCrossSection'] =
  factories.createThomsonCrossSection;
const selectedCreateVacuumImpedance: CompatFactoryExports['createVacuumImpedance'] =
  factories.createVacuumImpedance;
const selectedCreateWeakMixingAngle: CompatFactoryExports['createWeakMixingAngle'] =
  factories.createWeakMixingAngle;
const selectedCreateWienDisplacement: CompatFactoryExports['createWienDisplacement'] =
  factories.createWienDisplacement;

type NumericConstantBundle<Key extends keyof CompatFactoryExports> = Pick<
  CompatFactoryExports,
  Key
> &
  WithBigNumber;
type PhysicalConstantBundle<Key extends keyof CompatFactoryExports> = NumericConstantBundle<Key> & {
  UnitDependencies: typeof UnitDependencies;
};

const atomicMassDependencies: PhysicalConstantBundle<'createAtomicMass'> = {
  BigNumberDependencies,
  UnitDependencies,
  createAtomicMass: selectedCreateAtomicMass,
};

const avogadroDependencies: PhysicalConstantBundle<'createAvogadro'> = {
  BigNumberDependencies,
  UnitDependencies,
  createAvogadro: selectedCreateAvogadro,
};

const bohrMagnetonDependencies: PhysicalConstantBundle<'createBohrMagneton'> = {
  BigNumberDependencies,
  UnitDependencies,
  createBohrMagneton: selectedCreateBohrMagneton,
};

const bohrRadiusDependencies: PhysicalConstantBundle<'createBohrRadius'> = {
  BigNumberDependencies,
  UnitDependencies,
  createBohrRadius: selectedCreateBohrRadius,
};

const boltzmannDependencies: PhysicalConstantBundle<'createBoltzmann'> = {
  BigNumberDependencies,
  UnitDependencies,
  createBoltzmann: selectedCreateBoltzmann,
};

const classicalElectronRadiusDependencies: PhysicalConstantBundle<'createClassicalElectronRadius'> =
  {
    BigNumberDependencies,
    UnitDependencies,
    createClassicalElectronRadius: selectedCreateClassicalElectronRadius,
  };

const conductanceQuantumDependencies: PhysicalConstantBundle<'createConductanceQuantum'> = {
  BigNumberDependencies,
  UnitDependencies,
  createConductanceQuantum: selectedCreateConductanceQuantum,
};

const coulombDependencies: PhysicalConstantBundle<'createCoulomb'> = {
  BigNumberDependencies,
  UnitDependencies,
  createCoulomb: selectedCreateCoulomb,
};

const coulombConstantDependencies: PhysicalConstantBundle<'createCoulombConstant'> = {
  BigNumberDependencies,
  UnitDependencies,
  createCoulombConstant: selectedCreateCoulombConstant,
};

const deuteronMassDependencies: PhysicalConstantBundle<'createDeuteronMass'> = {
  BigNumberDependencies,
  UnitDependencies,
  createDeuteronMass: selectedCreateDeuteronMass,
};

const efimovFactorDependencies: NumericConstantBundle<'createEfimovFactor'> = {
  BigNumberDependencies,
  createEfimovFactor: selectedCreateEfimovFactor,
};

const electricConstantDependencies: PhysicalConstantBundle<'createElectricConstant'> = {
  BigNumberDependencies,
  UnitDependencies,
  createElectricConstant: selectedCreateElectricConstant,
};

const electronMassDependencies: PhysicalConstantBundle<'createElectronMass'> = {
  BigNumberDependencies,
  UnitDependencies,
  createElectronMass: selectedCreateElectronMass,
};

const elementaryChargeDependencies: PhysicalConstantBundle<'createElementaryCharge'> = {
  BigNumberDependencies,
  UnitDependencies,
  createElementaryCharge: selectedCreateElementaryCharge,
};

const faradayDependencies: PhysicalConstantBundle<'createFaraday'> = {
  BigNumberDependencies,
  UnitDependencies,
  createFaraday: selectedCreateFaraday,
};

const fermiCouplingDependencies: PhysicalConstantBundle<'createFermiCoupling'> = {
  BigNumberDependencies,
  UnitDependencies,
  createFermiCoupling: selectedCreateFermiCoupling,
};

const fineStructureDependencies: NumericConstantBundle<'createFineStructure'> = {
  BigNumberDependencies,
  createFineStructure: selectedCreateFineStructure,
};

const firstRadiationDependencies: PhysicalConstantBundle<'createFirstRadiation'> = {
  BigNumberDependencies,
  UnitDependencies,
  createFirstRadiation: selectedCreateFirstRadiation,
};

const gasConstantDependencies: PhysicalConstantBundle<'createGasConstant'> = {
  BigNumberDependencies,
  UnitDependencies,
  createGasConstant: selectedCreateGasConstant,
};

const gravitationConstantDependencies: PhysicalConstantBundle<'createGravitationConstant'> = {
  BigNumberDependencies,
  UnitDependencies,
  createGravitationConstant: selectedCreateGravitationConstant,
};

const gravityDependencies: PhysicalConstantBundle<'createGravity'> = {
  BigNumberDependencies,
  UnitDependencies,
  createGravity: selectedCreateGravity,
};

const hartreeEnergyDependencies: PhysicalConstantBundle<'createHartreeEnergy'> = {
  BigNumberDependencies,
  UnitDependencies,
  createHartreeEnergy: selectedCreateHartreeEnergy,
};

const inverseConductanceQuantumDependencies: PhysicalConstantBundle<'createInverseConductanceQuantum'> =
  {
    BigNumberDependencies,
    UnitDependencies,
    createInverseConductanceQuantum: selectedCreateInverseConductanceQuantum,
  };

const klitzingDependencies: PhysicalConstantBundle<'createKlitzing'> = {
  BigNumberDependencies,
  UnitDependencies,
  createKlitzing: selectedCreateKlitzing,
};

const loschmidtDependencies: PhysicalConstantBundle<'createLoschmidt'> = {
  BigNumberDependencies,
  UnitDependencies,
  createLoschmidt: selectedCreateLoschmidt,
};

const magneticConstantDependencies: PhysicalConstantBundle<'createMagneticConstant'> = {
  BigNumberDependencies,
  UnitDependencies,
  createMagneticConstant: selectedCreateMagneticConstant,
};

const magneticFluxQuantumDependencies: PhysicalConstantBundle<'createMagneticFluxQuantum'> = {
  BigNumberDependencies,
  UnitDependencies,
  createMagneticFluxQuantum: selectedCreateMagneticFluxQuantum,
};

const molarMassDependencies: PhysicalConstantBundle<'createMolarMass'> = {
  BigNumberDependencies,
  UnitDependencies,
  createMolarMass: selectedCreateMolarMass,
};

const molarMassC12Dependencies: PhysicalConstantBundle<'createMolarMassC12'> = {
  BigNumberDependencies,
  UnitDependencies,
  createMolarMassC12: selectedCreateMolarMassC12,
};

const molarPlanckConstantDependencies: PhysicalConstantBundle<'createMolarPlanckConstant'> = {
  BigNumberDependencies,
  UnitDependencies,
  createMolarPlanckConstant: selectedCreateMolarPlanckConstant,
};

const molarVolumeDependencies: PhysicalConstantBundle<'createMolarVolume'> = {
  BigNumberDependencies,
  UnitDependencies,
  createMolarVolume: selectedCreateMolarVolume,
};

const neutronMassDependencies: PhysicalConstantBundle<'createNeutronMass'> = {
  BigNumberDependencies,
  UnitDependencies,
  createNeutronMass: selectedCreateNeutronMass,
};

const nuclearMagnetonDependencies: PhysicalConstantBundle<'createNuclearMagneton'> = {
  BigNumberDependencies,
  UnitDependencies,
  createNuclearMagneton: selectedCreateNuclearMagneton,
};

const planckChargeDependencies: PhysicalConstantBundle<'createPlanckCharge'> = {
  BigNumberDependencies,
  UnitDependencies,
  createPlanckCharge: selectedCreatePlanckCharge,
};

const planckConstantDependencies: PhysicalConstantBundle<'createPlanckConstant'> = {
  BigNumberDependencies,
  UnitDependencies,
  createPlanckConstant: selectedCreatePlanckConstant,
};

const planckLengthDependencies: PhysicalConstantBundle<'createPlanckLength'> = {
  BigNumberDependencies,
  UnitDependencies,
  createPlanckLength: selectedCreatePlanckLength,
};

const planckMassDependencies: PhysicalConstantBundle<'createPlanckMass'> = {
  BigNumberDependencies,
  UnitDependencies,
  createPlanckMass: selectedCreatePlanckMass,
};

const planckTemperatureDependencies: PhysicalConstantBundle<'createPlanckTemperature'> = {
  BigNumberDependencies,
  UnitDependencies,
  createPlanckTemperature: selectedCreatePlanckTemperature,
};

const planckTimeDependencies: PhysicalConstantBundle<'createPlanckTime'> = {
  BigNumberDependencies,
  UnitDependencies,
  createPlanckTime: selectedCreatePlanckTime,
};

const protonMassDependencies: PhysicalConstantBundle<'createProtonMass'> = {
  BigNumberDependencies,
  UnitDependencies,
  createProtonMass: selectedCreateProtonMass,
};

const quantumOfCirculationDependencies: PhysicalConstantBundle<'createQuantumOfCirculation'> = {
  BigNumberDependencies,
  UnitDependencies,
  createQuantumOfCirculation: selectedCreateQuantumOfCirculation,
};

const reducedPlanckConstantDependencies: PhysicalConstantBundle<'createReducedPlanckConstant'> = {
  BigNumberDependencies,
  UnitDependencies,
  createReducedPlanckConstant: selectedCreateReducedPlanckConstant,
};

const rydbergDependencies: PhysicalConstantBundle<'createRydberg'> = {
  BigNumberDependencies,
  UnitDependencies,
  createRydberg: selectedCreateRydberg,
};

const sackurTetrodeDependencies: NumericConstantBundle<'createSackurTetrode'> = {
  BigNumberDependencies,
  createSackurTetrode: selectedCreateSackurTetrode,
};

const secondRadiationDependencies: PhysicalConstantBundle<'createSecondRadiation'> = {
  BigNumberDependencies,
  UnitDependencies,
  createSecondRadiation: selectedCreateSecondRadiation,
};

const speedOfLightDependencies: PhysicalConstantBundle<'createSpeedOfLight'> = {
  BigNumberDependencies,
  UnitDependencies,
  createSpeedOfLight: selectedCreateSpeedOfLight,
};

const stefanBoltzmannDependencies: PhysicalConstantBundle<'createStefanBoltzmann'> = {
  BigNumberDependencies,
  UnitDependencies,
  createStefanBoltzmann: selectedCreateStefanBoltzmann,
};

const thomsonCrossSectionDependencies: PhysicalConstantBundle<'createThomsonCrossSection'> = {
  BigNumberDependencies,
  UnitDependencies,
  createThomsonCrossSection: selectedCreateThomsonCrossSection,
};

const vacuumImpedanceDependencies: PhysicalConstantBundle<'createVacuumImpedance'> = {
  BigNumberDependencies,
  UnitDependencies,
  createVacuumImpedance: selectedCreateVacuumImpedance,
};

const weakMixingAngleDependencies: NumericConstantBundle<'createWeakMixingAngle'> = {
  BigNumberDependencies,
  createWeakMixingAngle: selectedCreateWeakMixingAngle,
};

const wienDisplacementDependencies: PhysicalConstantBundle<'createWienDisplacement'> = {
  BigNumberDependencies,
  UnitDependencies,
  createWienDisplacement: selectedCreateWienDisplacement,
};

const compatCreateLeafCount: CompatFactoryExports['createLeafCount'] = /* #__PURE__ */ new Proxy(
  factories.createLeafCount,
  {
    apply(target, receiver, [scope]) {
      if (typeof scope?.typed !== 'function') return Reflect.apply(target, receiver, [scope]);
      const typed = new Proxy(scope.typed as (...args: unknown[]) => unknown, {
        apply(dispatch, context, args) {
          // The selected parser registers string-to-Node conversion on this registry.
          // A separate string signature would also accept booleans through string conversion.
          const { Node } = args[1] as { Node: unknown };
          return Reflect.apply(dispatch, context, [args[0], { Node }]);
        },
      });
      return Reflect.apply(target, receiver, [{ ...scope, typed }]);
    },
  }
);
const leafCountDependencies: UnaryBundle<'createLeafCount'> & {
  parseDependencies: typeof parseDependencies;
} = {
  parseDependencies,
  typedDependencies,
  createLeafCount: compatCreateLeafCount,
};

const compatCreatePinv: CompatFactoryExports['createPinv'] = factories.createPinv;
const pinvDependencies: UnaryBundle<'createPinv'> & {
  ComplexDependencies: typeof ComplexDependencies;
  addDependencies: typeof addDependencies;
  ctransposeDependencies: typeof ctransposeDependencies;
  deepEqualDependencies: typeof deepEqualDependencies;
  divideScalarDependencies: typeof divideScalarDependencies;
  dotDependencies: typeof dotDependencies;
  dotDivideDependencies: typeof dotDivideDependencies;
  equalDependencies: typeof equalDependencies;
  invDependencies: typeof invDependencies;
  matrixDependencies: typeof matrixDependencies;
  multiplyDependencies: typeof multiplyDependencies;
} = {
  ComplexDependencies,
  addDependencies,
  ctransposeDependencies,
  deepEqualDependencies,
  divideScalarDependencies,
  dotDependencies,
  dotDivideDependencies,
  equalDependencies,
  invDependencies,
  matrixDependencies,
  multiplyDependencies,
  typedDependencies,
  createPinv: compatCreatePinv,
};

const compatCreateZpk2tf: CompatFactoryExports['createZpk2tf'] =
  /* #__PURE__ */ compatSignalFactory('zpk2tf', factories.createZpk2tf);
const zpk2tfDependencies: UnaryBundle<'createZpk2tf'> & {
  ComplexDependencies: typeof ComplexDependencies;
  addDependencies: typeof addDependencies;
  multiplyDependencies: typeof multiplyDependencies;
  numberDependencies: typeof numberDependencies;
} = {
  ComplexDependencies,
  addDependencies,
  multiplyDependencies,
  numberDependencies,
  typedDependencies,
  createZpk2tf: compatCreateZpk2tf,
};

const compatCreateTo: CompatFactoryExports['createTo'] = factories.createTo;
const toDependencies: UnaryBundle<'createTo'> & {
  matrixDependencies: typeof matrixDependencies;
} = {
  matrixDependencies,
  typedDependencies,
  createTo: compatCreateTo,
};

const compatCreateToBest: CompatFactoryExports['createToBest'] = factories.createToBest;
const toBestDependencies: UnaryBundle<'createToBest'> = {
  typedDependencies,
  createToBest: compatCreateToBest,
};

const compatCreateSplitUnit: CompatFactoryExports['createSplitUnit'] = factories.createSplitUnit;
const splitUnitDependencies: UnaryBundle<'createSplitUnit'> = {
  typedDependencies,
  createSplitUnit: compatCreateSplitUnit,
};

const compatCreateSparse: CompatFactoryExports['createSparse'] = factories.createSparse;
const sparseDependencies: UnaryBundle<'createSparse'> & {
  SparseMatrixDependencies: typeof SparseMatrixDependencies;
} = { SparseMatrixDependencies, typedDependencies, createSparse: compatCreateSparse };

const compatCreateIntersect: CompatFactoryExports['createIntersect'] = factories.createIntersect;
const intersectDependencies: UnaryBundle<'createIntersect'> & {
  absDependencies: typeof absDependencies;
  addDependencies: typeof addDependencies;
  addScalarDependencies: typeof addScalarDependencies;
  divideScalarDependencies: typeof divideScalarDependencies;
  equalScalarDependencies: typeof equalScalarDependencies;
  flattenDependencies: typeof flattenDependencies;
  isNumericDependencies: typeof isNumericDependencies;
  isZeroDependencies: typeof isZeroDependencies;
  matrixDependencies: typeof matrixDependencies;
  multiplyDependencies: typeof multiplyDependencies;
  multiplyScalarDependencies: typeof multiplyScalarDependencies;
  smallerDependencies: typeof smallerDependencies;
  subtractDependencies: typeof subtractDependencies;
} = {
  absDependencies,
  addDependencies,
  addScalarDependencies,
  divideScalarDependencies,
  equalScalarDependencies,
  flattenDependencies,
  isNumericDependencies,
  isZeroDependencies,
  matrixDependencies,
  multiplyDependencies,
  multiplyScalarDependencies,
  smallerDependencies,
  subtractDependencies,
  typedDependencies,
  createIntersect: compatCreateIntersect,
};

const compatCreateResolve: CompatFactoryExports['createResolve'] = factories.createResolve;
const resolveDependencies: UnaryBundle<'createResolve'> & {
  ConstantNodeDependencies: typeof ConstantNodeDependencies;
  FunctionNodeDependencies: typeof FunctionNodeDependencies;
  OperatorNodeDependencies: typeof OperatorNodeDependencies;
  ParenthesisNodeDependencies: typeof ParenthesisNodeDependencies;
  parseDependencies: typeof parseDependencies;
} = {
  ConstantNodeDependencies,
  FunctionNodeDependencies,
  OperatorNodeDependencies,
  ParenthesisNodeDependencies,
  parseDependencies,
  typedDependencies,
  createResolve: compatCreateResolve,
};

const compatCreateSetUnion: CompatFactoryExports['createSetUnion'] = factories.createSetUnion;
const setUnionDependencies: UnaryBundle<'createSetUnion'> & {
  IndexDependencies: typeof IndexDependencies;
  concatDependencies: typeof concatDependencies;
  setIntersectDependencies: typeof setIntersectDependencies;
  setSymDifferenceDependencies: typeof setSymDifferenceDependencies;
  sizeDependencies: typeof sizeDependencies;
  subsetDependencies: typeof subsetDependencies;
} = {
  IndexDependencies,
  concatDependencies,
  setIntersectDependencies,
  setSymDifferenceDependencies,
  sizeDependencies,
  subsetDependencies,
  typedDependencies,
  createSetUnion: compatCreateSetUnion,
};

const compatCreateDivide: CompatFactoryExports['createDivide'] = factories.createDivide;
const divideDependencies: UnaryBundle<'createDivide'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  divideScalarDependencies: typeof divideScalarDependencies;
  invDependencies: typeof invDependencies;
  matrixDependencies: typeof matrixDependencies;
  multiplyDependencies: typeof multiplyDependencies;
} = {
  DenseMatrixDependencies,
  divideScalarDependencies,
  invDependencies,
  matrixDependencies,
  multiplyDependencies,
  typedDependencies,
  createDivide: compatCreateDivide,
};

const compatCreateMean: CompatFactoryExports['createMean'] = factories.createMean;
const meanDependencies: UnaryBundle<'createMean'> & {
  addDependencies: typeof addDependencies;
  divideDependencies: typeof divideDependencies;
} = {
  addDependencies,
  divideDependencies,
  typedDependencies,
  createMean: compatCreateMean,
};

const nativePolynomialRootFactory = factories.createPolynomialRoot;
const compatCreatePolynomialRoot: CompatFactoryExports['createPolynomialRoot'] =
  /* #__PURE__ */ factory(
    nativePolynomialRootFactory.fn,
    nativePolynomialRootFactory.dependencies,
    (scope: Record<string, unknown>) => {
      function Complex(re: number | string, im?: number): CompatComplexBase {
        return typeof re === 'string' ? CompatComplexBase.parse(re) : new CompatComplexBase(re, im);
      }
      const typed = createCompatRegistry({
        BigNumber,
        Complex,
        DenseMatrix,
        Fraction: compatFractionClass,
      });
      return nativePolynomialRootFactory({ ...scope, typed });
    }
  );
const polynomialRootDependencies: UnaryBundle<'createPolynomialRoot'> & {
  addDependencies: typeof addDependencies;
  cbrtDependencies: typeof cbrtDependencies;
  divideDependencies: typeof divideDependencies;
  equalScalarDependencies: typeof equalScalarDependencies;
  imDependencies: typeof imDependencies;
  isZeroDependencies: typeof isZeroDependencies;
  multiplyDependencies: typeof multiplyDependencies;
  reDependencies: typeof reDependencies;
  sqrtDependencies: typeof sqrtDependencies;
  subtractDependencies: typeof subtractDependencies;
  typeOfDependencies: typeof typeOfDependencies;
  unaryMinusDependencies: typeof unaryMinusDependencies;
} = {
  addDependencies,
  cbrtDependencies,
  divideDependencies,
  equalScalarDependencies,
  imDependencies,
  isZeroDependencies,
  multiplyDependencies,
  reDependencies,
  sqrtDependencies,
  subtractDependencies,
  typeOfDependencies,
  typedDependencies,
  unaryMinusDependencies,
  createPolynomialRoot: compatCreatePolynomialRoot,
};

const compatCreateCombinations: CompatFactoryExports['createCombinations'] =
  factories.createCombinations;
const combinationsDependencies: UnaryBundle<'createCombinations'> = {
  typedDependencies,
  createCombinations: compatCreateCombinations,
};

const compatCreateCombinationsWithRep: CompatFactoryExports['createCombinationsWithRep'] =
  factories.createCombinationsWithRep;
const combinationsWithRepDependencies: UnaryBundle<'createCombinationsWithRep'> = {
  typedDependencies,
  createCombinationsWithRep: compatCreateCombinationsWithRep,
};

type FractionPartFactoryDependencies = {
  typed: NonNullable<Parameters<typeof fractionPart>[2]>;
  fraction: NonNullable<Parameters<typeof fractionPart>[3]>;
};

function compatFractionPart(
  name: Parameters<typeof fractionPart>[0],
  key: Parameters<typeof fractionPart>[1],
  { typed, fraction }: FractionPartFactoryDependencies
): ReturnType<typeof fractionPart> {
  const part = fractionPart(name, key, typed, fraction, false);
  return new Proxy(part, {
    apply(target, receiver, args) {
      try {
        return Reflect.apply(target, receiver, args);
      } catch (error) {
        throw toCompatTypedError(error, target, args, () => undefined);
      }
    },
  });
}

const createNum: ConstructorFactory<ReturnType<typeof fractionPart>> = /* #__PURE__ */ factory(
  'num',
  ['typed', 'fraction'],
  (deps: FractionPartFactoryDependencies) => compatFractionPart('num', 'numerator', deps)
);

const createDen: ConstructorFactory<ReturnType<typeof fractionPart>> = /* #__PURE__ */ factory(
  'den',
  ['typed', 'fraction'],
  (deps: FractionPartFactoryDependencies) => compatFractionPart('den', 'denominator', deps)
);

type FractionPartBundle = {
  fractionDependencies: typeof fractionDependencies;
  typedDependencies: typeof typedDependencies;
};

const numDependencies: FractionPartBundle & { createNum: typeof createNum } = {
  fractionDependencies,
  typedDependencies,
  createNum,
};
const denDependencies: FractionPartBundle & { createDen: typeof createDen } = {
  fractionDependencies,
  typedDependencies,
  createDen,
};

const createRangeClass: ConstructorFactory<(typeof instanceSymbols)['Range']> =
  /* #__PURE__ */ factory('Range', [], () => instanceSymbols.Range, { isClass: true });
const RangeDependencies: { createRangeClass: typeof createRangeClass } = { createRangeClass };

const createReplacer: ConstructorFactory<typeof replacer> = /* #__PURE__ */ factory(
  'replacer',
  [],
  () => replacer
);
const replacerDependencies: { createReplacer: typeof createReplacer } = { createReplacer };

const compatCreateMapTransform: CompatFactoryExports['createMapTransform'] =
  factories.createMapTransform;
const mapTransformDependencies: UnaryBundle<'createMapTransform'> = {
  typedDependencies,
  createMapTransform: compatCreateMapTransform,
};

const compatCreateFilterTransform: CompatFactoryExports['createFilterTransform'] =
  factories.createFilterTransform;
const filterTransformDependencies: UnaryBundle<'createFilterTransform'> = {
  typedDependencies,
  createFilterTransform: compatCreateFilterTransform,
};

const compatCreateForEachTransform: CompatFactoryExports['createForEachTransform'] =
  factories.createForEachTransform;
const forEachTransformDependencies: UnaryBundle<'createForEachTransform'> = {
  typedDependencies,
  createForEachTransform: compatCreateForEachTransform,
};

const compatCreateMinTransform: CompatFactoryExports['createMinTransform'] =
  factories.createMinTransform;
const minTransformDependencies: UnaryBundle<'createMinTransform'> & {
  isNaNDependencies: typeof isNaNDependencies;
  numericDependencies: typeof numericDependencies;
  smallerDependencies: typeof smallerDependencies;
} = {
  isNaNDependencies,
  numericDependencies,
  smallerDependencies,
  typedDependencies,
  createMinTransform: compatCreateMinTransform,
};

const compatCreateMaxTransform: CompatFactoryExports['createMaxTransform'] =
  factories.createMaxTransform;
const maxTransformDependencies: UnaryBundle<'createMaxTransform'> & {
  isNaNDependencies: typeof isNaNDependencies;
  largerDependencies: typeof largerDependencies;
  numericDependencies: typeof numericDependencies;
} = {
  isNaNDependencies,
  largerDependencies,
  numericDependencies,
  typedDependencies,
  createMaxTransform: compatCreateMaxTransform,
};

const compatCreateSumTransform: CompatFactoryExports['createSumTransform'] =
  factories.createSumTransform;
const sumTransformDependencies: UnaryBundle<'createSumTransform'> & {
  addDependencies: typeof addDependencies;
  numericDependencies: typeof numericDependencies;
} = {
  addDependencies,
  numericDependencies,
  typedDependencies,
  createSumTransform: compatCreateSumTransform,
};

const compatCreateCumSumTransform: CompatFactoryExports['createCumSumTransform'] =
  factories.createCumSumTransform;
const cumsumTransformDependencies: UnaryBundle<'createCumSumTransform'> & {
  addDependencies: typeof addDependencies;
  unaryPlusDependencies: typeof unaryPlusDependencies;
} = {
  addDependencies,
  typedDependencies,
  unaryPlusDependencies,
  createCumSumTransform: compatCreateCumSumTransform,
};

const compatCreateMapSlicesTransform: CompatFactoryExports['createMapSlicesTransform'] =
  factories.createMapSlicesTransform;
const mapSlicesTransformDependencies: UnaryBundle<'createMapSlicesTransform'> & {
  isIntegerDependencies: typeof isIntegerDependencies;
} = {
  isIntegerDependencies,
  typedDependencies,
  createMapSlicesTransform: compatCreateMapSlicesTransform,
};

const compatCreateMeanTransform: CompatFactoryExports['createMeanTransform'] =
  factories.createMeanTransform;
const meanTransformDependencies: UnaryBundle<'createMeanTransform'> & {
  addDependencies: typeof addDependencies;
  divideDependencies: typeof divideDependencies;
} = {
  addDependencies,
  divideDependencies,
  typedDependencies,
  createMeanTransform: compatCreateMeanTransform,
};

const compatCreateOrTransform: CompatFactoryExports['createOrTransform'] =
  factories.createOrTransform;
const orTransformDependencies: UnaryBundle<'createOrTransform'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  concatDependencies: typeof concatDependencies;
  equalScalarDependencies: typeof equalScalarDependencies;
  matrixDependencies: typeof matrixDependencies;
} = {
  DenseMatrixDependencies,
  concatDependencies,
  equalScalarDependencies,
  matrixDependencies,
  typedDependencies,
  createOrTransform: compatCreateOrTransform,
};

const compatCreateBitOrTransform: CompatFactoryExports['createBitOrTransform'] =
  factories.createBitOrTransform;
const bitOrTransformDependencies: UnaryBundle<'createBitOrTransform'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  concatDependencies: typeof concatDependencies;
  equalScalarDependencies: typeof equalScalarDependencies;
  matrixDependencies: typeof matrixDependencies;
} = {
  DenseMatrixDependencies,
  concatDependencies,
  equalScalarDependencies,
  matrixDependencies,
  typedDependencies,
  createBitOrTransform: compatCreateBitOrTransform,
};

const compatCreateNullishTransform: CompatFactoryExports['createNullishTransform'] =
  factories.createNullishTransform;
const nullishTransformDependencies: UnaryBundle<'createNullishTransform'> & {
  deepEqualDependencies: typeof deepEqualDependencies;
  flattenDependencies: typeof flattenDependencies;
  matrixDependencies: typeof matrixDependencies;
  sizeDependencies: typeof sizeDependencies;
} = {
  deepEqualDependencies,
  flattenDependencies,
  matrixDependencies,
  sizeDependencies,
  typedDependencies,
  createNullishTransform: compatCreateNullishTransform,
};

const compatCreateColumnTransform: CompatFactoryExports['createColumnTransform'] =
  factories.createColumnTransform;
const columnTransformDependencies: UnaryBundle<'createColumnTransform'> & {
  IndexDependencies: typeof IndexDependencies;
  matrixDependencies: typeof matrixDependencies;
  rangeDependencies: typeof rangeDependencies;
} = {
  IndexDependencies,
  matrixDependencies,
  rangeDependencies,
  typedDependencies,
  createColumnTransform: compatCreateColumnTransform,
};

const compatCreateRowTransform: CompatFactoryExports['createRowTransform'] =
  factories.createRowTransform;
const rowTransformDependencies: UnaryBundle<'createRowTransform'> & {
  IndexDependencies: typeof IndexDependencies;
  matrixDependencies: typeof matrixDependencies;
  rangeDependencies: typeof rangeDependencies;
} = {
  IndexDependencies,
  matrixDependencies,
  rangeDependencies,
  typedDependencies,
  createRowTransform: compatCreateRowTransform,
};

const compatCreateConcatTransform: CompatFactoryExports['createConcatTransform'] =
  factories.createConcatTransform;
const concatTransformDependencies: UnaryBundle<'createConcatTransform'> & {
  isIntegerDependencies: typeof isIntegerDependencies;
  matrixDependencies: typeof matrixDependencies;
} = {
  isIntegerDependencies,
  matrixDependencies,
  typedDependencies,
  createConcatTransform: compatCreateConcatTransform,
};

const compatCreateAndTransform: CompatFactoryExports['createAndTransform'] =
  factories.createAndTransform;
const andTransformDependencies: UnaryBundle<'createAndTransform'> & {
  addDependencies: typeof addDependencies;
  concatDependencies: typeof concatDependencies;
  equalScalarDependencies: typeof equalScalarDependencies;
  isZeroDependencies: typeof isZeroDependencies;
  matrixDependencies: typeof matrixDependencies;
  notDependencies: typeof notDependencies;
  zerosDependencies: typeof zerosDependencies;
} = {
  addDependencies,
  concatDependencies,
  equalScalarDependencies,
  isZeroDependencies,
  matrixDependencies,
  notDependencies,
  typedDependencies,
  zerosDependencies,
  createAndTransform: compatCreateAndTransform,
};

const compatCreateBitAndTransform: CompatFactoryExports['createBitAndTransform'] =
  factories.createBitAndTransform;
const bitAndTransformDependencies: UnaryBundle<'createBitAndTransform'> & {
  addDependencies: typeof addDependencies;
  concatDependencies: typeof concatDependencies;
  equalScalarDependencies: typeof equalScalarDependencies;
  isZeroDependencies: typeof isZeroDependencies;
  matrixDependencies: typeof matrixDependencies;
  notDependencies: typeof notDependencies;
  zerosDependencies: typeof zerosDependencies;
} = {
  addDependencies,
  concatDependencies,
  equalScalarDependencies,
  isZeroDependencies,
  matrixDependencies,
  notDependencies,
  typedDependencies,
  zerosDependencies,
  createBitAndTransform: compatCreateBitAndTransform,
};

const compatCreateDiffTransform: CompatFactoryExports['createDiffTransform'] =
  factories.createDiffTransform;
const diffTransformDependencies: UnaryBundle<'createDiffTransform'> & {
  bignumberDependencies: typeof bignumberDependencies;
  matrixDependencies: typeof matrixDependencies;
  numberDependencies: typeof numberDependencies;
  subtractDependencies: typeof subtractDependencies;
} = {
  bignumberDependencies,
  matrixDependencies,
  numberDependencies,
  subtractDependencies,
  typedDependencies,
  createDiffTransform: compatCreateDiffTransform,
};

const compatCreateSubsetTransform: CompatFactoryExports['createSubsetTransform'] =
  factories.createSubsetTransform;
const subsetTransformDependencies: UnaryBundle<'createSubsetTransform'> & {
  addDependencies: typeof addDependencies;
  matrixDependencies: typeof matrixDependencies;
  zerosDependencies: typeof zerosDependencies;
} = {
  addDependencies,
  matrixDependencies,
  typedDependencies,
  zerosDependencies,
  createSubsetTransform: compatCreateSubsetTransform,
};

const compatCreatePrintTransform: CompatFactoryExports['createPrintTransform'] =
  factories.createPrintTransform;
const printTransformDependencies: UnaryBundle<'createPrintTransform'> & {
  addDependencies: typeof addDependencies;
  matrixDependencies: typeof matrixDependencies;
  zerosDependencies: typeof zerosDependencies;
} = {
  addDependencies,
  matrixDependencies,
  typedDependencies,
  zerosDependencies,
  createPrintTransform: compatCreatePrintTransform,
};

const compatCreateRangeTransform: CompatFactoryExports['createRangeTransform'] =
  factories.createRangeTransform;
const rangeTransformDependencies: UnaryBundle<'createRangeTransform'> & {
  bignumberDependencies: typeof bignumberDependencies;
  matrixDependencies: typeof matrixDependencies;
  addDependencies: typeof addDependencies;
  equalDependencies: typeof equalDependencies;
  isPositiveDependencies: typeof isPositiveDependencies;
  isZeroDependencies: typeof isZeroDependencies;
  largerDependencies: typeof largerDependencies;
  largerEqDependencies: typeof largerEqDependencies;
  smallerDependencies: typeof smallerDependencies;
  smallerEqDependencies: typeof smallerEqDependencies;
} = {
  bignumberDependencies,
  matrixDependencies,
  addDependencies,
  equalDependencies,
  isPositiveDependencies,
  isZeroDependencies,
  largerDependencies,
  largerEqDependencies,
  smallerDependencies,
  smallerEqDependencies,
  typedDependencies,
  createRangeTransform: compatCreateRangeTransform,
};

const compatCreateIndexTransform: CompatFactoryExports['createIndexTransform'] =
  factories.createIndexTransform;
const indexTransformDependencies: { createIndexTransform: typeof compatCreateIndexTransform } & {
  IndexDependencies: typeof IndexDependencies;
  getMatrixDataTypeDependencies: typeof getMatrixDataTypeDependencies;
} = {
  IndexDependencies,
  getMatrixDataTypeDependencies,
  createIndexTransform: compatCreateIndexTransform,
};

const compatCreateFreqz: CompatFactoryExports['createFreqz'] = /* #__PURE__ */ compatSignalFactory(
  'freqz',
  factories.createFreqz
);
const freqzDependencies: UnaryBundle<'createFreqz'> & {
  ComplexDependencies: typeof ComplexDependencies;
  addDependencies: typeof addDependencies;
  divideDependencies: typeof divideDependencies;
  matrixDependencies: typeof matrixDependencies;
  multiplyDependencies: typeof multiplyDependencies;
} = {
  ComplexDependencies,
  addDependencies,
  divideDependencies,
  matrixDependencies,
  multiplyDependencies,
  typedDependencies,
  createFreqz: compatCreateFreqz,
};

const compatCreateKldivergence: CompatFactoryExports['createKldivergence'] =
  factories.createKldivergence;
const kldivergenceDependencies: UnaryBundle<'createKldivergence'> & {
  divideDependencies: typeof divideDependencies;
  dotDivideDependencies: typeof dotDivideDependencies;
  isNumericDependencies: typeof isNumericDependencies;
  logDependencies: typeof logDependencies;
  mapDependencies: typeof mapDependencies;
  matrixDependencies: typeof matrixDependencies;
  multiplyDependencies: typeof multiplyDependencies;
  sumDependencies: typeof sumDependencies;
} = {
  divideDependencies,
  dotDivideDependencies,
  isNumericDependencies,
  logDependencies,
  mapDependencies,
  matrixDependencies,
  multiplyDependencies,
  sumDependencies,
  typedDependencies,
  createKldivergence: compatCreateKldivergence,
};

const compatCreateComposition: CompatFactoryExports['createComposition'] =
  factories.createComposition;
const compositionDependencies: UnaryBundle<'createComposition'> & {
  addScalarDependencies: typeof addScalarDependencies;
  combinationsDependencies: typeof combinationsDependencies;
  isIntegerDependencies: typeof isIntegerDependencies;
  isNegativeDependencies: typeof isNegativeDependencies;
  isPositiveDependencies: typeof isPositiveDependencies;
  largerDependencies: typeof largerDependencies;
} = {
  addScalarDependencies,
  combinationsDependencies,
  isIntegerDependencies,
  isNegativeDependencies,
  isPositiveDependencies,
  largerDependencies,
  typedDependencies,
  createComposition: compatCreateComposition,
};

const compatCreateParserClass: CompatFactoryExports['createParserClass'] = /* #__PURE__ */ factory(
  factories.createParserClass.fn,
  factories.createParserClass.dependencies,
  (scope: Record<string, unknown>) =>
    setFunctionMetadata(factories.createParserClass(scope), 'length', 0),
  factories.createParserClass.meta
) as CompatFactoryExports['createParserClass'];
const ParserDependencies: Pick<CompatFactoryExports, 'createParserClass'> & {
  evaluateDependencies: typeof evaluateDependencies;
  parseDependencies: typeof parseDependencies;
} = {
  evaluateDependencies,
  parseDependencies,
  createParserClass: compatCreateParserClass,
};

const compatCreateParser: CompatFactoryExports['createParser'] =
  /* #__PURE__ */ strictExpressionFactory(factories.createParser, ['typed', 'Parser']);
const parserDependencies: UnaryBundle<'createParser'> & {
  ParserDependencies: typeof ParserDependencies;
} = {
  ParserDependencies,
  typedDependencies,
  createParser: compatCreateParser,
};

const compatCreateHelpClass = /* #__PURE__ */ factory(
  factories.createHelpClass.fn,
  factories.createHelpClass.dependencies,
  createCompatHelpClass,
  factories.createHelpClass.meta
) as CompatFactoryExports['createHelpClass'];
const HelpDependencies: Pick<CompatFactoryExports, 'createHelpClass'> & {
  evaluateDependencies: typeof evaluateDependencies;
} = {
  evaluateDependencies,
  createHelpClass: compatCreateHelpClass,
};

type HelpFactoryDependencies = {
  typed: (
    name: string,
    signatures: { any: (search: unknown) => unknown }
  ) => (search: unknown) => unknown;
  mathWithTransform: Record<string, unknown>;
  Help: new (doc: unknown) => unknown;
};

const createHelp: ConstructorFactory<(search: unknown) => unknown> = /* #__PURE__ */ factory(
  'help',
  ['typed', 'mathWithTransform', 'Help'],
  ({ typed, mathWithTransform, Help }: HelpFactoryDependencies) =>
    typed('help', {
      any: (search) => new Help(compatHelpDocForSearch(search, mathWithTransform)),
    })
);

const helpDependencies: {
  HelpDependencies: typeof HelpDependencies;
  typedDependencies: typeof typedDependencies;
  createHelp: typeof createHelp;
} = { HelpDependencies, typedDependencies, createHelp };

const compatCreateBigint: CompatFactoryExports['createBigint'] = factories.createBigint;
const bigintDependencies: UnaryBundle<'createBigint'> = {
  typedDependencies,
  createBigint: compatCreateBigint,
};

const compatCreateBoolean: CompatFactoryExports['createBoolean'] = factories.createBoolean;
const booleanDependencies: UnaryBundle<'createBoolean'> = {
  typedDependencies,
  createBoolean: compatCreateBoolean,
};

const compatCreateString: CompatFactoryExports['createString'] = factories.createString;
const stringDependencies: UnaryBundle<'createString'> = {
  typedDependencies,
  createString: compatCreateString,
};

const createVersion: ConstructorFactory<string> = /* #__PURE__ */ factory(
  'version',
  [],
  () => instanceSymbols.version
);
const versionDependencies: { createVersion: typeof createVersion } = { createVersion };

const createReviver: ConstructorFactory<(_key: string, value: unknown) => unknown> =
  /* #__PURE__ */ factory(
    'reviver',
    ['classes'],
    ({ classes }: { classes: Record<string, unknown> }) =>
      function reviver(_key: string, value: unknown): unknown {
        return reviveWithClasses(value, classes);
      }
  );
const reviverDependencies: { createReviver: typeof createReviver } = { createReviver };

const compatCreateSimplifyCore: CompatFactoryExports['createSimplifyCore'] =
  factories.createSimplifyCore;
const simplifyCoreDependencies: UnaryBundle<'createSimplifyCore'> & {
  AccessorNodeDependencies: typeof AccessorNodeDependencies;
  ArrayNodeDependencies: typeof ArrayNodeDependencies;
  ConstantNodeDependencies: typeof ConstantNodeDependencies;
  FunctionNodeDependencies: typeof FunctionNodeDependencies;
  IndexNodeDependencies: typeof IndexNodeDependencies;
  ObjectNodeDependencies: typeof ObjectNodeDependencies;
  OperatorNodeDependencies: typeof OperatorNodeDependencies;
  ParenthesisNodeDependencies: typeof ParenthesisNodeDependencies;
  SymbolNodeDependencies: typeof SymbolNodeDependencies;
  addDependencies: typeof addDependencies;
  divideDependencies: typeof divideDependencies;
  equalDependencies: typeof equalDependencies;
  isZeroDependencies: typeof isZeroDependencies;
  multiplyDependencies: typeof multiplyDependencies;
  parseDependencies: typeof parseDependencies;
  powDependencies: typeof powDependencies;
  subtractDependencies: typeof subtractDependencies;
} = {
  AccessorNodeDependencies,
  ArrayNodeDependencies,
  ConstantNodeDependencies,
  FunctionNodeDependencies,
  IndexNodeDependencies,
  ObjectNodeDependencies,
  OperatorNodeDependencies,
  ParenthesisNodeDependencies,
  SymbolNodeDependencies,
  addDependencies,
  divideDependencies,
  equalDependencies,
  isZeroDependencies,
  multiplyDependencies,
  parseDependencies,
  powDependencies,
  subtractDependencies,
  typedDependencies,
  createSimplifyCore: compatCreateSimplifyCore,
};

// #1790: the mathjs factory writes a negative Fraction as mathjs does under a BigNumber config.
const compatCreateSimplifyConstant: CompatFactoryExports['createSimplifyConstant'] =
  factories.createReferenceSimplifyConstant;
const simplifyConstantDependencies: UnaryBundle<'createSimplifyConstant'> & {
  bignumberDependencies: typeof bignumberDependencies;
  fractionDependencies: typeof fractionDependencies;
  AccessorNodeDependencies: typeof AccessorNodeDependencies;
  ArrayNodeDependencies: typeof ArrayNodeDependencies;
  ConstantNodeDependencies: typeof ConstantNodeDependencies;
  FunctionNodeDependencies: typeof FunctionNodeDependencies;
  IndexNodeDependencies: typeof IndexNodeDependencies;
  ObjectNodeDependencies: typeof ObjectNodeDependencies;
  OperatorNodeDependencies: typeof OperatorNodeDependencies;
  SymbolNodeDependencies: typeof SymbolNodeDependencies;
  isBoundedDependencies: typeof isBoundedDependencies;
  matrixDependencies: typeof matrixDependencies;
} = {
  bignumberDependencies,
  fractionDependencies,
  AccessorNodeDependencies,
  ArrayNodeDependencies,
  ConstantNodeDependencies,
  FunctionNodeDependencies,
  IndexNodeDependencies,
  ObjectNodeDependencies,
  OperatorNodeDependencies,
  SymbolNodeDependencies,
  isBoundedDependencies,
  matrixDependencies,
  typedDependencies,
  createSimplifyConstant: compatCreateSimplifyConstant,
};

// #1790: the mathjs factory is the rule list alone, without the native canonical forms.
const compatCreateSimplify: CompatFactoryExports['createSimplify'] =
  factories.createRuleListSimplify;
const simplifyDependencies: UnaryBundle<'createSimplify'> & {
  AccessorNodeDependencies: typeof AccessorNodeDependencies;
  ArrayNodeDependencies: typeof ArrayNodeDependencies;
  ConstantNodeDependencies: typeof ConstantNodeDependencies;
  FunctionNodeDependencies: typeof FunctionNodeDependencies;
  IndexNodeDependencies: typeof IndexNodeDependencies;
  ObjectNodeDependencies: typeof ObjectNodeDependencies;
  OperatorNodeDependencies: typeof OperatorNodeDependencies;
  ParenthesisNodeDependencies: typeof ParenthesisNodeDependencies;
  SymbolNodeDependencies: typeof SymbolNodeDependencies;
  equalDependencies: typeof equalDependencies;
  parseDependencies: typeof parseDependencies;
  replacerDependencies: typeof replacerDependencies;
  resolveDependencies: typeof resolveDependencies;
  simplifyConstantDependencies: typeof simplifyConstantDependencies;
  simplifyCoreDependencies: typeof simplifyCoreDependencies;
} = {
  AccessorNodeDependencies,
  ArrayNodeDependencies,
  ConstantNodeDependencies,
  FunctionNodeDependencies,
  IndexNodeDependencies,
  ObjectNodeDependencies,
  OperatorNodeDependencies,
  ParenthesisNodeDependencies,
  SymbolNodeDependencies,
  equalDependencies,
  parseDependencies,
  replacerDependencies,
  resolveDependencies,
  simplifyConstantDependencies,
  simplifyCoreDependencies,
  typedDependencies,
  createSimplify: compatCreateSimplify,
};

const compatCreateSymbolicEqual = /* #__PURE__ */ factory(
  factories.createSymbolicEqual.fn,
  factories.createSymbolicEqual.dependencies,
  (scope: Record<string, unknown>) =>
    createCompatSymbolicEqual(
      scope as typeof scope & Parameters<typeof createCompatSymbolicEqual>[0]
    )
) as CompatFactoryExports['createSymbolicEqual'];
const symbolicEqualDependencies: UnaryBundle<'createSymbolicEqual'> & {
  OperatorNodeDependencies: typeof OperatorNodeDependencies;
  parseDependencies: typeof parseDependencies;
  simplifyDependencies: typeof simplifyDependencies;
} = {
  OperatorNodeDependencies,
  parseDependencies,
  simplifyDependencies,
  typedDependencies,
  createSymbolicEqual: compatCreateSymbolicEqual,
};

const compatCreateDerivative: CompatFactoryExports['createDerivative'] = factories.createDerivative;
const derivativeDependencies: UnaryBundle<'createDerivative'> & {
  ConstantNodeDependencies: typeof ConstantNodeDependencies;
  FunctionNodeDependencies: typeof FunctionNodeDependencies;
  OperatorNodeDependencies: typeof OperatorNodeDependencies;
  ParenthesisNodeDependencies: typeof ParenthesisNodeDependencies;
  SymbolNodeDependencies: typeof SymbolNodeDependencies;
  equalDependencies: typeof equalDependencies;
  isZeroDependencies: typeof isZeroDependencies;
  numericDependencies: typeof numericDependencies;
  parseDependencies: typeof parseDependencies;
  simplifyDependencies: typeof simplifyDependencies;
} = {
  ConstantNodeDependencies,
  FunctionNodeDependencies,
  OperatorNodeDependencies,
  ParenthesisNodeDependencies,
  SymbolNodeDependencies,
  equalDependencies,
  isZeroDependencies,
  numericDependencies,
  parseDependencies,
  simplifyDependencies,
  typedDependencies,
  createDerivative: compatCreateDerivative,
};

// #1846: the mathjs factory is the rule engine alone, without the native exact reader.
const compatCreateRationalize: CompatFactoryExports['createRationalize'] =
  factories.createRuleEngineRationalize;
const rationalizeDependencies: UnaryBundle<'createRationalize'> & {
  bignumberDependencies: typeof bignumberDependencies;
  fractionDependencies: typeof fractionDependencies;
  AccessorNodeDependencies: typeof AccessorNodeDependencies;
  ArrayNodeDependencies: typeof ArrayNodeDependencies;
  ConstantNodeDependencies: typeof ConstantNodeDependencies;
  FunctionNodeDependencies: typeof FunctionNodeDependencies;
  IndexNodeDependencies: typeof IndexNodeDependencies;
  ObjectNodeDependencies: typeof ObjectNodeDependencies;
  OperatorNodeDependencies: typeof OperatorNodeDependencies;
  ParenthesisNodeDependencies: typeof ParenthesisNodeDependencies;
  SymbolNodeDependencies: typeof SymbolNodeDependencies;
  addDependencies: typeof addDependencies;
  divideDependencies: typeof divideDependencies;
  equalDependencies: typeof equalDependencies;
  isZeroDependencies: typeof isZeroDependencies;
  matrixDependencies: typeof matrixDependencies;
  multiplyDependencies: typeof multiplyDependencies;
  parseDependencies: typeof parseDependencies;
  powDependencies: typeof powDependencies;
  simplifyDependencies: typeof simplifyDependencies;
  simplifyConstantDependencies: typeof simplifyConstantDependencies;
  simplifyCoreDependencies: typeof simplifyCoreDependencies;
  subtractDependencies: typeof subtractDependencies;
} = {
  bignumberDependencies,
  fractionDependencies,
  AccessorNodeDependencies,
  ArrayNodeDependencies,
  ConstantNodeDependencies,
  FunctionNodeDependencies,
  IndexNodeDependencies,
  ObjectNodeDependencies,
  OperatorNodeDependencies,
  ParenthesisNodeDependencies,
  SymbolNodeDependencies,
  addDependencies,
  divideDependencies,
  equalDependencies,
  isZeroDependencies,
  matrixDependencies,
  multiplyDependencies,
  parseDependencies,
  powDependencies,
  simplifyDependencies,
  simplifyConstantDependencies,
  simplifyCoreDependencies,
  subtractDependencies,
  typedDependencies,
  createRationalize: compatCreateRationalize,
};

const compatCreateGamma: CompatFactoryExports['createGamma'] =
  /* #__PURE__ */ withSelectedSignatureEdits(factories.createGamma);
const gammaDependencies: UnaryBundle<'createGamma'> & {
  BigNumberDependencies: typeof BigNumberDependencies;
  ComplexDependencies: typeof ComplexDependencies;
  multiplyScalarDependencies: typeof multiplyScalarDependencies;
  powDependencies: typeof powDependencies;
} = {
  BigNumberDependencies,
  ComplexDependencies,
  multiplyScalarDependencies,
  powDependencies,
  typedDependencies,
  createGamma: compatCreateGamma,
};

const compatCreateFactorial: CompatFactoryExports['createFactorial'] =
  /* #__PURE__ */ withSelectedSignatureEdits(factories.createFactorial, ['typed', 'gamma']);
const factorialDependencies: UnaryBundle<'createFactorial'> & {
  gammaDependencies: typeof gammaDependencies;
} = {
  gammaDependencies,
  typedDependencies,
  createFactorial: compatCreateFactorial,
};

const compatCreateLusolve: CompatFactoryExports['createLusolve'] = /* #__PURE__ */ projectFactory(
  scopedLusolve
) as CompatFactoryExports['createLusolve'];
const lusolveDependencies: UnaryBundle<'createLusolve'> & {
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  lsolveDependencies: typeof lsolveDependencies;
  lupDependencies: typeof lupDependencies;
  matrixDependencies: typeof matrixDependencies;
  sluDependencies: typeof sluDependencies;
  usolveDependencies: typeof usolveDependencies;
} = {
  DenseMatrixDependencies,
  lsolveDependencies,
  lupDependencies,
  matrixDependencies,
  sluDependencies,
  typedDependencies,
  usolveDependencies,
  createLusolve: compatCreateLusolve,
};

const compatCreateSolveODE: CompatFactoryExports['createSolveODE'] =
  /* #__PURE__ */ projectFactory(createCompatSolveODE);
const solveODEDependencies: UnaryBundle<'createSolveODE'> & {
  absDependencies: typeof absDependencies;
  addDependencies: typeof addDependencies;
  bignumberDependencies: typeof bignumberDependencies;
  divideDependencies: typeof divideDependencies;
  isNegativeDependencies: typeof isNegativeDependencies;
  isPositiveDependencies: typeof isPositiveDependencies;
  largerDependencies: typeof largerDependencies;
  mapDependencies: typeof mapDependencies;
  matrixDependencies: typeof matrixDependencies;
  maxDependencies: typeof maxDependencies;
  multiplyDependencies: typeof multiplyDependencies;
  smallerDependencies: typeof smallerDependencies;
  subtractDependencies: typeof subtractDependencies;
  unaryMinusDependencies: typeof unaryMinusDependencies;
} = {
  absDependencies,
  addDependencies,
  bignumberDependencies,
  divideDependencies,
  isNegativeDependencies,
  isPositiveDependencies,
  largerDependencies,
  mapDependencies,
  matrixDependencies,
  maxDependencies,
  multiplyDependencies,
  smallerDependencies,
  subtractDependencies,
  typedDependencies,
  unaryMinusDependencies,
  createSolveODE: compatCreateSolveODE,
};

const compatCreatePermutations: CompatFactoryExports['createPermutations'] =
  factories.createPermutations;
const permutationsDependencies: UnaryBundle<'createPermutations'> & {
  factorialDependencies: typeof factorialDependencies;
} = {
  factorialDependencies,
  typedDependencies,
  createPermutations: compatCreatePermutations,
};

const compatCreateCatalan: CompatFactoryExports['createCatalan'] = factories.createCatalan;
const catalanDependencies: UnaryBundle<'createCatalan'> & {
  bigintDependencies: typeof bigintDependencies;
  bignumberDependencies: typeof bignumberDependencies;
  divideScalarDependencies: typeof divideScalarDependencies;
  isIntegerDependencies: typeof isIntegerDependencies;
  isNegativeDependencies: typeof isNegativeDependencies;
  multiplyScalarDependencies: typeof multiplyScalarDependencies;
  numberDependencies: typeof numberDependencies;
  typeOfDependencies: typeof typeOfDependencies;
} = {
  bigintDependencies,
  bignumberDependencies,
  divideScalarDependencies,
  isIntegerDependencies,
  isNegativeDependencies,
  multiplyScalarDependencies,
  numberDependencies,
  typeOfDependencies,
  typedDependencies,
  createCatalan: compatCreateCatalan,
};

const compatCreateMultinomial: CompatFactoryExports['createMultinomial'] =
  /* #__PURE__ */ withSelectedSignatureEdits(factories.createMultinomial);
const multinomialDependencies: UnaryBundle<'createMultinomial'> & {
  addDependencies: typeof addDependencies;
  combinationsDependencies: typeof combinationsDependencies;
  isIntegerDependencies: typeof isIntegerDependencies;
  isNegativeDependencies: typeof isNegativeDependencies;
  multiplyDependencies: typeof multiplyDependencies;
  sizeDependencies: typeof sizeDependencies;
} = {
  addDependencies,
  combinationsDependencies,
  isIntegerDependencies,
  isNegativeDependencies,
  multiplyDependencies,
  sizeDependencies,
  typedDependencies,
  createMultinomial: compatCreateMultinomial,
};

const compatCreateStirlingS2: CompatFactoryExports['createStirlingS2'] =
  /* #__PURE__ */ withSelectedSignatureEdits(factories.createStirlingS2);
const stirlingS2Dependencies: UnaryBundle<'createStirlingS2'> & {
  bigintDependencies: typeof bigintDependencies;
  bignumberDependencies: typeof bignumberDependencies;
  addScalarDependencies: typeof addScalarDependencies;
  combinationsDependencies: typeof combinationsDependencies;
  divideScalarDependencies: typeof divideScalarDependencies;
  factorialDependencies: typeof factorialDependencies;
  isIntegerDependencies: typeof isIntegerDependencies;
  isNegativeDependencies: typeof isNegativeDependencies;
  largerDependencies: typeof largerDependencies;
  multiplyScalarDependencies: typeof multiplyScalarDependencies;
  numberDependencies: typeof numberDependencies;
  powDependencies: typeof powDependencies;
  subtractScalarDependencies: typeof subtractScalarDependencies;
  typeOfDependencies: typeof typeOfDependencies;
} = {
  bigintDependencies,
  bignumberDependencies,
  addScalarDependencies,
  combinationsDependencies,
  divideScalarDependencies,
  factorialDependencies,
  isIntegerDependencies,
  isNegativeDependencies,
  largerDependencies,
  multiplyScalarDependencies,
  numberDependencies,
  powDependencies,
  subtractScalarDependencies,
  typeOfDependencies,
  typedDependencies,
  createStirlingS2: compatCreateStirlingS2,
};

const compatCreateBellNumbers: CompatFactoryExports['createBellNumbers'] =
  factories.createBellNumbers;
const bellNumbersDependencies: UnaryBundle<'createBellNumbers'> & {
  addScalarDependencies: typeof addScalarDependencies;
  isIntegerDependencies: typeof isIntegerDependencies;
  isNegativeDependencies: typeof isNegativeDependencies;
  stirlingS2Dependencies: typeof stirlingS2Dependencies;
} = {
  addScalarDependencies,
  isIntegerDependencies,
  isNegativeDependencies,
  stirlingS2Dependencies,
  typedDependencies,
  createBellNumbers: compatCreateBellNumbers,
};

const compatCreateFft: CompatFactoryExports['createFft'] = factories.createFft;

const compatCreateIfft: CompatFactoryExports['createIfft'] = factories.createIfft;

const compatCreateSqrtm: CompatFactoryExports['createSqrtm'] = factories.createSqrtm;
const sqrtmDependencies: UnaryBundle<'createSqrtm'> & {
  absDependencies: typeof absDependencies;
  addDependencies: typeof addDependencies;
  identityDependencies: typeof identityDependencies;
  invDependencies: typeof invDependencies;
  mapDependencies: typeof mapDependencies;
  maxDependencies: typeof maxDependencies;
  multiplyDependencies: typeof multiplyDependencies;
  sizeDependencies: typeof sizeDependencies;
  sqrtDependencies: typeof sqrtDependencies;
  subtractDependencies: typeof subtractDependencies;
} = {
  absDependencies,
  addDependencies,
  identityDependencies,
  invDependencies,
  mapDependencies,
  maxDependencies,
  multiplyDependencies,
  sizeDependencies,
  sqrtDependencies,
  subtractDependencies,
  typedDependencies,
  createSqrtm: compatCreateSqrtm,
};

function withSelectedMedianErrors<
  Factory extends (...args: never[]) => (...args: never[]) => unknown,
>(native: Factory, displayName: string): Factory {
  return withSelectedCallErrors(
    native,
    (error) => {
      if (error instanceof Error) {
        const match = /^Cannot convert "([\s\S]*)" to a number$/.exec(error.message);
        if (match) return new SyntaxError(`String "${match[1]}" is not a valid number`);
      }
      return error;
    },
    (result, args) => {
      const [input] = args;
      if (Number.isNaN(result) && args.length === 1 && isEmptyStatisticsInput(input)) {
        throw new Error(`Cannot calculate ${displayName} of an empty array`);
      }
      return result;
    }
  );
}

const compatCreateMedian: CompatFactoryExports['createMedian'] =
  /* #__PURE__ */ withSelectedMedianErrors(
    /* #__PURE__ */ factory(
      factories.createMedian.fn,
      ['typed', 'add', 'unaryPlus', 'divide', 'compare', 'partitionSelect'],
      (scope: Record<string, unknown>) =>
        createCompatMedian((name) => scope[name]) as ReturnType<
          CompatFactoryExports['createMedian']
        >
    ),
    'median'
  );
const medianDependencies: UnaryBundle<'createMedian'> & {
  addDependencies: typeof addDependencies;
  compareDependencies: typeof compareDependencies;
  divideDependencies: typeof divideDependencies;
  partitionSelectDependencies: typeof partitionSelectDependencies;
  unaryPlusDependencies: typeof unaryPlusDependencies;
} = {
  addDependencies,
  compareDependencies,
  divideDependencies,
  partitionSelectDependencies,
  typedDependencies,
  unaryPlusDependencies,
  createMedian: compatCreateMedian,
};

const compatCreateMad: CompatFactoryExports['createMad'] =
  /* #__PURE__ */ withSelectedSignatureEdits(factories.createMad, [
    'typed',
    'abs',
    'map',
    'median',
    'subtract',
  ]);
const madDependencies: UnaryBundle<'createMad'> & {
  absDependencies: typeof absDependencies;
  mapDependencies: typeof mapDependencies;
  medianDependencies: typeof medianDependencies;
  subtractDependencies: typeof subtractDependencies;
} = {
  absDependencies,
  mapDependencies,
  medianDependencies,
  subtractDependencies,
  typedDependencies,
  createMad: compatCreateMad,
};

const compatCreateVariance: CompatFactoryExports['createVariance'] = factories.createVariance;
const varianceDependencies: UnaryBundle<'createVariance'> & {
  addDependencies: typeof addDependencies;
  divideDependencies: typeof divideDependencies;
  isNaNDependencies: typeof isNaNDependencies;
  mapSlicesDependencies: typeof mapSlicesDependencies;
  multiplyDependencies: typeof multiplyDependencies;
  subtractDependencies: typeof subtractDependencies;
} = {
  addDependencies,
  divideDependencies,
  isNaNDependencies,
  mapSlicesDependencies,
  multiplyDependencies,
  subtractDependencies,
  typedDependencies,
  createVariance: compatCreateVariance,
};

const compatCreateStd: CompatFactoryExports['createStd'] = factories.createStd;
const stdDependencies: UnaryBundle<'createStd'> & {
  mapDependencies: typeof mapDependencies;
  sqrtDependencies: typeof sqrtDependencies;
  varianceDependencies: typeof varianceDependencies;
} = {
  mapDependencies,
  sqrtDependencies,
  typedDependencies,
  varianceDependencies,
  createStd: compatCreateStd,
};

const compatCreateQuantileSeq: CompatFactoryExports['createQuantileSeq'] = /* #__PURE__ */ factory(
  factories.createQuantileSeq.fn,
  factories.createQuantileSeq.dependencies,
  (scope: Record<string, unknown>) =>
    createCompatQuantileSeq((name) => scope[name]) as ReturnType<
      CompatFactoryExports['createQuantileSeq']
    >
);
const quantileSeqDependencies: UnaryBundle<'createQuantileSeq'> & {
  bignumberDependencies: typeof bignumberDependencies;
  addDependencies: typeof addDependencies;
  compareDependencies: typeof compareDependencies;
  divideDependencies: typeof divideDependencies;
  isIntegerDependencies: typeof isIntegerDependencies;
  largerDependencies: typeof largerDependencies;
  mapSlicesDependencies: typeof mapSlicesDependencies;
  multiplyDependencies: typeof multiplyDependencies;
  partitionSelectDependencies: typeof partitionSelectDependencies;
  smallerDependencies: typeof smallerDependencies;
  smallerEqDependencies: typeof smallerEqDependencies;
  subtractDependencies: typeof subtractDependencies;
} = {
  bignumberDependencies,
  addDependencies,
  compareDependencies,
  divideDependencies,
  isIntegerDependencies,
  largerDependencies,
  mapSlicesDependencies,
  multiplyDependencies,
  partitionSelectDependencies,
  smallerDependencies,
  smallerEqDependencies,
  subtractDependencies,
  typedDependencies,
  createQuantileSeq: compatCreateQuantileSeq,
};

const nativeQuantileTransform = factories.createQuantileSeqTransform;
const compatCreateQuantileSeqTransform = /* #__PURE__ */ factory(
  nativeQuantileTransform.fn,
  nativeQuantileTransform.dependencies,
  (scope: Parameters<typeof nativeQuantileTransform>[0]) =>
    nativeQuantileTransform({
      ...scope,
      typed: withQuantileTransformSignatures(
        scope.typed as Parameters<typeof withQuantileTransformSignatures>[0]
      ) as typeof scope.typed,
    }),
  nativeQuantileTransform.meta
) as CompatFactoryExports['createQuantileSeqTransform'];
const quantileSeqTransformDependencies: UnaryBundle<'createQuantileSeqTransform'> & {
  addDependencies: typeof addDependencies;
  bignumberDependencies: typeof bignumberDependencies;
  compareDependencies: typeof compareDependencies;
  divideDependencies: typeof divideDependencies;
  isIntegerDependencies: typeof isIntegerDependencies;
  largerDependencies: typeof largerDependencies;
  mapSlicesDependencies: typeof mapSlicesDependencies;
  multiplyDependencies: typeof multiplyDependencies;
  partitionSelectDependencies: typeof partitionSelectDependencies;
  smallerDependencies: typeof smallerDependencies;
  smallerEqDependencies: typeof smallerEqDependencies;
  subtractDependencies: typeof subtractDependencies;
} = {
  addDependencies,
  bignumberDependencies,
  compareDependencies,
  divideDependencies,
  isIntegerDependencies,
  largerDependencies,
  mapSlicesDependencies,
  multiplyDependencies,
  partitionSelectDependencies,
  smallerDependencies,
  smallerEqDependencies,
  subtractDependencies,
  typedDependencies,
  createQuantileSeqTransform: compatCreateQuantileSeqTransform,
};

const compatCreateVarianceTransform: CompatFactoryExports['createVarianceTransform'] =
  factories.createVarianceTransform;
const varianceTransformDependencies: UnaryBundle<'createVarianceTransform'> & {
  addDependencies: typeof addDependencies;
  divideDependencies: typeof divideDependencies;
  isNaNDependencies: typeof isNaNDependencies;
  mapSlicesDependencies: typeof mapSlicesDependencies;
  multiplyDependencies: typeof multiplyDependencies;
  subtractDependencies: typeof subtractDependencies;
} = {
  addDependencies,
  divideDependencies,
  isNaNDependencies,
  mapSlicesDependencies,
  multiplyDependencies,
  subtractDependencies,
  typedDependencies,
  createVarianceTransform: compatCreateVarianceTransform,
};

const compatCreateStdTransform: CompatFactoryExports['createStdTransform'] =
  factories.createStdTransform;
const stdTransformDependencies: UnaryBundle<'createStdTransform'> & {
  mapDependencies: typeof mapDependencies;
  sqrtDependencies: typeof sqrtDependencies;
  varianceDependencies: typeof varianceDependencies;
} = {
  mapDependencies,
  sqrtDependencies,
  typedDependencies,
  varianceDependencies,
  createStdTransform: compatCreateStdTransform,
};

const compatCreateCorr: CompatFactoryExports['createCorr'] = factories.createCorr;
const corrDependencies: UnaryBundle<'createCorr'> & {
  addDependencies: typeof addDependencies;
  divideDependencies: typeof divideDependencies;
  matrixDependencies: typeof matrixDependencies;
  meanDependencies: typeof meanDependencies;
  multiplyDependencies: typeof multiplyDependencies;
  powDependencies: typeof powDependencies;
  sqrtDependencies: typeof sqrtDependencies;
  subtractDependencies: typeof subtractDependencies;
  sumDependencies: typeof sumDependencies;
} = {
  addDependencies,
  divideDependencies,
  matrixDependencies,
  meanDependencies,
  multiplyDependencies,
  powDependencies,
  sqrtDependencies,
  subtractDependencies,
  sumDependencies,
  typedDependencies,
  createCorr: compatCreateCorr,
};

const compatCreateXgcd: CompatFactoryExports['createXgcd'] = factories.createXgcd;
const xgcdDependencies: UnaryBundle<'createXgcd'> & {
  BigNumberDependencies: typeof BigNumberDependencies;
  matrixDependencies: typeof matrixDependencies;
} = {
  BigNumberDependencies,
  matrixDependencies,
  typedDependencies,
  createXgcd: compatCreateXgcd,
};

const compatCreateInvmod: CompatFactoryExports['createInvmod'] = factories.createInvmod;
const invmodDependencies: UnaryBundle<'createInvmod'> & {
  BigNumberDependencies: typeof BigNumberDependencies;
  equalScalarDependencies: typeof equalScalarDependencies;
  isIntegerDependencies: typeof isIntegerDependencies;
  isZeroDependencies: typeof isZeroDependencies;
  modDependencies: typeof modDependencies;
  xgcdDependencies: typeof xgcdDependencies;
} = {
  BigNumberDependencies,
  equalScalarDependencies,
  isIntegerDependencies,
  isZeroDependencies,
  modDependencies,
  typedDependencies,
  xgcdDependencies,
  createInvmod: compatCreateInvmod,
};

const compatCreateEigs: CompatFactoryExports['createEigs'] = factories.createEigs;
const eigsDependencies: UnaryBundle<'createEigs'> & {
  absDependencies: typeof absDependencies;
  addDependencies: typeof addDependencies;
  addScalarDependencies: typeof addScalarDependencies;
  atanDependencies: typeof atanDependencies;
  bignumberDependencies: typeof bignumberDependencies;
  columnDependencies: typeof columnDependencies;
  complexDependencies: typeof complexDependencies;
  cosDependencies: typeof cosDependencies;
  diagDependencies: typeof diagDependencies;
  divideScalarDependencies: typeof divideScalarDependencies;
  dotDependencies: typeof dotDependencies;
  equalScalarDependencies: typeof equalScalarDependencies;
  flattenDependencies: typeof flattenDependencies;
  imDependencies: typeof imDependencies;
  invDependencies: typeof invDependencies;
  isZeroDependencies: typeof isZeroDependencies;
  largerDependencies: typeof largerDependencies;
  matrixDependencies: typeof matrixDependencies;
  matrixFromColumnsDependencies: typeof matrixFromColumnsDependencies;
  multiplyDependencies: typeof multiplyDependencies;
  multiplyScalarDependencies: typeof multiplyScalarDependencies;
  numberDependencies: typeof numberDependencies;
  qrDependencies: typeof qrDependencies;
  reDependencies: typeof reDependencies;
  reshapeDependencies: typeof reshapeDependencies;
  sinDependencies: typeof sinDependencies;
  sizeDependencies: typeof sizeDependencies;
  smallerDependencies: typeof smallerDependencies;
  sqrtDependencies: typeof sqrtDependencies;
  subtractDependencies: typeof subtractDependencies;
  usolveDependencies: typeof usolveDependencies;
  usolveAllDependencies: typeof usolveAllDependencies;
} = {
  absDependencies,
  addDependencies,
  addScalarDependencies,
  atanDependencies,
  bignumberDependencies,
  columnDependencies,
  complexDependencies,
  cosDependencies,
  diagDependencies,
  divideScalarDependencies,
  dotDependencies,
  equalScalarDependencies,
  flattenDependencies,
  imDependencies,
  invDependencies,
  isZeroDependencies,
  largerDependencies,
  matrixDependencies,
  matrixFromColumnsDependencies,
  multiplyDependencies,
  multiplyScalarDependencies,
  numberDependencies,
  qrDependencies,
  reDependencies,
  reshapeDependencies,
  sinDependencies,
  sizeDependencies,
  smallerDependencies,
  sqrtDependencies,
  subtractDependencies,
  typedDependencies,
  usolveDependencies,
  usolveAllDependencies,
  createEigs: compatCreateEigs,
};

const compatCreateNorm: CompatFactoryExports['createNorm'] = factories.createNorm;
const normDependencies: UnaryBundle<'createNorm'> & {
  absDependencies: typeof absDependencies;
  addDependencies: typeof addDependencies;
  conjDependencies: typeof conjDependencies;
  ctransposeDependencies: typeof ctransposeDependencies;
  eigsDependencies: typeof eigsDependencies;
  isZeroDependencies: typeof isZeroDependencies;
  largerDependencies: typeof largerDependencies;
  matrixDependencies: typeof matrixDependencies;
  multiplyDependencies: typeof multiplyDependencies;
  powDependencies: typeof powDependencies;
  smallerDependencies: typeof smallerDependencies;
  sqrtDependencies: typeof sqrtDependencies;
} = {
  absDependencies,
  addDependencies,
  conjDependencies,
  ctransposeDependencies,
  eigsDependencies,
  isZeroDependencies,
  largerDependencies,
  matrixDependencies,
  multiplyDependencies,
  powDependencies,
  smallerDependencies,
  sqrtDependencies,
  typedDependencies,
  createNorm: compatCreateNorm,
};

const compatCreateRotationMatrix: CompatFactoryExports['createRotationMatrix'] =
  factories.createRotationMatrix;
const rotationMatrixDependencies: UnaryBundle<'createRotationMatrix'> & {
  BigNumberDependencies: typeof BigNumberDependencies;
  DenseMatrixDependencies: typeof DenseMatrixDependencies;
  SparseMatrixDependencies: typeof SparseMatrixDependencies;
  addScalarDependencies: typeof addScalarDependencies;
  cosDependencies: typeof cosDependencies;
  matrixDependencies: typeof matrixDependencies;
  multiplyScalarDependencies: typeof multiplyScalarDependencies;
  normDependencies: typeof normDependencies;
  sinDependencies: typeof sinDependencies;
  unaryMinusDependencies: typeof unaryMinusDependencies;
} = {
  BigNumberDependencies,
  DenseMatrixDependencies,
  SparseMatrixDependencies,
  addScalarDependencies,
  cosDependencies,
  matrixDependencies,
  multiplyScalarDependencies,
  normDependencies,
  sinDependencies,
  typedDependencies,
  unaryMinusDependencies,
  createRotationMatrix: compatCreateRotationMatrix,
};

const compatCreateRotate: CompatFactoryExports['createRotate'] = factories.createRotate;
const rotateDependencies: UnaryBundle<'createRotate'> & {
  multiplyDependencies: typeof multiplyDependencies;
  rotationMatrixDependencies: typeof rotationMatrixDependencies;
} = {
  multiplyDependencies,
  rotationMatrixDependencies,
  typedDependencies,
  createRotate: compatCreateRotate,
};

const compatCreateSchur: CompatFactoryExports['createSchur'] = factories.createSchur;
const schurDependencies: UnaryBundle<'createSchur'> & {
  identityDependencies: typeof identityDependencies;
  matrixDependencies: typeof matrixDependencies;
  multiplyDependencies: typeof multiplyDependencies;
  normDependencies: typeof normDependencies;
  qrDependencies: typeof qrDependencies;
  subtractDependencies: typeof subtractDependencies;
} = {
  identityDependencies,
  matrixDependencies,
  multiplyDependencies,
  normDependencies,
  qrDependencies,
  subtractDependencies,
  typedDependencies,
  createSchur: compatCreateSchur,
};

const compatCreateSylvester: CompatFactoryExports['createSylvester'] = factories.createSylvester;
const sylvesterDependencies: UnaryBundle<'createSylvester'> & {
  absDependencies: typeof absDependencies;
  addDependencies: typeof addDependencies;
  concatDependencies: typeof concatDependencies;
  identityDependencies: typeof identityDependencies;
  indexDependencies: typeof indexDependencies;
  lusolveDependencies: typeof lusolveDependencies;
  matrixDependencies: typeof matrixDependencies;
  matrixFromColumnsDependencies: typeof matrixFromColumnsDependencies;
  multiplyDependencies: typeof multiplyDependencies;
  rangeDependencies: typeof rangeDependencies;
  schurDependencies: typeof schurDependencies;
  subsetDependencies: typeof subsetDependencies;
  subtractDependencies: typeof subtractDependencies;
  transposeDependencies: typeof transposeDependencies;
} = {
  absDependencies,
  addDependencies,
  concatDependencies,
  identityDependencies,
  indexDependencies,
  lusolveDependencies,
  matrixDependencies,
  matrixFromColumnsDependencies,
  multiplyDependencies,
  rangeDependencies,
  schurDependencies,
  subsetDependencies,
  subtractDependencies,
  transposeDependencies,
  typedDependencies,
  createSylvester: compatCreateSylvester,
};

const compatCreateLyap: CompatFactoryExports['createLyap'] = factories.createLyap;
const lyapDependencies: UnaryBundle<'createLyap'> & {
  matrixDependencies: typeof matrixDependencies;
  multiplyDependencies: typeof multiplyDependencies;
  sylvesterDependencies: typeof sylvesterDependencies;
  transposeDependencies: typeof transposeDependencies;
} = {
  matrixDependencies,
  multiplyDependencies,
  sylvesterDependencies,
  transposeDependencies,
  typedDependencies,
  createLyap: compatCreateLyap,
};

const compatCreateZeta: CompatFactoryExports['createZeta'] =
  /* #__PURE__ */ withSelectedSignatureEdits(factories.createZeta);
const compatCreateExpm: CompatFactoryExports['createExpm'] = factories.createExpm;
const expmDependencies: UnaryBundle<'createExpm'> & {
  absDependencies: typeof absDependencies;
  addDependencies: typeof addDependencies;
  identityDependencies: typeof identityDependencies;
  invDependencies: typeof invDependencies;
  multiplyDependencies: typeof multiplyDependencies;
} = {
  absDependencies,
  addDependencies,
  identityDependencies,
  invDependencies,
  multiplyDependencies,
  typedDependencies,
  createExpm: compatCreateExpm,
};

export {
  BigNumberDependencies,
  ComplexDependencies,
  DenseMatrixDependencies,
  FractionDependencies,
  MatrixDependencies,
  createBigNumberClass,
  createComplexClass,
  createDenseMatrixClass,
  createFractionClass,
  createMatrixClass,
  compatCreateAcos as createAcos,
  compatCreateAcosh as createAcosh,
  compatCreateAcot as createAcot,
  compatCreateAcoth as createAcoth,
  compatCreateAcsc as createAcsc,
  compatCreateAcsch as createAcsch,
  compatCreateAsec as createAsec,
  compatCreateAsech as createAsech,
  compatCreateAsin as createAsin,
  compatCreateAsinh as createAsinh,
  compatCreateAtan as createAtan,
  compatCreateAtanh as createAtanh,
  compatCreateCos as createCos,
  compatCreateCosh as createCosh,
  compatCreateCot as createCot,
  compatCreateCoth as createCoth,
  compatCreateCsc as createCsc,
  compatCreateCsch as createCsch,
  compatCreateSec as createSec,
  compatCreateSech as createSech,
  compatCreateSin as createSin,
  compatCreateSinh as createSinh,
  compatCreateTan as createTan,
  compatCreateTanh as createTanh,
  compatCreateAbs as createAbs,
  compatCreateAddScalar as createAddScalar,
  compatCreateArg as createArg,
  compatCreateBitNot as createBitNot,
  compatCreateClone as createClone,
  compatCreateConj as createConj,
  compatCreateCube as createCube,
  compatCreateEqualScalar as createEqualScalar,
  compatCreateErf as createErf,
  compatCreateExp as createExp,
  compatCreateExpm1 as createExpm1,
  compatCreateIm as createIm,
  compatCreateIsBounded as createIsBounded,
  compatCreateIsNaN as createIsNaN,
  compatCreateIsNegative as createIsNegative,
  compatCreateIsNumeric as createIsNumeric,
  compatCreateIsPositive as createIsPositive,
  compatCreateIsPrime as createIsPrime,
  compatCreateLgamma as createLgamma,
  compatCreateLog10 as createLog10,
  compatCreateLog2 as createLog2,
  compatCreateMultiplyScalar as createMultiplyScalar,
  compatCreateNot as createNot,
  compatCreateRe as createRe,
  compatCreateSquare as createSquare,
  compatCreateSubtractScalar as createSubtractScalar,
  compatCreateFormat as createFormat,
  compatCreatePrint as createPrint,
  compatCreatePrintTransform as createPrintTransform,
  printTransformDependencies,
  compatCreatePickRandom as createPickRandom,
  compatCreateRandom as createRandom,
  compatCreateMap as createMap,
  compatCreateMapTransform as createMapTransform,
  mapTransformDependencies,
  compatCreateFilter as createFilter,
  compatCreateFilterTransform as createFilterTransform,
  filterTransformDependencies,
  compatCreateForEach as createForEach,
  compatCreateForEachTransform as createForEachTransform,
  forEachTransformDependencies,
  compatCreateMeanTransform as createMeanTransform,
  meanTransformDependencies,
  compatCreateMapSlicesTransform as createMapSlicesTransform,
  mapSlicesTransformDependencies,
  compatCreateCumSumTransform as createCumSumTransform,
  cumsumTransformDependencies,
  compatCreateSumTransform as createSumTransform,
  sumTransformDependencies,
  compatCreateMaxTransform as createMaxTransform,
  maxTransformDependencies,
  compatCreateMinTransform as createMinTransform,
  minTransformDependencies,
  createCompatFlatten as createFlatten,
  compatCreateSize as createSize,
  compatCreateSqueeze as createSqueeze,
  compatCreateGetMatrixDataType as createGetMatrixDataType,
  compatCreateTypeOf as createTypeOf,
  compatCreateTyped as createTyped,
  acosDependencies,
  acoshDependencies,
  acotDependencies,
  acothDependencies,
  acscDependencies,
  acschDependencies,
  asecDependencies,
  asechDependencies,
  asinDependencies,
  asinhDependencies,
  atanDependencies,
  atanhDependencies,
  cosDependencies,
  coshDependencies,
  cotDependencies,
  cothDependencies,
  cscDependencies,
  cschDependencies,
  secDependencies,
  sechDependencies,
  sinDependencies,
  sinhDependencies,
  tanDependencies,
  tanhDependencies,
  absDependencies,
  addScalarDependencies,
  argDependencies,
  bitNotDependencies,
  cloneDependencies,
  conjDependencies,
  cubeDependencies,
  equalScalarDependencies,
  erfDependencies,
  expDependencies,
  expm1Dependencies,
  imDependencies,
  isBoundedDependencies,
  isNaNDependencies,
  isNegativeDependencies,
  isNumericDependencies,
  isPositiveDependencies,
  isPrimeDependencies,
  lgammaDependencies,
  log10Dependencies,
  log2Dependencies,
  multiplyScalarDependencies,
  notDependencies,
  reDependencies,
  squareDependencies,
  subtractScalarDependencies,
  compatCreateSqrt as createSqrt,
  compatCreateUnaryMinus as createUnaryMinus,
  sqrtDependencies,
  unaryMinusDependencies,
  formatDependencies,
  printDependencies,
  pickRandomDependencies,
  randomDependencies,
  mapDependencies,
  filterDependencies,
  forEachDependencies,
  flattenDependencies,
  sizeDependencies,
  squeezeDependencies,
  getMatrixDataTypeDependencies,
  typeOfDependencies,
  compatCreateMatrix as createMatrix,
  compatCreateEqual as createEqual,
  compatCreateIsInteger as createIsInteger,
  compatCreateConcat as createConcat,
  compatCreateConcatTransform as createConcatTransform,
  concatTransformDependencies,
  compatCreateAtan2 as createAtan2,
  createSparseMatrixClass,
  SparseMatrixDependencies,
  matrixDependencies,
  equalDependencies,
  isIntegerDependencies,
  concatDependencies,
  atan2Dependencies,
  compatCreateBitAnd as createBitAnd,
  compatCreateBitAndTransform as createBitAndTransform,
  bitAndTransformDependencies,
  bitAndDependencies,
  compatCreateBitOr as createBitOr,
  compatCreateBitOrTransform as createBitOrTransform,
  bitOrTransformDependencies,
  bitOrDependencies,
  compatCreateBitXor as createBitXor,
  bitXorDependencies,
  compatCreateCompare as createCompare,
  compareDependencies,
  compatCreateCompareText as createCompareText,
  compareTextDependencies,
  compatCreateDeepEqual as createDeepEqual,
  deepEqualDependencies,
  compatCreateDot as createDot,
  dotDependencies,
  compatCreateDotMultiply as createDotMultiply,
  dotMultiplyDependencies,
  compatCreateHasNumericValue as createHasNumericValue,
  hasNumericValueDependencies,
  compatCreateIsFinite as createIsFinite,
  isFiniteDependencies,
  compatCreateIsZero as createIsZero,
  isZeroDependencies,
  compatCreateLcm as createLcm,
  lcmDependencies,
  compatCreateLargerEq as createLargerEq,
  largerEqDependencies,
  compatCreateSmallerEq as createSmallerEq,
  smallerEqDependencies,
  compatCreateUnequal as createUnequal,
  unequalDependencies,
  compatCreateOr as createOr,
  compatCreateOrTransform as createOrTransform,
  orTransformDependencies,
  orDependencies,
  compatCreateXor as createXor,
  xorDependencies,
  compatCreateAdd as createAdd,
  compatCreateSubtract as createSubtract,
  addDependencies,
  subtractDependencies,
  compatCreateDiag as createDiag,
  diagDependencies,
  compatCreateIdentity as createIdentity,
  identityDependencies,
  compatCreateMatrixFromColumns as createMatrixFromColumns,
  matrixFromColumnsDependencies,
  compatCreateMatrixFromRows as createMatrixFromRows,
  matrixFromRowsDependencies,
  compatCreateOnes as createOnes,
  onesDependencies,
  compatCreateReshape as createReshape,
  reshapeDependencies,
  compatCreateResize as createResize,
  resizeDependencies,
  compatCreateTranspose as createTranspose,
  transposeDependencies,
  compatCreateZeros as createZeros,
  zerosDependencies,
  compatCreateBin as createBin,
  binDependencies,
  compatCreateHex as createHex,
  hexDependencies,
  compatCreateOct as createOct,
  octDependencies,
  compatCreateCbrt as createCbrt,
  cbrtDependencies,
  compatCreateAnd as createAnd,
  compatCreateAndTransform as createAndTransform,
  andTransformDependencies,
  andDependencies,
  compatCreateCompareNatural as createCompareNatural,
  compareNaturalDependencies,
  compatCreateCtranspose as createCtranspose,
  ctransposeDependencies,
  compatCreateEqualText as createEqualText,
  equalTextDependencies,
  compatCreateKron as createKron,
  kronDependencies,
  compatCreateLeftShift as createLeftShift,
  leftShiftDependencies,
  compatCreateNthRoot as createNthRoot,
  nthRootDependencies,
  compatCreateNullish as createNullish,
  compatCreateNullishTransform as createNullishTransform,
  nullishTransformDependencies,
  nullishDependencies,
  createCompatPartitionSelect as createPartitionSelect,
  partitionSelectDependencies,
  compatCreateRandomInt as createRandomInt,
  randomIntDependencies,
  compatCreateRightArithShift as createRightArithShift,
  rightArithShiftDependencies,
  compatCreateRightLogShift as createRightLogShift,
  rightLogShiftDependencies,
  compatCreateRound as createRound,
  roundDependencies,
  compatCreateSubset as createSubset,
  compatCreateSubsetTransform as createSubsetTransform,
  subsetTransformDependencies,
  subsetDependencies,
  compatCreateTrace as createTrace,
  traceDependencies,
  compatCreateMapSlices as createMapSlices,
  mapSlicesDependencies,
  compatCreateMode as createMode,
  modeDependencies,
  compatCreateNumber as createNumber,
  numberDependencies,
  compatCreateCeil as createCeil,
  ceilDependencies,
  compatCreateFloor as createFloor,
  floorDependencies,
  compatCreateGcd as createGcd,
  gcdDependencies,
  compatCreateMod as createMod,
  modDependencies,
  compatCreateMatrixFromFunction as createMatrixFromFunction,
  matrixFromFunctionDependencies,
  compatCreateSetSize as createSetSize,
  setSizeDependencies,
  compatCreateSort as createSort,
  sortDependencies,
  compatCreateChainClass as createChainClass,
  ChainDependencies,
  compatCreateChain as createChain,
  chainDependencies,
  compatCreateResultSet as createResultSet,
  ResultSetDependencies,
  compatCreateBignumber as createBignumber,
  bignumberDependencies,
  compatCreateFraction as createFraction,
  fractionDependencies,
  compatCreateComplex as createComplex,
  complexDependencies,
  compatCreateNumeric as createNumeric,
  numericDependencies,
  compatCreateDiff as createDiff,
  compatCreateDiffTransform as createDiffTransform,
  diffTransformDependencies,
  diffDependencies,
  compatCreateDivideScalar as createDivideScalar,
  divideScalarDependencies,
  compatCreateFix as createFix,
  fixDependencies,
  compatCreateLarger as createLarger,
  largerDependencies,
  compatCreateSign as createSign,
  signDependencies,
  compatCreateSmaller as createSmaller,
  smallerDependencies,
  compatCreateUnaryPlus as createUnaryPlus,
  unaryPlusDependencies,
  compatCreateDotDivide as createDotDivide,
  dotDivideDependencies,
  compatCreateHypot as createHypot,
  hypotDependencies,
  compatCreateLog as createLog,
  logDependencies,
  compatCreateNthRoots as createNthRoots,
  nthRootsDependencies,
  compatCreateDistance as createDistance,
  distanceDependencies,
  compatCreateLsolve as createLsolve,
  lsolveDependencies,
  compatCreateUsolve as createUsolve,
  usolveDependencies,
  compatCreateLsolveAll as createLsolveAll,
  lsolveAllDependencies,
  compatCreateUsolveAll as createUsolveAll,
  usolveAllDependencies,
  compatCreateLog1p as createLog1p,
  log1pDependencies,
  compatCreateRange as createRange,
  compatCreateRangeTransform as createRangeTransform,
  rangeTransformDependencies,
  rangeDependencies,
  compatCreateBernoulli as createBernoulli,
  bernoulliDependencies,
  compatCreateNode as createNode,
  NodeDependencies,
  compatCreateConstantNode as createConstantNode,
  ConstantNodeDependencies,
  compatCreateParenthesisNode as createParenthesisNode,
  ParenthesisNodeDependencies,
  compatCreateArrayNode as createArrayNode,
  ArrayNodeDependencies,
  compatCreateBlockNode as createBlockNode,
  BlockNodeDependencies,
  compatCreateOperatorNode as createOperatorNode,
  OperatorNodeDependencies,
  compatCreateRangeNode as createRangeNode,
  RangeNodeDependencies,
  compatCreateAccessorNode as createAccessorNode,
  AccessorNodeDependencies,
  compatCreateConditionalNode as createConditionalNode,
  ConditionalNodeDependencies,
  compatCreateFunctionAssignmentNode as createFunctionAssignmentNode,
  FunctionAssignmentNodeDependencies,
  compatCreateObjectNode as createObjectNode,
  ObjectNodeDependencies,
  compatCreateIndexNode as createIndexNode,
  IndexNodeDependencies,
  compatCreateRelationalNode as createRelationalNode,
  RelationalNodeDependencies,
  compatCreateImmutableDenseMatrixClass as createImmutableDenseMatrixClass,
  ImmutableDenseMatrixDependencies,
  compatCreateIndexClass as createIndexClass,
  IndexDependencies,
  compatCreateIndex as createIndex,
  compatCreateIndexTransform as createIndexTransform,
  indexTransformDependencies,
  indexDependencies,
  compatCreateSetDifference as createSetDifference,
  setDifferenceDependencies,
  compatCreateSetIntersect as createSetIntersect,
  setIntersectDependencies,
  compatCreateSetDistinct as createSetDistinct,
  setDistinctDependencies,
  compatCreateSetCartesian as createSetCartesian,
  setCartesianDependencies,
  compatCreateSetIsSubset as createSetIsSubset,
  setIsSubsetDependencies,
  compatCreateSetMultiplicity as createSetMultiplicity,
  setMultiplicityDependencies,
  compatCreateSetPowerset as createSetPowerset,
  setPowersetDependencies,
  compatCreateColumn as createColumn,
  compatCreateColumnTransform as createColumnTransform,
  columnTransformDependencies,
  columnDependencies,
  compatCreateRow as createRow,
  compatCreateRowTransform as createRowTransform,
  rowTransformDependencies,
  rowDependencies,
  compatCreateFibonacciHeapClass as createFibonacciHeapClass,
  FibonacciHeapDependencies,
  compatCreateSpaClass as createSpaClass,
  SpaDependencies,
  compatCreateQr as createQr,
  qrDependencies,
  compatCreateLup as createLup,
  lupDependencies,
  compatCreateMax as createMax,
  maxDependencies,
  compatCreateMin as createMin,
  minDependencies,
  compatCreateCumSum as createCumSum,
  cumsumDependencies,
  compatCreateSetSymDifference as createSetSymDifference,
  setSymDifferenceDependencies,
  compatCreateSum as createSum,
  sumDependencies,
  compatCreateProd as createProd,
  prodDependencies,
  compatCreateCount as createCount,
  countDependencies,
  compatCreateMultiply as createMultiply,
  multiplyDependencies,
  compatCreateDet as createDet,
  detDependencies,
  compatCreateInv as createInv,
  invDependencies,
  compatCreatePow as createPow,
  powDependencies,
  compatCreateCross as createCross,
  crossDependencies,
  compatCreateDotPow as createDotPow,
  dotPowDependencies,
  compatCreateSlu as createSlu,
  sluDependencies,
  compatCreateUnitClass as createUnitClass,
  UnitDependencies,
  compatCreateUnitFunction as createUnitFunction,
  unitDependencies,
  compatCreateCreateUnit as createCreateUnit,
  createUnitDependencies,
  compatCreateSymbolNode as createSymbolNode,
  SymbolNodeDependencies,
  compatCreateFunctionNode as createFunctionNode,
  FunctionNodeDependencies,
  compatCreateAssignmentNode as createAssignmentNode,
  AssignmentNodeDependencies,
  compatCreateParse as createParse,
  parseDependencies,
  compatCreateCompile as createCompile,
  compileDependencies,
  compatCreateEvaluate as createEvaluate,
  evaluateDependencies,
  atomicMassDependencies,
  avogadroDependencies,
  bohrMagnetonDependencies,
  bohrRadiusDependencies,
  boltzmannDependencies,
  classicalElectronRadiusDependencies,
  conductanceQuantumDependencies,
  coulombDependencies,
  coulombConstantDependencies,
  deuteronMassDependencies,
  efimovFactorDependencies,
  electricConstantDependencies,
  electronMassDependencies,
  elementaryChargeDependencies,
  faradayDependencies,
  fermiCouplingDependencies,
  fineStructureDependencies,
  firstRadiationDependencies,
  gasConstantDependencies,
  gravitationConstantDependencies,
  gravityDependencies,
  hartreeEnergyDependencies,
  inverseConductanceQuantumDependencies,
  klitzingDependencies,
  loschmidtDependencies,
  magneticConstantDependencies,
  magneticFluxQuantumDependencies,
  molarMassDependencies,
  molarMassC12Dependencies,
  molarPlanckConstantDependencies,
  molarVolumeDependencies,
  neutronMassDependencies,
  nuclearMagnetonDependencies,
  planckChargeDependencies,
  planckConstantDependencies,
  planckLengthDependencies,
  planckMassDependencies,
  planckTemperatureDependencies,
  planckTimeDependencies,
  protonMassDependencies,
  quantumOfCirculationDependencies,
  reducedPlanckConstantDependencies,
  rydbergDependencies,
  sackurTetrodeDependencies,
  secondRadiationDependencies,
  speedOfLightDependencies,
  stefanBoltzmannDependencies,
  thomsonCrossSectionDependencies,
  vacuumImpedanceDependencies,
  weakMixingAngleDependencies,
  wienDisplacementDependencies,
  selectedCreateAtomicMass as createAtomicMass,
  selectedCreateAvogadro as createAvogadro,
  selectedCreateBohrMagneton as createBohrMagneton,
  selectedCreateBohrRadius as createBohrRadius,
  selectedCreateBoltzmann as createBoltzmann,
  selectedCreateClassicalElectronRadius as createClassicalElectronRadius,
  selectedCreateConductanceQuantum as createConductanceQuantum,
  selectedCreateCoulomb as createCoulomb,
  selectedCreateCoulombConstant as createCoulombConstant,
  selectedCreateDeuteronMass as createDeuteronMass,
  selectedCreateEfimovFactor as createEfimovFactor,
  selectedCreateElectricConstant as createElectricConstant,
  selectedCreateElectronMass as createElectronMass,
  selectedCreateElementaryCharge as createElementaryCharge,
  selectedCreateFaraday as createFaraday,
  selectedCreateFermiCoupling as createFermiCoupling,
  selectedCreateFineStructure as createFineStructure,
  selectedCreateFirstRadiation as createFirstRadiation,
  selectedCreateGasConstant as createGasConstant,
  selectedCreateGravitationConstant as createGravitationConstant,
  selectedCreateGravity as createGravity,
  selectedCreateHartreeEnergy as createHartreeEnergy,
  selectedCreateInverseConductanceQuantum as createInverseConductanceQuantum,
  selectedCreateKlitzing as createKlitzing,
  selectedCreateLoschmidt as createLoschmidt,
  selectedCreateMagneticConstant as createMagneticConstant,
  selectedCreateMagneticFluxQuantum as createMagneticFluxQuantum,
  selectedCreateMolarMass as createMolarMass,
  selectedCreateMolarMassC12 as createMolarMassC12,
  selectedCreateMolarPlanckConstant as createMolarPlanckConstant,
  selectedCreateMolarVolume as createMolarVolume,
  selectedCreateNeutronMass as createNeutronMass,
  selectedCreateNuclearMagneton as createNuclearMagneton,
  selectedCreatePlanckCharge as createPlanckCharge,
  selectedCreatePlanckConstant as createPlanckConstant,
  selectedCreatePlanckLength as createPlanckLength,
  selectedCreatePlanckMass as createPlanckMass,
  selectedCreatePlanckTemperature as createPlanckTemperature,
  selectedCreatePlanckTime as createPlanckTime,
  selectedCreateProtonMass as createProtonMass,
  selectedCreateQuantumOfCirculation as createQuantumOfCirculation,
  selectedCreateReducedPlanckConstant as createReducedPlanckConstant,
  selectedCreateRydberg as createRydberg,
  selectedCreateSackurTetrode as createSackurTetrode,
  selectedCreateSecondRadiation as createSecondRadiation,
  selectedCreateSpeedOfLight as createSpeedOfLight,
  selectedCreateStefanBoltzmann as createStefanBoltzmann,
  selectedCreateThomsonCrossSection as createThomsonCrossSection,
  selectedCreateVacuumImpedance as createVacuumImpedance,
  selectedCreateWeakMixingAngle as createWeakMixingAngle,
  selectedCreateWienDisplacement as createWienDisplacement,
  compatCreateLeafCount as createLeafCount,
  leafCountDependencies,
  compatCreatePinv as createPinv,
  pinvDependencies,
  compatCreateZpk2tf as createZpk2tf,
  zpk2tfDependencies,
  compatCreateTo as createTo,
  toDependencies,
  compatCreateToBest as createToBest,
  toBestDependencies,
  compatCreateSplitUnit as createSplitUnit,
  splitUnitDependencies,
  compatCreateSparse as createSparse,
  sparseDependencies,
  compatCreateIntersect as createIntersect,
  intersectDependencies,
  compatCreateResolve as createResolve,
  resolveDependencies,
  compatCreateSetUnion as createSetUnion,
  setUnionDependencies,
  compatCreateDivide as createDivide,
  divideDependencies,
  compatCreateMean as createMean,
  meanDependencies,
  compatCreatePolynomialRoot as createPolynomialRoot,
  polynomialRootDependencies,
  compatCreateZeta as createZeta,
  compatCreateExpm as createExpm,
  expmDependencies,
  compatCreateLyap as createLyap,
  lyapDependencies,
  compatCreateSylvester as createSylvester,
  sylvesterDependencies,
  compatCreateSchur as createSchur,
  schurDependencies,
  compatCreateRotate as createRotate,
  rotateDependencies,
  compatCreateRotationMatrix as createRotationMatrix,
  rotationMatrixDependencies,
  compatCreateNorm as createNorm,
  normDependencies,
  compatCreateEigs as createEigs,
  eigsDependencies,
  compatCreateInvmod as createInvmod,
  invmodDependencies,
  compatCreateXgcd as createXgcd,
  xgcdDependencies,
  compatCreateCorr as createCorr,
  corrDependencies,
  compatCreateStdTransform as createStdTransform,
  stdTransformDependencies,
  compatCreateVarianceTransform as createVarianceTransform,
  varianceTransformDependencies,
  compatCreateQuantileSeqTransform as createQuantileSeqTransform,
  quantileSeqTransformDependencies,
  compatCreateQuantileSeq as createQuantileSeq,
  quantileSeqDependencies,
  compatCreateStd as createStd,
  stdDependencies,
  compatCreateVariance as createVariance,
  varianceDependencies,
  compatCreateMad as createMad,
  madDependencies,
  compatCreateMedian as createMedian,
  medianDependencies,
  compatCreateSqrtm as createSqrtm,
  sqrtmDependencies,
  compatCreateIfft as createIfft,
  compatCreateFft as createFft,
  compatCreateBellNumbers as createBellNumbers,
  bellNumbersDependencies,
  compatCreateStirlingS2 as createStirlingS2,
  stirlingS2Dependencies,
  compatCreateMultinomial as createMultinomial,
  multinomialDependencies,
  compatCreateCatalan as createCatalan,
  catalanDependencies,
  compatCreatePermutations as createPermutations,
  permutationsDependencies,
  compatCreateSolveODE as createSolveODE,
  solveODEDependencies,
  compatCreateLusolve as createLusolve,
  lusolveDependencies,
  compatCreateFactorial as createFactorial,
  factorialDependencies,
  compatCreateGamma as createGamma,
  gammaDependencies,
  compatCreateSymbolicEqual as createSymbolicEqual,
  symbolicEqualDependencies,
  compatCreateRationalize as createRationalize,
  rationalizeDependencies,
  compatCreateDerivative as createDerivative,
  derivativeDependencies,
  compatCreateSimplify as createSimplify,
  simplifyDependencies,
  compatCreateSimplifyConstant as createSimplifyConstant,
  simplifyConstantDependencies,
  compatCreateSimplifyCore as createSimplifyCore,
  simplifyCoreDependencies,
  compatCreateString as createString,
  stringDependencies,
  compatCreateBoolean as createBoolean,
  booleanDependencies,
  compatCreateBigint as createBigint,
  bigintDependencies,
  compatCreateComposition as createComposition,
  compositionDependencies,
  compatCreateKldivergence as createKldivergence,
  kldivergenceDependencies,
  compatCreateFreqz as createFreqz,
  freqzDependencies,
  compatCreateCombinations as createCombinations,
  combinationsDependencies,
  compatCreateCombinationsWithRep as createCombinationsWithRep,
  combinationsWithRepDependencies,
  createNum,
  numDependencies,
  createDen,
  denDependencies,
  createRangeClass,
  RangeDependencies,
  createReplacer,
  replacerDependencies,
  createReviver,
  reviverDependencies,
  createVersion,
  versionDependencies,
  compatCreateHelpClass as createHelpClass,
  HelpDependencies,
  createHelp,
  helpDependencies,
  compatCreateParser as createParser,
  parserDependencies,
  compatCreateParserClass as createParserClass,
  ParserDependencies,
  typedDependencies,
};
