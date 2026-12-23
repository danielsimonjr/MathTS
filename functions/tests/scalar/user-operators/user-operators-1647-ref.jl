# Run with Julia 1.13.4, SymbolicRegression.jl 2.7.2 and ForwardDiff.jl:
#   julia --project=<env> user-operators-1647-ref.jl
# Writes user-operators-1647-ref.json next to this file.
#
# The operators are defined as PySR passes them to Julia (`binary_operators=["hill(x, k) = ..."]`),
# evaluated in a tree by `eval_tree_array` and differentiated by ForwardDiff.jl.
using SymbolicRegression
import ForwardDiff
using Pkg

const VERSIONS = Dict(string(d.name) => string(d.version) for d in values(Pkg.dependencies()))
@assert VERSIONS["SymbolicRegression"] == "2.7.2"

const SOURCES = [
    "inv2(x) = 1/x^2",
    "softstep(x) = exp(-x^2) * cond(x + 1, x)",
    "hill(x, k) = x^2 / (k^2 + x^2)",
    "hypot3(x, y, z) = sqrt(x^2 + y^2 + z^2)",
    "blend4(a, b, c, d) = a*b - c/d",
]
import SymbolicRegression.CoreModule.OperatorsModule: cond
const FUNCTIONS = [eval(Meta.parse(s)) for s in SOURCES]
const ARITY = [1, 1, 2, 3, 4]
const POINTS = [
    [0.5, -2.0, 0.75, 3.25], [-1.5, 0.25, 2.0, -0.5], [3.0, 1.25, -4.0, 0.125], [-0.75, -0.75, 1.5, 2.0],
]

function tree_value(f, n, point)
    options = Options(; operators=OperatorEnum(n => (f,)), save_to_file=false)
    X = reshape(copy(point[1:n]), n, 1)
    tree = Node{Float64,4}(; op=1, children=ntuple(i -> Node{Float64,4}(; feature=i), n))
    out, complete = eval_tree_array(tree, X, options)
    @assert complete
    return out[1]
end

open(joinpath(@__DIR__, "user-operators-1647-ref.json"), "w") do io
    println(io, "{\"julia\":\"$(VERSION)\",\"SymbolicRegression\":\"$(VERSIONS["SymbolicRegression"])\",\"operators\":[")
    for (i, (source, f, n)) in enumerate(zip(SOURCES, FUNCTIONS, ARITY))
        rows = map(POINTS) do p
            args = p[1:n]
            g = ForwardDiff.gradient(v -> f(v...), args)
            "[$(repr(args)),$(repr(tree_value(f, n, p))),$(repr(g))]"
        end
        println(io, "{\"source\":$(repr(source)),\"arity\":$n,\"rows\":[", join(rows, ",\n"), "]}", i == length(SOURCES) ? "" : ",")
    end
    println(io, "]}")
end
