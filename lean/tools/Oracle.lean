import Init.Data.Float.Model

/- Numerical differential oracle. This is an executable, outside the theorem inventory.
   Keep every rounded operation on Float.Model. In particular, don't replace it by Float. -/
namespace Oracle

abbrev F := Float.Model
def zero := Float.Model.ofNat 0
def one := Float.Model.ofNat 1

def negative (a : F) : Bool := a.toBits >>> 63 != 0
def signText (a : F) : String := if negative a then "-" else ""
def copySign (magnitude x : F) : F := if negative x then -magnitude else magnitude
def hex (a : F) : String := a.toBits.toBitVec.toHex

def readWord (word : String) : Option UInt64 := do
  guard (word.length == 16)
  let mut value : UInt64 := 0
  for c in word.toList do
    let k := c.toLower.toNat
    let digit ← if 48 ≤ k && k ≤ 57 then some (k - 48)
      else if 97 ≤ k && k ≤ 102 then some (k - 87) else none
    value := value * 16 + digit.toUInt64
  return value

-- Exact positive dyadic magnitude m * 2^e of a finite input.
def dyadic (x : F) : Nat × Int :=
  let bits := x.abs.toBits.toNat
  let m := bits % 2^52
  let e : Nat := bits / 2^52
  if e == 0 then (m, -1074) else (m + 2^52, Int.ofNat e - 1075)

def ratio (x : F) : Nat × Nat :=
  let (m,e) := dyadic x
  (m <<< e.toNat, 1 <<< (-e).toNat)

def binaryOrder (x : F) : Int :=
  let (m,e) := dyadic x
  e + m.log2

-- All calls have -1022 ≤ exponent ≤ 1023.
def pow2 (e : Int) : F := Float.Model.ofBits ((e + 1023).toNat.toUInt64 <<< 52)

-- Fraction.fromNumber takes the last acceptable convergent, checking its
-- error after binary64 conversion. The denominator limit is a positive integer.
def fraction (x : F) (limit : Nat) : String := Id.run do
  if !x.isFinite then return "nonfinite"
  let (p,q) := ratio x
  if p == 0 then return "0/1"
  if p % q == 0 then return signText x ++ toString (p/q) ++ "/1"
  let mut b := x.abs
  let mut h1 := 1
  let mut h2 := 0
  let mut k1 := 0
  let mut k2 := 1
  let tolerance := pow2 (-52) * max one x.abs
  for _ in [:128] do
    let (num,den) := ratio b
    let a := num / den
    let h := a*h1+h2
    let k := a*k1+k2
    if k > limit then break
    h2 := h1
    h1 := h
    k2 := k1
    k1 := k
    if (x.abs - Float.Model.ofNat h / Float.Model.ofNat k).abs ≤ tolerance then break
    let rest := b - Float.Model.ofNat a
    if rest ≤ zero then break
    b := one / rest
  return (if h1 == 0 then "" else signText x) ++ toString h1 ++ "/" ++ toString k1

-- Compare the actual decimal digits, since a round trip through binary64
-- would conceal a BigNumber with the wrong precision.
def decimalText (digits : Nat) (e : Int) : String :=
  let s := toString digits
  let exponent := e + (s.length : Int) - 1
  let tail := (s.drop 1).toString.dropEndWhile (· == '0')
  (s.take 1).toString ++ (if tail.isEmpty then "" else "." ++ tail.toString) ++
    "e" ++ (if exponent ≥ 0 then "+" else "") ++ toString exponent

-- Search by significant length. Check the two adjacent decimal grid points,
-- nearer first with even last digit on ties. Unequal spacing at a power of
-- two means the nearest point alone is insufficient.
def shortestDecimal (x : F) : String := Id.run do
  if x.isNaN then return "NaN"
  if x.isInf then return signText x ++ "Infinity"
  if x == zero then return "0e+0"
  let (p,q) := ratio x
  let mut e := ((toString p).length : Int) - (toString q).length
  let mut n := p * 10^(-e).toNat
  let d := q * 10^e.toNat
  if n < d then
    e := e - 1
    n := n*10
  for _ in [:17] do
    let lo := n / d
    let r := 2*(n % d)
    let up := r > d || (r == d && lo % 2 == 1)
    for candidate in (if up then [lo+1,lo] else [lo,lo+1]) do
      if Float.Model.ofScientific candidate e == x.abs then
        return signText x ++ decimalText candidate e
    n := n*10
    e := e-1
  return "ERR decimal"

-- Match scalePow2's stages, including any rounding when the result is tiny.
def scale (x : F) (e : Int) : F := Id.run do
  let mut v := x
  let mut k := e
  for _ in [:3] do
    if k > 1000 then
      v := v * pow2 1000
      k := k-1000
    else if k < -1000 then
      v := v * pow2 (-1000)
      k := k+1000
    else break
  return v * pow2 k

def split (x : F) : F × F :=
  let t := Float.Model.ofNat 134217729 * x
  let h := t - (t-x)
  (h,x-h)

def productError (x y p : F) : F :=
  let (xh,xl) := split x
  let (yh,yl) := split y
  xh*yh - p + xh*yl + xl*yh + xl*yl

def largeProductError (x y p : F) : F :=
  if x.abs < pow2 990 then productError x y p
  else productError (x * pow2 (-40)) y (p * pow2 (-40)) * pow2 40

def squareError (x p : F) : F :=
  let (h,l) := split x
  h*h - p + pow2 1 * h * l + l*l

def twoSum (x y corr : F) : F × F :=
  let s := x+y
  let z := s-x
  let e := x - (s-z) + (y-z) + corr
  let h := if e == zero then s else s+e
  (h,e-(h-s))

def correctedDivision (n d : F × F) : F :=
  let q := n.1 / d.1
  if q == zero || !q.isFinite then q else
  let p := q*d.1
  let r := n.1-p-productError q d.1 p+n.2-q*d.2
  q + r/d.1

def compensated (a b c d : F) : F × F :=
  let den := twoSum (c*c) (d*d) (squareError c (c*c) + squareError d (d*d))
  let re := twoSum (a*c) (b*d) (productError a c (a*c) + productError b d (b*d))
  let im := twoSum (b*c) (-(a*d)) (productError b c (b*c) - productError a d (a*d))
  (correctedDivision re den, correctedDivision im den)

-- The robust branch has no double-double renormalization. Preserve the
-- individual additions, including their signed zero behaviour.
def correctedSum (x y corr : F) : F :=
  let s := x+y
  let z := s-x
  s + (x - (s-z) + (y-z) + corr)

def robustStep (a b c d : F) : F × F :=
  let r := d/c
  if r == zero then ((a+d*(b/c))/c,(b-d*(a/c))/c)
  else if r.abs < pow2 (-1021) then
    let rs := d * pow2 1000 / c
    let br := b * rs * pow2 (-1000)
    let ar := a * rs * pow2 (-1000)
    (if br != zero then (a+br)/c else a/c + b/c*rs*pow2 (-1000),
     if ar != zero then (b-ar)/c else b/c - a/c*rs*pow2 (-1000))
  else
    let lo := (d - r*c - productError r c (r*c))/c
    let den := correctedSum c (d*r) (productError d r (d*r)+d*lo)
    let re := correctedSum a (b*r) (largeProductError b r (b*r)+b*lo)
    let im := correctedSum b (-(a*r)) (-(largeProductError a r (a*r)+a*lo))
    (re/den,im/den)

def robust (a b c d : F) : F × F :=
  let cd := max c.abs d.abs
  let shift : Int := if cd ≥ pow2 990 then -40 else if cd ≤ pow2 (-969) then 105 else 0
  let cc := scale c shift
  let dd := scale d shift
  let ab := max a.abs b.abs
  let ea := binaryOrder ab
  let ec := binaryOrder (max cc.abs dd.abs)
  let k := if ab == zero then 0 else if ea ≥ 1021 then -2 else max 0 (min (900-ea) (900-ea+ec))
  let aa := scale a k
  let bb := scale b k
  let (x,y) := if dd.abs ≤ cc.abs then robustStep aa bb cc dd else
    let (u,v) := robustStep bb aa dd cc
    (u,-v)
  (scale x (shift-k),scale y (shift-k))

def unitInf (x : F) := copySign (if x.isInf then one else zero) x

-- Same branching as complexDivideParts. In the axial branches an exact
-- zero numerator takes its sign from the full two-product expression.
def complexDiv (a b c d : F) : F × F := Id.run do
  if d == zero && c == zero then
    let inf := copySign Float.Model.inf c
    return (inf*a,inf*b)
  if d == zero && !c.isNaN then
    return (if a == zero && b.isFinite then (a*c+b*d)/c/c else a/c,
            if b == zero && a.isFinite then (b*c-a*d)/c/c else b/c)
  if c == zero && !d.isNaN then
    return (if b == zero && a.isFinite then (a*c+b*d)/d/d else b/d,
            if a == zero && b.isFinite then (b*c-a*d)/d/d else (-a)/d)
  if !c.isFinite || !d.isFinite then
    if (c.isInf || d.isInf) && (a+b).isFinite then
      let x := unitInf c
      let y := unitInf d
      return (copySign zero (a*x+b*y),copySign zero (b*x-a*y))
    return (Float.Model.nan,Float.Model.nan)
  if a.isNaN || b.isNaN then return (Float.Model.nan,Float.Model.nan)
  if a.isInf || b.isInf then
    let x := unitInf a
    let y := unitInf b
    return (Float.Model.inf*(x*c+y*d),Float.Model.inf*(y*c-x*d))
  let ab := max a.abs b.abs
  let cd := max c.abs d.abs
  let lo := pow2 (-480)
  let hi := pow2 400
  if cd ≤ hi && min c.abs d.abs ≥ lo && ab ≤ hi &&
      (a == zero || a.abs ≥ lo) && (b == zero || b.abs ≥ lo) then
    return compensated a b c d
  if min a.abs b.abs ≥ ab * pow2 (-960) && min c.abs d.abs ≥ cd * pow2 (-960) then
    let kn := if ab == zero then 0 else binaryOrder ab
    let kd := binaryOrder cd
    let (x,y) := compensated (scale a (-kn)) (scale b (-kn)) (scale c (-kd)) (scale d (-kd))
    return (scale x (kn-kd),scale y (kn-kd))
  return robust a b c d

def pairText (pair : F × F) := hex pair.1 ++ " " ++ hex pair.2

def request (line : String) : Option String := do
  guard (line.length ≤ 96)
  let op :: args := line.splitOn " " | none
  let bits ← args.mapM readWord
  let xs := bits.map Float.Model.ofBits
  match op,xs with
  | "abs",[a] => return hex a.abs
  | "sqrt",[a] => return hex a.sqrt
  | "add",[a,b] => return hex (a+b)
  | "sub",[a,b] => return hex (a-b)
  | "mul",[a,b] => return hex (a*b)
  | "div",[a,b] => return hex (a/b)
  | "sum3",[a,b,c] => return hex ((a+b)+c)
  | "cmul",[a,b,c,d] => return pairText (a*c-b*d,a*d+b*c)
  | "cdiv",[a,b,c,d] => return pairText (complexDiv a b c d)
  | "fraction",[a] => return fraction a 1000000
  | "fraction",[a,_] =>
    let limit := bits[1]!.toNat
    guard (limit > 0)
    return fraction a limit
  | "decimal",[a] => return shortestDecimal a
  | _,_ => none

end Oracle

def main : IO Unit := do
  let stdin ← IO.getStdin
  let stdout ← IO.getStdout
  stdout.putStrLn "mathts-f64-v1"
  stdout.flush
  repeat
    let line ← stdin.getLine
    if line.isEmpty then break
    let reply := Oracle.request line.trimAscii.toString
    stdout.putStrLn (reply.getD "ERR request")
    stdout.flush
