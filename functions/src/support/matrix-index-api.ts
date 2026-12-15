/**
 * The mathjs matrix-subscript class, under the name `MatrixIndex` (#1818).
 *
 * mathjs exports this class as `Index`. MathTS does not use that name here,
 * because `@danielsimonjr/mathts-tensor` exports an unrelated `Index` (a named
 * tensor axis). `MatrixIndex` is the one class object of the functions factory
 * scope: `index(...)` returns its instances, `subset` accepts them, and the
 * `Index` of `@danielsimonjr/mathts-compat` wraps it.
 *
 * Kept in its own file (not factories/index.ts), like `config-api.ts`.
 */
import { factory_compatBridge } from '../factories/index.js';
import type { createIndexClass } from '@danielsimonjr/mathts-core/factory-substrate';

/**
 * Matrix subscript: one range, set or number per dimension. `Matrix.get`,
 * `Matrix.set` and `subset` accept it.
 *
 * @example
 * ```ts
 * import { MatrixIndex, subset } from '@danielsimonjr/mathts-functions';
 *
 * subset([[1, 2], [3, 4]], new MatrixIndex(1, 0)); // 3
 * ```
 */
export const MatrixIndex: ReturnType<typeof createIndexClass> =
  factory_compatBridge.constructors.Index;
/**
 * An instance of {@link MatrixIndex}.
 *
 * Not named `MatrixIndex`: `@danielsimonjr/mathts-matrix` exports an interface of
 * that name, and the cross-package duplicate-symbol gate allows one definition.
 */
export type MatrixIndexInstance = InstanceType<typeof MatrixIndex>;
