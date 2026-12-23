% MATLAB conventions for conventions-1712.test.ts (issue #1712), from GNU Octave.
% Called by conventions-1712-ref.py; prints one JSON object.
warning('off', 'all');
pkg load statistics signal
x = [1 2 3 4 10];
s = [1 2 4 3 5 9 1 0 2 3 4 4 1 7 8 2 5 3];
b = [0.2 0.3 0.1];
a = [1 -0.4];
h = [1 2 3 2 1] / 3;
[mu, sigma] = normfit (x);
p = polyfit (0:3, [1 6 17 40], 2);
out.octave = version ();
out.statistics = pkg ('list', 'statistics'){1}.version;
out.signal = pkg ('list', 'signal'){1}.version;
out.kurtosis = kurtosis (x);
out.normfit = [mu, sigma];
out.polyfit = p;
out.polyval = polyval (p, [-1 0.5 4]);
out.polyder = polyder ([3 0 -2 5]);
out.zscore = zscore (x);
out.zscorePopulation = zscore (x, 1);
out.rem = rem ([-5 5 -5 5.5], [3 -3 -3 2]);
out.filtfilt = filtfilt (b, a, s);
out.resample = resample (s, 3, 2, h);
out.quantiles = arrayfun (@(m) {quantile(x, [0.1 0.3 0.5 0.77], 2, m)}, 1:9);
printf ('%s\n', jsonencode (out));
