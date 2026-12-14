/**
 * Factory pattern exports
 */

export {
  FunctionRegistry,
  createFactory,
  createTypedFunction,
  registry,
  math,
  DEFAULT_CONFIG,
} from './registry.js';

export type {
  MathTSConfig,
  FactoryFunction,
  FactoryDependencies,
  FactoryImport,
} from './registry.js';
