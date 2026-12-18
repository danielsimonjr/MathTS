/**
 * typed-function 4.2.1 ships no declarations. The scope reads the default export through its
 * own interface (`typed.ts`), so the module is declared opaque here.
 */
declare module 'typed-function-upstream' {
  const typedFunction: unknown;
  export default typedFunction;
}
