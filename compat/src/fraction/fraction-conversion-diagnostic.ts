/** mathjs's deliberate Fraction→BigNumber conversion guard (typed-function conversion). */
export const FRACTION_TO_BIGNUMBER_ERROR =
  'Cannot implicitly convert a Fraction to BigNumber or vice versa. ' +
  'Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.';
