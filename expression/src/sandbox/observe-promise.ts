/**
 * Observe a rejected promise without changing the value an expression returns.
 *
 * A scope can hold a promise, and a function the expression calls can return
 * one. The safe policy refuses a promise after that call has already started,
 * and a caller written for a synchronous result may ignore the value. An
 * unobserved rejection ends the process. The handler marks the rejection
 * handled. A caller that awaits the same promise still sees the rejection or
 * the fulfilled value.
 *
 * @packageDocumentation
 */

type Compiled = (
  scope: Map<string, unknown>,
  args: Record<string, unknown>,
  context: unknown
) => unknown;

/** Attach a rejection handler when `value` is a promise, and return `value`. */
export function observePromise(value: unknown): unknown {
  if (typeof value === 'object' && value !== null && value instanceof Promise) {
    void value.catch(() => {
      // The original promise stays rejected for a caller that awaits it.
    });
  }
  return value;
}

/** Wrap a compiled node so its result is observed. */
export function observeCompiled<T extends Compiled>(compiled: T): T {
  const observed: Compiled = (scope, args, context) =>
    observePromise(compiled(scope, args, context));
  return observed as T;
}

/**
 * Wrap `_compile` on a node class. Compat compiles with `node._compile`, and
 * each parent compiles its children the same way, so the wrap covers a promise
 * nested in an array, a block, or a method call.
 */
export function installObservedCompile(nodeClass: {
  prototype: {
    _compile: (math: Record<string, unknown>, argNames: Record<string, boolean>) => Compiled;
  };
}): void {
  const prototype = nodeClass.prototype;
  const inner = prototype._compile;
  prototype._compile = function (
    this: unknown,
    math: Record<string, unknown>,
    argNames: Record<string, boolean>
  ): Compiled {
    return observeCompiled(inner.call(this, math, argNames));
  };
}
