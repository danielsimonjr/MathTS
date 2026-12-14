import assert from 'node:assert/strict';

// The pinned upstream call sites are positive witnesses. A throwing call or skipped
// enclosing test cannot claim coverage. Preserve its result for the upstream assertion.
/** Verify that the pinned arithmetic calls exercise the expected signatures. */
export function overloadObserver(math, name, keys) {
  const remaining = new Set(keys);
  return {
    observeOverload(key, fn, ...args) {
      const resolved = math.typed.resolve(fn, args);
      const matches = Object.entries(fn.signatures)
        .filter(([, handler]) => handler === resolved?.fn || handler === resolved?.implementation)
        .map(([candidate]) => candidate);
      const actual = matches.includes(resolved?.name)
        ? resolved.name
        : matches.length === 1
          ? matches[0]
          : undefined;
      assert.equal(actual, key, `${name} expected overload ${key}`);
      const result = fn(...args);
      remaining.delete(key);
      return result;
    },
    verifyOverloads() {
      assert.deepEqual([...remaining], [], `Unexercised overloads of ${name}`);
    },
  };
}
