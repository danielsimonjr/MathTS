import { type i32 } from './arithmetic-helpers.js';
import { computePool, ComputePool } from '@danielsimonjr/mathts-parallel';

// =============================================================================
// Pool Lifecycle Management
// =============================================================================

/**
 * Initialize the compute pool (call before using parallel operations)
 */
export async function initializePool(): Promise<void> {
  await computePool.initialize();
}

/**
 * Terminate the compute pool (call when done)
 */
export async function terminatePool(): Promise<void> {
  await computePool.terminate();
}

/**
 * Check if parallelization should be used for given element count
 */
export function shouldParallelize(elementCount: i32): boolean {
  return computePool.shouldParallelize(elementCount);
}

/**
 * Get the underlying ComputePool instance
 */
export function getComputePool(): ComputePool {
  return computePool;
}
