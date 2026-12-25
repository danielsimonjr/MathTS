# bootci

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-fitting/bootstrap-limits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-fitting/bootstrap-limits.ts)

**Surfaces:** functions export

**Usage**

```ts
bootci<T>(nboot: number, bootfun: (sample: T[]) => unknown, data: readonly T[], options?: BootciOptions): BootciResult
bootci<S extends readonly (readonly unknown[])[]>(nboot: number, bootfun: (...samples: { -readonly [K in keyof S]: S[K][number][]; }) => unknown, data: { sets: readonly [...S]; }, options?: BootciOptions): BootciResult
```

<!-- END GENERATED -->
