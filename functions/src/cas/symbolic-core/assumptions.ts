import { assumptions } from './helpers.js';

/**
 * Declare an assumption about a variable's properties.
 *
 * Stores assumptions that can be queried by other CAS functions
 * (e.g., simplification, integration).
 *
 * @param varName - Variable name
 * @param property - Property to assume ('real', 'positive', 'negative', 'integer', 'nonzero')
 *
 * @example
 * assume('x', 'positive')
 * assume('n', 'integer')
 */
export function assume(varName: string, property: string): void {
  const validProperties = ['real', 'positive', 'negative', 'integer', 'nonzero', 'nonnegative'];
  if (!validProperties.includes(property)) {
    throw new Error(`Unknown property '${property}'. Valid: ${validProperties.join(', ')}`);
  }
  if (!assumptions.has(varName)) {
    assumptions.set(varName, new Set());
  }
  assumptions.get(varName)!.add(property);
}

/**
 * Query assumptions about a variable.
 *
 * @param varName - Variable name
 * @returns Set of assumed properties, or empty set if none
 */
export function getAssumptions(varName: string): Set<string> {
  return assumptions.get(varName) ?? new Set();
}

/**
 * Clear all assumptions about a variable (or all variables).
 *
 * @param varName - Variable name, or undefined to clear all
 */
export function clearAssumptions(varName?: string): void {
  if (varName) {
    assumptions.delete(varName);
  } else {
    assumptions.clear();
  }
}
