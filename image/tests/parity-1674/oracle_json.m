## Fixture writer shared by the Octave generators of issue #1674; the reader is oracle-cases.ts.
##
##   oracle_json ("open", versions)        start a fixture; versions is a struct
##   oracle_json ("add", fn, label, args, expected [, tol])
##   oracle_json ("write", path)
##
## Encoding: a numeric scalar is a number, a matrix or an N-D array a nested array (rows first), a
## cell row a list, `struct ("vec", x)` a flat list, any other struct an object, a string a string.
1;
function oracle_json (action, varargin)
  persistent versions cases
  switch (action)
    case "open"
      versions = varargin{1};
      cases = {};
    case "add"
      [fn, label, args, expected] = varargin{1:4};
      text = sprintf ('{"fn":"%s","label":"%s","args":%s,"expected":%s', fn, label, ...
                      encode (args), encode (expected));
      if (numel (varargin) > 4)
        text = [text sprintf(',"tol":%g', varargin{5})];
      endif
      cases{end+1} = [text "}"];
    case "write"
      f = fopen (varargin{1}, "w");
      fprintf (f, '{"versions":%s,"inputs":{},"cases":[%s]}\n', encode (versions), ...
               strjoin (cases, ","));
      fclose (f);
      printf ("%d cases\n", numel (cases));
  endswitch
endfunction

function s = encode (v)
  if (ischar (v))
    s = ['"' v '"'];
  elseif (iscell (v))
    s = ["[" strjoin(cellfun (@encode, v(:)', "UniformOutput", false), ",") "]"];
  elseif (isstruct (v) && isfield (v, "vec"))
    s = ["[" strjoin(arrayfun (@number, double (v.vec(:)'), "UniformOutput", false), ",") "]"];
  elseif (isstruct (v))
    names = fieldnames (v);
    parts = cellfun (@(n) sprintf ('"%s":%s', n, encode (v.(n))), names, "UniformOutput", false);
    s = ["{" strjoin(parts', ",") "}"];
  elseif (isscalar (v))
    s = number (double (v));
  else
    s = nested (double (v), size (v), 1, 0);
  endif
endfunction

function s = nested (v, shape, depth, offset)
  stride = prod (shape(1:depth-1));
  parts = cell (1, shape(depth));
  for i = 1:shape(depth)
    at = offset + (i - 1) * stride;
    if (depth == numel (shape))
      parts{i} = number (v(at + 1));
    else
      parts{i} = nested (v, shape, depth + 1, at);
    endif
  endfor
  s = ["[" strjoin(parts, ",") "]"];
endfunction

function s = number (x)
  if (isnan (x))
    s = '"NaN"';
  elseif (isinf (x))
    s = '"Infinity"';
    if (x < 0)
      s = '"-Infinity"';
    endif
  elseif (x == fix (x) && abs (x) < 2^53)
    s = sprintf ("%d", x);
  else
    s = sprintf ("%.17g", x);
  endif
endfunction
