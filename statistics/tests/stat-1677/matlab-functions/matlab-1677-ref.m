% Oracle values from Octave and its statistics package for the MATLAB functions of issue #1677.
%
% The JSON file records the versions. The tests read it and never run Octave.
%
% Run: octave --no-gui --quiet statistics/tests/stat-1677/matlab-functions/matlab-1677-ref.m
pkg load statistics
warning ('off', 'all');
here = fileparts (mfilename ('fullpath'));
r = struct ();
p = pkg ('list', 'statistics');
r.meta = struct ('octave', OCTAVE_VERSION (), 'statistics', p{1}.version);

% --- t tests
x = [5.1 4.8 6.2 5.9 5.5 4.4 6.8]; y = [4.9 5.3 5.7 5.1 6.6 4.1 5.8]; z = [6.1 7.4 5.9 8.2 6.6];
tails = {'both', 'right', 'left'};
r.ttest = {}; r.ttest2 = {};
for i = 1:3
  [h, pv, ci, s] = ttest (x, 5, 'alpha', 0.1, 'tail', tails{i});
  r.ttest{end+1} = struct ('kind', 'mean', 'tail', tails{i}, 'alpha', 0.1, 'h', h, 'p', pv, ...
                           'ci', {num2cell(ci(:)')}, 't', s.tstat, 'df', s.df, 'sd', s.sd);
  [h, pv, ci, s] = ttest (x, y, 'tail', tails{i});
  r.ttest{end+1} = struct ('kind', 'paired', 'tail', tails{i}, 'alpha', 0.05, 'h', h, 'p', pv, ...
                           'ci', {num2cell(ci(:)')}, 't', s.tstat, 'df', s.df, 'sd', s.sd);
  for v = {'equal', 'unequal'}
    [h, pv, ci, s] = ttest2 (x, z, 'tail', tails{i}, 'vartype', v{1});
    r.ttest2{end+1} = struct ('tail', tails{i}, 'vartype', v{1}, 'h', h, 'p', pv, ...
                              'ci', {num2cell(ci(:)')}, 't', s.tstat, 'df', s.df, 'sd', s.sd);
  end
end
r.tdata = struct ('x', x, 'y', y, 'z', z);

% --- barttest
b = [2.1 3.9 1.0; 3.2 6.4 0.7; 4.1 8.3 1.9; 5.0 9.7 0.4; 6.2 12.5 1.6; 7.1 13.8 0.9; 8.3 16.7 1.2];
[nd, pv, chi] = barttest (b);
r.barttest = struct ('x', b, 'dim', nd, 'p', pv, 'chisq', chi);

% --- chi2gof (a frequency of 1 everywhere: Octave's weighted standard deviation has an error)
g = [9.2 10.1 11.5 8.7 10.9 12.3 9.8 10.4 11.1 7.9 10.0 9.5 12.9 11.8 10.6 8.1 9.9 10.8 11.3 9.0 ...
     10.2 10.7 9.4 11.9 8.8 10.3 9.6 12.0 11.0 10.5 7.2 13.5 10.1 9.7 9.3 11.4 8.4 12.6 10.0 10.9];
r.gof = struct ('x', g, 'cases', []); c = {};
[h, pv, s] = chi2gof (g);
c{end+1} = struct ('name', 'default', 'h', h, 'p', pv, 's', s);
[h, pv, s] = chi2gof (g, 'nbins', 6, 'emin', 3);
c{end+1} = struct ('name', 'nbins', 'h', h, 'p', pv, 's', s);
[h, pv, s] = chi2gof (g, 'edges', [7 9 10 11 12 14], 'cdf', {@normcdf, 10.4, 1.3});
c{end+1} = struct ('name', 'edges', 'h', h, 'p', pv, 's', s);
bins = 0:5; obs = [6 16 10 12 4 2]; n = sum (obs); lam = sum (bins .* obs) / n;
expc = n * poisspdf (bins, lam);
[h, pv, s] = chi2gof (bins, 'ctrs', bins, 'frequency', obs, 'expected', expc, 'nparams', 1);
c{end+1} = struct ('name', 'counts', 'h', h, 'p', pv, 's', s, 'expected', expc, 'lambda', lam);
r.gof.cases = c;

% --- ecdf
t = [3 5 5 8 10 12 12 15 20 21]'; cens = [0 0 1 0 1 0 0 1 0 0]'; fr = [1 2 1 1 3 1 1 2 1 1]';
r.ecdf = {};
for f = {'cdf', 'survivor', 'cumulative hazard'}
  [F, xx, lo, up] = ecdf (t, 'censoring', cens, 'function', f{1}, 'alpha', 0.1);
  r.ecdf{end+1} = struct ('function', f{1}, 'weighted', false, 'y', F, 'x', xx, 'lo', lo, 'up', up);
  [F, xx, lo, up] = ecdf (t, 'censoring', cens, 'frequency', fr, 'function', f{1});
  r.ecdf{end+1} = struct ('function', f{1}, 'weighted', true, 'y', F, 'x', xx, 'lo', lo, 'up', up);
end
r.ecdfData = struct ('t', t, 'cens', cens, 'freq', fr);

% --- cluster
pts = [0 0; 0.3 0.1; 0.1 0.4; 5 5; 5.2 4.9; 9 0; 9.4 0.2; 9.1 0.5; 4.6 5.3];
Z = linkage (pdist (pts), 'average');
r.cluster = struct ('points', pts, 'max3', cluster (Z, 'maxclust', 3), ...
  'max', cluster (Z, 'maxclust', [2 4]), 'dist', cluster (Z, 'cutoff', 1, 'criterion', 'distance'), ...
  'inconsistent', cluster (Z, 'cutoff', 0.9, 'depth', 3));

% --- gmdistribution
mu = [1 2; -1 0; 3 -2]; S = cat (3, [2 0.4; 0.4 1], [1 -0.3; -0.3 0.5], [0.7 0; 0 1.3]);
pr = [0.5 0.2 0.3]; q = [0 0; 1 1.5; 3 -1; -2 0.5];
gm = gmdistribution (mu, S, pr);
r.gmm = struct ('mu', mu, 'p', pr, 'x', q, 'pdf', pdf (gm, q), 'cdf', cdf (gm, q), ...
  'post', posterior (gm, q), 'mahal', mahal (gm, q), 'cluster', cluster (gm, q));

% --- the *cdf, *inv, *pdf, *stat functions, with parameters out of the domain
pp = [0 0.2 0.5 0.9 1 1.5 NaN];
r.fun = struct ();
r.fun.p = pp;
r.fun.chi2inv = chi2inv (pp, 2.5);
r.fun.chi2invMatrix = chi2inv (repmat ([0.1; 0.9], 1, 3), repmat ([1 2 5], 2, 1));
r.fun.geocdf = geocdf ([-1 0 2 2.5 7], 0.3);
r.fun.geocdfUpper = geocdf ([-1 0 2 2.5 7], 0.3, 'upper');
r.fun.geoinv = geoinv (pp, 0.3);
[m, v] = geostat ([0.1 0.5 1 0 2]);
r.fun.geostat = struct ('m', m, 'v', v);
r.fun.gevinv = {gevinv(pp, 0.2, 2, 1), gevinv(pp, -0.4, 2, 1), gevinv(pp, 0, 2, 1)};
[m, v] = gevstat ([0.2 -0.4 0 0.6 1.3], 2, 1);
r.fun.gevstat = struct ('m', m, 'v', v);
gx = [0 1 2.5 5 40];
r.fun.gpx = gx;
r.fun.gpcdf = {gpcdf(gx, 0.3, 2, 1), gpcdf(gx, -0.4, 2, 1), gpcdf(gx, 0, 2, 1)};
r.fun.gpcdfUpper = gpcdf (gx, 0.3, 2, 1, 'upper');
r.fun.gppdf = {gppdf(gx, 0.3, 2, 1), gppdf(gx, -0.4, 2, 1), gppdf(gx, 0, 2, 1)};
r.fun.gpinv = {gpinv(pp, 0.3, 2, 1), gpinv(pp, -0.4, 2, 1), gpinv(pp, 0, 2, 1)};
[m, v] = gpstat ([0.3 -0.4 0 0.7 1.2], 2, 1);
r.fun.gpstat = struct ('m', m, 'v', v);
r.fun.cdf = {cdf('Normal', [0 1 2], 1, 2), cdf('Gamma', 3, 2, 1.5), cdf('Poisson', [1 4], 2.5), ...
             cdf('gev', 3, 0.2, 2, 1), cdf('ev', [-1 0], 0, 1), cdf('Exponential', 2, 3)};
r.fun.icdf = {icdf('Normal', [0.1 0.5], 1, 2), icdf('Gamma', 0.3, 2, 1.5), ...
              icdf('Weibull', 0.4, 3, 2), icdf('Binomial', 0.6, 10, 0.4)};
r.fun.pdf = {pdf('Normal', [0 1 2], 1, 2), pdf('Lognormal', 2, 0.5, 0.75), pdf('F', 1.5, 4, 7)};

fid = fopen (fullfile (here, 'matlab-1677-octave-ref.json'), 'w');
% JSON has no NaN and no infinities: write them as strings.
text = jsonencode (r, 'ConvertInfAndNaN', false);
text = regexprep (text, '(-?Infinity|NaN)', '"$1"');
fputs (fid, text);
fputs (fid, "\n");
fclose (fid);
