/**
 * Internal TypeScript declarations for the vendored `@danielsimonjr/typed-function`
 * 5.0.0-alpha.4 dispatcher (`packages/typed-function/vendor/typed-function.mjs`).
 *
 * Only `TypedFunction` is exported at the package root; all method parameter and
 * return types on `VendorTypedInstance` are written structurally inline so
 * downstream declaration emit never references unexported helper type names.
 */

/**
 * A typed function with attached dispatch metadata.
 */
export interface TypedFunction {
  /** Invoke the typed function with dynamically validated arguments. */
  (...args: unknown[]): unknown;
  /** Map from canonical signature string to raw implementation. */
  signatures: Record<string, (...args: unknown[]) => unknown>;
  /** Internal dispatcher metadata. */
  _typedFunctionData: {
    signatures: Array<{
      params: Array<{
        types: Array<{
          name: string;
          typeIndex: number;
          test: (x: unknown) => boolean;
          isAny: boolean;
          conversion: {
            from: string;
            to: string;
            convert: (value: unknown) => unknown;
            index?: number;
          } | null;
          conversionIndex: number;
        }>;
        name: string;
        hasAny: boolean;
        hasConversion: boolean;
        restParam: boolean;
        typeSet?: Set<string>;
      }>;
      fn: ((...args: unknown[]) => unknown) | null;
      test: ((args: ArrayLike<unknown>) => boolean) | null;
      implementation: ((...args: unknown[]) => unknown) | null;
      name?: string;
    }>;
    signatureMap: Map<
      string,
      {
        params: Array<{
          types: Array<{
            name: string;
            typeIndex: number;
            test: (x: unknown) => boolean;
            isAny: boolean;
            conversion: {
              from: string;
              to: string;
              convert: (value: unknown) => unknown;
              index?: number;
            } | null;
            conversionIndex: number;
          }>;
          name: string;
          hasAny: boolean;
          hasConversion: boolean;
          restParam: boolean;
          typeSet?: Set<string>;
        }>;
        fn: ((...args: unknown[]) => unknown) | null;
        test: ((args: ArrayLike<unknown>) => boolean) | null;
        implementation: ((...args: unknown[]) => unknown) | null;
        name?: string;
      }
    >;
  };
  /** Function name used in error reporting. */
  name: string;
}

/**
 * Main typed-function factory instance type (structural inline shape).
 */
export type VendorTypedInstance = {
  /** Create a named typed function from a signature map. */
  (
    name: string,
    signatures: Record<
      string,
      | ((...args: never[]) => unknown)
      | {
          referTo: {
            references: string[];
            callback: (
              ...fns: Array<(...args: unknown[]) => unknown>
            ) => (...args: unknown[]) => unknown;
          };
        }
      | {
          referToSelf: {
            callback: (self: TypedFunction) => (...args: unknown[]) => unknown;
          };
        }
    >
  ): TypedFunction;
  /** Create an anonymous typed function from a signature map. */
  (
    signatures: Record<
      string,
      | ((...args: never[]) => unknown)
      | {
          referTo: {
            references: string[];
            callback: (
              ...fns: Array<(...args: unknown[]) => unknown>
            ) => (...args: unknown[]) => unknown;
          };
        }
      | {
          referToSelf: {
            callback: (self: TypedFunction) => (...args: unknown[]) => unknown;
          };
        }
    >
  ): TypedFunction;
  /** Merge or construct a typed function from variadic arguments. */
  (
    ...args: Array<
      | string
      | Record<
          string,
          | ((...args: never[]) => unknown)
          | {
              referTo: {
                references: string[];
                callback: (
                  ...fns: Array<(...args: unknown[]) => unknown>
                ) => (...args: unknown[]) => unknown;
              };
            }
          | {
              referToSelf: {
                callback: (self: TypedFunction) => (...args: unknown[]) => unknown;
              };
            }
        >
      | TypedFunction
      | (((...args: never[]) => unknown) & { signature: string })
    >
  ): TypedFunction;

  /** Create a new isolated typed-function instance. */
  create: () => VendorTypedInstance;

  /** Add a single type to the registry. */
  addType: (
    type: {
      name: string;
      test: (x: unknown) => boolean;
      isAny?: boolean;
      index?: number;
      conversionsTo?: Array<{
        from: string;
        to: string;
        convert: (value: unknown) => unknown;
        index?: number;
      }>;
    },
    beforeObjectTest?: boolean
  ) => void;

  /** Add multiple types to the registry. */
  addTypes: (
    types: Array<{
      name: string;
      test: (x: unknown) => boolean;
      isAny?: boolean;
      index?: number;
      conversionsTo?: Array<{
        from: string;
        to: string;
        convert: (value: unknown) => unknown;
        index?: number;
      }>;
    }>,
    before?: string | boolean
  ) => void;

  /** Add a type conversion. */
  addConversion: (
    conversion: {
      from: string;
      to: string;
      convert: (value: unknown) => unknown;
      index?: number;
    },
    options?: { override?: boolean }
  ) => void;

  /** Add multiple type conversions. */
  addConversions: (
    conversions: Array<{
      from: string;
      to: string;
      convert: (value: unknown) => unknown;
      index?: number;
    }>,
    options?: { override?: boolean }
  ) => void;

  /** Remove a registered type conversion. */
  removeConversion: (conversion: {
    from: string;
    to: string;
    convert: (value: unknown) => unknown;
    index?: number;
  }) => void;

  /** Clear all types and conversions. */
  clear: () => void;

  /** Clear all conversions while keeping registered types. */
  clearConversions: () => void;

  /** Find the implementation function for a signature. */
  find: (
    fn: TypedFunction,
    signature: string | string[],
    options?: { exact?: boolean }
  ) => (...args: unknown[]) => unknown;

  /** Find the full compiled signature object for a signature. */
  findSignature: (
    fn: TypedFunction,
    signature: string | string[],
    options?: { exact?: boolean }
  ) => TypedFunction['_typedFunctionData']['signatures'][number];

  /** Resolve which signature would be invoked for the given arguments. */
  resolve: (
    fn: TypedFunction,
    args: ArrayLike<unknown>
  ) => TypedFunction['_typedFunctionData']['signatures'][number] | null;

  /** Convert a value to a registered target type. */
  convert: (value: unknown, typeName: string) => unknown;

  /** Check whether a value is a typed function. */
  isTypedFunction: (entity: unknown) => entity is TypedFunction;

  /** Create a reference to other signatures. */
  referTo: (
    ...args: [
      ...string[],
      (...fns: Array<(...args: unknown[]) => unknown>) => (...args: never[]) => unknown,
    ]
  ) => {
    referTo: {
      references: string[];
      callback: (...fns: Array<(...args: unknown[]) => unknown>) => (...args: unknown[]) => unknown;
    };
  };

  /** Create a reference to the typed function itself. */
  referToSelf: (callback: (self: TypedFunction) => (...args: never[]) => unknown) => {
    referToSelf: {
      callback: (self: TypedFunction) => (...args: unknown[]) => unknown;
    };
  };

  /** Create a mismatch error for invalid arguments. */
  createError: (
    name: string,
    args: ArrayLike<unknown>,
    signatures: TypedFunction['_typedFunctionData']['signatures']
  ) => TypeError & {
    data: {
      category: 'wrongType' | 'tooFewArgs' | 'tooManyArgs' | 'mismatch';
      fn: string;
      index?: number;
      actual?: string[];
      expected?: string[];
      expectedLength?: number;
    };
  };

  /** Handler invoked when no signature matches. */
  onMismatch: (
    name: string,
    args: ArrayLike<unknown>,
    signatures: TypedFunction['_typedFunctionData']['signatures']
  ) => never;

  /** Default mismatch error thrower. */
  throwMismatchError: (
    name: string,
    args: ArrayLike<unknown>,
    signatures: TypedFunction['_typedFunctionData']['signatures']
  ) => never;

  /** Counter of typed functions created by this instance. */
  createCount: number;

  /** Whether to warn about deprecated `this` usage inside signatures. */
  warnAgainstDeprecatedThis: boolean;

  /** Internal: find a registered type record by name. */
  _findType: (name: string) => {
    name: string;
    test: (x: unknown) => boolean;
    isAny?: boolean;
    index?: number;
    conversionsTo?: Array<{
      from: string;
      to: string;
      convert: (value: unknown) => unknown;
      index?: number;
    }>;
  };

  /** Initialize optional WASM dispatch support. */
  init: (options?: { preferWasm?: boolean; wasmPath?: string }) => Promise<boolean>;

  /** Return whether WASM dispatch is active. */
  isWasmEnabled: () => boolean;

  /** Reset WASM initialization state (for testing). */
  resetWasm: () => void;
};
