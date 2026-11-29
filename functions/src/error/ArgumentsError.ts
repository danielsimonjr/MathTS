/**
 * Custom error type for wrong number of arguments.
 *
 * Consolidated onto core (#1799): the implementation lives once in
 * `@danielsimonjr/mathts-core` (see `core/src/error/ArgumentsError.ts`). Thin
 * re-export so existing `../error/ArgumentsError.js` imports keep working, and
 * `ArgumentsError` of this package is the same class as the one of core: same
 * constructor signature, same message format, same
 * `fn`/`count`/`min`/`max`/`isArgumentsError` fields.
 *
 * @extends Error
 */
export { ArgumentsError } from '@danielsimonjr/mathts-core/internal';
