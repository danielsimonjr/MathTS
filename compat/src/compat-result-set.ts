import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import { compatJsonTag } from './json-type-key.js';

type ResultSetFactory = ReturnType<
  typeof factory_compatBridge.compatFactoryExports
>['createResultSet'];
const createResultSet: ResultSetFactory =
  /* #__PURE__ */ factory_compatBridge.compatFactoryExports().createResultSet;

/** Create a native ResultSet class whose instances serialize with the MathJS tag. */
export function createCompatResultSet(
  scope: Parameters<ResultSetFactory>[0]
): ReturnType<ResultSetFactory> {
  const ResultSet = createResultSet(scope);
  const serialize = ResultSet.prototype.toJSON;
  ResultSet.prototype.toJSON = function () {
    return compatJsonTag(serialize.call(this));
  };
  return ResultSet;
}
