import { createProjectedFactory as factory } from '../factories/compat-factory-boundary.js';
import { createDefaultCompatRegistry } from '../dispatch/compat-dispatch-registry.js';
import { createPartitionSelectKernel } from '@danielsimonjr/mathts-statistics/internal';
import type { mathTyped } from '@danielsimonjr/mathts-core';
import { isNaN, isNumeric, partitionSelect } from '@danielsimonjr/mathts-functions';
import {
  factory_compare as compare,
  factory_compatBridge,
} from '@danielsimonjr/mathts-functions/internal/factories';

type SelectorFactory = ReturnType<
  typeof factory_compatBridge.compatFactoryExports
>['createPartitionSelect'];
interface ScalarOperations {
  compare: (left: unknown, right: unknown) => number;
  isNumeric: (value: unknown) => boolean;
  isNaN: (value: unknown) => boolean;
}

const compatTyped = /* #__PURE__ */ createDefaultCompatRegistry() as typeof mathTyped;

/** Build the in-place selector with the compatibility dispatcher, including its function type. */
export const createCompatPartitionSelect: SelectorFactory = factory(
  'partitionSelect',
  ['typed', 'isNumeric', 'isNaN', 'compare'],
  ({ compare, isNumeric, isNaN }: ScalarOperations) =>
    createPartitionSelectKernel(compatTyped, compare, isNumeric, isNaN)
);

/** Select and partition in place with the default compatibility dispatcher. */
export const compatPartitionSelect: typeof partitionSelect = createCompatPartitionSelect({
  typed: compatTyped,
  compare,
  isNumeric,
  isNaN,
});
