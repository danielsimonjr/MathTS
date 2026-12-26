# Numerical accuracy — what we guarantee

When large positive and negative terms nearly cancel, compare [`sum`](../../functions/arithmetic/arith-dispatch/m-s/sum.md) with [`fsum`](../../functions/arithmetic/arith-dispatch/a-l/fsum.md). For 10¹⁶, 1 and −10¹⁶ the pairwise sum gives 0 and the compensated sum gives 1. Both use floating-point arithmetic. Use [`spacing`](../../functions/arithmetic/ufuncs/p-s/spacing.md) to inspect the gap between representable numbers near a value.

[All guides](../../functions.md#domain-guides) · [Export signatures](../../functions.md#complete-export-index)

## Functions

- [`chop`](../../functions/core/numeric/a-r/chop.md)
- [`digits`](../../functions/core/numeric/a-r/digits.md)
- [`fsum`](../../functions/arithmetic/arith-dispatch/a-l/fsum.md)
- [`nextafter`](../../functions/arithmetic/ufuncs/f-n/nextafter.md)
- [`precision`](../../functions/core/numeric/a-r/precision.md)
- [`setAccuracy`](../../functions/core/numeric/s/setAccuracy.md)
- [`setPrecision`](../../functions/core/numeric/s/setPrecision.md)
- [`spacing`](../../functions/arithmetic/ufuncs/p-s/spacing.md)
