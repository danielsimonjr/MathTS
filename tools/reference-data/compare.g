# Offline scalar checks on GAP 4.14.0. Emit one JSON-compatible record per line.
if GAPInfo.Version <> "4.14.0" then Error("Expected GAP 4.14.0"); fi;
SetPrintFormattingStatus("*stdout*",false);
RatPair := x -> [NumeratorRat(x),DenominatorRat(x)];;
Sparse := function(x,n)
  local v;
  v := CoeffsCyc(x,n);
  return List(Filtered([1..n],i->v[i]<>0),i->Concatenation([i-1],RatPair(v[i])));
end;;

CompareReferences := function()
  local a,b,c,k,n,smith,diag,fact,qi,row,samples,r,labels,q,sm,twist,fusion,
        allowed,handle,closed,punctured;

# Independent Smith reduction, including both rectangular orientations.
for a in [
  [[6,8,4],[12,0,2]], [[0,6],[10,4],[2,8]], [[9,15,-3],[3,5,-1],[0,0,0]],
  [[-3,8,4,9],[0,24,12,6],[6,12,18,24]], [[3,0,0],[0,5,0],[0,0,7]],
  [[11,17,37,41],[23,3,71,13],[83,2,61,67],[41,41,41,41]]
] do
  smith := SmithNormalFormIntegerMat(a);
  diag := List([1..Minimum(Length(a),Length(a[1]))],i->smith[i][i]);
  Print([1,a,diag],"\n");
od;

# Symmetric q-Pascal recurrence in the conventions of QuantumGroup.qBinomial.
for q in [1,-1,2,-2/3,3/2] do
  row := [1];
  fact := 1;
  samples := [];
  for n in [0..6] do
    qi := Sum([0..n-1],i->q^(n-1-2*i));
    if n>0 then fact := fact*qi; fi;
    Add(samples,[RatPair(qi),RatPair(fact),List(row,RatPair)]);
    row := Concatenation([1],List([1..n],j->q^(-j)*row[j+1]+q^(n+1-j)*row[j]),[1]);
  od;
  Print([2,RatPair(q),samples],"\n");
od;

# SU(2) at level k, positive sine normalization, labels equal twice the spin.
for k in [1..8] do
  r := k+2;
  n := 8*r;
  labels := [1..k+1];
  q := E(2*r);
  sm := List(labels,a->List(labels,b->Sqrt(2/r)*(q^(a*b)-q^(-a*b))/(2*E(4))));
  twist := List(labels,a->E(4*r)^(a^2-1));
  # Modular Verlinde formula (result 565). All SU(2) labels are self-dual.
  fusion := List(labels,a->List(labels,b->List(labels,c->
    Sum(labels,j->sm[a][j]*sm[b][j]*sm[c][j]/sm[1][j]))));
  for a in labels do
    for b in labels do
      for c in labels do
        allowed := AbsInt(a-b)<=c-1 and c-1<=Minimum(a+b-2,2*k+2-a-b) and (a+b+c) mod 2=1;
        if allowed and fusion[a][b][c]<>1 or not allowed and fusion[a][b][c]<>0 then
          Error("Truncation mismatch");
        fi;
      od;
    od;
  od;
  # Result 566 after dividing both sides by the squared total dimension.
  for a in labels do
    for b in labels do
      for c in labels do
        if sm[c][a]*sm[c][b]<>sm[c][1]*(fusion[a][b]*sm[c]) then
          Error("Fusion character mismatch");
        fi;
      od;
    od;
  od;
  # Sew pairs of dual labels independently of the S-matrix dimension formula.
  handle := Sum(labels,a->fusion[a]*fusion[a]);
  closed := List([0..4],g->(handle^g)[1][1]);
  punctured := List([0..2],g->(handle^g*fusion[2]^4)[1][1]);
  Print([3,k,fusion,List(sm,v->List(v,x->Sparse(x,n))),List(twist,x->Sparse(x,n)),closed,punctured],"\n");
od;
end;;
CompareReferences();
QUIT;
