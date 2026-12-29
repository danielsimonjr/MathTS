# @danielsimonjr/mathts-statistics

## 0.9.2

### Patch Changes

- db33d88: Speed up workbook previews and saves, expression evaluation, numeric kernels and WebAssembly operations. Preserve saved edits, dependency values and numeric behavior when reusing cached results.
- Updated dependencies [db33d88]
  - @danielsimonjr/mathts-arithmetic@0.4.2
  - @danielsimonjr/mathts-core@0.33.4
  - @danielsimonjr/mathts-matrix@0.16.4
  - @danielsimonjr/mathts-parallel@0.15.1

## 0.9.1

### Patch Changes

- Updated dependencies [cf88ea3]
  - @danielsimonjr/mathts-parallel@0.15.0
  - @danielsimonjr/mathts-arithmetic@0.4.1
  - @danielsimonjr/mathts-geometry@0.3.1
  - @danielsimonjr/mathts-matrix@0.16.3

## 0.9.0

### Minor Changes

- ee84e28: Import native statistics kernels from `@danielsimonjr/mathts-statistics` by dropping the former `/kernels` suffix. The root also exports `RankedMin` and `RankedMax`. Sampling factories now live in statistics, with configuration and optional acceleration supplied by functions.

### Patch Changes

- Updated dependencies [ee84e28]
- Updated dependencies [cf03d7a]
- Updated dependencies [cf03d7a]
- Updated dependencies [cb88b95]
- Updated dependencies [bce1602]
  - @danielsimonjr/mathts-core@0.33.2
  - @danielsimonjr/mathts-matrix@0.16.2
  - @danielsimonjr/mathts-parallel@0.14.2

## 0.8.1

### Patch Changes

- dc30724: Classify long numeric and relation text in linear time.
- 4eb63b5: Bound nextFastLen, prevFastLen, Erlang B/C, scaled Bessel recurrences, and sparse matrix exponential on inputs that previously ran without a finite limit.
- dc30724: Reject size arguments that would allocate or search past the documented matrix and sample limits.
- d4b43d5: Compute large binomial coefficients with a split product, and run the compatibility decimal loop on native decimals so combinations and multinomial stay practical at the existing loop cap.
- Updated dependencies [dc30724]
- Updated dependencies [0f4f8ba]
- Updated dependencies [ddceace]
- Updated dependencies [412a217]
- Updated dependencies [6818948]
- Updated dependencies [ebbc3bb]
- Updated dependencies [4eb63b5]
- Updated dependencies [f9c36c7]
- Updated dependencies [127063e]
- Updated dependencies [dc30724]
  - @danielsimonjr/mathts-matrix@0.16.1
  - @danielsimonjr/mathts-parallel@0.14.1
  - @danielsimonjr/mathts-core@0.33.1

## 0.8.0

### Minor Changes

- b6c1673: Add distribution families (generalized extreme value, generalized Pareto, Birnbaum-Saunders, Burr, inverse gamma, Erlang, Gompertz-Makeham, half-normal, Cauchy, Bernoulli, geometric, beta-binomial, hypoexponential, Dirichlet, empirical, kernel, failure and graph-property distributions), functions by distribution name (`cdf`, `pdf`, `icdf`, `randomFromDist`, `fitdist`), MATLAB random functions with sizes and array parameters (`normrnd`, `gamrnd`, ...), and the MATLAB procedures `ttest`, `ttest2`, `ansaribradley`, `barttest`, `chi2gof`, `jbtest`, `dwtest`, `bootstrp`, `datasample`, `gmdistribution`, `cluster`, `haltonset`, `johnsrnd`, `iwishrnd` and `hmcSampler` (#1677). `geometricPMF(0, p)` is now 0 instead of `NaN`.
- 903097d: Add design of experiments (`fullfact`, `fullFactorialDOE`, `ff2n`, `fracfact`, `fractfact`, `fracfactgen`, `fractionalFactorialDOE`, `fractionalFactorialTypes`, `fractalias`, `fractresol`, `fractruns`, `plackettburman`, `quickscreen`, `foldover`, `doeBlock`, `bbdesign`, `boxbehnken`, `ccdesign`, `boxwilson`, `responseSurfaceDOE`, `mixtureDOE`, `candgen`, `candexch`, `rowexch`, `cordexch`, `daugment`, `dcovary`, `optimalDOE`, `addReplicates`, `addruns`, `randomize`, `randomizeRunOrder`, `doelabel`, `effects`, `effectsgraph`, `coefci`, `Residual`, `lhsdesign`, `lhsnorm`, `montecarlo`, `Normal`, `LogNormal`, `Uniform`, `Weibull`), industrial quality control & Taguchi orthogonal arrays (`capability`, `controlrules`, `gagerr`, `taguchi`, `taguchiDOE`, `taguchiTypes`, `mtaguchi`), survival & reliability analysis (`survival`, `CoxModel`, `coxphfit`, `fitcox`, `hazardratio`, `AcceleratedLifeModel`, `fitacclife`, `accelfactor`, `meanfailtime`, `distfcn`), and `fitlm` / `LinearModel` with Wilkinson formula notation and `linhyptest` (#1693).
- 7e29a12: Extend special functions to complex and extended domains (Faddeeva `wofz`, complex `erf`/`erfc`/`erfi`/`erfcx`/`dawson`, complex/scaled Bessel and Airy families, negative-`m` and complex elliptic integrals, complete `ellipticPi`, complex Lambert W and Fresnel, analytic continuation for `hyp0f1`/`hyp1f1`/`hyp2f1`/`pFq`/`polylog`/`lerchPhi`, arbitrary-order Kelvin/Mathieu/parabolic-cylinder/spheroidal/Legendre families, SciPy aliases, ND weighted `logsumexp`, `bernoulliNumbers`, `combinations` options, and CAS special-function rules) (#1627).
- 7e29a12: Expand distribution object API breadth and statistical methods (`STAT-1`, #1676): add tail-accurate `sf`/`ccdf`/`logsf`/`logccdf`/`logpdf`/`logpmf`/`logcdf`/`isf`/`iccdf`/`ilogcdf`/`ilogccdf`/`hazard`, `std`/`standardDeviation`/`skewness`/`kurtosis`/`mode`/`median`/`entropy`/`logentropy`/`support`/`moment`/`lmoment`/`interval`/`expect`/`stats`/`nnlf`/`logLikelihood`/`likelihood`/`characteristicFunction`/`mgf`/`cmgf`/`fmgf`/`cumulant`/`withLocScale` across all 20 univariate families (plus `multivariateNormal.logpdf`/`entropy`); add derived/composite distributions (`rvContinuous`, `rvDiscrete`, `rvHistogram`, `mixtureDist`, `transformedDist`, `truncatedDist`, `censoredDist`, `smoothKernelDistribution`), generic Wolfram/SciPy dispatchers (`pdf`, `pmf`, `cdf`, `sf`, `isf`, `expectation`, `probability`, `momentConvert`, `rarerProbability`, etc.), survival analysis (`CensoredData`, `survivalModelFit`, `coxModelFit`), spatial statistics & `Covariance`, resampling methods (`BootstrapMethod`, `PermutationMethod`, `MonteCarloMethod`, `monteCarloTest`, `locationEquivalenceTest`), PRNG state (`getRandomGeneratorState`, `setRandomGeneratorState`, `blockRandom`), `birnbaumImportance`, `ClassifierFunction`/`trainClassifier`, expanded `fitDistribution` (22 families + censored MLE), and Wolfram 4-parameter `[[a, b], [c, d]]` `quantileSeq`.
- 7655496: Add windows, waveform generation, smoothing, and signal helpers (SIG-4, #1700): periodic/symmetric `fftbins` & SciPy tuple spec support on `getWindow`/`windowFunction`, SciPy/MATLAB/Mathcad/Mathematica window families (`barthann`, `barthannwin`, `bartlettHannWindow`, `blackmanNuttallWindow`, `cauchyWindow`, `chebwin`, `connesWindow`, `costaper`, `dirichletWindow`, `dpss`, `gausswin`, `generalCosine`, `generalGaussian`, `generalHamming`, `hannPoissonWindow`, `kaiserBesselDerived`, `lanczos`, `lanczosWindow`, `poissonWindow`, `taprect`, `taylorWindow`, `taylorwin`, `triang`, `welchWindow`), waveforms/pulses/modulation (`chirp` options, `gauspuls`, `gmonopuls`, `diric`, `marcumq`, `rectpuls`, `tripuls`, `pulstran`, `sawtoothWave`, `triangleWave`, `modulate`, `demod`, `vco`), smoothing/resampling/phase (`savgolCoeffs`, `savgolFilter`, `savgol` options, `sgolay`, `hampel`, `medfilt` options, `medfilt1`, `medfilt2d`, `symiirorder1`, `symiirorder2`, `resample` polyphase mode, `resamplePoly`, `upsample`, `multirate`, `unwrapPhase` `tol`/`dim`, `unwrap`, `phase`, `phasecor`), framing/quantization/noise/correlation/cepstrum (`buffer`, `framesig`, `shiftdata`, `unshiftdata`, `uencode`, `udecode`, `quantize`, `gaussn`, `onefn`, `whiten`, `walsh`, `lcorr`, `plcorr`, `timecorr`, `cepstrum`, `ccepstrum`, `cepstrogramArray`, `zscore` `ddof`, `standardize`), and Mathematica signal/data helpers (`binaryReadList`, `contourDetect`, `crossingDetect`, `deleteAnomalies`, `deleteMissing`, `findAnomalies`, `findFaces`, `maxDetect`, `minDetect`, `missing`, `padding`, `pitchRecognize`, `resourceSearch`, `synthesizeMissingValues`, `transferFunctionTransform`).
- 903097d: Add MATLAB R2026b missing-data, outlier, changepoint, local-extrema, moving-window, smoothing, trend-decomposition, normalization, histogram, grouping, and summary statistics (`movfun`, `movsum`, `movmean`, `movmedian`, `movmin`, `movmax`, `movprod`, `movvar`, `movstd`, `movmad`, `smoothdata`, `smoothdata2`, `trenddecomp`, `ismissing`, `anymissing`, `standardizeMissing`, `rmmissing`, `fillmissing`, `fillmissing2`, `isbetween`, `allbetween`, `isoutlier`, `filloutliers`, `rmoutliers`, `ischange`, `islocalmax`, `islocalmin`, `islocalmax2`, `islocalmin2`, `histcounts`, `histcounts2`, `normalize`, `rescale`, `rms`, `discretize`, `findgroups`, `splitapply`, `groupcounts`, `groupsummary`, `grouptransform`, `groupfilter`, `accumarray`, `summary`), and extend `histogram`, `detrend`, and `zscore` with backward-compatible options (#1694).
- 9956377: Add the conventions of MATLAB, Mathcad, Mathematica, NumPy and SciPy as options and separate names (#1712). No default changes. New names: `atan2xy(x, y)`, `gammaincc`, `factorInteger` (`[prime, exponent]` pairs), `DivisorSigma(k, n)` and the Mathcad functions `dhypergeom`, `phypergeom`, `qhypergeom` and `rhypergeom` in the order `(m, a, b, n)`. New options: `sinc(x, { normalized: false })`, the Hyndman-Fan types 1 to 9 as `method` of `quantile`, `prctile`, `Quartiles` and `InterquartileRange`, and `fitDistribution(name, data, { unbiased, parameterization })`.
- 9956377: Add the MATLAB fit and likelihood functions (#1687): `normfit`, `lognfit`, `exponentialFit`, `gamfit`, `betafit`, `binofit`, `evfit`, `gevfit`, `gpfit`, `nbinfit`, `poissfit`, `raylfit`, `unifit` and `wblfit` with confidence limits; `normlike`, `lognlike`, `explike`, `gamlike`, `betalike`, `evlike`, `gevlike`, `gplike` and `wbllike` with the inverse of the observed information; `paramci` with exact, Wald and likelihood-ratio limits; `bootci`; and `copulafit`. `fitDistribution` gets the families `gev`, `gpd` and `extremeValue`, and the `rate` of a gamma fit. `fitdist` uses exact derivatives, and throws a `RangeError` for data whose likelihood has no maximum.
- 7655496: Add descriptive statistics completion batch 2/3 (#1684 / STAT-4-p2): 90 SciPy, Wolfram Language, and Mathcad statistical functions across moments and robust dispersion (`kstat`, `kstatvar`, `lmoment`, `expectile`, `QnDispersion`, `SnDispersion`, `ContraharmonicMean`, `FactorialMoment`, `PowerSymmetricPolynomial`, `MomentEvaluate`, `QuartileDeviation`, `QuartileSkewness`, `cumfreq`, `relfreq`, `scoreatpercentile`, `sigmaclip`, `obrientransform`), rank association and probability plots (`GoodmanKruskalGamma`, `HoeffdingD`, `PillaiTrace`, `kendtau`, `kendtau2`, `kendltau`, `kendltau2`, `contingtbl`, `pareto`, `probplot`, `ppcc_plot`, `ppcc_max`, `qqplot`), distribution transforms, survival, sensitivity and reliability importance (`differential_entropy`, `directional_stats`, `estimated_cdf`, `statsExp`/`rvExp`, `statsLog`/`rvLog`, `logrank`, `make_distribution`, `mvsdist`, `order_statistic`, `sobol_indices`, and the 7 Wolfram reliability importance measures), smoothing and spatial point-process estimators (`DesignMatrix`, `ksmooth`, `supsmooth`, `MeanShift`, `predict`, `HistogramPointDensity`, `SmoothPointDensity`, `NearestNeighborG`, `PairCorrelationG`, `SpatialJ`, `SpatialEstimate`, `SpatialEstimatorFunction`), Wolfram collection/coordinate/sequence/graph utilities, and statistical model option descriptors.
- 903097d: Add spatial distance metrics (`pdist`, `cdist`, `squareform`, `sqeuclidean`, `cosine`, `correlation`, `hamming`, `jaccard`, `braycurtis`, `canberra`, `dice`, `rogerstanimoto`, `russellrao`, `seuclidean`, `sokalsneath`, `yule`, `directedHausdorff`, `isValidDm`, `isValidY`, `numObsDm`, `numObsY`), hierarchical clustering (`linkage`, `single`, `complete`, `average`, `weighted`, `centroidLinkage`, `medianLinkage`, `ward`, `fcluster`, `fclusterdata`, `clusterdata`, `cophenet`, `inconsistent`, `maxdists`, `maxinconsts`, `maxRstat`, `ClusterNode`, `DisjointSet`, `toTree`, `cutTree`, `dendrogram`, `leavesList`, `leaders`, `correspond`, `isClusterIsomorphic`, `isMonotonic`, `isValidLinkage`, `isValidIm`, `numObsLinkage`, `optimalLeafOrdering`, `fromMlabLinkage`, `toMlabLinkage`), vector quantization & partitional/mixture clustering (`whiten`, `vq`, `pyVq`, `kmeans2`, `kmedoids`, `fitgmdist`, plus `init`/`seed`/`replicates`/`thresh`/`distance` options on `kmeans`), and spatial searchers (`ExhaustiveSearcher`, `HnswSearcher`, `hnswSearcher`) matching SciPy 1.18.1 and MATLAB (#1689).
- 134ff20: Add spectral estimation, linear prediction and signal measurements: the SciPy `welch`, `envelope` and `peak_prominences`; the MATLAB autoregressive, subspace, multitaper and Lomb-Scargle estimates, the conversions of prediction polynomials, the power-band, tone, pulse and state-level measurements, and the alignment functions. `findPeaks`, `periodogram`, `welchPSD`, `spectrogram`, `decimate`, `dtw`, `resamplePoly` and `detrend` have the options of SciPy and MATLAB.
- 134ff20: Add distribution families, part 3 (#1679): 51 univariate families (`alphaDist`, `arcsineDist`, `betaPrimeDist`, `dagumDist`, `generalizedHyperbolicDist`, `hoytDist` and others), Coxian, first-passage, compound Poisson, histogram, categorical, binormal and Dirichlet-multinomial distributions, copulas (`copulacdf`, `copulapdf`, `copularnd`, `copulastat`, `copulaparam`, `copulaDist`), circular and Gaussian matrix ensembles, and the Bernoulli, Barabasi-Albert and degree-sequence random graphs. The univariate families also work by name in `cdf`, `pdf`, `icdf`, `randomFromDist` and `distributionByName`.
- 903097d: Add complete STAT-5 hypothesis testing, ANOVA/MANOVA, repeated-measures, contingency table, association, and resampling parity across SciPy 1.18.1, MATLAB, and Mathematica (#1686).
- 9956377: Add the first part of the special-function long tail (#1629): zeros of the Airy, Kelvin, error and Fresnel functions, `h1vp`, `besselpoly`, `AngerJ`, `CoulombH2`, `AppellF1` to `AppellF4`, `BilateralHypergeometricPFQ`, `GeneralizedPolyLog`, `DirichletBeta`, `DirichletLambda`, `DedekindEta`, `EllipticNomeQ`, `EllipticThetaPrime`, `EllipticLog`, `EllipticExp`, `EllipticExpPrime`, the Carlson forms `carlsonRE`, `carlsonRG`, `carlsonRK` and `carlsonRM`, ellipsoidal harmonics, orthogonal polynomials as `Poly1d` objects and as values, the cdflib parameter inverses (`bdtrik`, `btdtria`, `chndtrix`, `fdtridfd`, `gdtria` and others), careful elementary helpers (`cosm1`, `exprel`, `boxcox1p`, `cotdg`, `factorialk`), and the CAS functions `functionPoles` and `contourIntegrate`.
- 903097d: Add NumPy 2.5.5-compatible Random Generator API (`SeedSequence`, `BitGenerator`, `PCG64`, `PCG64DXSM`, `MT19937`, `Philox`, `SFC64`, `MRG32k3a`, `Generator`, `defaultRng`), MATLAB stream wrappers (`RandStream`, `rng`, `rand`, `randn`, `randi`, `randperm`), Wolfram utilities (`randomVariate`, `randomComplex`, `randomGeneratorState`, `randomPermutation`, `randomSeeding`, `randomInstance`, `randomWord`), and synchronous seeded `Distribution.sampleWith` (#1682).
- 134ff20: Add the probability distributions of SciPy and the Wolfram Language from `powerlaw` to `zipfian`: univariate laws (`skellamDist`, `studentizedRangeDist`, `tracyWidomDist`, `voigtDist`, `zipfDist`, truncated and shifted laws, ...), `wishartDist`, `vonMisesFisherDist`, random rotations, correlation matrices, contingency tables and graphs, the derived laws `probabilityDist`, `productDist`, `quantityDist`, `splicedDist`, `standbyDist` and `survivalDist`, the MATLAB test `rjtest`, and the Mathcad functions `qgeom`, `rgeom`, `rcauchy` and `rlogis` (#1681).
- b8a116c: Add Quasi-Monte Carlo (QMC) sampling engines (`QMCEngine`, `Halton`, `Sobol`, `LatinHypercube`, `PoissonDisk`, `MultivariateNormalQMC`, `MultinomialQMC`) and discrepancy/scaling functions (`discrepancy`, `updateDiscrepancy`, `geometricDiscrepancy`, `scale`) matching `scipy.stats.qmc` 1.18.1 (#1690).
- 134ff20: Computational geometry and regions, part 3/4 (#1657): mesh cell queries, annotations, refinement and repair; region relations, moments, offsets, curvature, fits, conversions and shortest paths; polygon and polyhedron structure; random polygons and polyhedra; fractal meshes and space-filling curves; reflection, shear and rescaling transforms; `RotationSpline`; more `RigidTransform` conversions; `NeedlemanWunschSimilarity`, `PointDensityFunction` and `PointStatisticFunction`. `RigidTransform.from_matrix` now rejects a last row other than `[0, 0, 0, 1]`.
- 7655496: Implement STAT-7 regression models and dimensionality reduction parity across all 67 symbols (#1688):
  
  - Fix `glm` unknown-family validation and add `binomial` (`logit`/`probit`/`cloglog`), `normal`/`gaussian`, and `inversegaussian` families alongside `glmfit` and `fitglm`.
  - Upgrade `principalComponentAnalysis` (`pca`) with SVD-backed `latent`, `tsquared`, `mu`, `Centered`, `Weights`, and `VariableWeights`, and add `regress` with confidence and residual-outlier intervals.
  - Add multivariate and dimensionality-reduction methods (`cmdscale`, `mdscale`, `pcacov`, `pcares`, `ppca`, `rotatefactors`, `factoran`, `nnmf`, `plsregress`).
  - Add regression design and inference helpers (`x2fx`, `designMatrix`, `coefCI`, `coefTest`, `devianceTest`, `testDeviance`, `glmval`, `invpred`, `polyconf`, `regstats`).
  - Add regression fitting, regularization, and mixed-effects models (`fitmnr`, `fitrgp`, `lassoglm`, `mvregress`, `mvregresslike`, `robustfit`, `stepwisefit`, `stepwiselm`, `stepwiseglm`, `fitlmcens`, `fitrqlinear`, `fitlme`, `fitlmematrix`, `fitglme`, `fixedEffects`, `randomEffects`, `covarianceParameters`, plus `ridge` standardization and `lasso` path/CV options).
  - Add model objects (`LinearModel`, `GeneralizedLinearModel`, `LinearMixedModel`, `GeneralizedLinearMixedModel`, `MultinomialRegression`, `CensoredLinearModel`, and Mathematica-style model specs `ModelFit`, `FittedModel`, `ModelFitReport`, `PolynomialModel`, `ExponentialModel`, `LogModel`, `PowerModel`, `PeriodicModel`, `FormulaModel`, `ProbitModelFit`, `KernelModelFit`, `LocalModelFit`, `TimeSeriesModelFit`, `DecisionTreeModel`, `NearestModel`, `PerceptronModel`, `VariogramModel`, `EstimatedVariogramModel`, `SystemModel`).
- 134ff20: Add distribution objects (Laplace, logistic, log-logistic, log-uniform, Nakagami, Rice, skew normal, von Mises, stable, truncated normal, t location-scale, noncentral chi-square, F and t, Pearson system, piecewise linear, multinomial, multivariate t), `paretotails`, `reliabilityDist`, `sliceDist` and `stationaryDist`, and the MATLAB functions `makedist`, `mle`, `mlecov`, `negloglik`, `proflik`, `ksdensity`, `mvksdensity`, `mvncdf`, `mvtcdf`, `mvtpdf`, `mvtrnd`, `mnpdf`, `mnrnd`, `ncf*`, `nct*`, `ncx2*`, `pears*`, `kstest`, `lillietest`, `ztest`, `vartest`, `ranksum`, `multcompare`, `meanEffectSize`, `sampsizepwr`, `mhsample`, `slicesample`, `posterior`, `randsample`, `sobolset`, `qrandstream` and seven random functions (#1678). `negativeBinomialDist` takes any positive real `r`. Fix `noncentralTCDF`, `noncentralChi2CDF`, `noncentralFCDF`, `noncentralChi2PDF`, `vonMisesPDF`, `skellamPMF`, `skewNormalCDF`, the truncated normal, inverse gamma, GEV, Nakagami, Cauchy and logistic functions, `tTestPower`, and the central densities with large parameters: they overflowed, cancelled or stopped a sum too early.
- a18eac6: Add worker-pool accelerated `parallelKendallTau` and `parallelTheilSen` async siblings backed by balanced pair-band `ComputePool.kendallTauPairs` and `ComputePool.theilSenSlopes` (Wave 4.2, #1803).
- 7655496: Implement descriptive statistics completion part 3/3 (#1685, STAT-4-p3): limit-trimmed statistics (`tmean`, `tmin`, `tmax`, `tvar`, `tstd`, `tsem`), proportion slicing (`trim1`, `trimboth`), Wolfram trimmed/winsorized statistics (`TrimmedVariance`, `WinsorizedMean`, `WinsorizedVariance`), shared rank tie correction (`tiecorrect`), relative z-scores (`zmap`), Yeo–Johnson transforms (`yeojohnson`, `yeojohnson_llf`, `yeojohnson_normmax`, `yeojohnson_normplot`), N-D 1-Wasserstein optimal transport (`wasserstein_distance_nd`), truncated distribution wrapper (`truncate`), Mathcad iterative median smoother (`VSmooth`), and Wolfram descriptive/spatial/multivariate symbols (`TakeLargestBy`, `TakeSmallest`, `TakeSmallestBy`, `TimeObject`, `VarianceEstimatorFunction`, `VariogramFunction`, `WatershedComponents`, `Weights`, `WilksW`).
- 7655496: Complete descriptive statistics parity batch 1/3 (`STAT-4-p1`, 90 rows across NumPy 2.5.5, SciPy 1.18.1, MATLAB, Mathcad, and Wolfram Language): fix `pchip` end-slope defect by delegating to the canonical three-point Fritsch-Carlson evaluator and add the unified `Interpolation` front door; extend `corr`, `cov`, `corrcoef`, `iqr`, `kurtosis`, `skewness`, `rankdata`, `zscore`, `quantileSeq`, `ecdf`, `entropy`, `histogram`, `trimmedMean`, `mad`, `mode`, `median`, `mean`, `std`, `variance`, `min`, and `max` with backward-compatible NumPy/SciPy/MATLAB options and strict unknown-option validation; and add `quantile`, `prctile`, `Quartiles`, `InterquartileRange`, `percentileofscore`, `median_abs_deviation`, `trimmean`, `boxcox`, `boxcox_llf`, `boxcox_normmax`, `boxcox_normplot`, `binned_statistic`, `binned_statistic_2d`, `binned_statistic_dd`, `hist`, `bounds`, `MinMax`, `maxWithIndex`, `minWithIndex`, `maxk`, `mink`, `rms`, `RootMeanSquare`, `rmse`, `mape`, `Counts`, `tabulate`, `crosstab`, `grpstats`, `Cumulant`, `BiweightLocation`, `BiweightMidvariance`, `bayes_mvs`, `AugmentedSymmetricPolynomial`, `boxplot`, `boxplotgraph`, `corrcov`, `cholcov`, `nearcorr`, `robustcov`, `partialcorr`, `partialcorri`, `xcorr`, `xcov`, `AbsoluteCorrelation`, `BlomqvistBeta`, `mldivide`, `mrdivide`, `fit`, `statsAbs`/`rvAbs`, `AlternativeHypothesis`, `ConfidenceLevel`, `ConfidenceTransform`, `BarlowProschanImportance`, `CentralFeature`, `SpatialMedian`, `MeanPointDensity`, `EmptySpaceF`, `BesagL`, `BinnedVariogramList`, `Dendrogram`, `ClusterDissimilarityFunction`, `ClusteringMeasurements`, `AnomalyDetection`, `ComponentMeasurements`, `kde`, `EventSeries`, `TimeSeries`, `TimeSeriesForecast`, `FindFormula`, `EditDistance`, `SequenceCount`, and `Association` (#1683).
- 134ff20: Add the special functions of the parity issue #1631: spheroidal, modified Mathieu, Lommel, Riccati–Bessel and parabolic-cylinder functions and sequences, Legendre sequences, q-analogues (`QPochhammer`, `QGamma`, `QBinomial`, `QHypergeometricPFQ`, …), Neville theta functions, `ModularLambda`, `MittagLefflerE`, `MarcumQ`, `logBarnesG`, `riemannSiegelTheta`, `riemannXi`, `MultipleZeta`, `MultiplePolyLog`, the inverse negative-binomial, Poisson, normal, noncentral F and noncentral t functions, stable elementary combinations (`logExpit`, `powm1`, `relEntr`, …), `NContourIntegrate`, `principalValue`, `ResidueSum`, `RankedMax`, `RankedMin`, `PauliMatrix` and `rootsChebyshevC`.
- 9956377: Add generalised functions (`dirac`, `diracDelta`, `heavisideTheta`, `unitStep`, `ramp`, `diracComb`, `rectangularPulse`, `triangularPulse`, `unitBox`, `unitTriangle`, `heavisidePi`, `heavisideLambda`, `discreteIndicator`), exact symbolic integral transforms with their inverses (Laplace, bilateral Laplace, Fourier, cosine, sine, Hilbert, Mellin, Hankel, Radon, Z, and generating functions), Fourier series coefficients, symbolic and numeric sums and products (`symsum`, `symprod`, `NSum`, `NProduct`, `TruncateSum`, `SumConvergence`, `AsymptoticSum`, `AsymptoticProduct`), recurrences (`DifferenceDelta`, `DifferenceQuotient`, `LinearRecurrence`, `FindLinearRecurrence`, `FindGeneratingFunction`, `DifferenceRootReduce`, `RSolveValue`), `icwt`, and `cumulantGeneratingFunction` (#1622). `laplace`, `inverseLaplace`, `inverseLaplaceTransform`, `zTransform`, `symbolicSum`, `symbolicProd` and `asymptotic` use the same exact rules when their own do not apply. `polygamma` accepts a complex argument.
- b6c1673: Units in the fitting, interpolation, rounding and matrix routines (#1639): `polyFit`, `polyfit`, `linregress`, `leastSquares`, `lstsq`, `linsolve`, `curvefit`, `levenbergMarquardt`, the interpolation and spline functions, `round`/`floor`/`ceil`/`fix` with one argument, and `mod` convert the units of their arguments and return Units. A wrong dimension throws a `DimensionError`.
- 134ff20: Add the probability distributions of SciPy and the Wolfram Language from `hypsecant` to `PowerDistribution`: univariate laws (`landauDist`, `kappa4Dist`, `noncentralBetaDist`, `kolmogorovDist`, ...), multivariate and matrix laws (`inverseWishartDist`, `matrixTDist`, `multivariateHypergeometricDist`, ...), the derived laws `orderDist`, `parameterMixtureDist` and `marginalDist`, `learnDistribution`, the MATLAB tests `knntest` and `mmdtest`, and `pearsinv` and `pgeom` (#1680). `cdf`, `pdf`, `icdf` and `distributionByName` take 57 new names. Corrections: `poissonDist` draws right samples for a mean above 745, `gammaDist` and `weibullDist` have a density of 0 at infinity, the log tails of `gammaDist` are right for a shape above 1000, and `negativeBinomialDist` takes any real `r > 0`.
- 9956377: NumPy reductions along axes (#1609). `sum`, `prod`, `mean`, `median`, `max`, `min`, `std`, `variance`, `ptp` and the `nan*` reductions accept `axis`, `keepdims`, `where`, `initial`, `dtype` and `out` where NumPy does; `sum` also accepts the MATLAB flags `'omitnan'`, `'all'`, `'native'` and `'double'`. `cumsum` and `cumprod` accept `axis`, `dtype` and `includeInitial`, and `weightedMean` accepts `axis`, `keepdims` and `returned`. New functions: `argmax`, `argmin`, `nanargmax`, `nanargmin`, `countNonzero`, `nanmax`, `nanmin`, `nansum`, `nanprod`, `nancumsum`, `nancumprod`, `cumulativeSum`, `cumulativeProd`, `percentile`, `nanpercentile`, `nanquantile`, `amax` and `amin`.
- 9956377: Add the second part of the Wolfram random-process and time-series functions (#1692): `TimeSeriesQ`, `TimeSeriesMap`, `TimeSeriesMapThread`, `TimeSeriesThread`, `TimeSeriesShift`, `TimeSeriesRescale` and `TimeSeriesWindow` for time series, event series and ensembles; `TransformMissing` and `TransformAnomalies`; `WhiteNoiseProcess`, `ToInvertibleTimeSeries` and `WeakStationarity`; and the cluster process `VarianceGammaPointProcess`. `RandomFunction`, `FindProcessParameters`, `KalmanFilter`, `FindPointProcessParameters` and the parameter tests accept the new processes.
  
  Fix `ripleyK` of `MaternPointProcess`, `ThomasPointProcess` and `CauchyPointProcess`, which omitted the cluster term for three or more dimensions; the simulation of heavy-tailed cluster processes, which lost distant clusters; `PointProcessFitTest` for a ball region; and the objects of `TimeSeries()` and `EventSeries()`, which `EventSeriesQ` and the stochastic-process functions rejected.
- 903097d: Add 90 random process, HMM, queueing, spatial point process, and time-series / event-series data operations (`ARProcess`, `MAProcess`, `ARMAProcess`, `ARIMAProcess`, `SARMAProcess`, `SARIMAProcess`, `FARIMAProcess`, `ARCHProcess`, `GARCHProcess`, `WienerProcess`, `GeometricBrownianMotionProcess`, `OrnsteinUhlenbeckProcess`, `CoxIngersollRossProcess`, `BrownianBridgeProcess`, `ItoProcess`, `StratonovichProcess`, `FractionalBrownianMotionProcess`, `FractionalGaussianNoiseProcess`, `TelegraphProcess`, `RandomWalkProcess`, `PoissonProcess`, `CompoundPoissonProcess`, `InhomogeneousPoissonProcess`, `RenewalProcess`, `CompoundRenewalProcess`, `BernoulliProcess`, `BinomialProcess`, `DiscreteMarkovProcess`, `ContinuousMarkovProcess`, `MarkovProcessProperties`, `TransformedProcess`, `RandomFunction`, `KalmanFilter`, `EstimatedProcess`, `FindProcessParameters`, `ProcessParameterQ`, `ProcessParameterAssumptions`, `HiddenMarkovProcess`, `FindHiddenMarkovStates`, `hmmdecode`, `hmmestimate`, `hmmgenerate`, `hmmtrain`, `hmmviterbi`, `ErlangB`, `ErlangC`, `QueueingProcess`, `QueueingNetworkProcess`, `QueueProperties`, all 20 spatial point process constructors/estimators/tests, and all 20 time/event-series/tabular/calendar/astro operations) (#1691).

### Patch Changes

- 1ad14ff: Route wide-design `ols` and `ridge` normal equations (`XᵀX` and `Xᵀy`) through `backendManager.multiply` (WASM SIMD GEMM) at `p²n >= 13,824` flops when WASM is initialized and deterministic mode is off (Wave 2.2, Refs #1803).
- 903097d: Carry physical Units through scalar numeric calculus, root-finding, optimization, and PDE solvers via shared strip/re-attach Unit adapters (`cumtrapz`, `trapz`, `simpson`/`simpsons`, `tanhSinh`, definite `integrate`, `derivativeAt`/`valueAndDerivativeAt`, `newton`, `secant`, `halley`, `fsolve`/`root`, `minimizeScalar`, `minimize`/`maximize`, `minimizeConstrained`, `solvePDE`, and `solveParabolicPDE`), converting compatible inputs to a common scale, attaching derived output units (or returning plain numbers when dimensions cancel), and throwing clear `DimensionError`/`TypeError`/`RangeError` on mismatched dimensions, mixed Unit/number inputs, or non-finite/valueless Units (#1638).
- 0280667: Inline the ARC4-drop[256] seeded PRNG matching `seedrandom@3.0.5` and remove the `seedrandom` runtime dependency (DR-6, #1804). Seeded `random`, `randomInt`, `pickRandom`, and `createRng` sequences remain bit-for-bit identical; `null` seeds remain unreproducible.
- 9956377: Correct the regularized incomplete gamma and beta functions, and the distribution functions on them, for large parameters. The iterations stopped at a fixed count without a sign: `gammainc(1e4, 9900)` was 0.15729 and is now 0.158651192193565.
- 9956377: Fix special functions that returned a wrong value without a message where a series, a continued fraction or a quadrature stopped at a fixed number of terms, and numeric `limit` where its samples had not converged.
- a18eac6: Add import-free AssemblyScript WASM kernels for pairwise squared distances / k-means assignment (`distance.ts`), CSR sparse matrix-vector multiply / PageRank / eigenvector centrality (`spmv.ts`), and N-D multilinear interpolation gather (`interpn.ts`), wired behind measured Node 22 size bands (`#1803` Waves 3.1–3.3).
- Updated dependencies [3ba73ff]
- Updated dependencies [7e29a12]
- Updated dependencies [7655496]
- Updated dependencies [7e29a12]
- Updated dependencies [7e29a12]
- Updated dependencies [b6c1673]
- Updated dependencies [8086028]
- Updated dependencies [903097d]
- Updated dependencies [3daae79]
- Updated dependencies [903097d]
- Updated dependencies [903097d]
- Updated dependencies [0e06193]
- Updated dependencies [134ff20]
- Updated dependencies [a18eac6]
- Updated dependencies [9956377]
- Updated dependencies [134ff20]
- Updated dependencies [7e29a12]
- Updated dependencies [829878a]
- Updated dependencies [23e73b6]
- Updated dependencies [a7b03ba]
- Updated dependencies [9956377]
- Updated dependencies [a18eac6]
- Updated dependencies [3daae79]
- Updated dependencies [a18eac6]
- Updated dependencies [cd764a6]
- Updated dependencies [7655496]
- Updated dependencies [a18eac6]
- Updated dependencies [9956377]
- Updated dependencies [b6c1673]
- Updated dependencies [91ea441]
- Updated dependencies [cf3396a]
- Updated dependencies [9956377]
- Updated dependencies [7655496]
- Updated dependencies [9956377]
  - @danielsimonjr/mathts-matrix@0.16.0
  - @danielsimonjr/mathts-core@0.33.0
  - @danielsimonjr/mathts-geometry@0.3.0
  - @danielsimonjr/mathts-arithmetic@0.4.0
  - @danielsimonjr/mathts-parallel@0.14.0

## 0.7.0

### Minor Changes

- 525734a: Expose numerical kernels at `@danielsimonjr/mathts-core/special`. Statistics now owns distributions, probability, inference and regression. Functions re-exports the same APIs. Statistics no longer requires functions as a peer.
- ba6718d: Merge `@danielsimonjr/mathts-statistics-kernels` into `@danielsimonjr/mathts-statistics`. The native statistics kernels now live in `statistics/src/` and are exported from the new `@danielsimonjr/mathts-statistics/kernels` subpath, which `@danielsimonjr/mathts-functions` and the statistics facade import. `@danielsimonjr/mathts-statistics` depends on `@danielsimonjr/mathts-functions` as a peer dependency. The `@danielsimonjr/mathts-statistics-kernels` package is removed from the workspace.

### Patch Changes

- d45bbbe: Fix statistics parity bugs (#1593): the exact tie-free Kendall p-value no longer subtracts already-updated recurrence cells; `kolmogorovSmirnovTest` returns the exact two-sided Kolmogorov p-value; `multipleTest`/`multipleComparison` support `'by'` and throw a TypeError for unknown methods; `glm` supports `'binomial'` (logit) and `'normal'` (identity) families and throws a TypeError for unknown families or links; `cov` throws a TypeError for a `ddof` that is not a non-negative integer.
- Updated dependencies [168eddb]
- Updated dependencies [c1d3ed6]
- Updated dependencies [525734a]
- Updated dependencies [be27f48]
- Updated dependencies [c67bc98]
- Updated dependencies [c833fdf]
- Updated dependencies [50d2ca4]
  - @danielsimonjr/mathts-matrix@0.15.0
  - @danielsimonjr/mathts-core@0.32.0
  - @danielsimonjr/mathts-geometry@0.2.1
  - @danielsimonjr/mathts-arithmetic@0.3.0
  - @danielsimonjr/mathts-parallel@0.13.0

## 0.6.0

### Minor Changes

- 1620594: Share native statistics kernels and delegate MathJS ordered reductions and partition selection to the statistics package.

### Patch Changes

- Updated dependencies [2bcf965]
- Updated dependencies [1db8f5a]
- Updated dependencies [86500a9]
- Updated dependencies [b75e51c]
- Updated dependencies [8c87b43]
- Updated dependencies [3774cae]
- Updated dependencies [1620594]
- Updated dependencies [022bfe4]
- Updated dependencies [69921e3]
- Updated dependencies [20ccbf2]
- Updated dependencies [8d39d1d]
- Updated dependencies [18dc341]
- Updated dependencies [dcb0ffb]
- Updated dependencies [d42f47c]
- Updated dependencies [cf19efe]
- Updated dependencies [e0dadb0]
- Updated dependencies [dcb0ffb]
- Updated dependencies [9ab885c]
- Updated dependencies [79f310c]
- Updated dependencies [290a140]
- Updated dependencies [b5c3a08]
- Updated dependencies [ec7fd7b]
- Updated dependencies [18dc341]
- Updated dependencies [b86c8ab]
- Updated dependencies [0c49a8a]
- Updated dependencies [f8121e1]
- Updated dependencies [5927253]
- Updated dependencies [f207f7e]
- Updated dependencies [c6a4fa3]
- Updated dependencies [2f8db2b]
- Updated dependencies [2d841de]
- Updated dependencies [dcb0ffb]
- Updated dependencies [0b9aac1]
- Updated dependencies [e8cb640]
- Updated dependencies [29e26c0]
- Updated dependencies [0b1a495]
- Updated dependencies [a00cd83]
- Updated dependencies [98ee4a0]
- Updated dependencies [dcb0ffb]
- Updated dependencies [81a0d18]
- Updated dependencies [4849863]
- Updated dependencies [97f8195]
- Updated dependencies [f712d08]
- Updated dependencies [0c31994]
- Updated dependencies [cbd5fc1]
- Updated dependencies [aaf063e]
- Updated dependencies [78851af]
- Updated dependencies [8bda2e3]
- Updated dependencies [b6ff213]
- Updated dependencies [08c99f6]
- Updated dependencies [37dd8a8]
- Updated dependencies [2355d55]
- Updated dependencies [94adbfe]
- Updated dependencies [8900e2a]
- Updated dependencies [06c0267]
- Updated dependencies [b5b703f]
- Updated dependencies [b42cafd]
- Updated dependencies [8e10287]
- Updated dependencies [b4ecc69]
- Updated dependencies [74b1ee6]
- Updated dependencies [7b5b899]
- Updated dependencies [552e3d5]
- Updated dependencies [41819c8]
- Updated dependencies [9701fdc]
- Updated dependencies [80b5234]
- Updated dependencies [5e3dbc3]
- Updated dependencies [e14eec8]
- Updated dependencies [3c9486e]
- Updated dependencies [bbb98f2]
- Updated dependencies [3fb1416]
- Updated dependencies [2d841de]
- Updated dependencies [714ec07]
- Updated dependencies [df5970b]
- Updated dependencies [c6d0432]
- Updated dependencies [fedf505]
- Updated dependencies [6424bc2]
- Updated dependencies [e4692dd]
- Updated dependencies [9273d01]
- Updated dependencies [6a9b521]
- Updated dependencies [fee64b5]
- Updated dependencies [c8d9c9a]
- Updated dependencies [88ef130]
- Updated dependencies [60c5d29]
- Updated dependencies [977395b]
- Updated dependencies [8d59fe9]
- Updated dependencies [7f076f4]
- Updated dependencies [26a1d1d]
- Updated dependencies [7af1b31]
- Updated dependencies [06d6041]
- Updated dependencies [8720bd9]
- Updated dependencies [b7745a5]
- Updated dependencies [432a0b0]
- Updated dependencies [7e9dd64]
- Updated dependencies [d1d604c]
- Updated dependencies [0101773]
- Updated dependencies [bbb4f53]
- Updated dependencies [1a810ee]
- Updated dependencies [3752674]
- Updated dependencies [efeb410]
- Updated dependencies [6868b57]
- Updated dependencies [b778195]
- Updated dependencies [dcb0ffb]
- Updated dependencies [b03622e]
- Updated dependencies [1c7c327]
- Updated dependencies [c77aae6]
- Updated dependencies [579ffbb]
- Updated dependencies [a20fd3d]
- Updated dependencies [b7de0d6]
- Updated dependencies [38cfbce]
- Updated dependencies [1c7c327]
- Updated dependencies [d61f604]
- Updated dependencies [faf8abb]
- Updated dependencies [6809679]
- Updated dependencies [0e4815f]
- Updated dependencies [01620eb]
- Updated dependencies [c3ac7b9]
- Updated dependencies [7dd41b6]
- Updated dependencies [f336a14]
- Updated dependencies [0f77acd]
- Updated dependencies [70fab7b]
- Updated dependencies [9f52410]
- Updated dependencies [88f1d5d]
- Updated dependencies [2fd4fd1]
- Updated dependencies [bfa8c78]
- Updated dependencies [4a59148]
- Updated dependencies [ab0c97c]
- Updated dependencies [c102550]
- Updated dependencies [7f11480]
- Updated dependencies [216a765]
- Updated dependencies [72a9891]
- Updated dependencies [6b9bbba]
- Updated dependencies [4f3138b]
- Updated dependencies [7d8e919]
- Updated dependencies [12aa276]
- Updated dependencies [ed68463]
- Updated dependencies [be029e0]
- Updated dependencies [892fd69]
- Updated dependencies [2d841de]
- Updated dependencies [e6f5401]
- Updated dependencies [64c0cec]
- Updated dependencies [d3b4826]
- Updated dependencies [c7a8db6]
- Updated dependencies [9701fdc]
- Updated dependencies [7e9dd64]
- Updated dependencies [c5c2b99]
- Updated dependencies [3f14de9]
- Updated dependencies [dcb0ffb]
- Updated dependencies [2c6a1d4]
- Updated dependencies [5c2fccb]
- Updated dependencies [6aaf0dc]
- Updated dependencies [ad7714c]
- Updated dependencies [5abe71e]
- Updated dependencies [f1fa5ef]
- Updated dependencies [b425364]
- Updated dependencies [de5aa01]
- Updated dependencies [8be374c]
- Updated dependencies [9fb456a]
- Updated dependencies [2bd5665]
- Updated dependencies [ff586ee]
- Updated dependencies [e09df7e]
- Updated dependencies [5a68eda]
- Updated dependencies [f151e6a]
- Updated dependencies [5307163]
- Updated dependencies [2b22295]
- Updated dependencies [884b66d]
- Updated dependencies [76f7a5b]
- Updated dependencies [93c6821]
- Updated dependencies [a37e89c]
- Updated dependencies [195bc6e]
- Updated dependencies [ced6896]
- Updated dependencies [d433ff8]
- Updated dependencies [376a32c]
- Updated dependencies [b03622e]
- Updated dependencies [ad8bcea]
- Updated dependencies [cdd3eaa]
- Updated dependencies [d09a796]
- Updated dependencies [dcb0ffb]
- Updated dependencies [59a9656]
- Updated dependencies [dcb0ffb]
- Updated dependencies [4204569]
- Updated dependencies [79f310c]
- Updated dependencies [898069d]
- Updated dependencies [e01bb6f]
- Updated dependencies [e8ca6d4]
- Updated dependencies [e669b15]
- Updated dependencies [81a0d18]
- Updated dependencies [dcb0ffb]
- Updated dependencies [dcb0ffb]
- Updated dependencies [38990ad]
- Updated dependencies [03bed3f]
- Updated dependencies [b089126]
- Updated dependencies [957933f]
- Updated dependencies [e3c8bbc]
- Updated dependencies [ceed46f]
- Updated dependencies [2ea38f4]
- Updated dependencies [a0da535]
- Updated dependencies [2d841de]
- Updated dependencies [b6ac8bc]
- Updated dependencies [3256ccd]
- Updated dependencies [84a82cb]
- Updated dependencies [e3bf75d]
- Updated dependencies [6321c2e]
- Updated dependencies [80243cb]
- Updated dependencies [75b9cf7]
- Updated dependencies [c345284]
  - @danielsimonjr/mathts-functions@0.90.0
  - @danielsimonjr/mathts-core@0.31.0
  - @danielsimonjr/mathts-statistics-kernels@0.1.1
  - @danielsimonjr/mathts-matrix@0.14.0
  - @danielsimonjr/mathts-arithmetic@0.2.5

## 0.5.4

### Patch Changes

- 7704089: Publish the source changes that were missing from the previous npm versions so that the runtime dependencies expose the contracts used by the functions bundle. Compute determinants, means, and covariances without premature overflow. Apply instance precision to BigNumber arithmetic, simplify exact radical identities before numerical approximation, and clarify errors for untracked autodiff operands.
- Updated dependencies [7704089]
  - @danielsimonjr/mathts-functions@0.89.1

## 0.5.3

### Patch Changes

- Updated dependencies [90ff360]
- Updated dependencies [576726b]
- Updated dependencies [04df2cc]
- Updated dependencies [576726b]
- Updated dependencies [884eada]
- Updated dependencies [576726b]
- Updated dependencies [576726b]
- Updated dependencies [0c124c0]
- Updated dependencies [576726b]
- Updated dependencies [67c9b6f]
- Updated dependencies [291a3e9]
- Updated dependencies [291a3e9]
- Updated dependencies [90ff360]
- Updated dependencies [576726b]
  - @danielsimonjr/mathts-functions@0.89.0

## 0.5.2

### Patch Changes

- Updated dependencies [8879eea]
- Updated dependencies [9cda207]
- Updated dependencies [a7c47d4]
- Updated dependencies [44d5dd0]
- Updated dependencies [b866b34]
- Updated dependencies [a5bc409]
- Updated dependencies [9cda207]
- Updated dependencies [9cda207]
- Updated dependencies [ba1fdea]
- Updated dependencies [2df36db]
- Updated dependencies [33acba1]
- Updated dependencies [c12439a]
- Updated dependencies [a5bc409]
- Updated dependencies [c12439a]
- Updated dependencies [789a41a]
- Updated dependencies [f4df499]
- Updated dependencies [2df36db]
- Updated dependencies [8879eea]
- Updated dependencies [3b2ffe6]
- Updated dependencies [33acba1]
- Updated dependencies [f4df499]
- Updated dependencies [b866b34]
- Updated dependencies [6c87a8b]
- Updated dependencies [44d5dd0]
- Updated dependencies [789a41a]
- Updated dependencies [44d5dd0]
- Updated dependencies [a50902c]
- Updated dependencies [789a41a]
- Updated dependencies [a50902c]
- Updated dependencies [a50902c]
- Updated dependencies [4966096]
- Updated dependencies [44d5dd0]
- Updated dependencies [8879eea]
- Updated dependencies [89f1ec7]
- Updated dependencies [c12439a]
- Updated dependencies [789a41a]
- Updated dependencies [aaa52d3]
- Updated dependencies [a7c47d4]
- Updated dependencies [3b2ffe6]
- Updated dependencies [a50902c]
- Updated dependencies [3b2ffe6]
- Updated dependencies [a50902c]
- Updated dependencies [3b2ffe6]
- Updated dependencies [8879eea]
- Updated dependencies [aaa52d3]
- Updated dependencies [4966096]
- Updated dependencies [44d5dd0]
- Updated dependencies [6c87a8b]
- Updated dependencies [a50902c]
- Updated dependencies [a50902c]
- Updated dependencies [a5bc409]
- Updated dependencies [9cda207]
- Updated dependencies [8879eea]
- Updated dependencies [a5bc409]
- Updated dependencies [2df36db]
- Updated dependencies [c12439a]
- Updated dependencies [c12439a]
- Updated dependencies [6c87a8b]
- Updated dependencies [44d5dd0]
- Updated dependencies [8879eea]
- Updated dependencies [a5bc409]
- Updated dependencies [ba1fdea]
- Updated dependencies [a5bc409]
- Updated dependencies [b866b34]
- Updated dependencies [6c87a8b]
- Updated dependencies [aaa52d3]
- Updated dependencies [b866b34]
- Updated dependencies [89f1ec7]
- Updated dependencies [33acba1]
- Updated dependencies [c12439a]
- Updated dependencies [8879eea]
- Updated dependencies [33acba1]
- Updated dependencies [89f1ec7]
- Updated dependencies [44d5dd0]
- Updated dependencies [a7c47d4]
- Updated dependencies [f4df499]
- Updated dependencies [3b2ffe6]
- Updated dependencies [2df36db]
- Updated dependencies [6c87a8b]
- Updated dependencies [c12439a]
- Updated dependencies [44d5dd0]
- Updated dependencies [2df36db]
- Updated dependencies [4966096]
- Updated dependencies [33acba1]
- Updated dependencies [b866b34]
  - @danielsimonjr/mathts-functions@0.88.0

## 0.5.1

### Patch Changes

- 5b09394: `describe` gives NaN in every field except `nobs` when the input holds a NaN. Before, a NaN gave wrong values in some fields only. `nobs` is the input length. The new option `{ skipNaN: true }` (or `{ skipna: true }`) drops the NaN values first and gives `describe` of the values that remain (`Infinity` is kept). `nobs` counts them. Options that are not a plain object, and unknown options, throw `TypeError` (#1004).
- 4cb2099: `quantileSeq`, `ptp`, `iqr` and `histogram` follow the NaN policy of `mean`, `median` and `describe` (Fixes #1098). NaN propagates by default. `{ skipNaN: true }` or `{ skipna: true }` omits NaN and keeps `±Infinity`. `quantileSeq` takes the option in its options object, also with an array of probabilities and with BigNumber data or probabilities. `ptp(x, opts)`, `iqr(x, opts)` and `histogram(x, bins, opts)` take it as the last argument. A last argument that is not an object is ignored, so `rows.map(ptp)` works as before.
  
  `quantileSeq` interpolates as NumPy `_lerp` does, so `quantileSeq([-Infinity, Infinity, 2, 3], 0.25)` is `-Infinity` and not `NaN`, and `describe` gives the same `q25`. A result can change by a few units in the last place, up to 8 measured, and the new value is the NumPy value (`quantileSeq([3, -1, 5, 7, 2], 0.25, 'median_unbiased')` was 1, is 1.0000000000000002, as NumPy). `histogram` with an infinite value throws `Error`; it returned NaN edges before. `histogram` has no range option, so NaN or an infinite value always makes the range not finite (the `numpy.histogram` error for an automatic range).
  
  BREAKING:
  
  - `quantileSeq` and `iqr` with NaN return `NaN` (`quantileSeq([1, NaN, 2, 3], 0.75)` was 2.25). This includes `sorted: true` (`quantileSeq([1, 2, 3, NaN], 0.5, true)` was 2.5) and Matrix data.
  - `ptp` with NaN is `NaN` at any position (`ptp([1, NaN, 2, 3])` was 2; `ptp([1, NaN, Infinity])` was `Infinity`).
  - `histogram` with NaN throws `Error`. Before, it dropped the NaN, or returned zero counts and NaN edges when the NaN came first. Pass `{ skipNaN: true }` to count the other values.
- Updated dependencies [a0945d9]
- Updated dependencies [f97d51c]
- Updated dependencies [354d57b]
- Updated dependencies [c0222fa]
- Updated dependencies [5b09394]
- Updated dependencies [6b4e603]
- Updated dependencies [c5ea0d7]
- Updated dependencies [f1a4b33]
- Updated dependencies [b1977e7]
- Updated dependencies [e233385]
- Updated dependencies [03b5d7a]
- Updated dependencies [1dec729]
- Updated dependencies [d297c16]
- Updated dependencies [ab37729]
- Updated dependencies [52f96d8]
- Updated dependencies [fbc5277]
- Updated dependencies [f88c4bc]
- Updated dependencies [4c361f5]
- Updated dependencies [3f8840c]
- Updated dependencies [4304ad1]
- Updated dependencies [e6c3657]
- Updated dependencies [f0d9581]
- Updated dependencies [d9f3a33]
- Updated dependencies [cb23b66]
- Updated dependencies [0c85f33]
- Updated dependencies [01765bf]
- Updated dependencies [90a75f9]
- Updated dependencies [00c530e]
- Updated dependencies [0c85f33]
- Updated dependencies [9f8cbaf]
- Updated dependencies [5b284e3]
- Updated dependencies [d8b3c68]
- Updated dependencies [c4ddb8c]
- Updated dependencies [b473e94]
- Updated dependencies [1629b29]
- Updated dependencies [64c9721]
- Updated dependencies [680d90a]
- Updated dependencies [0e2cfea]
- Updated dependencies [67b7cbb]
- Updated dependencies [2771df1]
- Updated dependencies [7975f0b]
- Updated dependencies [b2a29c7]
- Updated dependencies [d0a18ca]
- Updated dependencies [00d8732]
- Updated dependencies [a41228f]
- Updated dependencies [852f6e2]
- Updated dependencies [4312c30]
- Updated dependencies [e08d7df]
- Updated dependencies [9a720bf]
- Updated dependencies [56e8b0f]
- Updated dependencies [1906ed4]
- Updated dependencies [ba3a7bb]
- Updated dependencies [a5a8eff]
- Updated dependencies [3e089aa]
- Updated dependencies [d21f9cc]
- Updated dependencies [3eadf13]
- Updated dependencies [8e50670]
- Updated dependencies [4467c8a]
- Updated dependencies [5ba5401]
- Updated dependencies [dd3cb3b]
- Updated dependencies [aa18779]
- Updated dependencies [a593d34]
- Updated dependencies [b799410]
- Updated dependencies [d05f7f4]
- Updated dependencies [4cb2099]
- Updated dependencies [64e1e93]
- Updated dependencies [404e8a4]
- Updated dependencies [073ec8b]
- Updated dependencies [2165c36]
- Updated dependencies [bf0c777]
- Updated dependencies [29cc252]
- Updated dependencies [0c767ba]
- Updated dependencies [d2b506e]
  - @danielsimonjr/mathts-functions@0.87.0

## 0.5.0

### Minor Changes

- b95de8a: **Breaking:** Node 20 is dropped (`engines.node` >=22.12); packed-consumer contract (#886, #888, #890, #893, #905, #912, #914, #916, #930).
  
  Every package sets `engines.node` to `>=22.12`, and CI tests 22.x and 24.x.
  
  Every `exports` entry gains a `default` condition equal to `import`, so `require()` of the ES build works at run time on Node >= 22.12 (`mathts-wasm` has top-level await and stays import-only). Node 22.12 prints an `ExperimentalWarning` for it; 22.13 and later do not. On Node 22.11 and earlier, `require()` reports `ERR_REQUIRE_ESM`; use `import()`. TypeScript accepts the `require()` of these packages from CommonJS under `moduleResolution: nodenext`; `node16` reports TS1471. Issue #736 closed docs-only because its acceptance allowed documenting ESM-only; the `default` condition is the `require(esm)` fix.
  
  Published `.d.ts` files name no Node, workerpool, DOM or WebGPU global, so strict `tsc` with no `@types/node` passes. The `mathts-gpu` handle types are the WebGPU global types when the consumer has them, and interfaces of the package when it has not. `mathts-workerpool` ships a `browser` build (the worker is one classic script), so a bundler pulls no Node builtin into `mathts-compat`. README code fences carry a runtime tag. `functions/evaluate` is not a size saving; use `mathts-expression` for a small bundle.

### Patch Changes

- 9f3f5d6: `cov` and `corrcoef` take `{ rowvar: true }` for the NumPy layout (variables as rows). The default stays observations as rows. `corrcoef([[1, 2, 3], [4, 5, 6]], { rowvar: true })` returns the 2×2 matrix of `np.corrcoef` (#896). Rows of unequal length throw a `RangeError` in both layouts, where they gave `NaN`.
- 531b343: Factory `median`, `mode` and `mad`, and `parallelFFT`, declare real return types in the published `.d.ts`. A strict consumer no longer needs a cast on their result. `median` and `mad` of a vector, a 2-D array, a `Float64Array` or a `Matrix` return `number`, and `mode` returns `number[] | number` (`NaN` for an empty input). `parallelFFT` accepts a `readonly number[]` or a `Float64Array` only: a call with a 2-D array, a `Matrix` or a `Float32Array` is now a compile error, because it gave NaN or threw at run time. The release notes of `mathts-statistics@0.4.15` and `mathts-functions@0.85.0` said that an empty `mode` returns `[]`; it returns `NaN`.
- f89e84d: `Distribution.sample(n)` returns a `Float64Array` of `n` draws, and `sample()` still returns one number. Before, `sample(5)` returned one number and ignored the argument. `sample(n, opts)` throws `TypeError` (use `sampleN(n, { seed })` for a seeded batch), and a negative, non-integer or non-finite `n` throws `RangeError`, as does `n` above 2**26 (67,108,864; the check runs before the allocation) (#899).
- 6f0cff7: The statistics README shows `await` for the hypothesis tests that return a Promise (`chiSquareTest`, `kolmogorovSmirnovTest`, `mannWhitneyTest`, `shapiroWilkTest`). The samples in `docs/advanced.md` await them too (#900).
- Updated dependencies [59581d0]
- Updated dependencies [a66847e]
- Updated dependencies [9f2eefa]
- Updated dependencies [9188123]
- Updated dependencies [e422aa3]
- Updated dependencies [9f3f5d6]
- Updated dependencies [2635bbb]
- Updated dependencies [531b343]
- Updated dependencies [9188123]
- Updated dependencies [efa8b4f]
- Updated dependencies [69f09cc]
- Updated dependencies [ece9539]
- Updated dependencies [a1e3395]
- Updated dependencies [799b0fe]
- Updated dependencies [cee43ac]
- Updated dependencies [f89e84d]
- Updated dependencies [2635bbb]
- Updated dependencies [203ff66]
- Updated dependencies [b5e7dd8]
- Updated dependencies [b95de8a]
- Updated dependencies [9188123]
  - @danielsimonjr/mathts-functions@0.86.0

## 0.4.15

### Patch Changes

- e47134f: Document `gammaDist` rate parameterization and add `{ scale }` option for SciPy parity. Positional second argument remains **rate**; `gammaDist(2, { scale: 2 })` matches SciPy `stats.gamma(a=2, scale=2)`.
- e817055: `studentTTest(sample, popmean)` runs a one-sample t-test against the hypothesized mean (SciPy `ttest_1samp`) instead of treating a numeric second argument as a second sample and returning NaN. Non-finite or non-array/non-number second arguments throw `TypeError`.
- e51c0d5: Descriptive statistics: NumPy `{ ddof }` on typed `variance`/`std`, `{ skipNaN: true }` and `nanmean`/`nanmedian`/`nanvariance`, `Float64Array` on median/mode/quantileSeq/mad/corr, constant-input variance fast path for huge magnitudes, and empty `median`/`mad` return `NaN` (empty `mode` returns `NaN`).
- a07bf29: Packaging P2 (dogfood G29): ship LICENSE in tarballs, homepage/bugs links, `exports['./package.json']`, honest `sideEffects`, JS source maps from tsdown, and workerpool types that typecheck without `@types/node` (via updated `@danielsimonjr/workerpool` patch).
- 5a0b2e1: SciPy/NumPy parity for dogfood stats leftovers (G30): stable Pearson/linregress p-values, Kendall exact small-n default, NumPy quantile methods, `describe` quartiles, KS norm names and scipy `auto` two-sample p-values, heatmap colorbar/labels.
- Updated dependencies [ef236dc]
- Updated dependencies [a85e335]
- Updated dependencies [adcebad]
- Updated dependencies [17f64da]
- Updated dependencies [e47134f]
- Updated dependencies [0421fec]
- Updated dependencies [b5f036d]
- Updated dependencies [e817055]
- Updated dependencies [43e2715]
- Updated dependencies [d3313ec]
- Updated dependencies [6c0194b]
- Updated dependencies [0badf5b]
- Updated dependencies [e51c0d5]
- Updated dependencies [7247de3]
- Updated dependencies [25f7ffa]
- Updated dependencies [5e692c5]
- Updated dependencies [c4daa21]
- Updated dependencies [a07bf29]
- Updated dependencies [93c6e56]
- Updated dependencies [064c834]
- Updated dependencies [39e08ef]
- Updated dependencies [ca97716]
- Updated dependencies [5a0b2e1]
  - @danielsimonjr/mathts-functions@0.85.0

## 0.4.14

### Patch Changes

- Updated dependencies [dca8981]
  - @danielsimonjr/mathts-functions@0.84.0

## 0.4.13

### Patch Changes

- Updated dependencies [52e586e]
- Updated dependencies [2f73d66]
- Updated dependencies [ff20f7c]
- Updated dependencies [be1a7de]
  - @danielsimonjr/mathts-functions@0.83.0

## 0.4.12

### Patch Changes

- Updated dependencies [7dbceb5]
  - @danielsimonjr/mathts-functions@0.82.0

## 0.4.11

### Patch Changes

- Updated dependencies [47dac0f]
- Updated dependencies [790360f]
  - @danielsimonjr/mathts-functions@0.81.0

## 0.4.10

### Patch Changes

- Updated dependencies [685a2b4]
  - @danielsimonjr/mathts-functions@0.80.0

## 0.4.9

### Patch Changes

- Updated dependencies [2c631ff]
  - @danielsimonjr/mathts-functions@0.79.0

## 0.4.8

### Patch Changes

- Updated dependencies [e898069]
  - @danielsimonjr/mathts-functions@0.78.0

## 0.4.7

### Patch Changes

- Updated dependencies [22cb17e]
  - @danielsimonjr/mathts-functions@0.77.0

## 0.4.6

### Patch Changes

- Updated dependencies [5fa92f7]
  - @danielsimonjr/mathts-functions@0.76.0

## 0.4.5

### Patch Changes

- Updated dependencies [c491a7e]
- Updated dependencies [c4ba088]
  - @danielsimonjr/mathts-functions@0.75.0

## 0.4.4

### Patch Changes

- Updated dependencies [05ef781]
- Updated dependencies [3e0e278]
- Updated dependencies [ed1ab85]
  - @danielsimonjr/mathts-functions@0.74.0

## 0.4.3

### Patch Changes

- Updated dependencies [6e3a978]
- Updated dependencies [2979fc5]
- Updated dependencies [e53b514]
- Updated dependencies [c042500]
  - @danielsimonjr/mathts-functions@0.73.0

## 0.4.2

### Patch Changes

- Updated dependencies [8a731dc]
- Updated dependencies [b8d55ee]
- Updated dependencies [b8d55ee]
- Updated dependencies [cb18d71]
- Updated dependencies [67e132f]
- Updated dependencies [1de5cfb]
- Updated dependencies [4245556]
- Updated dependencies [80433ef]
- Updated dependencies [d296f2b]
- Updated dependencies [9f8c4e7]
- Updated dependencies [f312049]
- Updated dependencies [ccb51a6]
- Updated dependencies [b8d55ee]
- Updated dependencies [b8d55ee]
- Updated dependencies [fa0d39c]
- Updated dependencies [b8d55ee]
- Updated dependencies [b8d55ee]
- Updated dependencies [3cb9f92]
  - @danielsimonjr/mathts-functions@0.72.0

## 0.4.1

### Patch Changes

- Updated dependencies [78f8a1c]
  - @danielsimonjr/mathts-functions@0.71.0

## 0.4.0

### Minor Changes

- 01e3d57: Fix `simplify` `exactFractions` to read core `Fraction` `numerator`/`denominator` (fixes `0.4 * x` → 2/5). Document `fractionsLimit` default as `Infinity`.
  
  Add `parallelStatMeanAD` as an alias of `parallelStatMAD` and clarify TSDoc: factory `mad` is median absolute deviation; parallel stats are mean absolute deviation.

### Patch Changes

- 45d691e: Drop the unused `typed-function` dependency (upstream 4.x was never imported by these re-export packages).
- Updated dependencies [b1da434]
- Updated dependencies [fa4e463]
- Updated dependencies [c5e752a]
- Updated dependencies [5ec27a9]
- Updated dependencies [8ed70e9]
- Updated dependencies [8b5cac4]
- Updated dependencies [71f8c3c]
- Updated dependencies [c467f72]
- Updated dependencies [2761c87]
- Updated dependencies [1f0c509]
- Updated dependencies [0b085aa]
- Updated dependencies [1203b0f]
- Updated dependencies [ab33deb]
- Updated dependencies [e2be2c7]
- Updated dependencies [156e4ea]
- Updated dependencies [4f8bceb]
- Updated dependencies [a24444b]
- Updated dependencies [83d8074]
- Updated dependencies [c987ee5]
- Updated dependencies [ec7dcdb]
- Updated dependencies [e59fe83]
- Updated dependencies [c4f28d5]
- Updated dependencies [234726f]
- Updated dependencies [a01adf3]
- Updated dependencies [3f2d4e5]
- Updated dependencies [af7733a]
- Updated dependencies [19c4ba7]
- Updated dependencies [bcfcff4]
- Updated dependencies [3b240fb]
- Updated dependencies [58fdd7a]
- Updated dependencies [914b9b1]
- Updated dependencies [8e16768]
- Updated dependencies [61d46ad]
- Updated dependencies [9dc97c5]
- Updated dependencies [1806a0a]
- Updated dependencies [37c0fd4]
- Updated dependencies [55f6b3a]
- Updated dependencies [d8b1733]
- Updated dependencies [6e7532e]
- Updated dependencies [2fd47ee]
- Updated dependencies [c45524e]
- Updated dependencies [81b76ea]
- Updated dependencies [3400f59]
- Updated dependencies [bf374b0]
- Updated dependencies [18f655b]
- Updated dependencies [66d5896]
- Updated dependencies [ef55d67]
- Updated dependencies [5b9bf24]
- Updated dependencies [d305864]
- Updated dependencies [fbd543e]
- Updated dependencies [5dfc421]
- Updated dependencies [936f37e]
- Updated dependencies [e6fd1c2]
- Updated dependencies [9ee55f8]
- Updated dependencies [d18eed3]
- Updated dependencies [468a9d1]
- Updated dependencies [adfa43f]
- Updated dependencies [b802c14]
- Updated dependencies [5b79083]
- Updated dependencies [0902acd]
- Updated dependencies [2fd47ee]
- Updated dependencies [35ef447]
- Updated dependencies [01e3d57]
- Updated dependencies [5179cec]
- Updated dependencies [fc6c32b]
- Updated dependencies [2b8c5b9]
- Updated dependencies [b24e3ec]
- Updated dependencies [654984e]
- Updated dependencies [f915105]
- Updated dependencies [b540dfd]
- Updated dependencies [760114e]
  - @danielsimonjr/mathts-functions@0.70.0

## 0.3.54

### Patch Changes

- Updated dependencies [02984be]
  - @danielsimonjr/mathts-functions@0.69.0

## 0.3.53

### Patch Changes

- Updated dependencies [75416dc]
  - @danielsimonjr/mathts-functions@0.68.0

## 0.3.52

### Patch Changes

- Updated dependencies [c9229ac]
  - @danielsimonjr/mathts-functions@0.67.0

## 0.3.51

### Patch Changes

- Updated dependencies [4f6365f]
- Updated dependencies [dad40d9]
- Updated dependencies [07fd902]
- Updated dependencies [8b87618]
  - @danielsimonjr/mathts-functions@0.66.0

## 0.3.50

### Patch Changes

- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
  - @danielsimonjr/mathts-functions@0.65.0

## 0.3.49

### Patch Changes

- a13ce7e: The published `.d.ts` files now carry explicit `.js` extensions on relative imports, so a consumer on `moduleResolution` `node16` or `nodenext` can use them.
  
  Declaration emit runs under `module`/`moduleResolution` `nodenext` (`tsconfig.dts.base.json`). `tsc` copies a relative specifier into the `.d.ts` verbatim and synthesises one for an inferred type, so the emit mode is what decides whether the extension is there. An extensionless relative import in `src` is now a build error instead of a silent consumer break. A NodeNext consumer type check of the packed tarballs reported 60 errors before this change (53 TS2834, 7 TS2709) and reports 0 after it.
  
  `@danielsimonjr/mathts-functions` also imports `Decimal` and `Complex` as named exports of `decimal.js` and `complex.js`. NodeNext resolves those two packages as CommonJS, where the default export is a namespace and not usable as a type (TS2709).
- Updated dependencies [a13ce7e]
  - @danielsimonjr/mathts-functions@0.64.3

## 0.3.48

### Patch Changes

- Updated dependencies [8789126]
  - @danielsimonjr/mathts-functions@0.64.0

## 0.3.47

### Patch Changes

- Updated dependencies [0592f7b]
  - @danielsimonjr/mathts-functions@0.63.0

## 0.3.45

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.61.0

## 0.3.44

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.60.0

## 0.3.43

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.59.0

## 0.3.42

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.58.0

## 0.3.41

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.57.0

## 0.3.40

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.56.0

## 0.3.39

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.55.0

## 0.3.38

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.54.0

## 0.3.37

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.53.0

## 0.3.36

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.52.0

## 0.3.35

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.51.0

## 0.3.34

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.50.0

## 0.3.33

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.49.0

## 0.3.32

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.48.0

## 0.3.31

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.47.0

## 0.3.30

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.46.0

## 0.3.29

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.45.0

## 0.3.28

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.44.0

## 0.3.27

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.43.0

## 0.3.26

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.42.0

## 0.3.25

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.41.0

## 0.3.24

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.40.0

## 0.3.23

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.39.0

## 0.3.22

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.38.0

## 0.3.21

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.37.0

## 0.3.20

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.36.0

## 0.3.19

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.35.0

## 0.3.18

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.34.0

## 0.3.17

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.33.0

## 0.3.16

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.32.0

## 0.3.15

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.31.0

## 0.3.14

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.30.0

## 0.3.13

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.29.0

## 0.3.12

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.28.0

## 0.3.11

### Patch Changes

- Updated dependencies [1174c41]
  - @danielsimonjr/mathts-functions@0.27.0

## 0.3.10

### Patch Changes

- Updated dependencies [199da08]
  - @danielsimonjr/mathts-functions@0.26.0

## 0.3.9

### Patch Changes

- Updated dependencies [000679d]
  - @danielsimonjr/mathts-functions@0.25.0

## 0.3.8

### Patch Changes

- Updated dependencies [397493e]
  - @danielsimonjr/mathts-functions@0.24.0

## 0.3.7

### Patch Changes

- Updated dependencies [a726fd7]
  - @danielsimonjr/mathts-functions@0.23.0

## 0.3.6

### Patch Changes

- Updated dependencies [b8bf018]
  - @danielsimonjr/mathts-functions@0.22.0

## 0.3.5

### Patch Changes

- Updated dependencies [ea044c4]
  - @danielsimonjr/mathts-functions@0.21.0

## 0.3.4

### Patch Changes

- Updated dependencies [b7784ef]
  - @danielsimonjr/mathts-functions@0.20.0

## 0.3.3

### Patch Changes

- Updated dependencies [abbe883]
  - @danielsimonjr/mathts-functions@0.19.0

## 0.3.2

### Patch Changes

- Updated dependencies [7c53d7f]
  - @danielsimonjr/mathts-functions@0.18.0

## 0.3.1

### Patch Changes

- Updated dependencies [2353e0a]
- Updated dependencies [908f19b]
  - @danielsimonjr/mathts-functions@0.17.0

## 0.3.0

### Minor Changes

- 557e27f: **Statistics/probability gap-closure** (vs NumPy/SciPy, MATLAB, Mathematica — see `docs/roadmap/STATISTICS_GAP_AUDIT_2026-07-06.md`). Closes the audit's ranked P1/P2 gaps, each externally scipy-pinned:

  - **Surfaced 16 already-implemented functions** in the statistics library: `linearRegression`, `polyFit`, `cummax`/`cummin`/`cumprod`, `cumtrapz`, `trapzF64`, `movingAverage`, `ewma`, `detrend`, `acf`, `logsumexp`, `softmax`, `kmeans`, `spectralClustering`, `beta`, `digamma`.
  - **Regression + inference**: `linregress` (slope/intercept/r/pValue/stdErr + CI).
  - **Correlation tests with p-values**: `pearsonr`, `spearmanr`, `kendalltau` → `(coefficient, pValue)`.
  - **Descriptive conveniences**: `ptp`, `variation`, `describe`, `histogram`, `trimmedMean`.
  - **Normality & repeated-measures tests**: `andersonDarlingTest`, `dagostinoTest`, `friedmanTest`, `anova2`, `multipleComparison`.
  - **Common distributions**: `paretoDist`, `rayleighDist`, `triangularDist`, `discreteUniformDist`, `gumbelDist`, `invGaussDist`, `multivariateNormal`.
  - **Resampling & CI**: `bootstrapCI`, `meanCI`, `proportionCI`, `permutationTest`.
  - **Multivariate**: `mahalanobis`, `hotellingT2`.

### Patch Changes

- Updated dependencies [557e27f]
  - @danielsimonjr/mathts-functions@0.16.0

## 0.2.0

### Minor Changes

- f691f6c: **`@danielsimonjr/mathts-statistics` is now a comprehensive statistics & probability library.** Previously it re-exported only the narrow `parallelStat*` reductions (~23 names). It now surfaces the full statistics/probability domain as a focused, standalone package (~100 exports), curated over `@danielsimonjr/mathts-functions`:

  - **Descriptive statistics** — `mean`/`median`/`mode`/`variance`/`std`/`quantileSeq`/`mad`/`iqr`/`sem`/`zscore`/`moment`/`skewness`/`kurtosis`/`gmean`/`hmean`/`cov`/`corr`/`corrcoef`/`rankdata`, and all three correlations `corr` (Pearson) / `spearman` / `kendallTau`.
  - **Probability distributions** — 14 distribution objects (`normalDist` … `hypergeometricDist`, `negativeBinomialDist`) with `.pdf/.cdf/.quantile/.mean/.variance/.sample`, plus free CDF/quantile functions and `entropy`/`jsDivergence`.
  - **Hypothesis tests** — `studentTTest`, `studentTTestPaired`, `anova`, `chiSquareTest`, `kolmogorovSmirnovTest` + `kolmogorovSmirnov2Test`, `mannWhitneyTest`, `shapiroWilkTest`, `leveneTest`, `bartlettTest`, `proportionZTest`, `binomialTest`, `fTest`, `jarqueBera`, `kruskalWallis`, `wilcoxon`, `fisherExact`, `tukeyHSD`, `principalComponentAnalysis`.
  - **Probability & combinatorics** — `combinations`/`permutations`/`multinomial`/`factorial`/`doubleFactorial`/`risingFactorial`/`fallingFactorial`/`subfactorial`/`bernoulli`/`gamma`/`lgamma`/`kldivergence` + seedable RNG.

  Every function is externally-oracle-pinned (SciPy/NumPy/mpmath/closed-form) in the functions package's suite. Implementations are re-exported, not duplicated.

## 0.1.16

### Patch Changes

- Updated dependencies [86f786e]
  - @danielsimonjr/mathts-functions@0.15.0

## 0.1.15

### Patch Changes

- Updated dependencies [1df691c]
- Updated dependencies [f2211c8]
  - @danielsimonjr/mathts-functions@0.14.0

## 0.1.14

### Patch Changes

- Updated dependencies [598e72d]
- Updated dependencies [ce8f929]
  - @danielsimonjr/mathts-functions@0.13.0

## 0.1.13

### Patch Changes

- Updated dependencies [779fcde]
- Updated dependencies [5f3b401]
  - @danielsimonjr/mathts-functions@0.12.0

## 0.1.12

### Patch Changes

- Updated dependencies [dc14440]
- Updated dependencies [18871e1]
  - @danielsimonjr/mathts-functions@0.11.0

## 0.1.11

### Patch Changes

- Updated dependencies [dfb1b25]
- Updated dependencies [23642f2]
  - @danielsimonjr/mathts-functions@0.10.0

## 0.1.10

### Patch Changes

- Updated dependencies [c041b4e]
- Updated dependencies [82bb0b1]
  - @danielsimonjr/mathts-functions@0.9.0

## 0.1.9

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.8.0

## 0.1.8

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.7.0

## 0.1.7

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.6.0

## 0.1.6

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.5.0

## 0.1.5

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.4.0

## 0.1.4

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.3.0

## 0.1.3

### Patch Changes

- Switch inter-package dependencies from exact pins to caret (`^`) ranges so compatible patch releases of MathTS packages propagate without a full-tree republish.

## 0.1.2

### Patch Changes

- Matched-set repin to `@danielsimonjr/mathts-core@0.1.4` (adds BigNumber `toBinary`/`toOctal`/`toHexadecimal`) and updated internal pins.

## 0.1.1

### Patch Changes

- Re-pin `@danielsimonjr/mathts-functions` to `0.2.5` (special-function fixes) for the matched set.

## 0.1.0

### Minor Changes

- Initial release. Exposes the MathTS statistics functions as a focused package that re-exports the 23 `statistics` typed-function operations from `@danielsimonjr/mathts-functions` (pinned `0.2.4`). Not a copy.
