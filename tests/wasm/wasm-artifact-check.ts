/** The matrix build must ship a package-local copy of the AssemblyScript binary. */
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const WASM_ARTIFACT_PATH = fileURLToPath(
  new URL('../../matrix/dist/wasm/mathts-as.wasm', import.meta.url)
);

/** Actionable failure message for a missing binary. */
export const WASM_ARTIFACT_MISSING_MESSAGE =
  `AS wasm binary not found at ${WASM_ARTIFACT_PATH}. ` +
  'The build guarantees it — run `bun run build` from the repo root.';

/** Check the binary independently of the current directory. */
export function wasmArtifactAvailable(): boolean {
  return existsSync(WASM_ARTIFACT_PATH);
}
