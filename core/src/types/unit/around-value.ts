/**
 * The value shape of `Around`: a number or a unit quantity with its uncertainties.
 *
 * @packageDocumentation
 */

import type { UnitInstance } from './unit-types.js';

/** Value with symmetric or asymmetric uncertainty (Wolfram `Around`). */
export interface AroundValue<T extends number | UnitInstance = number | UnitInstance> {
  /** Brand tag for `isAround`. */
  readonly isAround: true;
  /** Nominal value (number or `Unit`). */
  readonly value: T;
  /** Symmetric standard uncertainty (half-width; for asymmetric bounds, mean of `[minus, plus]`). */
  readonly uncertainty: number;
  /** Lower uncertainty delta (`>= 0`). */
  readonly lowerUncertainty: number;
  /** Upper uncertainty delta (`>= 0`). */
  readonly upperUncertainty: number;
  /** Unit string (`''` for bare numbers). */
  readonly unit: string;
  /** Whether lower and upper uncertainties are equal. */
  readonly symmetric: boolean;
  /** Human-readable representation `x ± dx`. */
  toString(): string;
  /** Nominal numeric value (in display unit when carrying a unit). */
  valueOf(): number;
}
