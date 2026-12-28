// Public imports from the importFactory reference, checked against emitted declarations.
import { typed } from '@danielsimonjr/mathts-core';
import { importFactory } from '@danielsimonjr/mathts-functions';

const math: Parameters<typeof importFactory>[2] & { dozen?: number } = {
  expression: { transform: {}, mathWithTransform: {} },
  emit() {},
};
const register = importFactory(typed, (factory) => factory.fn, math, {});
register({ dozen: 12 });
const registered: number | undefined = math.dozen;
void registered;
register({ dozen: 13 }, { override: true });

// The dispatcher creates signed functions, which carry their own signature maps.
const twice = typed('twice', { number: (x: number) => 2 * x });
const signatures: Record<string, Callable> = twice.signatures;
register({ twice });
void signatures;

type Dispatcher = Parameters<typeof importFactory>[0];
type MustBeFalse<T extends false> = T;
type Callable = (...args: unknown[]) => unknown;

export type RejectsMissingGuard = MustBeFalse<Callable extends Dispatcher ? true : false>;
export type RejectsMissingMerge = MustBeFalse<
  {
    (name: string, table: typeof signatures): unknown;
    isTypedFunction(value: unknown): boolean;
  } extends Dispatcher
    ? true
    : false
>;
export type RejectsNonCallable = MustBeFalse<
  { isTypedFunction(value: unknown): boolean } extends Dispatcher ? true : false
>;
export type RejectsNonBooleanGuard = MustBeFalse<
  Callable & { isTypedFunction(value: unknown): string } extends Dispatcher ? true : false
>;
export type RejectsStringOnlyGuard = MustBeFalse<
  Callable & { isTypedFunction(value: string): boolean } extends Dispatcher ? true : false
>;
export type RejectsSignedFunctionAsDispatcher = MustBeFalse<
  typeof twice extends Dispatcher ? true : false
>;
export type RejectsMalformedOptions = MustBeFalse<
  { override: 'yes' } extends Parameters<typeof register>[1] ? true : false
>;
