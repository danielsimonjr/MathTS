import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import { BigNumber } from './bignumber.js';
import { CompatComplexBase } from './mathjs-complex-prototype.js';
import { mathjsFractionClass } from './mathjs-fraction-class.js';
import { createTyped } from './mathjs-linalg/typed.js';
import type { mathTyped } from '@danielsimonjr/mathts-core';
import {
  factory_compare as compare,
  factory_compatBridge,
  isNaN,
  isNumeric,
  partitionSelect,
} from '@danielsimonjr/mathts-functions';

type SelectorFactory = ReturnType<
  typeof factory_compatBridge.compatFactoryExports
>['createPartitionSelect'];
const nativeFactory: SelectorFactory =
  factory_compatBridge.compatFactoryExports().createPartitionSelect;
type Vector = unknown[] | { size(): number[]; valueOf(): unknown[] };
type Comparator = (a: unknown, b: unknown) => number;

const compatTyped = /* #__PURE__ */ createTyped({
  BigNumber,
  Complex: CompatComplexBase,
  DenseMatrix,
  Fraction: mathjsFractionClass,
}) as typeof mathTyped;

/** Build the MathJS selector using the native kernel that partitions caller-owned storage. */
export const createCompatPartitionSelect: SelectorFactory = factory_compatBridge.factory(
  nativeFactory.fn,
  nativeFactory.dependencies,
  (scope: Parameters<typeof nativeFactory>[0]) => {
    // Both signatures use the compat registry, including its lowercase function type.
    const select = factory_compatBridge.partitionSelectInPlace(
      nativeFactory({ ...scope, typed: compatTyped })
    );
    const ascending = scope.compare as Comparator;
    const descending: Comparator = (a, b) => -ascending(a, b);
    function selectVector(input: Vector, k: number, order: Comparator = ascending): unknown {
      return select(input, k, order);
    }
    return compatTyped('partitionSelect', {
      'Array | Matrix, number': selectVector,
      'Array | Matrix, number, function': selectVector,
      'Array | Matrix, number, string': (input: Vector, k: number, order: string) => {
        if (order === 'asc') return selectVector(input, k, ascending);
        if (order === 'desc') return selectVector(input, k, descending);
        throw new Error('Compare string must be "asc" or "desc"');
      },
    });
  }
);

/** Select and partition in place with the default compatibility dispatcher. */
export const compatPartitionSelect: typeof partitionSelect = createCompatPartitionSelect({
  typed: compatTyped,
  compare,
  isNumeric,
  isNaN,
});
