/**
 * Expression corpus of the #1786 parser / evaluate / AST sweep: hand-written seeds plus
 * generated combinations. `issue-1786-parser-ast.test.ts` runs every entry on the mathjs
 * 15.3.0 oracle and on compat.
 */

// prettier-ignore
export const SEEDS: readonly string[] = [
  // number literals
  '0', '1', '-1', '+1', '1.5', '.5', '5.', '1e3', '1E3', '1e+3', '1e-3', '1.5e10', '1e999999', '-1e999999',
  '1e-999999', '2e', '2 e', '2E', '1e', '1e+', '1.e3', '0x1F', '0xff', '0XFF', '0b101', '0o17', '0xffi8',
  '0x7fi8', '0x80i8', '0xffi16', '0b1.1', '0x1.8', '0o1.4', '0xffi4', '0b11i2', '0xFFFFFFFFi32', '0x1Fi',
  '0xg', '0b2', '0o8', '0x', '1..2', '1.2.3', '1e3.5', '12abc', '3x', '3 x', '3x^2', '2(3)', '(2)3', '1_000',
  '0x1F + 1', '0b101*2', '0x10 0x10', '0xfft', '1n', '.', '..5', '5..', '0.1+0.2', '1/3', '2^53+1',
  '123456789012345678901234567890', '1e21', '1e-7', '0.000001', '00012', '-0', '0 * -1', 'Infinity', '-Infinity', 'NaN',
  // constants and symbols
  'pi', 'e', 'E', 'i', 'tau', 'phi', 'true', 'false', 'null', 'undefined', 'LN2', 'SQRT2', 'version', 'PI',
  'a', 'b', 'zzz', 'a1', '_a', '$a', 'a_b', 'α', 'αβ', 'x²', 'a.b', 'obj.k', 'obj.p.q', 'obj["k"]', 'obj.arr[2]',
  'obj.arr[end]', 'obj.missing', 'obj.p.missing.x', 'obj?.k', 'n?.k', 'n.k', 'obj.fn(2)', 'obj.constructor',
  'obj.__proto__', 'obj["constructor"]', 'obj.toString', 'obj.hasOwnProperty("k")', 's.length', 's.toUpperCase()',
  'y.length', 'M.length', 'N.size()', 'N._data', 'a.toFixed(2)', 'a.constructor', 'dbl.constructor',
  'cos.constructor("return 1")()', 'len.value', 'len.valueOf', 'len.toString()', 'z.re', 'z.im', 'big.toString()',
  // arithmetic and precedence
  '1+2', '1 + 2 * 3', '(1+2)*3', '2^3^2', '-2^2', '(-2)^2', '2^-2', '-a^2', '2*-3', '2--3', '2+-3', '+-+2', '- - 2',
  '8/2/2', '8/(2/2)', '2*3/4*5', '10 mod 3', '10 % 3', '-10 mod 3', '10 mod -3', '7 mod 0', '5!', '3!!', '-3!', '2^3!',
  'a!', '(a+1)!', '2 a', '2a', 'a b', 'a(b)', '(a)(b)', '(a+1)(b+1)', '2(a+1)', 'a 2', '2 3', '[1,2] 2', '2 [1,2]',
  '1/2a', '1/2 a', '4/2x', '2x^2', '2^x y', 'a/b c', 'a b/c', '2 pi', '2pi', '3 a b', '1/2/3 a', 'a^2 b', '-a b',
  '2 x y^2', '(1/2) a', '1/(2a)', '6/2(1+2)', '2 sin(x)', 'sin(x) 2', 'sin(x)cos(x)', 'sin x', '2 (3) 4', 'a.^2', 'y.^2',
  'y.*y', 'y./y', '2.^y', 'y.^-1', 'M*M', 'M.*M', 'M^2', "M'", "M''", "y'", "a'", "2'", "(M*M)'", "M'*M", "N'", 'M^-1',
  '50%', '50% + 1', '100 + 10%', '100 - 10%', '100 * 10%', '100 / 10%', '10% * 100', '5 % 2', '5%', '5%%', '5% 2',
  '(5)%', 'a%', '200 + a%', '10% + 10%', '50%^2', '-50%', '2^50%', '8%2', '8 % 2 + 1', '3 + 8 % 5', '100*a%',
  // relational / chaining / logical / bitwise
  '1 < 2', '2 <= 2', '3 > 2', '3 >= 4', '1 == 1', '1 != 1', '1 < 2 < 3', '1 < 3 > 2', '3 > 2 > 1', '1 < 2 <= 2 == 2',
  '1 == 1 == 1', '1 != 2 != 3', '1 < 2 == true', 'a < b < 5', '1 < y < 3', 'y > 1', 'y == y', '"a" == "a"', '"a" < "b"',
  '1 == "1"', 'true and false', 'true or false', 'true xor true', 'not true', 'not 0', '!true', '!0', '!!1', 'not not 0',
  '1 and 0', '2 or 0', '0 xor 5', 'not a', 'a and b', 'false and zzz', 'true or zzz', 'true and zzz', 'false or zzz',
  'y and 1', '1 and y', '0 and y', 'y or 0', 'n and 1', 'n or 1', '5 & 3', '5 | 3', '5 ^| 3', '~5', '~~5', '1 << 3',
  '-16 >> 2', '-16 >>> 2', '5 & 3 | 4', '1 | 2 ^| 3 & 4', '1 << 2 + 1', '~a', '5.5 & 3', 'true & false', 'y & 1',
  '1 < 2 and 2 < 3', '1 + 1 == 2 or 0', 'not 1 == 2', 'not (1 == 2)', '1 == 2 ? 3 : 4', 'true ? 1 : 2', 'false ? 1 : 2',
  '0 ? 1 : 2', '"" ? 1 : 2', '"a" ? 1 : 2', 'n ? 1 : 2', 'y ? 1 : 2', 'a ? b : c', 'true ? 1 : false ? 2 : 3',
  'false ? 1 : false ? 2 : 3', 'true ? false ? 1 : 2 : 3', '(true ? 1 : 2) + 1', 'true ? 1', 'true ? : 2', '? 1 : 2',
  'a > 2 ? "big" : "small"', 'true ? a = 1 : a = 2', 'z ? 1 : 2', 'len ? 1 : 2', '[] ? 1 : 2', 'a ?? 1', 'n ?? 1',
  'u ?? 1', 'n ?? u ?? 3', 'zzz ?? 1', 'n ?? 1 + 2', '1 + n ?? 2', 'n ?? n', '(n ?? 2) * 3', 'n ?? 2 * 3', 'obj.none ?? 4',
  'n?.a ?? 5', 'a ?? zzz', 'n ?? zzz', '1 ?? 2 ?? 3', 'n ?? 1 == 1', 'n ?? true and false', 'n ?? 2 ^ 2', '2 ^ n ?? 2',
  // ranges and indexing
  '1:5', '1:2:9', '5:1', '5:-1:1', '1:0.5:3', '0:0', '1:a', 'a:b', '1:5+1', '1+1:5', '(1:5)', '1:5:1:2', '1:', ':5', ':',
  '1:2:', 'y[1]', 'y[2]', 'y[0]', 'y[4]', 'y[-1]', 'y[1.5]', 'y[end]', 'y[end-1]', 'y[1:2]', 'y[2:end]', 'y[:]', 'y[end:-1:1]',
  'y[[1,3]]', 'y[y > 1]', 'M[1,1]', 'M[2,1]', 'M[1,:]', 'M[:,1]', 'M[1:2,1:2]', 'M[end,end]', 'M[1]', 'M[3,1]', 'M[1,1,1]',
  'M[[1,2],1]', 'M[:,end]', 'N[1,1]', 'N[2,:]', 'N[:,2]', 'N[end,1]', 'N[1:end,1]', 's[1]', 's[1:3]', 's[end]', 's[0]',
  's[6]', 's[[1,2]]', 'obj.arr[1:2]', 'obj["arr"][end]', 'y[1][1]', 'M[1][2]', '[1,2,3][2]', '[1,2;3,4][2,1]', '[[1,2],[3,4]][2][1]',
  '(1:5)[2]', 'range(1,5)[2]', 'y[]', 'y[1,]', 'y[,1]', 'y[1', 'y]', 'a[1]', 'n[1]', 'zzz[1]', 'y["a"]', 'y[true]', 'y[n]',
  'end', 'y[end+1]', 'M[end]', 'y[y[end]]', 'M[y[1],y[end-1]]', 'sum(y[1:end])', 'y[2:2]', 'y[3:1]', 'y[1:1:3]',
  'obj[end]', 'pi[1]', '2[1]', '"abc"[2]', '"abc"[1:2]', 'y[1]=10', 'y[1:2]=[7,8]', 'y[4]=9', 'y[6]=9', 'M[1,1]=9',
  'M[:,1]=[7;8]', 'M[1,:]=[7,8]', 'M[3,3]=1', 'N[1,1]=0', 'N[2,:]=[0,0]', 's[1]="J"', 's[1:2]="ab"', 'y[end]=0',
  'y[end+1]=4', 'obj.k=8', 'obj.p.q=6', 'obj.new=1', 'obj["new2"]=2', 'obj.arr[1]=11', 'obj.arr[end]=33', 'n.a=1',
  'zzz.a=1', 'zzz[1]=1', 'a.b=1', 'y[1,1]=1', 'y[0]=1', 'M[1]=1', 'y[1:2]=1', 'y[1:2]=[1,2,3]', 'obj.constructor=1',
  'obj.__proto__=1', 'obj["__proto__"]=1', 'obj.arr.length=0',
  // matrices / arrays / objects / strings
  '[]', '[1]', '[1,2,3]', '[1;2;3]', '[1,2;3,4]', '[[1,2],[3,4]]', '[1,2;3]', '[[1,2],[3]]', '[1,2,]', '[,1]', '[1;;2]', '[;]',
  '[1 2 3]', '[1,2\n3,4]', '[1,\n2]', '[a,b]', '[a;b]', '[[]]', '[[],[]]', '[1,[2,3]]', '[[1,2];[3,4]]', '[1,2;3,4;5,6]',
  '[1:3]', '[1:3;4:6]', '["a","b"]', '[true,false]', '[1,"a",true,null]', '[1,2,3]+1', '[1,2,3]*2', '[1,2]+[3,4]', '[1,2]+[3,4,5]',
  '[1,2;3,4]*[1;2]', '[1,2,3]\'', '[1', '1]', '[1,2;', '[1 , 2 ;3 , 4 ]', '{}', '{a:1}', '{a:1,b:2}', '{"a":1}', "{'a':1}",
  '{a:{b:2}}', '{a:[1,2]}', '{a:1,}', '{,a:1}', '{a}', '{a:}', '{1:2}', '{a:1}.a', '{a:1}["a"]', '{a:{b:2}}.a.b', '{a:1', '{a:1,a:2}',
  '{ "a b": 1 }', '{a: x + 1, b: sin(0)}', '{true: 1}', '{null: 1}', '{end: 1}', '{mod: 1}', '{in: 1}', '{to: 2}.to', '[{a:1},{a:2}]',
  '{f: dbl}.f(2)', '"hello"', "'hello'", '"he\\"llo"', "'he\\'llo'", '"a\\nb"', '"a\\tb"', '"a\\\\b"', '"\\u0041"', '"\\x41"',
  '"a\\/b"', '"\\b\\f\\r"', '"\\q"', '"unterminated', "'unterminated", '""', "''", '"a" + "b"', 'concat("a","b")', '"a" "b"',
  '"5" + 1', '"5" * 2', '"abc" == "abc"', 'size("abc")', '"it\'s"', "'say \"hi\"'", '"\\u00e9"', '"\\u12"', '"tab\there"',
  '"line\nbreak"', "'a\\nb'", '"\\\\"', '"\\"', '"\\u{1F600}"', '"ünï"',
  // assignment, function definition, blocks
  'q = 3', 'q = r = 4', 'q = 3; q', 'q = 3; q * 2', 'q = 3\nq + 1', 'q = 3;', 'q = 3; r = 4;', '1;2;3', '1\n2\n3', '1;2\n3;',
  ';', ';;', '\n', '1;;2', '1\n\n2', 'q = 3\n\nr = q', '   ', '', '\t', '1 # comment', '# only comment', '1 # c\n2 # d', '"# not" # c',
  '1 + \\\n 2', '1 \\\n+ 2', '[1, \\\n 2]', 'q = \\\n 5', '1 \\ 2', '\\', '1 \\', 'f(x) = x^2', 'f(x) = x^2; f(3)', 'f(x, y) = x + y; f(1, 2)',
  'f() = 42; f()', 'f(x) = x^2; f(1,2)', 'f(x) = x^2; f()', 'f(x) = y; f(1)', 'f(x) = g(x); g(x) = x + 1; f(1)', 'f(x) = x < 2 ? 1 : x * f(x - 1); f(5)',
  'f(x) = a * x; f(2)', 'f(a) = a * 2; f(10); a', 'f(x) = (y2 = x); f(3); y2', 'f(x,x) = x', 'f(1) = x', 'f(x+1) = x', 'f(x) =', 'f(x)= x; f',
  'f(number: x) = x + 1; f(2)', 'f(number: x) = x + 1; f("a")', 'f(string: x, number: y) = x; f("a", 1)', 'f(foo: x) = x', 'f(x) = x; f.syntax',
  'f = 3; f(2)', 'a(2)', 'a(2,3)', 's(1)', 'n(1)', 'zzz(1)', 'obj.k(1)', 'obj.none(1)', 'dbl(4)', 'dbl(dbl(4))', 'obj.fn(obj.fn(1))',
  '2 = 3', 'a + 1 = 3', '"a" = 1', '[1] = 1', 'a b = 2', 'true = 1', 'pi = 3; pi', 'e = 5; e + 1', 'i = 2; i', 'sin = 3; sin',
  'sin(x) = x; sin(1)', 'end = 2', 'mod = 2', 'to = 2; to', 'in = 3; in', 'and = 1', 'not = 1', 'q += 1', 'q++', 'q := 1', 'q == ', '= 1',
  'x = y = z2 = 1; [x, y, z2]', '(q = 2) + 1', 'q = 2, r = 3', '[q = 1, r = 2]', 'f(x) = x; g = f; g(3)', 'h = dbl; h(2)',
  // functions
  'sqrt(4)', 'sqrt(-4)', 'sin(0)', 'cos(pi)', 'max(1,2,3)', 'min(y)', 'sum(y)', 'sum(M, 1)', 'sum(M, 2)', 'mean(M, 1)', 'max(M, 2)',
  'std(y)', 'variance(y)', 'std(M, 1)', 'std(M, 2)', 'std(M, 1, "uncorrected")', 'variance(M, 2, "biased")', 'std(M, 3)', 'std(M, 0)',
  'size(M)', 'size(N)', 'concat([1],[2])', 'concat(M, M, 1)', 'concat(M, M, 2)', 'concat(M, M, 3)', 'range(1,4)', 'range(1,4,true)',
  'range(0,10,2)', 'range("1:4")', 'subset(y, index(2))', 'subset(M, index(2, 1))', 'subset(y, index(4))', 'index(1,2)', 'index(1:2)',
  'map(y, f(x) = x * 2)', 'map(y, x * 2)', 'map(y, dbl)', 'map([6, 0, 1, -0.2], boolean(x))', 'map(M, f(x, idx) = idx[1])', 'map(y, f(v,i,arr) = i)',
  'filter(y, x > 1)', 'filter(y, f(x) = x > 1)', 'filter([6, 0, 1, -0.2], x)', 'filter(y, f(v,i) = i[1] > 1)', 'forEach(y, f(x) = x)',
  'sort(y, "desc")', 'sort([3,1,2], f(p, q) = p - q)', 'cumsum(M, 1)', 'cumsum(M, 2)', 'diff(M, 1)', 'diff(M, 2)', 'mapSlices(M, 1, sum)',
  'mapSlices(M, 2, sum)', 'apply(M, 1, sum)', 'row(M, 1)', 'column(M, 2)', 'row(M, 3)', 'quantileSeq(M, 0.5, 1)', 'print("$a", {a: 1})',
  'format(1/3, 3)', 'format(pi, {precision: 4})', 'string(y)', 'number("5")', 'bignumber(2)', 'bignumber("0.1") + bignumber("0.2")',
  'fraction(1,3)', 'fraction(1,3) + fraction(1,6)', 'complex(1,2)', '2 + 3i', '2+3i * 2', '(2+3i)(1-i)', '3i', '2 i', 'i^2', 'sqrt(-1)',
  'abs(-3+4i)', 'typeOf(1)', 'typeOf(y)', 'typeOf(N)', 'typeOf(f(x)=x)', 'typeOf(1:3)', 'typeOf(n)', 'typeOf(u)', 'typeOf(len)', 'typeOf(obj)',
  'derivative("x^2", "x")', 'simplify("x + x")', 'parse("1+2")', 'parse("1+2").evaluate()', 'compile("1+2").evaluate()', 'evaluate("1+2")',
  'evaluate("q=5"); q', 'parse("x^2").toTex()', 'parse("a*b").args[1].name', 'parser()', 'help(sin)', 'help("sin").name', 'chain(3).add(1).done()',
  'nonexistent(1)', 'sqrt()', 'sqrt(1,2)', 'sqrt("a")', 'add(1)', 'add()', 'add(1, "a")', 'add(1,,2)', 'sqrt(4', 'sqrt 4)', 'sin(,)',
  'import("fs")', 'createUnit("foo1786")', 'eval("1")', 'Function("return 1")()', 'reviver', 'typed', 'config()',
  'ones(2,2)', 'zeros(2)', 'identity(2)', 'det(M)', 'inv(M)', 'transpose(M)', 'M + N', 'M * N', 'N * N', 'N[1,1] + M[2,2]', 'kron(M, M)',
  'hasNumericValue("2")', 'isNaN(NaN)', 'numeric("3", "BigNumber")', 'log(8, 2)', 'log(-1)', 'pow(2, 0.5)', 'pow(-8, 1/3)', 'nthRoot(-8, 3)',
  'round(2.5)', 'round(-2.5)', 'round(1.2345, 2)', 'floor(-1.5)', 'fix(-1.5)', 'gcd(12, 18)', 'lcm(4, 6)', 'xgcd(8, 12)', 'factorial(5)',
  'gamma(5)', 'combinations(5,2)', 'permutations(5,2)', 'bin(5)', 'hex(255)', 'oct(8)', 'bin(-1, 8)', 'hex(255, 16)',
  // units
  '5 cm', '5cm', '5 cm + 2 inch', '5 cm to inch', '5 cm in inch', '2 inch to cm', '5 cm * 2', '2 * 5 cm', '5 cm^2', '(5 cm)^2', '5 cm / 2 s',
  '5 kg m / s^2', '5 kg m/s^2 to N', '1 N to kg m/s^2', '60 km/h to m/s', '5 m/s * 2 s', '10 m / 5 m', '5 cm + 2', '5 cm + 2 kg', '5 foo',
  '5 cm to kg', 'cm', 'inch', 'a cm', 'len + 1 cm', 'len to mm', 'len * 2', 'len / len', 'sqrt(4 m^2)', '2 m ^ 2', '5 degC', '5 degC to degF',
  '100 degF to degC', '0 K to degC', '90 deg', 'sin(90 deg)', 'cos(pi rad)', '1 rad to deg', '45 deg to rad', '5 cm to', 'to cm', '5 in',
  '5 in in', '5 in to cm', '2 in in cm', 'in', '1 mi to km', '1 lb to kg', '1 l to m^3', '1 hour to minute', '1 day in hours', '3 hours + 30 minutes',
  '1.5 km to m', '5 mm^3', '5 m^-1', '1/s', '1 / 2 s', '1/2 s', '5 cm 2', '5 cm cm', '(5 cm) (2 cm)', '5 cm 2 cm', 'unit("5 cm")', 'unit(5, "cm")',
  'unit("5 cm +")', 'unit("foo")', 'unit("5 cm").toNumber("mm")', 'number(5 cm, "mm")', '5 cm == 50 mm', '5 cm < 1 m', '5 cm != 5 kg', 'to(5 cm, mm)',
  '2 km + 3 m to cm', '2 cm to mm + 1 mm', '5 cm to mm to m', '5 cm in mm in m', 'x cm', 'x^2 cm', '5 % cm', '1e3 m', '0x10 m', '5 kB', '8 bits to bytes',
  '1 kWh to J', '1 eV', '5 μm', '5 um', '1 Ω', '1 ohm', '1 °C', '5 m2', '5 sqin', '1 cuin to l', '5 V * 2 A', '10 W / 2 A', '1 mol', '1 cd', '1 A s to C',
  // misc syntax errors and edge cases
  '1 +', '+', '*2', '2*', '2 ** 3', '2 // 3', '2 +* 3', '(1', '1)', '()', '(,)', '(1,2)', '((1))', '(((1+2)))', '1 2 +', '@', '1 @ 2', '#', '1 $ 2',
  '2 ^', '^2', '!', '5 !', 'a!b', "a'b", "'", 'a ? b', 'a :', '? :', '1,2', '1,', ',1', 'a.', '.a', 'a..b', 'a.1', 'a.b.', 'a["b"', 'a[', 'f(', 'f(x',
  'f(x,', 'f(x) = ', '=', '==', '1 = = 2', '<', '1 <', '< 1', '1 <> 2', '1 =< 2', '1 => 2', '1 === 1', '1 !== 1', '1 && 0', '1 || 0', '1 ^^ 2',
  '1 <<< 2', '1 >>>> 2', 'a ??', '?? a', 'a ??? b', 'a ?. b', 'a?.', 'a?.[1]', 'y?.[1]', 'obj?.arr[1]', 'n?.arr[1]', 'n?.p.q', 'obj?.p?.q', 'n?.fn(1)',
  'obj?.fn(1)', 'u?.x', 'zzz?.x', '1 in', 'in 1', '1 to', '1 mod', 'mod 1', 'and 1', '1 and', 'not', 'xor', '1 xor', 'or or', 'true or', 'not not',
  '2 to 3', '2 in 3', 'a to b', '3 mod mod 2', 'sin', 'sin + 1', 'sin(sin)', 'typeOf(sin)', 'π', '∞', '2π', '√4', '2·3', '2×3', '6÷2', '1−1', 'x₁',
  'a + b', '1 + 1', 'a\rb', '1\r\n2', '1;\n;2', 'a\t+\tb', '"a"\n"b"', '/* c */ 1', '1 // c', '1 % comment', '--1', '++1', '1++1',
  '1--1', '1+-+-1', '!-1', '-!1', '~-1', '-~1', 'not -1', '- not 1', "-a'", "a'^2", "a^2'", '2^-a!', "y'[1]", "M'[1,2]", 'M[1,2]\'', 'y[1]!', '-y[1]',
  'y[1]^2', '2^y[1]', 'y[1] y[2]', 'y[1]y[2]', 'obj.k obj.k', 'obj.k^2', '2obj.k', '-obj.k', 'obj.arr[1]!', 'f(x)=x^2; f(2)^2', 'f(x)=x; f(2)!',
  'f(x)=x; -f(2)', 'f(x)=x; f(2) f(3)', 'f(x)=x; f(2)[1]', 'f(x)=[x,x]; f(2)[1]', 'f(x)={v:x}; f(2).v', 'g(x)=f(y)=x+y; g(1)(2)', 'dbl(1)(2)',
  '(dbl)(2)', '(f(x) = x)(2)', '[dbl][1](2)', 'obj.fn', 'obj["fn"](1)', '(obj.fn)(1)', '{f: f(x) = x + 1}.f(1)',
];

/** Operands of every value kind an expression can hold; used for the structure facets. */
export const ALL_OPERANDS: readonly string[] = [
  '2',
  'a',
  '-3',
  'y',
  'M',
  'N',
  '"5"',
  'true',
  'z',
  'len',
  '0.5',
  '(1+1)',
  'a!',
  "y'",
  '2 cm',
  '50%',
  'f2(a)',
  's',
  'obj.k',
];

/**
 * Operands for the evaluation facets: numbers, booleans and one numeric Array. With
 * these every operator reaches a function whose result compat already shares with mathjs,
 * so a difference is a difference of the expression machinery.
 */
export const SCALAR_OPERANDS: readonly string[] = [
  '2',
  'a',
  '-3',
  'true',
  '0.5',
  '(1+1)',
  'a!',
  '50%',
  'f2(a)',
  'x',
  'obj.k',
];

const BINARY: readonly string[] = [
  '+',
  '-',
  '*',
  '/',
  '^',
  '.*',
  './',
  '.^',
  ' mod ',
  '%',
  ' and ',
  ' or ',
  ' xor ',
  '&',
  '|',
  '^|',
  '<<',
  '>>',
  '>>>',
  '<',
  '<=',
  '>',
  '>=',
  '==',
  '!=',
  ' to ',
  ' in ',
  ':',
  '??',
  ' ',
];
const UNARY_PREFIX: readonly string[] = ['-', '+', '~', 'not ', '!'];
const UNARY_POSTFIX: readonly string[] = ['!', "'", '%'];

/** Every generated combination over one operand list. */
export function generate(operands: readonly string[]): string[] {
  const out = new Set<string>();
  // every binary operator over a rotating window of operand pairs
  for (let o = 0; o < BINARY.length; o++) {
    for (let i = 0; i < operands.length; i++) {
      for (const step of [0, 1, 3, 7]) {
        const l = operands[i];
        const r = operands[(i + step + o) % operands.length];
        out.add(`${l}${BINARY[o]}${r}`);
      }
    }
  }
  // precedence triples: every ordered pair of binary operators
  for (const p of BINARY) {
    for (const q of BINARY) out.add(`a${p}b${q}x`);
  }
  for (const u of UNARY_PREFIX) {
    for (const v of operands) out.add(`${u}${v}`);
    for (const p of BINARY) out.add(`${u}a${p}b`);
    for (const p of BINARY) out.add(`a${p}${u}b`);
    for (const w of UNARY_POSTFIX) out.add(`${u}a${w}`);
  }
  for (const w of UNARY_POSTFIX) {
    for (const v of operands) out.add(`${v}${w}`);
    for (const p of BINARY) out.add(`a${p}b${w}`);
    for (const p of BINARY) out.add(`a${w}${p}b`);
  }
  // conditional, range, matrix, object, function and index forms over the operands
  for (let i = 0; i < operands.length; i++) {
    const p = operands[i];
    const q = operands[(i + 5) % operands.length];
    const r = operands[(i + 11) % operands.length];
    out.add(`${p} ? ${q} : ${r}`);
    out.add(`${p}:${q}:${r}`);
    out.add(`[${p}, ${q}; ${r}, 1]`);
    out.add(`{k: ${p}, "l": ${q}}`);
    out.add(`f3(v) = v + ${p}; f3(${q})`);
    out.add(`y[${p}]`);
    out.add(`M[${p}, ${q}]`);
    out.add(`w = ${p}; w ${q}`);
    out.add(`max(${p}, ${q})`);
    out.add(`${p} < ${q} < ${r}`);
  }
  return [...out];
}

/** Number literal forms: every mantissa, exponent, radix prefix and suffix combination. */
export function numberLiterals(): string[] {
  const out = new Set<string>();
  for (const body of ['7', '7.', '.7', '7.25', '0', '00', '10']) {
    for (const exp of [
      '',
      'e2',
      'E2',
      'e+2',
      'e-2',
      'e',
      'e+',
      'e2.5',
      'e309',
      'e-400',
      'e999999',
    ]) {
      for (const tail of ['', 'i', ' m', 'x']) out.add(`${body}${exp}${tail}`);
    }
  }
  for (const pre of ['0x', '0b', '0o', '0X', '0B', '0O']) {
    for (const digits of [
      '1',
      '10',
      '7f',
      'FF',
      '17',
      '101',
      '8',
      '2',
      'g',
      '',
      '1.1',
      '1.',
      '.1',
      '80',
      'ffffffff',
      '100000000',
    ]) {
      for (const suf of ['', 'i8', 'i16', 'i32', 'i64', 'i', 'i0', 'i7', 'u8', ' ', '+1', 'x']) {
        out.add(`${pre}${digits}${suf}`);
      }
    }
  }
  return [...out];
}
