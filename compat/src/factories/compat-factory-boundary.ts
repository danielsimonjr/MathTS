import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import { formatErrorMessage, MathError } from '@danielsimonjr/mathts-core';
import { toCompatError } from '../errors/error-mapping.js';
import { diagnosticDependencies } from './factory-diagnostic-dependencies.js';

/** Project errors at the shim boundary while preserving each factory's own metadata. */
export function projectFactory<T extends (...args: never[]) => unknown>(native: T): T {
  return new Proxy(native, {
    apply(target, receiver, args) {
      try {
        return Reflect.apply(target, receiver, args);
      } catch (error) {
        if (
          error instanceof MathError &&
          error.constructor === MathError &&
          error.code === 'FACTORY_MISSING_DEPENDENCIES'
        ) {
          const details = error.details;
          const missing = details?.missing;
          if (Array.isArray(missing) && Reflect.get(target, 'fn') === details?.name) {
            const ordered = diagnosticDependencies(target, missing);
            if (ordered)
              throw new Error(
                formatErrorMessage('FACTORY_MISSING_DEPENDENCIES', {
                  name: String(details.name),
                  missing: ordered,
                })
              );
          }
        }
        throw toCompatError(error);
      }
    },
  });
}

/** Build shim-owned factories with the same error projection as the native factory catalog. */
export const createProjectedFactory: typeof factory_compatBridge.factory = new Proxy(
  factory_compatBridge.factory,
  {
    /** Return one projected factory for the supplied native declaration. */
    apply(target, receiver, args) {
      return projectFactory(Reflect.apply(target, receiver, args));
    },
  }
);
