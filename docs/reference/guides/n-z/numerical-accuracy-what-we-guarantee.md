# Numerical accuracy — what we guarantee

When large positive and negative terms nearly cancel, compare [`sum`](../../exports/arithmetic/arith-dispatch/m-s/sum.md) with [`fsum`](../../exports/arithmetic/arith-dispatch/a-l/fsum.md). For 10¹⁶, 1 and −10¹⁶ the pairwise sum gives 0 and the compensated sum gives 1. Both use floating-point arithmetic. Use [`spacing`](../../exports/arithmetic/ufuncs/p-s/spacing.md) to inspect the gap between representable numbers near a value.

[All guides](../../functions.md#domain-guides) · [Export signatures](../../functions.md#complete-export-index)

## Functions

- [`chop`](../../exports/core/numeric/a-r/chop.md)
- [`digits`](../../exports/core/numeric/a-r/digits.md)
- [`fsum`](../../exports/arithmetic/arith-dispatch/a-l/fsum.md)
- [`nextafter`](../../exports/arithmetic/ufuncs/f-n/nextafter.md)
- [`precision`](../../exports/core/numeric/a-r/precision.md)
- [`setAccuracy`](../../exports/core/numeric/s/setAccuracy.md)
- [`setPrecision`](../../exports/core/numeric/s/setPrecision.md)
- [`spacing`](../../exports/arithmetic/ufuncs/p-s/spacing.md)
