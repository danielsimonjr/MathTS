import { isBigNumber } from '@danielsimonjr/mathts-core';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';

type ShapeDependencies = NonNullable<Parameters<typeof factory_compatBridge.filledShape>[3]>;

/** Normalize the caller's actual dimensions before native validation and allocation. */
export function createCompatFilledShape(
  name: string,
  value: 0 | 1,
  scope?: Record<string, unknown>
): ReturnType<typeof factory_compatBridge.filledShape> {
  return factory_compatBridge.filledShape(
    name,
    value,
    (size) => {
      let hasBigNumbers = false;
      size.forEach((dimension, index, dimensions) => {
        if (isBigNumber(dimension)) {
          hasBigNumbers = true;
          dimensions[index] = dimension.toNumber();
        }
      });
      return hasBigNumbers;
    },
    scope as ShapeDependencies | undefined
  );
}
