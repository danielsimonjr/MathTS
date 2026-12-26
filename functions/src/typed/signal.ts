import { registerSignalAcceleration } from '@danielsimonjr/mathts-signal/internal';
import {
  applyWindowDispatch,
  welchPSDDispatch,
  bartlettPSDDispatch,
  goertzelDispatch,
  chirpZTransformDispatch,
} from '../wasm/signal/wasm-bridge.js';
import { tridiagSolveDispatch } from '../wasm/interpolation/wasm-bridge.js';
registerSignalAcceleration({
  applyWindowDispatch,
  welchPSDDispatch,
  bartlettPSDDispatch,
  goertzelDispatch,
  chirpZTransformDispatch,
  tridiagSolveDispatch,
});
export * from '@danielsimonjr/mathts-signal/internal/typed';
