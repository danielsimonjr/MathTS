// =============================================================================
// AssemblyScript-Compatible Type Aliases
// =============================================================================

/** 64-bit float (default for decimals) */
type f64 = number;

/** 32-bit signed integer */
type i32 = number;

// =============================================================================
// Normalization Types
// =============================================================================

/**
 * Normalization type for variance computation
 */
export type NormalizationType = 'unbiased' | 'uncorrected' | 'biased';

// =============================================================================
// Utility Functions (AssemblyScript-Friendly)
// =============================================================================

/**
 * Convert array to Float64Array
 */
export function toFloat64Array(arr: number[]): Float64Array {
  return new Float64Array(arr);
}

export type { f64 as StatisticScalar, i32 as StatisticIndex };
