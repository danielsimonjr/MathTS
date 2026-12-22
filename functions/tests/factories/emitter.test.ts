import { describe, it, expect } from 'vitest';
import { mixin, type EmitterMixin } from '../../src/factories/emitter.js';

describe('factories/emitter mixin (DR-3)', () => {
  it('allows registering the same function twice and invokes both in registration order', () => {
    const target = mixin({});
    const calls: string[] = [];
    const listener = (...args: unknown[]): void => {
      calls.push(`call:${String(args[0])}`);
    };
    const other = (...args: unknown[]): void => {
      calls.push(`other:${String(args[0])}`);
    };

    target.on('tick', listener);
    target.on('tick', other);
    target.on('tick', listener);

    target.emit('tick', 1);
    expect(calls).toEqual(['call:1', 'other:1', 'call:1']);
  });

  it('snapshots listeners during emit so mid-emit off does not skip remaining listeners', () => {
    const target = mixin({});
    const order: string[] = [];

    const second = (): void => {
      order.push('second');
    };
    const first = (): void => {
      order.push('first');
      target.off('change', second);
    };
    const third = (): void => {
      order.push('third');
    };

    target.on('change', first);
    target.on('change', second);
    target.on('change', third);

    target.emit('change');
    expect(order).toEqual(['first', 'second', 'third']);

    order.length = 0;
    target.emit('change');
    expect(order).toEqual(['first', 'third']);
  });

  it('snapshots listeners during emit so self-removal does not skip the next listener', () => {
    const target = mixin({});
    const order: string[] = [];

    const selfRemoving = (): void => {
      order.push('first');
      target.off('step', selfRemoving);
    };
    const second = (): void => {
      order.push('second');
    };

    target.on('step', selfRemoving);
    target.on('step', second);

    target.emit('step');
    expect(order).toEqual(['first', 'second']);

    order.length = 0;
    target.emit('step');
    expect(order).toEqual(['second']);
  });

  it('snapshots listeners during emit so a listener added mid-emit waits until the next emit', () => {
    const target = mixin({});
    const order: string[] = [];

    const addedLater = (): void => {
      order.push('addedLater');
    };
    const adder = (): void => {
      order.push('adder');
      target.on('grow', addedLater);
    };

    target.on('grow', adder);

    target.emit('grow');
    expect(order).toEqual(['adder']);

    order.length = 0;
    target.emit('grow');
    expect(order).toEqual(['adder', 'addedLater']);
  });

  it('runs a once listener one time and passes arguments through', () => {
    const target = mixin({});
    const received: unknown[][] = [];

    target.once('config', (...args: unknown[]): void => {
      received.push(args);
    });

    target.emit('config', 'a', 42, true);
    target.emit('config', 'b', 99, false);

    expect(received).toEqual([['a', 42, true]]);
  });

  it('removes a pending once listener via off(name, originalCallback)', () => {
    const target = mixin({});
    let count = 0;
    const original = (): void => {
      count += 1;
    };

    target.once('ready', original);
    target.off('ready', original);
    target.emit('ready');

    expect(count).toBe(0);
  });

  it('removes a listener by wrapper identity as well as by original callback', () => {
    const target = mixin({});
    let onceCount = 0;
    const onceOriginal = (): void => {
      onceCount += 1;
    };

    // Two once registrations of the same original create two distinct wrappers;
    // when the first runs it removes only its own wrapper, so both fire once.
    target.once('dupOnce', onceOriginal);
    target.once('dupOnce', onceOriginal);
    target.emit('dupOnce');
    expect(onceCount).toBe(2);
    target.emit('dupOnce');
    expect(onceCount).toBe(2);

    // Explicit wrapper with `_` marker can be removed by wrapper reference directly.
    let wrappedCount = 0;
    const inner = (): void => {
      wrappedCount += 1;
    };
    const wrapper: { (...args: unknown[]): void; _?: (...args: unknown[]) => void } = (): void => {
      inner();
    };
    wrapper._ = inner;

    target.on('wrapped', wrapper);
    target.off('wrapped', wrapper);
    target.emit('wrapped');
    expect(wrappedCount).toBe(0);

    target.on('wrapped', wrapper);
    target.off('wrapped', inner);
    target.emit('wrapped');
    expect(wrappedCount).toBe(0);
  });

  it('binds this to ctx when provided and to undefined when ctx is omitted (strict mode)', () => {
    const target = mixin({});
    const ctx = { tag: 'custom-ctx' };
    const seenThis: unknown[] = [];
    const seenArgs: unknown[][] = [];

    function probe(this: unknown, ...args: unknown[]): void {
      seenThis.push(this);
      seenArgs.push(args);
    }

    target.on('withCtx', probe, ctx);
    target.on('withoutCtx', probe);
    target.once('onceWithCtx', probe, ctx);
    target.once('onceWithoutCtx', probe);

    target.emit('withCtx', 1, 2);
    target.emit('withoutCtx', 3);
    target.emit('onceWithCtx', 4, 5);
    target.emit('onceWithoutCtx', 6);

    expect(seenThis[0]).toBe(ctx);
    expect(seenThis[1]).toBeUndefined();
    expect(seenThis[1]).not.toBe(globalThis);
    expect(seenThis[2]).toBe(ctx);
    expect(seenThis[3]).toBeUndefined();
    expect(seenThis[3]).not.toBe(globalThis);
    expect(seenArgs).toEqual([[1, 2], [3], [4, 5], [6]]);
  });

  it('removes all listeners for an event when off(name) is called without callback', () => {
    const target = mixin({});
    let aCount = 0;
    let bCount = 0;

    target.on('a', () => {
      aCount += 1;
    });
    target.once('a', () => {
      aCount += 1;
    });
    target.on('b', () => {
      bCount += 1;
    });

    target.off('a');
    target.emit('a');
    target.emit('b');

    expect(aCount).toBe(0);
    expect(bCount).toBe(1);
  });

  it('does not throw when off(name, fn) matches nothing and keeps existing listeners', () => {
    const target = mixin({});
    let count = 0;
    const registered = (): void => {
      count += 1;
    };
    const unregistered = (): void => {
      count += 100;
    };

    expect(() => target.off('missing')).not.toThrow();
    expect(() => target.off('missing', unregistered)).not.toThrow();

    target.on('present', registered);
    expect(() => target.off('present', unregistered)).not.toThrow();

    target.emit('present');
    expect(count).toBe(1);
  });

  it('does not throw when emitting an unknown event name', () => {
    const target = mixin({});
    expect(() => target.emit('never-registered', 1, 2, 3)).not.toThrow();
  });

  it('keeps listener storage private and does not expose an e property on the target', () => {
    const base = { existing: 7 };
    const target = mixin(base);

    expect(target).toBe(base);
    expect(target.existing).toBe(7);
    expect('e' in target).toBe(false);

    target.on('ping', () => {});
    expect('e' in target).toBe(false);
    expect(Object.keys(target).sort()).toEqual(['emit', 'existing', 'off', 'on', 'once']);
  });

  it('returns undefined from bound methods and works when methods are detached', () => {
    const target: EmitterMixin = mixin({});
    const { on, off, once, emit } = target;
    const hits: number[] = [];
    const fn = (): void => {
      hits.push(1);
    };
    const onceFn = (): void => {
      hits.push(2);
    };

    expect(on('ev', fn)).toBeUndefined();
    expect(once('ev', onceFn)).toBeUndefined();
    expect(emit('ev')).toBeUndefined();
    expect(off('ev', fn)).toBeUndefined();
    expect(off('ev')).toBeUndefined();

    expect(hits).toEqual([1, 2]);
  });

  it('isolates listeners between separate mixin instances', () => {
    const first = mixin({});
    const second = mixin({});
    let firstCount = 0;
    let secondCount = 0;

    first.on('ping', () => {
      firstCount += 1;
    });
    second.on('ping', () => {
      secondCount += 1;
    });

    first.emit('ping');
    expect(firstCount).toBe(1);
    expect(secondCount).toBe(0);

    first.off('ping');
    second.emit('ping');
    expect(firstCount).toBe(1);
    expect(secondCount).toBe(1);
  });

  it('handles Object.prototype property names as event names without collision', () => {
    const target = mixin({});
    const seen: string[] = [];

    for (const name of ['toString', 'constructor', '__proto__', 'hasOwnProperty']) {
      target.on(name, () => {
        seen.push(name);
      });
      target.emit(name);
      target.off(name);
      target.emit(name);
    }

    expect(seen).toEqual(['toString', 'constructor', '__proto__', 'hasOwnProperty']);
  });
});
