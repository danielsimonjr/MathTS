/**
 * Tier hook shared by the GPU dispatchers: when the WebGL2 tier
 * (@danielsimonjr/mathts-gpu/webgl) has registered itself on globalThis, it wraps the WebGPU
 * implementation with the WebGPU -> WebGL2 -> null (CPU) fallback and the tier preference.
 * Without it the WebGPU implementation runs unchanged.
 */
interface TierRegistry {
  withWebGL2Fallback<A extends unknown[], R>(
    webgpu: (...args: A) => Promise<R | null>,
    webgl2: (backend: never, ...args: A) => R | null,
    choiceOf: (...args: A) => { backend?: string } | undefined
  ): (...args: A) => Promise<R | null>;
}

export function tierDispatch<A extends unknown[], R>(
  webgpu: (...args: A) => Promise<R | null>,
  kernel: 'c' | 'r' | 'f',
  ...args: A
): Promise<R | null> {
  const tier = (globalThis as Record<string, unknown>)['wgl2'] as
    (TierRegistry & Record<string, unknown>) | undefined;
  if (!tier) return webgpu(...args);
  return tier.withWebGL2Fallback(
    webgpu,
    tier[kernel] as (backend: never, ...args: A) => R | null,
    (...a: A) => a[a.length - 1] as never
  )(...args);
}
