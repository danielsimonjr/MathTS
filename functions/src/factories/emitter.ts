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

class EventEmitter {
  readonly #listeners = new Map<string, ListenerEntry[]>();

  on(event: string, callback: EventCallback, context?: unknown): void {
    let entries = this.#listeners.get(event);
    if (!entries) {
      entries = [];
      this.#listeners.set(event, entries);
    }
    entries.push({ fn: callback, ctx: context });
  }

  off(event: string, callback?: EventCallback): void {
    if (!callback) {
      this.#listeners.delete(event);
      return;
    }
    const entries = this.#listeners.get(event);
    if (!entries) {
      return;
    }
    const remaining = entries.filter((entry) => entry.fn !== callback && entry.fn._ !== callback);
    if (remaining.length > 0) {
      this.#listeners.set(event, remaining);
    } else {
      this.#listeners.delete(event);
    }
  }

  once(event: string, callback: EventCallback, context?: unknown): void {
    const listener: ListenerCallback = (...args: unknown[]): void => {
      this.off(event, listener);
      callback.apply(context, args);
    };
    listener._ = callback;
    this.on(event, listener, context);
  }

  emit(event: string, ...args: unknown[]): void {
    const entries = this.#listeners.get(event);
    if (!entries) {
      return;
    }
    const snapshot = entries.slice();
    for (const entry of snapshot) {
      entry.fn.apply(entry.ctx, args);
    }
  }
}

/**
 * Extend given object with emitter functions `on`, `off`, `once`, `emit`
 * @param obj - Object to extend with emitter functions
 * @return The object with emitter methods
 */
export function mixin<T extends object>(obj: T): T & EmitterMixin {
  const emitter = new EventEmitter();
  const methods: EmitterMixin = {
    on: emitter.on.bind(emitter),
    off: emitter.off.bind(emitter),
    once: emitter.once.bind(emitter),
    emit: emitter.emit.bind(emitter),
  };
  return Object.assign(obj, methods);
}
