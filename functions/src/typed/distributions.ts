import { distributionKernels } from '@danielsimonjr/mathts-statistics/internal/analysis';
import { registerWorkerKernels } from './fast-paths/worker-kernels.js';
registerWorkerKernels(distributionKernels);
export {
  normalPDF,
  normalCDF,
  exponentialPDF,
  exponentialCDF,
  poissonPMF,
  binomialPMF,
  geometricPMF,
  bernoulliPMF,
  entropy,
  jsDivergence,
  betaPDF,
  gammaPDF,
  studentTPDF,
  noncentralChi2PDF,
  typedDistributions,
} from '@danielsimonjr/mathts-statistics/internal/analysis';
