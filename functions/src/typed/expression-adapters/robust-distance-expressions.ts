/** Statistical expression overloads pass matrix samples intact to their native kernels. */
import { mathTyped } from '@danielsimonjr/mathts-core';
import {
  ecdf,
  energyDistance,
  wassersteinDistance,
} from '@danielsimonjr/mathts-statistics/internal/analysis';
import {
  gstd,
  gzscore,
  partialCorrelation,
  pmean,
  siegelSlopes,
  theilSen,
} from '@danielsimonjr/mathts-statistics/internal/analysis';

const gstdExpression = mathTyped('gstd', { any: gstd, 'any, Object': gstd });
const gzscoreExpression = mathTyped('gzscore', { any: gzscore, 'any, Object': gzscore });
const pmeanExpression = mathTyped('pmean', { 'any, number': pmean });
const theilSenExpression = mathTyped('theilSen', { 'any, any': theilSen });
const siegelSlopesExpression = mathTyped('siegelSlopes', { 'any, any': siegelSlopes });
const partialCorrelationExpression = mathTyped('partialCorrelation', {
  'any, any, any': partialCorrelation,
});
const energyDistanceExpression = mathTyped('energyDistance', { 'any, any': energyDistance });
const wassersteinDistanceExpression = mathTyped('wassersteinDistance', {
  'any, any': wassersteinDistance,
  'any, any, Object': wassersteinDistance,
});
const ecdfExpression = mathTyped('ecdf', { any: ecdf, 'any, Object': ecdf });

export {
  gstdExpression as gstd,
  gzscoreExpression as gzscore,
  pmeanExpression as pmean,
  theilSenExpression as theilSen,
  siegelSlopesExpression as siegelSlopes,
  partialCorrelationExpression as partialCorrelation,
  energyDistanceExpression as energyDistance,
  wassersteinDistanceExpression as wassersteinDistance,
  ecdfExpression as ecdf,
};
