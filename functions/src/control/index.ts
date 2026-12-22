/**
 * Control systems: LTI/DLTI models, conversions, interconnections, frequency and
 * time responses, stability margins, norms, and classical/modern design.
 *
 * @packageDocumentation
 */

export type {
  AllMarginResult,
  BodeResult,
  ControlComplexInput,
  ComplexPoint,
  ConnectIndexSpec,
  ConnectNamedSpec,
  ContinuousLtiTuple,
  ControlMatrixInput,
  ControlVectorInput,
  DampResult,
  DiscreteLtiTuple,
  FeedbackConnectOptions,
  FreqRespResult,
  HinfNormResult,
  LqrResult,
  LsimInfoOptions,
  LsimInfoResult,
  LsimOptions,
  LtiModelType,
  LtiNormType,
  LtiSystemOptions,
  MarginResult,
  NormalizedStateSpace,
  PlacePolesMethod,
  PlacePolesOptions,
  PlacePolesResult,
  SisoTimeResponseResult,
  StateSpaceRecord,
  StepInfoOptions,
  StepInfoResult,
  TimeResponseOptions,
  ControlTimeResponseResult,
  ZpkRecord,
} from './types.js';

export { abcdNormalize, abcd_normalize, ss2zpk, zpk2ss } from './conversions.js';
export type { AbcdMatrixInput } from './conversions.js';

export {
  StateSpaceModel,
  TransferFunctionModel,
  ZerosPolesGain,
  ZerosPolesGainModel,
  dlti,
  isLtiModel,
  lti,
  ss,
  tf,
  zpk,
} from './models.js';
export type { DltiSystem, DtOrOptions, LtiModel, LtiModelInput, LtiSystem } from './models.js';

export {
  connect,
  feedback,
  parallel,
  seriesConnect,
  systemsModelFeedbackConnect,
  systemsModelSeriesConnect,
} from './interconnect.js';

export {
  controllabilityMatrix,
  ctrb,
  damp,
  dcgain,
  h2Norm,
  hinfNorm,
  ltiNorm,
  observabilityMatrix,
  obsv,
  pole,
  zero,
} from './analysis.js';

export { allmargin, bode, dbode, dfreqresp, freqresp, controlFreqs, margin } from './frequency.js';

export {
  dimpulse,
  dlsim,
  dstep,
  impulse,
  initial,
  lsim,
  lsiminfo,
  stateResponse,
  step,
  stepinfo,
} from './simulation.js';
export type { InputSignalFunction } from './simulation.js';

export {
  dlqr,
  kalmanEstimator,
  lqr,
  place,
  placePoles,
  place_poles,
  stateFeedbackGains,
} from './design.js';
export type { KalmanEstimatorResult, WeightMatrixInput } from './design.js';
