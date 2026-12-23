### Added

- **Row batches, denoising and feature selection for symbolic regression (#1652, 6 rows):** `batching: { size }` scores the offspring on a random batch of rows; reported losses use all rows. `denoiseTarget` smooths the target with the Gaussian process of PySR and can predict at other points (`resampled`). `selectKFeatures` keeps the features with the largest random-forest importances (`forestFeatureImportances`). All are options of `SymbolicRegressor`.
