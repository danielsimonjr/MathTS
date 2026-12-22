import { registerStatisticsAcceleration } from '@danielsimonjr/mathts-statistics/internal/analysis';
import { sortF64Dispatch, argsortF64Dispatch } from '../wasm/sort/wasm-bridge.js';
import { lgammaDispatch } from '../wasm/special/wasm-bridge.js';
import { elementwiseUnaryDispatch } from '../wasm/elementwise/wasm-bridge.js';
import { polyFitDispatch, WASM_POLY_FIT_THRESHOLD } from '../wasm/poly/wasm-bridge.js';
import { polyfit } from '../typed/polynomial/polyfit.js';

registerStatisticsAcceleration({
  sort: sortF64Dispatch,
  argsort: argsortF64Dispatch,
  lgamma: lgammaDispatch,
  erfc: (x) => elementwiseUnaryDispatch('erfc', x),
  polyFit: polyFitDispatch,
  polyFitWithOptions: polyfit,
  polyFitThreshold: WASM_POLY_FIT_THRESHOLD,
});
