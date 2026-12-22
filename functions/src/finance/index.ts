/**
 * Finance and actuarial functions (#1670):
 *
 * - **Time-value of money & loan amortization (Mathcad/Excel):**
 *   `pv`, `fv`, `pmt`, `ipmt`, `ppmt`, `nper`, `rate`, `cumint`, `cumprn`, `cnper`, `crate`
 * - **Cash flows & interest rate conversion (Mathcad/Wolfram):**
 *   `npv`, `irr`, `mirr`, `fvc`, `fvadj`, `eff`, `nom`, `EffectiveInterest`
 * - **Structured cash flows & annuities (Wolfram):**
 *   `Annuity`, `AnnuityDue`, `Cashflow`, `TimeValue`
 * - **Fixed income & derivatives (Wolfram):**
 *   `FinancialBond`, `FinancialDerivative`
 * - **Calendars, day count & actuarial mortality (Wolfram):**
 *   `BusinessDayQ`, `DayCount`, `MortalityData`
 *
 * @packageDocumentation
 */

export { pv, fv, pmt, ipmt, ppmt, nper, rate, cumint, cumprn, cnper, crate } from './tvm.js';

export { npv, fvc, fvadj, irr, mirr, eff, nom, EffectiveInterest } from './cashflows.js';

export { Annuity, AnnuityDue, Cashflow, TimeValue } from './wolfram-tvm.js';
export type {
  AnnuityPayment,
  AnnuityPaymentInput,
  AnnuitySpec,
  AnnuityDueSpec,
  CashflowEntry,
  CashflowSpec,
  TimeValueInstrument,
  TimeValueRate,
  TimeValueTimeInput,
} from './wolfram-tvm.js';

export { FinancialBond, FinancialDerivative } from './instruments.js';
export type {
  BondSpec,
  BondAmbient,
  BondProperty,
  BondMetrics,
  OptionExerciseStyle,
  OptionDirection,
  OptionFlavor,
  DerivativeInstrumentObject,
  DerivativeInstrument,
  DerivativeParams,
  DerivativeMarket,
  DerivativeProperty,
  DerivativeGreeks,
} from './instruments.js';

export { BusinessDayQ, DayCount } from './calendar.js';
export type {
  HolidayCalendarName,
  BusinessDayOptions,
  DayCountConvention,
  DayCountDayType,
  DayCountSpec,
} from './calendar.js';

export { MortalityData } from './mortality.js';
export type {
  MortalityTableName,
  MortalityGender,
  GompertzMakehamParams,
  MortalityQuery,
  MortalityScalarProperty,
  MortalityFunctionProperty,
  MortalityProperty,
  MortalityRecord,
} from './mortality.js';

export type { PaymentTiming, FinanceDateInput } from './validation.js';
