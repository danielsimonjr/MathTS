/** Options for NumPy/MATLAB-style statistics (`ddof`, `skipNaN` / `skipna`, `nanFlag`, `weights`, `all`, `vecdim`, `returnIndex`). Public copy for generated overloads. */
export type StatReduceOptions = {
  ddof?: number;
  skipNaN?: boolean;
  skipna?: boolean;
  normalization?: 'unbiased' | 'uncorrected' | 'biased';
  nanFlag?: 'omitnan' | 'includenan';
  weights?: readonly number[] | Float64Array;
  all?: boolean;
  vecdim?: readonly number[];
  returnIndex?: boolean;
};
