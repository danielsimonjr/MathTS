import { isHelp } from '../guards/is.js';
import { clone } from '../utils/object.js';
import { format } from '../utils/string.js';
import { factory } from '../factory/factory.js';
import { getJsonTypeKey, isJsonTypeKey } from '@danielsimonjr/mathts-core/internal';
import { getDefaultEvaluate } from '../evaluator/evaluate.js';

const name = 'Help';
const dependencies = ['evaluate'];

interface HelpDoc {
  name?: string;
  category?: string;
  description?: string;
  syntax?: string[];
  examples?: string[];
  mayThrow?: string[];
  seealso?: string[];
  [key: string]: unknown;
}

interface HelpInstance {
  doc: HelpDoc;
  type: string;
  isHelp: boolean;
  toString(): string;
  toJSON(): Record<string, unknown>;
  valueOf(): string;
}

export const createHelpClass = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ evaluate }) => {
    /**
     * Documentation object
     * @param {Object} doc  Object containing properties:
     *                      {string} name
     *                      {string} category
     *                      {string} description
     *                      {string[]} syntax
     *                      {string[]} examples
     *                      {string[]} seealso
     * @constructor
     */
    function Help(this: { doc?: HelpDoc }, doc: HelpDoc) {
      if (!(this instanceof Help)) {
        throw new SyntaxError('Constructor must be called with the new operator');
      }

      if (!doc) throw new Error('Argument "doc" missing');

      this.doc = doc;
    }

    /**
     * Attach type information
     */
    Help.prototype.type = 'Help';
    Help.prototype.isHelp = true;

    /**
     * Generate a string representation of the Help object
     * @return {string} Returns a string
     * @private
     */
    Help.prototype.toString = function (this: { doc?: HelpDoc }): string {
      const doc: HelpDoc = this.doc || {};
      let desc = '\n';

      if (doc.name) {
        desc += 'Name: ' + doc.name + '\n\n';
      }
      if (doc.category) {
        desc += 'Category: ' + doc.category + '\n\n';
      }
      if (doc.description) {
        desc += 'Description:\n    ' + doc.description + '\n\n';
      }
      if (doc.syntax) {
        desc += 'Syntax:\n    ' + doc.syntax.join('\n    ') + '\n\n';
      }
      if (doc.examples) {
        desc += 'Examples:\n';

        // after evaluating the examples, we restore config in case the examples
        // did change the config.
        let configChanged = false;
        const originalConfig = evaluate('config()');

        const scope: Record<string, unknown> = {
          config: (newConfig: unknown) => {
            configChanged = true;
            return evaluate('config(newConfig)', { newConfig });
          },
        };

        for (let i = 0; i < doc.examples.length; i++) {
          const expr = doc.examples[i];
          desc += '    ' + expr + '\n';

          let res: unknown;
          try {
            // note: res can be undefined when `expr` is an empty string
            res = evaluate(expr, scope);
          } catch (e) {
            res = e;
          }
          if (res !== undefined && !isHelp(res)) {
            desc += '        ' + format(res, { precision: 14 }) + '\n';
          }
        }
        desc += '\n';

        if (configChanged) {
          evaluate('config(originalConfig)', { originalConfig });
        }
      }
      if (doc.mayThrow && doc.mayThrow.length) {
        desc += 'Throws: ' + doc.mayThrow.join(', ') + '\n\n';
      }
      if (doc.seealso && doc.seealso.length) {
        desc += 'See also: ' + doc.seealso.join(', ') + '\n';
      }

      return desc;
    };

    /**
     * Export the help object to JSON
     */
    Help.prototype.toJSON = function (this: { doc: HelpDoc }): Record<string, unknown> {
      // The type tag comes last, as in mathjs.
      const obj = clone(this.doc);
      obj[getJsonTypeKey()] = 'Help';
      return obj;
    };

    /**
     * Instantiate a Help object from a JSON object
     * @param {Object} json
     * @returns {Help} Returns a new Help object
     */
    Help.fromJSON = function (json: Record<string, unknown>): HelpInstance {
      const doc: HelpDoc = {};

      Object.keys(json)
        .filter((prop) => !isJsonTypeKey(prop))
        .forEach((prop) => {
          doc[prop] = json[prop];
        });

      return new (Help as unknown as new (doc: HelpDoc) => HelpInstance)(doc);
    };

    /**
     * Returns a string representation of the Help object
     */
    Help.prototype.valueOf = Help.prototype.toString;

    return Help;
  },
  { isClass: true },
  (_supplied, missing) => (missing.includes('evaluate') ? { evaluate: getDefaultEvaluate() } : {})
);
