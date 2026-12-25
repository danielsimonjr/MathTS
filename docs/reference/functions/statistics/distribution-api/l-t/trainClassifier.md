# trainClassifier

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/reliability-classifier.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/reliability-classifier.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
trainClassifier(features: readonly (readonly f64[])[], labels: readonly (string | number)[], opts?: TrainClassifierOptions): ClassifierFunction
```

**See Also:** [`birnbaumImportance`](../b-i/birnbaumImportance.md)
<!-- END GENERATED -->

Train a classifier from labeled feature vectors (Gaussian Naive Bayes, LDA or kNN).

## Details

- `trainClassifier(features, labels, opts?)` takes an `n x d` feature matrix and one label per row; `method` is 'naiveBayes' (default), 'lda' or 'knn' (with `k`), and `regularization` guards the covariance.

## Examples

### Basic Examples

```ts
trainClassifier(
  [
    [1, 1],
    [2, 1],
    [9, 9],
    [10, 9],
  ],
  ['a', 'a', 'b', 'b'],
  { method: 'knn', k: 1 }
).method; // => 'knn'
```

## See Also

{ClassifierFunction@distribution-api} is the trained object.
