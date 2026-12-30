import {
  compile,
  disableGpu,
  enableGpu,
  evaluate,
  isGpuEnabled,
  isWasmLoaded,
  loadWasm,
} from '@danielsimonjr/mathts-functions';

// The engine worker itself is loaded on demand. Its ESM bindings are ready by
// the time a synchronous cell handler requests them, without Node createRequire.
const functions = {
  compile,
  disableGpu,
  enableGpu,
  evaluate,
  isGpuEnabled,
  isWasmLoaded,
  // The service worker caches these assets beside engine.js. An explicit URL
  // avoids directory probes that would fail when the device is offline.
  loadWasm: () => loadWasm(new URL('./mathts-as.wasm', import.meta.url).href),
};
// The workbook exposes three loading paths. In an ESM worker all use the same eager binding.
const bundledFunctions = () => functions;
const bundledFunctionsAsync = async () => functions;
export {
  bundledFunctions as getLoadedFunctions,
  bundledFunctions as getFunctionsSync,
  bundledFunctionsAsync as loadFunctionsAsync,
};
