/** Event methods (`on`, `off`, `once`, `emit`) that `mixin` adds to an object. */
export interface EmitterMixin {
  on: (event: string, callback: (...args: unknown[]) => void, context?: unknown) => void;
  off: (event: string, callback?: (...args: unknown[]) => void) => void;
  once: (event: string, callback: (...args: unknown[]) => void, context?: unknown) => void;
  emit: (event: string, ...args: unknown[]) => void;
}

type EventCallback = (...args: unknown[]) => void;

interface ListenerCallback {
  (...args: unknown[]): void;
  _?: EventCallback;
}

interface ListenerEntry {
  fn: ListenerCallback;
  ctx: unknown;
}

/**
 * Extend given object with emitter functions `on`, `off`, `once`, `emit`
 * @param obj - Object to extend with emitter functions
 * @return The object with emitter methods
 */
export function mixin<T extends object>(obj: T): T & EmitterMixin {
  const listeners = new Map<string, ListenerEntry[]>();

  const on = (event: string, callback: EventCallback, context?: unknown): void => {
    let entries = listeners.get(event);
    if (!entries) {
      entries = [];
      listeners.set(event, entries);
    }
    entries.push({ fn: callback, ctx: context });
  };

  const off = (event: string, callback?: EventCallback): void => {
    if (!callback) {
      listeners.delete(event);
      return;
    }
    const entries = listeners.get(event);
    if (!entries) {
      return;
    }
    const remaining = entries.filter((entry) => entry.fn !== callback && entry.fn._ !== callback);
    if (remaining.length > 0) {
      listeners.set(event, remaining);
    } else {
      listeners.delete(event);
    }
  };

  const once = (event: string, callback: EventCallback, context?: unknown): void => {
    const listener: ListenerCallback = (...args: unknown[]): void => {
      off(event, listener);
      callback.apply(context, args);
    };
    listener._ = callback;
    on(event, listener, context);
  };

  const emit = (event: string, ...args: unknown[]): void => {
    const entries = listeners.get(event);
    if (!entries) {
      return;
    }
    const snapshot = entries.slice();
    for (const entry of snapshot) {
      entry.fn.apply(entry.ctx, args);
    }
  };

  const methods: EmitterMixin = { on, off, once, emit };
  return Object.assign(obj, methods);
}
