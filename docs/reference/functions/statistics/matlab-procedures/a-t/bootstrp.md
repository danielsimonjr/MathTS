# bootstrp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-procedures/resampling.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-procedures/resampling.ts)

**Surfaces:** functions export

**Usage**

```ts
bootstrp<T>(nboot: number, bootfun: (sample: T[]) => unknown, data: readonly T[], options?: BootstrpOptions): BootstrpResult
bootstrp<S extends readonly (readonly unknown[])[]>(nboot: number, bootfun: (...samples: { -readonly [K in keyof S]: S[K][number][]; }) => unknown, data: { sets: readonly [...S]; }, options?: BootstrpOptions): BootstrpResult
```

**See Also:** [`datasample`](datasample.md)
<!-- END GENERATED -->
