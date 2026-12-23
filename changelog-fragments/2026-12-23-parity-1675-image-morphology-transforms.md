### Added

- **Image processing: morphology, segmentation, geometry and transforms, part 2 (#1675):** `iwave2d`, `labeledComprehension`, `momentInvariant`, `morphologicalGradient`, `morphologicalLaplace`, `imageOpen`, `para2fan`, `putregion`, `regGrow`, `rgbToGray`, `imageScale`, `shapeFeatures`, `SHAPE_FEATURE_COLUMNS`, `ndShift`, `imageSkeleton`, `splineFilter`, `splineFilter1d`, `sumLabels`, `imageThin`, `imageThreshold`, `imageTranslate`, `valueIndices`, `vertflip`, `watershedIft`, `wave2d`, `wavescale`. Oracles: SciPy 1.18, scikit-image 0.26, PyWavelets.

### Fixed

- **`dwt` rejects a nested signal (#1675):** `dwt([[1, 2], [3, 4]], 'haar')` returned `NaN` without an error. It now throws a `TypeError` that points to `wave2d`.
