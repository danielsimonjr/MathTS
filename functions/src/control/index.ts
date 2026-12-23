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

// #1666: estimation, reduction, discretisation
export { c2d, d2c, d2d } from './model-data/discretization.js';
export type { C2dMethod, C2dOptions, D2cMethod, D2cOptions } from './model-data/discretization.js';
export {
  DescriptorStateSpaceModel,
  descriptorStateSpace,
  dss,
  dss2ss,
  dssdata,
  kroneckerModelDecomposition,
} from './model-data/descriptor.js';
export type { DssData, KroneckerModelDecompositionResult } from './model-data/descriptor.js';
export {
  DelayStateSpaceModel,
  absorbDelay,
  delayss,
  pade,
  smithDelayCompensator,
  systemsModelDelay,
  systemsModelDelayApproximate,
  thiran,
  totaldelay,
} from './model-data/delays.js';
export type { DelayApproximation, DelayResponse, DelayTerm } from './model-data/delays.js';
export type { DelaySystemInput } from './model-data/delay-interconnect.js';
export { FrequencyResponseDataModel, evalfr, frd, frdata } from './model-data/frequency-data.js';
export type {
  EvaluableSystem,
  FrdData,
  FrdOptions,
  FrequencyResponseInput,
} from './model-data/frequency-data.js';
export {
  db2mag,
  filt,
  gensig,
  isStableSystem,
  isproper,
  mag2db,
  ssdata,
  tfdata,
  zpkdata,
} from './model-data/accessors.js';
export type {
  GeneratedSignal,
  SignalType,
  SsData,
  TfCellData,
  TfVectorData,
  ZpkCellData,
  ZpkVectorData,
} from './model-data/accessors.js';
export {
  PidController,
  pid,
  pid2,
  piddata,
  pidstd,
  pidstd2,
  pidstddata,
} from './model-data/pid-controllers.js';
export type {
  IntegratorFormula,
  PidData,
  PidOptions,
  PidStdData,
} from './model-data/pid-controllers.js';
export { covar, dlyapchol, gram, hsvd, lyapchol } from './state-realizations/gramians.js';
export type { CovarianceResult, GramianType } from './state-realizations/gramians.js';
export { bdschur, modalreal } from './state-realizations/block-schur.js';
export type {
  BlockSchurResult,
  ModalRealizationOptions,
  ModalRealizationResult,
} from './state-realizations/block-schur.js';
export { freqsep, modalsep, modsep, stabsep } from './state-realizations/separation.js';
export type {
  FreqsepResult,
  ModalSeparationResult,
  StabsepOptions,
  StabsepResult,
} from './state-realizations/separation.js';
export {
  balreal,
  balred,
  ctrbf,
  minreal,
  modred,
  obsvf,
  sminreal,
} from './state-realizations/reduction.js';
export type {
  BalancedRealizationResult,
  BalredOptions,
  StaircaseFormResult,
  StateEliminationMethod,
} from './state-realizations/reduction.js';
export {
  augstate,
  canon,
  compreal,
  drss,
  dsort,
  esort,
  imp2exp,
  prescale,
  rss,
  ss2ss,
  xperm,
} from './state-realizations/canonical.js';
export type {
  CanonicalFormResult,
  CompanionType,
  PoleSortResult,
  PrescaleResult,
  RandomModelOptions,
} from './state-realizations/canonical.js';
export { gcare, gdare, icare, idare } from './estimation-regulation/riccati.js';
export type { PencilRiccatiResult, RiccatiResult } from './estimation-regulation/riccati.js';
export {
  estim,
  kalman,
  kalmd,
  lqg,
  lqgreg,
  lqgtrack,
  lqi,
  lqrd,
  lqry,
  reg,
} from './estimation-regulation/regulators.js';
export type {
  EstimatorOptions,
  EstimatorType,
  KalmanDesignResult,
  KalmanOptions,
  LqgOptions,
  RegulatorOptions,
  ServoStructure,
} from './estimation-regulation/regulators.js';
export { pidtune } from './estimation-regulation/pid-tuning.js';
export type {
  PidTuneInfo,
  PidTuneMethod,
  PidTuneOptions,
  PidTuneResult,
  PidTuneType,
} from './estimation-regulation/pid-tuning.js';
export { nichols, nyquist, sigma, systemBandwidth } from './frequency-analysis/response-curves.js';
export type {
  CurveOptions,
  FrequencyCurveInput,
  NicholsResult,
  NyquistResult,
  SigmaResult,
  SigmaType,
} from './frequency-analysis/response-curves.js';
export {
  getPassiveIndex,
  getPeakGain,
  isPassive,
  spectralfact,
  tzero,
} from './frequency-analysis/extremal-gains.js';
export type {
  PassivityIndexResult,
  PassivityIndexType,
  PeakGainResult,
  SpectralFactorResult,
  TransmissionZerosResult,
} from './frequency-analysis/extremal-gains.js';
export { appendSystems, lft } from './system-algebra/block-operations.js';

// #1667: named system-model functions
export { toContinuousTimeModel } from './model-data/discretization.js';
export { controllabilityGramian, observabilityGramian } from './state-realizations/gramians.js';
export {
  feedbackSector,
  gainMargins,
  gainPhaseMargins,
  nicholsGridLines,
  nyquistGridLines,
  phaseMargins,
  stabilityMargins,
} from './frequency-analysis/stability-margins.js';
export type {
  ChartGridLine,
  FeedbackSectorResult,
  FeedbackType,
  GainPhaseMarginsResult,
  GridLineOptions,
  MarginOptions,
  SectorBounds,
  SectorRegion,
  StabilityMargin,
  StabilityMarginMarker,
} from './frequency-analysis/stability-margins.js';
export {
  dualSystemsModel,
  systemsConnectionsModel,
  systemsModelDelete,
  systemsModelExtract,
  systemsModelMerge,
  systemsModelParallelConnect,
  systemsModelStateFeedbackConnect,
} from './system-algebra/block-operations.js';
export type {
  ModelSelection,
  SystemConnection,
  SystemPort,
} from './system-algebra/block-operations.js';
export {
  controllableDecomposition,
  controllableModelQ,
  internallyBalancedDecomposition,
  jordanModelDecomposition,
  minimalStateSpaceModel,
  observableDecomposition,
  observableModelQ,
  outputControllabilityMatrix,
  outputControllableModelQ,
} from './system-algebra/model-queries.js';
export type { BalancedDecomposition, ModelDecomposition } from './system-algebra/model-queries.js';
export {
  DiscreteInputOutputModel,
  discreteInputOutputModel,
  inputOutputResponse,
} from './system-algebra/input-output-response.js';
export type {
  InputOutputResponseOptions,
  InputOutputResponseResult,
  InputOutputStep,
  ResponseInput,
  SimulatableSystem,
} from './system-algebra/input-output-response.js';
export {
  discreteLQEstimatorGains,
  discreteLQRegulatorGains,
  estimatorGains,
  estimatorRegulator,
  fullInformationOutputRegulator,
  lqEstimatorGains,
  lqOutputRegulatorGains,
  lqgRegulator,
  stateOutputEstimator,
} from './estimation-regulation/named-gains.js';
export type {
  LqEstimatorOptions,
  LqgRegulatorDesign,
  NoiseCovariances,
  OutputRegulatorOptions,
  OutputRegulatorResult,
  OutputRegulatorSpec,
  RegulatorDesign,
  RegulatorWeights,
} from './estimation-regulation/named-gains.js';
export { lqRegulatorTrain } from './estimation-regulation/regulator-training.js';
export type {
  EnvironmentStep,
  RegulatorTrainOptions,
  RegulatorTrainResult,
  TrainingEnvironment,
} from './estimation-regulation/regulator-training.js';
export {
  ExtendedKalmanFilter,
  ParticleFilter,
  UnscentedKalmanFilter,
  extendedKalmanFilter,
  particleFilter,
  unscentedKalmanFilter,
} from './estimation-regulation/recursive-filters.js';
export type {
  ExtendedKalmanFilterOptions,
  FilterEstimate,
  FilterFunction,
  FilterJacobian,
  FilterResidual,
  RecursiveFilterOptions,
  ParticleFilterOptions,
  ParticleLikelihood,
  ParticleRandom,
  ParticleTransition,
  ParticleResamplingMethod,
  UnscentedKalmanFilterOptions,
} from './estimation-regulation/recursive-filters.js';
