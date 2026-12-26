import { isGpuEnabled } from '../flag.js';

/** Per-call GPU preference overrides the global opt-in. The caller supplies its determinism policy. */
export function implicitGpuAllowed(options?: { gpu?: boolean }): boolean {
  return options?.gpu ?? isGpuEnabled();
}
