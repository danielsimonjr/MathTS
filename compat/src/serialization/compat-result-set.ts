import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import { compatJsonTag } from './json-type-key.js';

type ResultSetFactory = ReturnType<
  typeof factory_compatBridge.compatFactoryExports
>['createResultSet'];
type NativeResultSetClass = ReturnType<ResultSetFactory>;
type NativeResultSet = InstanceType<NativeResultSetClass>;
const createResultSet: ResultSetFactory =
  /* #__PURE__ */ factory_compatBridge.compatFactoryExports().createResultSet;

/** The JSON of a compat ResultSet: the MathJS type key, as MathJS 15.3.0 writes it. */
export interface CompatResultSetJSON {
  mathjs: 'ResultSet';
  entries: unknown[];
}

/** A native ResultSet whose `toJSON()` writes the MathJS type key. */
export type CompatResultSet = Omit<NativeResultSet, 'toJSON'> & {
  toJSON(): CompatResultSetJSON;
};

/** The compat ResultSet class. */
export interface CompatResultSetClass {
  new (entries?: unknown[]): CompatResultSet;
  fromJSON(json: Parameters<NativeResultSetClass['fromJSON']>[0]): CompatResultSet;
  prototype: CompatResultSet;
}

function serializesWith(
  ResultSet: NativeResultSetClass,
  toJSON: () => CompatResultSetJSON
): ResultSet is NativeResultSetClass & CompatResultSetClass {
  return ResultSet.prototype.toJSON === toJSON;
}

/** Create a native ResultSet class whose instances serialize with the MathJS tag. */
export function createCompatResultSet(
  scope: Parameters<ResultSetFactory>[0]
): CompatResultSetClass {
  const ResultSet = createResultSet(scope);
  const serialize = ResultSet.prototype.toJSON;
  const toJSON = function (this: NativeResultSet): CompatResultSetJSON {
    return compatJsonTag(serialize.call(this));
  };
  ResultSet.prototype.toJSON = toJSON;
  if (!serializesWith(ResultSet, toJSON)) throw new TypeError('ResultSet.toJSON not installed');
  return ResultSet;
}
