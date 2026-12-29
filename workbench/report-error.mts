/** Describe export failures consistently in the desktop and browser renderers. */
export function reportErrorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
