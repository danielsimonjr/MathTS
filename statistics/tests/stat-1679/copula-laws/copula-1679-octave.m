% Values of the statistics package of Octave for the copula functions of issue #1679.
% Run: octave --no-gui statistics/tests/stat-1679/copula-laws/copula-1679-octave.m
% It checks the parameter conventions of MATLAB; the digits come from copula-1679-ref.py.
warning ("off", "all");
pkg load statistics
u = [0.3, 0.8; 0.02, 0.05; 0.97, 0.9; 0.5, 0.5];
names = {"Clayton", "Frank", "Gumbel"};
params = [2, 5, 3];
out = struct ();
out.meta = struct ("generator", "copula-1679-octave.m", "octave", version (), ...
                   "statistics", pkg ("describe", "statistics"){1}.version);
out.u = u;
for i = 1:3
  out.(names{i}) = struct ("param", params(i), ...
                           "cdf", copulacdf (names{i}, u, params(i) * ones (4, 1))', ...
                           "pdf", copulapdf (names{i}, u, params(i) * ones (4, 1))');
endfor
out.Gaussian = struct ("param", 0.6, "cdf", copulacdf ("Gaussian", u, [1, 0.6; 0.6, 1])');
out.t = struct ("param", 0.6, "nu", 3, "cdf", copulacdf ("t", u, [1, 0.6; 0.6, 1], 3)');
folder = fileparts (mfilename ("fullpath"));
fid = fopen (fullfile (folder, "copula-1679-octave.json"), "w");
fprintf (fid, "%s\n", jsonencode (out, "PrettyPrint", true));
fclose (fid);
