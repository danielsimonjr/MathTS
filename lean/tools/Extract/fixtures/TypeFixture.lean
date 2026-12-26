namespace TypeFixture

structure Packet where
  count : Nat
  delta : Int
  scale : Rat
  name : String
  symbol : Char
  active : Bool

inductive Event where
  | empty
  | packet (data : Packet)
  | update (index : Fin 17) (word : BitVec 9)

opaque envelope : Option (List (Array (Event × UInt64))) := none
opaque words : UInt8 × UInt16 × UInt32 × UInt64 := (0,0,0,0)
opaque signed : Int8 × Int16 × Int32 × Int64 := (0,0,0,0)
opaque restricted (x : {n : Nat // n < 8}) : Bool := x.val == 0
opaque impossible (x : Fin 0) : Bool := false
opaque zero : BitVec 0 := 0
opaque nested : Option (Option Bool) := some none
opaque dependent (n : Nat) (x : Fin n) : Nat := x.val
inductive Loop where
  | stop
  | next (prev : Loop)

end TypeFixture
