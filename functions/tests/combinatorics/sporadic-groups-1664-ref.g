# Reference data for the sporadic-group rows of issue #1664.
#
# Engine: GAP 4.12.1 with PrimGrp 3.4.4 (primitive permutation groups) and
# CTblLib 1.3.7 (ATLAS character tables). Run by hand from this directory:
#     gap -q sporadic-groups-1664-ref.g
# It writes sporadic-groups-1664-ref.json. Tests never start GAP.
#
# For each group with a primitive permutation representation of degree <= 4060
# the script searches (seeded) for a pair (a, b) of ATLAS standard generators:
# a and b lie in the ATLAS classes that `classes` names (checked through the
# centralizer order), a*b has the stated order, and <a, b> is the whole group.
# The points are then relabelled so that the cycles of b are consecutive runs of
# 0, 1, 2, ...; b is therefore given by its cycle lengths alone, and the
# involution a by the partner of each point that no smaller point is paired
# with. `functions/src/combinatorics/sporadic-generators.ts` holds that data.
LoadPackage( "primgrp" );;
LoadPackage( "ctbllib" );;
al := "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";;
out := OutputTextFile( "sporadic-groups-1664-ref.json", false );;
SetPrintFormattingStatus( out, false );;

centralizer := function( t, k )
  return SizesCentralizers( t )[ Position( ClassNames( t, "ATLAS" ), k ) ];
end;;

# Smallest nontrivial irreducible degree in characteristic 0 and in each
# characteristic whose Brauer table the library has.
degrees := function( t )
  local p, b, r;
  r := [ [ 0, Set( List( Irr( t ), x -> x[1] ) )[2] ] ];
  for p in Set( Factors( Size( t ) ) ) do
    b := t mod p;
    if b <> fail then
      Add( r, [ p, Set( List( Irr( b ), x -> x[1] ) )[2] ] );
    fi;
  od;
  return r;
end;;

head := function( key, name )
  local t;
  t := CharacterTable( name );
  AppendTo( out, "\"", key, "\":{\"order\":\"", Size( t ), "\",\"factorization\":",
    Collected( Factors( Size( t ) ) ), ",\"degrees\":", degrees( t ) );
  return t;
end;;

# [ class a, class b, |ab| ] is a feasible triple of the table t.
feasible := function( t, ca, cb, oab )
  local cn;
  cn := ClassNames( t, "ATLAS" );
  if not ca in cn or not cb in cn then return false; fi;
  return ForAny( [ 1 .. Length( cn ) ], k -> OrdersClassRepresentatives( t )[k] = oab and
    ClassMultiplicationCoefficient( t, Position( cn, ca ), Position( cn, cb ), k ) > 0 );
end;;

symbolic := function( key, name, ca, cb, oab )
  local t;
  t := head( key, name );
  AppendTo( out, ",\"classes\":[\"", ca, "\",\"", cb, "\",", oab, "],\"feasible\":",
    feasible( t, ca, cb, oab ), "}" );
end;;

wordsToCheck := [ [ 1, 2 ], [ 1, 2, 2 ], [ 1, 2, 1, 2, 2 ], [ 1, 2, 1, 2, 1, 2, 2 ],
  [ 2, 1, 2, 2, 1, 2, 2, 2, 1 ], [ 1, 2, 2, 1, 2, 1, 2, 1, 2, 2, 1, 2 ] ];;

standard := function( key, name, deg, ca, cb, ob, oab )
  local t, g, i, a, b, c, na, nb, cyc, p, s, seen, x, y, w, k;
  t := head( key, name );
  Reset( GlobalMersenneTwister, 1664 );
  Reset( GlobalRandomSource, 1664 );
  for i in [ 1 .. NrPrimitiveGroups( deg ) ] do
    g := PrimitiveGroup( deg, i );
    if Size( g ) = Size( t ) then break; fi;
  od;
  na := centralizer( t, ca );
  nb := centralizer( t, cb );
  repeat
    repeat a := PseudoRandom( g ); until Order( a ) mod 2 = 0;
    a := a ^ ( Order( a ) / 2 );
  until Size( Centralizer( g, a ) ) = na;
  repeat
    b := PseudoRandom( g );
    if Order( b ) mod ob = 0 then b := b ^ ( Order( b ) / ob ); fi;
  until Order( b ) = ob and Size( Centralizer( g, b ) ) = nb;
  repeat
    c := b ^ PseudoRandom( g );
  until Order( a * c ) = oab and Size( Group( a, c ) ) = Size( t );
  b := c;
  cyc := List( Orbits( Group( b ), [ 1 .. deg ] ), o -> Cycle( b, o[1] ) );
  SortBy( cyc, Length );
  p := PermList( Concatenation( cyc ) ) ^ -1;
  a := a ^ p;
  b := b ^ p;
  s := "";
  seen := BlistList( [ 1 .. deg ], [] );
  for x in [ 1 .. deg ] do
    if not seen[x] then
      y := x ^ a;
      seen[x] := true;
      seen[y] := true;
      if deg > 64 then Add( s, al[ QuoInt( y - 1, 64 ) + 1 ] ); fi;
      Add( s, al[ ( y - 1 ) mod 64 + 1 ] );
    fi;
  od;
  AppendTo( out, ",\"degree\":", deg, ",\"classes\":[\"", ca, "\",\"", cb, "\",", oab,
    "],\"feasible\":", feasible( t, ca, cb, oab ), ",\"generatedOrder\":\"", Size( Group( a, b ) ),
    "\",\"bCycles\":", Collected( List( cyc, Length ) ), ",\"a\":\"", s, "\",\"words\":[" );
  for i in [ 1 .. Length( wordsToCheck ) ] do
    w := ();
    for k in wordsToCheck[i] do if k = 1 then w := w * a; else w := w * b; fi; od;
    if i > 1 then AppendTo( out, "," ); fi;
    AppendTo( out, "{\"word\":", wordsToCheck[i], ",\"order\":", Order( w ), ",\"image0\":",
      1 ^ w - 1, ",\"image1\":", 2 ^ w - 1, ",\"fixed\":", deg - NrMovedPoints( w ), "}" );
  od;
  AppendTo( out, "]}" );
end;;

AppendTo( out, "{\"engine\":\"GAP ", GAPInfo.Version, ", PrimGrp ",
  InstalledPackageVersion( "primgrp" ), ", CTblLib ", InstalledPackageVersion( "ctbllib" ),
  "\",\"groups\":{" );
sep := function() AppendTo( out, ",\n" ); end;;
standard( "mathieuGroupM11", "M11", 11, "2A", "4A", 4, 11 );; sep();;
standard( "mathieuGroupM12", "M12", 12, "2B", "3B", 3, 11 );; sep();;
standard( "mathieuGroupM22", "M22", 22, "2A", "4A", 4, 11 );; sep();;
standard( "mathieuGroupM23", "M23", 23, "2A", "4A", 4, 23 );; sep();;
standard( "mathieuGroupM24", "M24", 24, "2B", "3A", 3, 23 );; sep();;
standard( "mcLaughlinGroupMcL", "McL", 275, "2A", "5A", 5, 11 );; sep();;
standard( "titsGroupT", "2F4(2)'", 1600, "2A", "3A", 3, 13 );; sep();;
standard( "suzukiGroupSuz", "Suz", 1782, "2B", "3B", 3, 13 );; sep();;
standard( "rudvalisGroupRu", "Ru", 4060, "2B", "4A", 4, 13 );; sep();;
symbolic( "lyonsGroupLy", "Ly", "2A", "5A", 14 );; sep();;
symbolic( "monsterGroupM", "M", "2A", "3B", 29 );; sep();;
symbolic( "oNanGroupON", "ON", "2A", "4A", 11 );; sep();;
symbolic( "thompsonGroupTh", "Th", "2A", "3A", 19 );;
# Part 1 (#1663) constructors: the published Brauer degrees and classes.
AppendTo( out, "},\"part1\":{" );
symbolic( "babyMonsterGroupB", "B", "2C", "3A", 55 );; sep();;
symbolic( "conwayGroupCo1", "Co1", "2B", "3C", 40 );; sep();;
symbolic( "conwayGroupCo2", "Co2", "2A", "5A", 28 );; sep();;
symbolic( "conwayGroupCo3", "Co3", "3A", "4A", 14 );; sep();;
symbolic( "fischerGroupFi22", "Fi22", "2A", "13A", 11 );; sep();;
symbolic( "fischerGroupFi23", "Fi23", "2B", "3D", 28 );; sep();;
symbolic( "fischerGroupFi24Prime", "F3+", "2A", "3E", 29 );; sep();;
symbolic( "haradaNortonGroupHN", "HN", "2A", "3B", 22 );; sep();;
symbolic( "heldGroupHe", "He", "2A", "7C", 17 );; sep();;
symbolic( "higmanSimsGroupHS", "HS", "2A", "5A", 11 );; sep();;
symbolic( "jankoGroupJ1", "J1", "2A", "3A", 7 );; sep();;
symbolic( "jankoGroupJ2", "J2", "2B", "3B", 7 );; sep();;
symbolic( "jankoGroupJ3", "J3", "2A", "3A", 19 );; sep();;
symbolic( "jankoGroupJ4", "J4", "2A", "4A", 37 );;
AppendTo( out, "}}\n" );
CloseStream( out );
QUIT;
