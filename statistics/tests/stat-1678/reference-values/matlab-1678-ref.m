% Reference values of the Octave statistics package for the MATLAB functions of #1678.
% Writes matlab-1678-ref.json.  Run: octave --no-gui matlab-1678-ref.m
pkg load statistics
r = struct ();
r.engines = struct ("octave", version (), "statistics", pkg ("list", "statistics"){1}.version);
x = [5.1 4.9 6.2 5.8 6.0 5.5 5.3 6.7 5.0 5.9];
y = [6.3 7.1 5.6 6.9 7.4 6.6 5.2 7.0];
tails = {"both", "right", "left"};
r.x = x; r.y = y;
% ztest of statistics 1.6.3 stops on an undefined variable for a one-sided tail, so the one-sided
% values are its own formulas, written out.
[h, p, ci, z] = ztest (x, 5.4, 0.7, "alpha", 0.1);
r.ztest.both = struct ("p", p, "ci", ci, "z", z);
half = norminv (0.9) * 0.7 / sqrt (10);
r.ztest.right = struct ("p", normcdf (-z), "ci", [mean(x) - half, Inf], "z", z);
r.ztest.left = struct ("p", normcdf (z), "ci", [-Inf, mean(x) + half], "z", z);
for i = 1:3
  t = tails{i};
  [h, p, ci, s] = vartest (x, 0.2, "tail", t, "alpha", 0.1);
  r.vartest.(t) = struct ("h", h, "p", p, "ci", ci, "stat", s.chisqstat, "df", s.df);
  [p, h, s] = ranksum (x, y, "tail", t, "method", "approximate");
  r.ranksum_approx.(t) = struct ("p", p, "z", s.zval, "ranksum", s.ranksum);
  [p, h, s] = ranksum ([1.5 2 2 4 7], [2 3 5 5], "tail", t, "method", "oldexact");
  r.ranksum_ties.(t) = struct ("p", p, "ranksum", s.ranksum);
  [p, h, s] = ranksum ([1.5 2.1 9 4 7 8], [2.5 3 5], "tail", t, "method", "oldexact");
  r.ranksum_swap.(t) = struct ("p", p, "ranksum", s.ranksum);
end
% Multiple comparisons of three groups of unequal size.
g = {x, y, [6.1 5.7 6.4 6.6 5.9 6.3]};
v = [g{:}]; lab = [ones(1, 10), 2 * ones(1, 8), 3 * ones(1, 6)];
[p, tab, stats] = anova1 (v, lab, "off");
r.anova = struct ("means", stats.means, "n", stats.n, "df", stats.df, "s", stats.s);
for c = {"bonferroni", "scheffe", "lsd"}
  r.multcompare.(c{1}) = multcompare (stats, "ctype", c{1}, "display", "off", "alpha", 0.1);
end
[p, tab, stats] = kruskalwallis (v, lab, "off");
r.kruskal = struct ("meanranks", stats.meanranks, "n", stats.n, "sumt", stats.sumt);
r.multcompare_kruskal = multcompare (stats, "ctype", "bonferroni", "display", "off");
% Sample sizes.
% The z size is the closed formula (sampsizepwr of this version returns the t size, 52), and the
% binomial size is the first of its own powers that is large enough (it returns 485, and says that
% a smaller size can exist).
r.sampsizepwr = [ ...
  ceil(((norminv (0.975) + norminv (0.8)) * 5 / 2) ^ 2), sampsizepwr("t", [100 5], 102, 0.8), ...
  sampsizepwr("t", [100 5], 98, 0.9, [], "tail", "left"), sampsizepwr("t2", [100 5], 102, 0.8), ...
  find(arrayfun (@(n) sampsizepwr ("p", 0.3, 0.36, [], n), 1:500) >= 0.8, 1), sampsizepwr("p", 0.3, 0.45, 0.8, [], "tail", "right")];
r.sampsizepwr_power = [ ...
  sampsizepwr("z", [100 5], 102, [], 30), sampsizepwr("t", [100 5], 102, [], 60), ...
  sampsizepwr("t2", [100 5], 103, [], 40), sampsizepwr("p", 0.3, 0.4, [], 90), ...
  sampsizepwr("var", 4, 2, [], 20, "tail", "left")];
r.sampsizepwr_p1 = [ ...
  sampsizepwr("z", [100 5], [], 0.8, 40, "tail", "right"), sampsizepwr("t", [100 5], [], 0.8, 40), ...
  sampsizepwr("p", 0.3, [], 0.8, 60)];
% Statistics and densities.
[m, s] = ncfstat (5, 20, 10); r.ncfstat = [m, s];
[m, s] = nctstat (10, 1); r.nctstat = [m, s];
[m, s] = ncx2stat (4, 2); r.ncx2stat = [m, s];
r.mvtpdf = mvtpdf ([0 0; 1 -1; 3 2], [2 0.6; 0.6 0.5], 4)';
r.mnpdf = mnpdf ([1 3 4; 0 0 8; 2 2 4], [0.3 0.2 0.5])';
fid = fopen (fullfile (fileparts (mfilename ("fullpath")), "matlab-1678-ref.json"), "w");
fprintf (fid, "%s\n", jsonencode (r, "PrettyPrint", true)); fclose (fid);
