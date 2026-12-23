/**
 * workerpool.js
 * https://github.com/josdejong/workerpool
 *
 * Offload tasks to a pool of workers on node.js and in the browser.
 *
 * @version 10.2.2
 * @date    2026-09-19
 *
 * @license
 * Copyright (C) 2014-2022 Jos de Jong <wjosdejong@gmail.com>
 *
 * Licensed under the Apache License, Version 2.0 (the "License"); you may not
 * use this file except in compliance with the License. You may obtain a copy
 * of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS, WITHOUT
 * WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the
 * License for the specific language governing permissions and limitations under
 * the License.
 */

(function (global, factory) {
  typeof exports === 'object' && typeof module !== 'undefined' ? factory(exports) :
  typeof define === 'function' && define.amd ? define(['exports'], factory) :
  (global = typeof globalThis !== 'undefined' ? globalThis : global || self, factory(global.workerpool = {}));
})(this, (function (exports) { 'use strict';

  var js = {};

  var environment$1 = {exports: {}};

  (function (module) {
    // source: https://github.com/flexdinesh/browser-or-node
    // source: https://github.com/mozilla/pdf.js/blob/7ea0e40e588864cd938d1836ec61f1928d3877d3/src/shared/util.js#L24
    var isNode = function isNode(nodeProcess) {
      return typeof nodeProcess !== 'undefined' && nodeProcess.versions != null && nodeProcess.versions.node != null && nodeProcess + '' === '[object process]';
    };
    module.exports.isNode = isNode;

    // determines the JavaScript platform: browser or node
    module.exports.platform = typeof process !== 'undefined' && isNode(process) ? 'node' : 'browser';

    // determines whether the code is running in main thread or not
    // note that in node.js we have to check both worker_thread and child_process
    var worker_threads = module.exports.platform === 'node' && require('worker_threads');
    module.exports.isMainThread = module.exports.platform === 'node' ? (!worker_threads || worker_threads.isMainThread) && !process.connected : typeof Window !== 'undefined';

    // determines the number of cpus available
    module.exports.cpus = module.exports.platform === 'browser' ? self.navigator.hardwareConcurrency : require('os').cpus().length;
  })(environment$1);
  var environmentExports = environment$1.exports;

  function _arrayLikeToArray(r, a) {
    (null == a || a > r.length) && (a = r.length);
    for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
    return n;
  }
  function _assertThisInitialized(e) {
    if (void 0 === e) throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
    return e;
  }
  function _callSuper(t, o, e) {
    return o = _getPrototypeOf(o), _possibleConstructorReturn(t, _isNativeReflectConstruct() ? Reflect.construct(o, e || [], _getPrototypeOf(t).constructor) : o.apply(t, e));
  }
  function _classCallCheck(a, n) {
    if (!(a instanceof n)) throw new TypeError("Cannot call a class as a function");
  }
  function _construct(t, e, r) {
    if (_isNativeReflectConstruct()) return Reflect.construct.apply(null, arguments);
    var o = [null];
    o.push.apply(o, e);
    var p = new (t.bind.apply(t, o))();
    return r && _setPrototypeOf(p, r.prototype), p;
  }
  function _createClass(e, r, t) {
    return Object.defineProperty(e, "prototype", {
      writable: false
    }), e;
  }
  function _createForOfIteratorHelper(r, e) {
    var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
    if (!t) {
      if (Array.isArray(r) || (t = _unsupportedIterableToArray(r)) || e) {
        t && (r = t);
        var n = 0,
          F = function () {};
        return {
          s: F,
          n: function () {
            return n >= r.length ? {
              done: true
            } : {
              done: false,
              value: r[n++]
            };
          },
          e: function (r) {
            throw r;
          },
          f: F
        };
      }
      throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
    }
    var o,
      a = true,
      u = false;
    return {
      s: function () {
        t = t.call(r);
      },
      n: function () {
        var r = t.next();
        return a = r.done, r;
      },
      e: function (r) {
        u = true, o = r;
      },
      f: function () {
        try {
          a || null == t.return || t.return();
        } finally {
          if (u) throw o;
        }
      }
    };
  }
  function _defineProperty(e, r, t) {
    return (r = _toPropertyKey(r)) in e ? Object.defineProperty(e, r, {
      value: t,
      enumerable: true,
      configurable: true,
      writable: true
    }) : e[r] = t, e;
  }
  function _getPrototypeOf(t) {
    return _getPrototypeOf = Object.setPrototypeOf ? Object.getPrototypeOf.bind() : function (t) {
      return t.__proto__ || Object.getPrototypeOf(t);
    }, _getPrototypeOf(t);
  }
  function _inherits(t, e) {
    if ("function" != typeof e && null !== e) throw new TypeError("Super expression must either be null or a function");
    t.prototype = Object.create(e && e.prototype, {
      constructor: {
        value: t,
        writable: true,
        configurable: true
      }
    }), Object.defineProperty(t, "prototype", {
      writable: false
    }), e && _setPrototypeOf(t, e);
  }
  function _isNativeFunction(t) {
    try {
      return -1 !== Function.toString.call(t).indexOf("[native code]");
    } catch (n) {
      return "function" == typeof t;
    }
  }
  function _isNativeReflectConstruct() {
    try {
      var t = !Boolean.prototype.valueOf.call(Reflect.construct(Boolean, [], function () {}));
    } catch (t) {}
    return (_isNativeReflectConstruct = function () {
      return !!t;
    })();
  }
  function ownKeys(e, r) {
    var t = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
      var o = Object.getOwnPropertySymbols(e);
      r && (o = o.filter(function (r) {
        return Object.getOwnPropertyDescriptor(e, r).enumerable;
      })), t.push.apply(t, o);
    }
    return t;
  }
  function _objectSpread2(e) {
    for (var r = 1; r < arguments.length; r++) {
      var t = null != arguments[r] ? arguments[r] : {};
      r % 2 ? ownKeys(Object(t), true).forEach(function (r) {
        _defineProperty(e, r, t[r]);
      }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys(Object(t)).forEach(function (r) {
        Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r));
      });
    }
    return e;
  }
  function _possibleConstructorReturn(t, e) {
    if (e && ("object" == typeof e || "function" == typeof e)) return e;
    if (void 0 !== e) throw new TypeError("Derived constructors may only return object or undefined");
    return _assertThisInitialized(t);
  }
  function _setPrototypeOf(t, e) {
    return _setPrototypeOf = Object.setPrototypeOf ? Object.setPrototypeOf.bind() : function (t, e) {
      return t.__proto__ = e, t;
    }, _setPrototypeOf(t, e);
  }
  function _toPrimitive(t, r) {
    if ("object" != typeof t || !t) return t;
    var e = t[Symbol.toPrimitive];
    if (void 0 !== e) {
      var i = e.call(t, r);
      if ("object" != typeof i) return i;
      throw new TypeError("@@toPrimitive must return a primitive value.");
    }
    return ("string" === r ? String : Number)(t);
  }
  function _toPropertyKey(t) {
    var i = _toPrimitive(t, "string");
    return "symbol" == typeof i ? i : i + "";
  }
  function _typeof(o) {
    "@babel/helpers - typeof";

    return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function (o) {
      return typeof o;
    } : function (o) {
      return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o;
    }, _typeof(o);
  }
  function _unsupportedIterableToArray(r, a) {
    if (r) {
      if ("string" == typeof r) return _arrayLikeToArray(r, a);
      var t = {}.toString.call(r).slice(8, -1);
      return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray(r, a) : void 0;
    }
  }
  function _wrapNativeSuper(t) {
    var r = "function" == typeof Map ? new Map() : void 0;
    return _wrapNativeSuper = function (t) {
      if (null === t || !_isNativeFunction(t)) return t;
      if ("function" != typeof t) throw new TypeError("Super expression must either be null or a function");
      if (void 0 !== r) {
        if (r.has(t)) return r.get(t);
        r.set(t, Wrapper);
      }
      function Wrapper() {
        return _construct(t, arguments, _getPrototypeOf(this).constructor);
      }
      return Wrapper.prototype = Object.create(t.prototype, {
        constructor: {
          value: Wrapper,
          enumerable: false,
          writable: true,
          configurable: true
        }
      }), _setPrototypeOf(Wrapper, t);
    }, _wrapNativeSuper(t);
  }

  var WorkerHandler$1 = {exports: {}};

  var _Promise$1 = {};

  var hasRequired_Promise;
  function require_Promise() {
    if (hasRequired_Promise) return _Promise$1;
    hasRequired_Promise = 1;

    /**
     * Promise
     *
     * Inspired by https://gist.github.com/RubaXa/8501359 from RubaXa <trash@rubaxa.org>
     * @template T
     * @template [E=Error]
     * @param {Function} handler   Called as handler(resolve: Function, reject: Function)
     * @param {Promise} [parent]   Parent promise for propagation of cancel and timeout
     */
    function Promise(handler, parent) {
      var me = this;
      if (!(this instanceof Promise)) {
        throw new SyntaxError('Constructor must be called with the new operator');
      }
      if (typeof handler !== 'function') {
        throw new SyntaxError('Function parameter handler(resolve, reject) missing');
      }
      var _onSuccess = [];
      var _onFail = [];

      // status
      /**
       * @readonly
       */
      this.resolved = false;
      /**
       * @readonly
       */
      this.rejected = false;
      /**
       * @readonly
       */
      this.pending = true;
      /**
       * @readonly
       */
      this[Symbol.toStringTag] = 'Promise';

      /**
       * Process onSuccess and onFail callbacks: add them to the queue.
       * Once the promise is resolved, the function _promise is replace.
       * @param {Function} onSuccess
       * @param {Function} onFail
       * @private
       */
      var _process = function _process(onSuccess, onFail) {
        _onSuccess.push(onSuccess);
        _onFail.push(onFail);
      };

      /**
       * Add an onSuccess callback and optionally an onFail callback to the Promise
       * @template TT
       * @template [TE=never]
       * @param {(r: T) => TT | PromiseLike<TT>} onSuccess
       * @param {(r: E) => TE | PromiseLike<TE>} [onFail]
       * @returns {Promise<TT | TE, any>} promise
       */
      this.then = function (onSuccess, onFail) {
        return new Promise(function (resolve, reject) {
          var s = onSuccess ? _then(onSuccess, resolve, reject) : resolve;
          var f = onFail ? _then(onFail, resolve, reject) : reject;
          _process(s, f);
        }, me);
      };

      /**
       * Resolve the promise
       * @param {*} result
       * @type {Function}
       */
      var _resolve2 = function _resolve(result) {
        // update status
        me.resolved = true;
        me.rejected = false;
        me.pending = false;
        _onSuccess.forEach(function (fn) {
          fn(result);
        });
        _process = function _process(onSuccess, onFail) {
          onSuccess(result);
        };
        _resolve2 = _reject2 = function _reject() {};
        return me;
      };

      /**
       * Reject the promise
       * @param {Error} error
       * @type {Function}
       */
      var _reject2 = function _reject(error) {
        // update status
        me.resolved = false;
        me.rejected = true;
        me.pending = false;
        _onFail.forEach(function (fn) {
          fn(error);
        });
        _process = function _process(onSuccess, onFail) {
          onFail(error);
        };
        _resolve2 = _reject2 = function _reject() {};
        return me;
      };

      /**
       * Cancel the promise. This will reject the promise with a CancellationError
       * @returns {this} self
       */
      this.cancel = function () {
        if (parent) {
          parent.cancel();
        } else {
          _reject2(new CancellationError());
        }
        return me;
      };

      /**
       * Set a timeout for the promise. If the promise is not resolved within
       * the time, the promise will be cancelled and a TimeoutError is thrown.
       * If the promise is resolved in time, the timeout is removed.
       * @param {number} delay     Delay in milliseconds
       * @returns {this} self
       */
      this.timeout = function (delay) {
        if (parent) {
          parent.timeout(delay);
        } else {
          var timer = setTimeout(function () {
            _reject2(new TimeoutError('Promise timed out after ' + delay + ' ms'));
          }, delay);
          me.always(function () {
            clearTimeout(timer);
          });
        }
        return me;
      };

      // attach handler passing the resolve and reject functions
      handler(function (result) {
        _resolve2(result);
      }, function (error) {
        _reject2(error);
      });
    }

    /**
     * Execute given callback, then call resolve/reject based on the returned result
     * @param {Function} callback
     * @param {Function} resolve
     * @param {Function} reject
     * @returns {Function}
     * @private
     */
    function _then(callback, resolve, reject) {
      return function (result) {
        try {
          var res = callback(result);
          if (res && typeof res.then === 'function' && typeof res['catch'] === 'function') {
            // method returned a promise
            res.then(resolve, reject);
          } else {
            resolve(res);
          }
        } catch (error) {
          reject(error);
        }
      };
    }

    /**
     * Add an onFail callback to the Promise
     * @template TT
     * @param {(error: E) => TT | PromiseLike<TT>} onFail
     * @returns {Promise<T | TT>} promise
     */
    Promise.prototype['catch'] = function (onFail) {
      return this.then(null, onFail);
    };

    // TODO: add support for Promise.catch(Error, callback)
    // TODO: add support for Promise.catch(Error, Error, callback)

    /**
     * Execute given callback when the promise either resolves or rejects.
     * @template TT
     * @param {() => Promise<TT>} fn
     * @returns {Promise<TT>} promise
     */
    Promise.prototype.always = function (fn) {
      return this.then(fn, fn);
    };

    /**
      * Execute given callback when the promise either resolves or rejects.
      * Same semantics as Node's Promise.finally()
      * @param {Function | null | undefined} [fn]
      * @returns {Promise} promise
      */
    Promise.prototype.finally = function (fn) {
      var me = this;
      var final = function final() {
        return new Promise(function (resolve) {
          return resolve();
        }).then(fn).then(function () {
          return me;
        });
      };
      return this.then(final, final);
    };

    /**
     * Create a promise which resolves when all provided promises are resolved,
     * and fails when any of the promises resolves.
     * @param {Promise[]} promises
     * @returns {Promise<any[], any>} promise
     */
    Promise.all = function (promises) {
      return new Promise(function (resolve, reject) {
        var remaining = promises.length,
          results = [];
        if (remaining) {
          promises.forEach(function (p, i) {
            p.then(function (result) {
              results[i] = result;
              remaining--;
              if (remaining == 0) {
                resolve(results);
              }
            }, function (error) {
              remaining = 0;
              reject(error);
            });
          });
        } else {
          resolve(results);
        }
      });
    };

    /**
     * Create a promise resolver
     * @returns {import('./types.js').Resolver} resolver
     */
    Promise.defer = function () {
      var resolver = {};
      resolver.promise = new Promise(function (resolve, reject) {
        resolver.resolve = resolve;
        resolver.reject = reject;
      });
      return resolver;
    };

    /**
     * Create a promise that resolves with the given value.
     * Static helper matching the TypeScript declaration in
     * `types/core/Promise.d.ts`. Without this, callers that used the
     * documented static form crashed with "Promise.resolve is not a function"
     * (the circuit breaker, memory-pressure-reject, and pre-aborted-signal
     * paths in `Pool.exec`).
     * @param {*} value
     * @returns {Promise}
     */
    Promise.resolve = function (value) {
      return new Promise(function (resolve) {
        resolve(value);
      });
    };

    /**
     * Create a promise that rejects with the given error. Sibling of
     * `Promise.resolve` above; same TS-declared-but-unimplemented gap.
     * @param {Error} error
     * @returns {Promise}
     */
    Promise.reject = function (error) {
      return new Promise(function (_resolve, reject) {
        reject(error);
      });
    };

    /**
     * Create a cancellation error
     * @param {String} [message]
     * @extends Error
     */
    function CancellationError(message) {
      this.message = message || 'promise cancelled';
      this.stack = new Error().stack;
    }
    CancellationError.prototype = new Error();
    CancellationError.prototype.constructor = Error;
    CancellationError.prototype.name = 'CancellationError';
    Promise.CancellationError = CancellationError;

    /**
     * Create a timeout error
     * @param {String} [message]
     * @extends Error
     */
    function TimeoutError(message) {
      this.message = message || 'timeout exceeded';
      this.stack = new Error().stack;
    }
    TimeoutError.prototype = new Error();
    TimeoutError.prototype.constructor = Error;
    TimeoutError.prototype.name = 'TimeoutError';
    Promise.TimeoutError = TimeoutError;
    _Promise$1.Promise = Promise;
    return _Promise$1;
  }

  var validateOptions$1 = {};

  /**
   * Validate that the object only contains known option names
   * - Throws an error when unknown options are detected
   * - Throws an error when some of the allowed options are attached
   * @param {Object | undefined} options
   * @param {string[]} allowedOptionNames
   * @param {string} objectName
   * @retrun {Object} Returns the original options
   */
  validateOptions$1.validateOptions = function validateOptions(options, allowedOptionNames, objectName) {
    if (!options) {
      return;
    }
    var optionNames = options ? Object.keys(options) : [];

    // check for unknown properties
    var unknownOptionName = optionNames.find(function (optionName) {
      return !allowedOptionNames.includes(optionName);
    });
    if (unknownOptionName) {
      throw new Error('Object "' + objectName + '" contains an unknown option "' + unknownOptionName + '"');
    }

    // check for inherited properties which are not present on the object itself
    var illegalOptionName = allowedOptionNames.find(function (allowedOptionName) {
      return Object.prototype[allowedOptionName] && !optionNames.includes(allowedOptionName);
    });
    if (illegalOptionName) {
      throw new Error('Object "' + objectName + '" contains an inherited option "' + illegalOptionName + '" which is ' + 'not defined in the object itself but in its prototype. Only plain objects are allowed. ' + 'Please remove the option from the prototype or override it with a value "undefined".');
    }
    return options;
  };

  // source: https://developer.mozilla.org/en-US/docs/Web/API/Worker/Worker
  validateOptions$1.workerOptsNames = ['credentials', 'name', 'type'];

  // source: https://nodejs.org/api/child_process.html#child_processforkmodulepath-args-options
  validateOptions$1.forkOptsNames = ['cwd', 'detached', 'env', 'execPath', 'execArgv', 'gid', 'serialization', 'signal', 'killSignal', 'silent', 'stdio', 'uid', 'windowsVerbatimArguments', 'timeout'];

  // source: https://nodejs.org/api/worker_threads.html#new-workerfilename-options
  validateOptions$1.workerThreadOptsNames = ['argv', 'env', 'eval', 'execArgv', 'stdin', 'stdout', 'stderr', 'workerData', 'trackUnmanagedFds', 'transferList', 'resourceLimits', 'name', 'type' // Added for ESM module support (Node.js 20+)
  ];

  /**
   * embeddedWorker.js contains an embedded version of worker.js.
   * This file is automatically generated,
   * changes made in this file will be overwritten.
   */
  var embeddedWorker;
  var hasRequiredEmbeddedWorker;
  function requireEmbeddedWorker() {
    if (hasRequiredEmbeddedWorker) return embeddedWorker;
    hasRequiredEmbeddedWorker = 1;
    embeddedWorker = "!function(e,n){\"object\"==typeof exports&&\"undefined\"!=typeof module?module.exports=n():\"function\"==typeof define&&define.amd?define(n):(e=\"undefined\"!=typeof globalThis?globalThis:e||self).worker=n()}(this,(function(){\"use strict\";function e(n){return e=\"function\"==typeof Symbol&&\"symbol\"==typeof Symbol.iterator?function(e){return typeof e}:function(e){return e&&\"function\"==typeof Symbol&&e.constructor===Symbol&&e!==Symbol.prototype?\"symbol\":typeof e},e(n)}function n(e){return e&&e.__esModule&&Object.prototype.hasOwnProperty.call(e,\"default\")?e.default:e}var t={};var r=function(e,n){this.message=e,this.transfer=n},o={};function i(e,n){var t=this;if(!(this instanceof i))throw new SyntaxError(\"Constructor must be called with the new operator\");if(\"function\"!=typeof e)throw new SyntaxError(\"Function parameter handler(resolve, reject) missing\");var r=[],o=[];this.resolved=!1,this.rejected=!1,this.pending=!0,this[Symbol.toStringTag]=\"Promise\";var a=function(e,n){r.push(e),o.push(n)};this.then=function(e,n){return new i((function(t,r){var o=e?s(e,t,r):t,i=n?s(n,t,r):r;a(o,i)}),t)};var f=function(e){return t.resolved=!0,t.rejected=!1,t.pending=!1,r.forEach((function(n){n(e)})),a=function(n,t){n(e)},f=d=function(){},t},d=function(e){return t.resolved=!1,t.rejected=!0,t.pending=!1,o.forEach((function(n){n(e)})),a=function(n,t){t(e)},f=d=function(){},t};this.cancel=function(){return n?n.cancel():d(new u),t},this.timeout=function(e){if(n)n.timeout(e);else{var r=setTimeout((function(){d(new c(\"Promise timed out after \"+e+\" ms\"))}),e);t.always((function(){clearTimeout(r)}))}return t},e((function(e){f(e)}),(function(e){d(e)}))}function s(e,n,t){return function(r){try{var o=e(r);o&&\"function\"==typeof o.then&&\"function\"==typeof o.catch?o.then(n,t):n(o)}catch(e){t(e)}}}function u(e){this.message=e||\"promise cancelled\",this.stack=(new Error).stack}function c(e){this.message=e||\"timeout exceeded\",this.stack=(new Error).stack}return i.prototype.catch=function(e){return this.then(null,e)},i.prototype.always=function(e){return this.then(e,e)},i.prototype.finally=function(e){var n=this,t=function(){return new i((function(e){return e()})).then(e).then((function(){return n}))};return this.then(t,t)},i.all=function(e){return new i((function(n,t){var r=e.length,o=[];r?e.forEach((function(e,i){e.then((function(e){o[i]=e,0==--r&&n(o)}),(function(e){r=0,t(e)}))})):n(o)}))},i.defer=function(){var e={};return e.promise=new i((function(n,t){e.resolve=n,e.reject=t})),e},i.resolve=function(e){return new i((function(n){n(e)}))},i.reject=function(e){return new i((function(n,t){t(e)}))},u.prototype=new Error,u.prototype.constructor=Error,u.prototype.name=\"CancellationError\",i.CancellationError=u,c.prototype=new Error,c.prototype.constructor=Error,c.prototype.name=\"TimeoutError\",i.TimeoutError=c,o.Promise=i,function(n){var t=r,i=o.Promise,s=\"__workerpool-cleanup__\",u={exit:function(){}},c={addAbortListener:function(e){u.abortListeners.push(e)},emit:u.emit};if(function(){if(\"undefined\"==typeof process||!process.versions||!process.versions.node)return!1;try{var e=require(\"worker_threads\");return!(!e||!e.parentPort)}catch(e){return!1}}()||\"undefined\"==typeof self||\"function\"!=typeof postMessage||\"function\"!=typeof addEventListener){if(\"undefined\"==typeof process)throw new Error(\"Script must be executed as a worker\");var a;try{a=require(\"worker_threads\")}catch(n){if(\"object\"!==e(n)||null===n||\"MODULE_NOT_FOUND\"!==n.code)throw n}if(a&&null!==a.parentPort){var f=a.parentPort;u.send=f.postMessage.bind(f),u.on=f.on.bind(f),u.exit=process.exit.bind(process)}else u.on=process.on.bind(process),u.send=function(e){process.send(e)},u.on(\"disconnect\",(function(){process.exit(1)})),u.exit=process.exit.bind(process)}else u.on=function(e,n){addEventListener(e,(function(e){n(e.data)}))},u.send=function(e,n){n?postMessage(e,n):postMessage(e)};function d(e){return e&&e.toJSON?JSON.parse(JSON.stringify(e)):JSON.parse(JSON.stringify(e,Object.getOwnPropertyNames(e)))}function l(e){return e&&\"function\"==typeof e.then&&\"function\"==typeof e.catch}u.methods={},u.methods.run=function(e,n){var t=new Function(\"return (\"+e+\").apply(this, arguments);\");return t.worker=c,t.apply(t,n)},u.methods.methods=function(){return Object.keys(u.methods)},u.terminationHandler=void 0,u.abortListenerTimeout=1e3,u.abortListeners=[],u.terminateAndExit=function(e){var n=function(){u.exit(e)};if(!u.terminationHandler)return n();var t=u.terminationHandler(e);return l(t)?(t.then(n,n),t):(n(),new i((function(e,n){n(new Error(\"Worker terminating\"))})))},u.cleanup=function(e){if(!u.abortListeners.length)return u.send({id:e,method:s,error:d(new Error(\"Worker terminating\"))}),new i((function(e){e()}));var n,t=u.abortListeners.map((function(e){return e()})),r=new i((function(e,t){n=setTimeout((function(){t(new Error(\"Timeout occured waiting for abort handler, killing worker\"))}),u.abortListenerTimeout)})),o=i.all(t).then((function(){clearTimeout(n),u.abortListeners.length||(u.abortListeners=[])}),(function(){clearTimeout(n),u.exit()}));return new i((function(e,n){o.then(e,n),r.then(e,n)})).then((function(){u.send({id:e,method:s,error:null})}),(function(n){u.send({id:e,method:s,error:n?d(n):null})}))};var p=null;u.on(\"message\",(function(e){if(\"__workerpool-terminate__\"===e)return u.terminateAndExit(0);if(e.method===s)return u.cleanup(e.id);try{var n=Object.prototype.hasOwnProperty.call(u.methods,e.method)?u.methods[e.method]:void 0;if(!n)throw new Error('Unknown method \"'+e.method+'\"');p=e.id;var r=n.apply(n,e.params);l(r)?r.then((function(n){n instanceof t?u.send({id:e.id,result:n.message,error:null},n.transfer):u.send({id:e.id,result:n,error:null}),p=null})).catch((function(n){u.send({id:e.id,result:null,error:d(n)}),p=null})):(r instanceof t?u.send({id:e.id,result:r.message,error:null},r.transfer):u.send({id:e.id,result:r,error:null}),p=null)}catch(n){u.send({id:e.id,result:null,error:d(n)})}})),u.register=function(e,n){if(e)for(var t in e)Object.prototype.hasOwnProperty.call(e,t)&&(u.methods[t]=e[t],u.methods[t].worker=c);n&&(u.terminationHandler=n.onTerminate,u.abortListenerTimeout=n.abortListenerTimeout||1e3),u.send(\"ready\")},u.emit=function(e){if(p){if(e instanceof t)return void u.send({id:p,isEvent:!0,payload:e.message},e.transfer);u.send({id:p,isEvent:!0,payload:e})}},n.add=u.register,n.emit=u.emit}(t),n(t)}));\n//# sourceMappingURL=worker.min.js.map\n";
    return embeddedWorker;
  }

  var _require$$$1 = require_Promise(),
    Promise$2 = _require$$$1.Promise;
  var environment = environmentExports;
  var validateOptions = validateOptions$1.validateOptions,
    forkOptsNames = validateOptions$1.forkOptsNames,
    workerThreadOptsNames = validateOptions$1.workerThreadOptsNames,
    workerOptsNames = validateOptions$1.workerOptsNames;

  /**
   * Special message sent by parent which causes a child process worker to terminate itself.
   * Not a "message object"; this string is the entire message.
   */
  var TERMINATE_METHOD_ID = '__workerpool-terminate__';

  /**
   * Special message by parent which causes a child process worker to perform cleaup
   * steps before determining if the child process worker should be terminated.
   */
  var CLEANUP_METHOD_ID = '__workerpool-cleanup__';
  function ensureWorkerThreads() {
    var WorkerThreads = tryRequireWorkerThreads();
    if (!WorkerThreads) {
      throw new Error('WorkerPool: workerType = \'thread\' is not supported, Node >= 11.7.0 required');
    }
    return WorkerThreads;
  }

  // check whether Worker is supported by the browser
  function ensureWebWorker() {
    // Workaround for a bug in PhantomJS (Or QtWebkit): https://github.com/ariya/phantomjs/issues/14534
    if (typeof Worker !== 'function' && ((typeof Worker === "undefined" ? "undefined" : _typeof(Worker)) !== 'object' || typeof Worker.prototype.constructor !== 'function')) {
      throw new Error('WorkerPool: Web Workers not supported');
    }
  }
  function tryRequireWorkerThreads() {
    try {
      return require('worker_threads');
    } catch (error) {
      if (_typeof(error) === 'object' && error !== null && error.code === 'MODULE_NOT_FOUND') {
        // no worker_threads available (old version of node.js)
        return null;
      } else {
        throw error;
      }
    }
  }

  // get the default worker script
  function getDefaultWorker() {
    if (environment.platform === 'browser') {
      // test whether the browser supports all features that we need
      if (typeof Blob === 'undefined') {
        throw new Error('Blob not supported by the browser');
      }
      if (!window.URL || typeof window.URL.createObjectURL !== 'function') {
        throw new Error('URL.createObjectURL not supported by the browser');
      }

      // use embedded worker.js
      var blob = new Blob([requireEmbeddedWorker()], {
        type: 'text/javascript'
      });
      return window.URL.createObjectURL(blob);
    } else {
      // use external worker.js in current directory
      return __dirname + '/worker.js';
    }
  }
  function setupWorker(script, options) {
    if (options.workerType === 'web') {
      // browser only
      ensureWebWorker();
      return setupBrowserWorker(script, options.workerOpts, Worker);
    } else if (options.workerType === 'thread') {
      // node.js only
      WorkerThreads = ensureWorkerThreads();
      return setupWorkerThreadWorker(script, WorkerThreads, options);
    } else if (options.workerType === 'process' || !options.workerType) {
      // node.js only
      return setupProcessWorker(script, resolveForkOptions(options), require('child_process'));
    } else {
      // options.workerType === 'auto' or undefined
      if (environment.platform === 'browser') {
        ensureWebWorker();
        return setupBrowserWorker(script, options.workerOpts, Worker);
      } else {
        // environment.platform === 'node'
        var WorkerThreads = tryRequireWorkerThreads();
        if (WorkerThreads) {
          return setupWorkerThreadWorker(script, WorkerThreads, options);
        } else {
          return setupProcessWorker(script, resolveForkOptions(options), require('child_process'));
        }
      }
    }
  }
  function setupBrowserWorker(script, workerOpts, Worker) {
    // validate the options right before creating the worker (not when creating the pool)
    validateOptions(workerOpts, workerOptsNames, 'workerOpts');

    // create the web worker
    var worker = new Worker(script, workerOpts);
    worker.isBrowserWorker = true;
    // add node.js API to the web worker
    worker.on = function (event, callback) {
      this.addEventListener(event, function (message) {
        callback(message.data);
      });
    };
    worker.send = function (message, transfer) {
      this.postMessage(message, transfer);
    };
    return worker;
  }
  function setupWorkerThreadWorker(script, WorkerThreads, options) {
    var _options$emitStdStrea, _options$emitStdStrea2;
    // validate the options right before creating the worker thread (not when creating the pool)
    validateOptions(options === null || options === void 0 ? void 0 : options.workerThreadOpts, workerThreadOptsNames, 'workerThreadOpts');
    var worker = new WorkerThreads.Worker(script, _objectSpread2({
      stdout: (_options$emitStdStrea = options === null || options === void 0 ? void 0 : options.emitStdStreams) !== null && _options$emitStdStrea !== void 0 ? _options$emitStdStrea : false,
      // pipe worker.STDOUT to process.STDOUT if not requested
      stderr: (_options$emitStdStrea2 = options === null || options === void 0 ? void 0 : options.emitStdStreams) !== null && _options$emitStdStrea2 !== void 0 ? _options$emitStdStrea2 : false
    }, options === null || options === void 0 ? void 0 : options.workerThreadOpts));
    worker.isWorkerThread = true;
    worker.send = function (message, transfer) {
      this.postMessage(message, transfer);
    };
    worker.kill = function () {
      this.terminate();
      return true;
    };
    worker.disconnect = function () {
      this.terminate();
    };
    if (options !== null && options !== void 0 && options.emitStdStreams) {
      worker.stdout.on('data', function (data) {
        return worker.emit("stdout", data);
      });
      worker.stderr.on('data', function (data) {
        return worker.emit("stderr", data);
      });
    }
    return worker;
  }
  function setupProcessWorker(script, options, child_process) {
    // validate the options right before creating the child process (not when creating the pool)
    validateOptions(options.forkOpts, forkOptsNames, 'forkOpts');

    // no WorkerThreads, fallback to sub-process based workers
    var worker = child_process.fork(script, options.forkArgs, options.forkOpts);

    // ignore transfer argument since it is not supported by process
    var send = worker.send;
    worker.send = function (message) {
      return send.call(worker, message);
    };
    if (options.emitStdStreams) {
      worker.stdout.on('data', function (data) {
        return worker.emit("stdout", data);
      });
      worker.stderr.on('data', function (data) {
        return worker.emit("stderr", data);
      });
    }
    worker.isChildProcess = true;
    return worker;
  }

  // add debug flags to child processes if the node inspector is active
  function resolveForkOptions(opts) {
    opts = opts || {};
    var processExecArgv = process.execArgv.join(' ');
    var inspectorActive = processExecArgv.indexOf('--inspect') !== -1;
    var debugBrk = processExecArgv.indexOf('--debug-brk') !== -1;
    var execArgv = [];
    if (inspectorActive) {
      execArgv.push('--inspect=' + opts.debugPort);
      if (debugBrk) {
        execArgv.push('--debug-brk');
      }
    }
    process.execArgv.forEach(function (arg) {
      if (arg.indexOf('--max-old-space-size') > -1) {
        execArgv.push(arg);
      }
    });
    return Object.assign({}, opts, {
      forkArgs: opts.forkArgs,
      forkOpts: Object.assign({}, opts.forkOpts, {
        execArgv: (opts.forkOpts && opts.forkOpts.execArgv || []).concat(execArgv),
        stdio: opts.emitStdStreams ? "pipe" : undefined
      })
    });
  }

  /**
   * Properties that should never be copied to Error objects
   * to prevent prototype pollution attacks
   */
  var DANGEROUS_ERROR_PROPERTIES = {
    '__proto__': true,
    'constructor': true,
    'prototype': true,
    '__defineGetter__': true,
    '__defineSetter__': true,
    '__lookupGetter__': true,
    '__lookupSetter__': true
  };

  /**
   * Converts a serialized error to Error
   * Filters dangerous properties to prevent prototype pollution
   * @param {Object} obj Error that has been serialized and parsed to object
   * @return {Error} The equivalent Error.
   */
  function objectToError(obj) {
    var temp = new Error(obj.message || '');
    var props = Object.keys(obj);
    for (var i = 0; i < props.length; i++) {
      var prop = props[i];
      // Skip dangerous properties that could pollute prototype
      if (!DANGEROUS_ERROR_PROPERTIES[prop]) {
        // Use Object.defineProperty to avoid triggering setters
        Object.defineProperty(temp, prop, {
          value: obj[prop],
          writable: true,
          enumerable: true,
          configurable: true
        });
      }
    }
    return temp;
  }
  function handleEmittedStdPayload(handler, payload) {
    // TODO: refactor if parallel task execution gets added
    Object.values(handler.processing).forEach(function (task) {
      var _task$options;
      return task === null || task === void 0 || (_task$options = task.options) === null || _task$options === void 0 ? void 0 : _task$options.on(payload);
    });
    Object.values(handler.tracking).forEach(function (task) {
      var _task$options2;
      return task === null || task === void 0 || (_task$options2 = task.options) === null || _task$options2 === void 0 ? void 0 : _task$options2.on(payload);
    });
  }

  /**
   * A WorkerHandler controls a single worker. This worker can be a child process
   * on node.js or a WebWorker in a browser environment.
   * @param {String} [script] If no script is provided, a default worker with a
   *                          function run will be created.
   * @param {import('./types.js').WorkerPoolOptions} [_options] See docs
   * @constructor
   */
  function WorkerHandler(script, _options) {
    var me = this;
    var options = _options || {};
    this.script = script || getDefaultWorker();
    this.worker = setupWorker(this.script, options);
    this.debugPort = options.debugPort;
    this.forkOpts = options.forkOpts;
    this.forkArgs = options.forkArgs;
    this.workerOpts = options.workerOpts;
    this.workerThreadOpts = options.workerThreadOpts;
    this.workerTerminateTimeout = options.workerTerminateTimeout;

    // The ready message is only sent if the worker.add method is called (And the default script is not used)
    if (!script) {
      this.worker.ready = true;
    }

    // queue for requests that are received before the worker is ready
    this.requestQueue = [];
    this.worker.on("stdout", function (data) {
      handleEmittedStdPayload(me, {
        "stdout": data.toString()
      });
    });
    this.worker.on("stderr", function (data) {
      handleEmittedStdPayload(me, {
        "stderr": data.toString()
      });
    });
    this.worker.on('message', function (response) {
      if (me.terminated) {
        return;
      }
      if (typeof response === 'string' && response === 'ready') {
        me.worker.ready = true;
        dispatchQueuedRequests();
      } else {
        // find the task from the processing queue, and run the tasks callback
        var id = response.id;
        var task = me.processing[id];
        if (task !== undefined) {
          if (response.isEvent) {
            if (task.options && typeof task.options.on === 'function') {
              task.options.on(response.payload);
            }
          } else {
            // remove the task from the queue
            delete me.processing[id];

            // test if we need to terminate
            if (me.terminating === true) {
              // complete worker termination if all tasks are finished
              me.terminate();
            }

            // resolve the task's promise
            if (response.error) {
              task.resolver.reject(objectToError(response.error));
            } else {
              task.resolver.resolve(response.result);
            }
          }
        } else {
          // if the task is not the current, it might be tracked for cleanup
          var task = me.tracking[id];
          if (task !== undefined) {
            if (response.isEvent) {
              if (task.options && typeof task.options.on === 'function') {
                task.options.on(response.payload);
              }
            }
          }
        }
        if (response.method === CLEANUP_METHOD_ID) {
          var trackedTask = me.tracking[response.id];
          if (trackedTask !== undefined) {
            if (response.error) {
              clearTimeout(trackedTask.timeoutId);
              trackedTask.resolver.reject(objectToError(response.error));
            } else {
              me.tracking && clearTimeout(trackedTask.timeoutId);
              // if we do not encounter an error wrap the the original timeout error and reject
              trackedTask.resolver.reject(new WrappedTimeoutError(trackedTask.error));
            }
          }
          delete me.tracking[id];
        }
      }
    });

    // reject all running tasks on worker error
    function onError(error) {
      me.terminated = true;
      for (var id in me.processing) {
        if (me.processing[id] !== undefined) {
          me.processing[id].resolver.reject(error);
        }
      }
      me.processing = Object.create(null);
    }

    // send all queued requests to worker
    function dispatchQueuedRequests() {
      var _iterator = _createForOfIteratorHelper(me.requestQueue.splice(0)),
        _step;
      try {
        for (_iterator.s(); !(_step = _iterator.n()).done;) {
          var request = _step.value;
          me.worker.send(request.message, request.transfer);
        }
      } catch (err) {
        _iterator.e(err);
      } finally {
        _iterator.f();
      }
    }
    var worker = this.worker;
    // listen for worker messages error and exit
    this.worker.on('error', function (error) {
      var message = error && error.message ? error.message : String(error || 'Unknown worker error');
      onError(new TerminateError$1('Workerpool Worker error: ' + message, error));
    });
    this.worker.on('exit', function (exitCode, signalCode) {
      var message = 'Workerpool Worker terminated Unexpectedly\n';
      message += '    exitCode: `' + exitCode + '`\n';
      message += '    signalCode: `' + signalCode + '`\n';
      message += '    workerpool.script: `' + me.script + '`\n';
      message += '    spawnArgs: `' + worker.spawnargs + '`\n';
      message += '    spawnfile: `' + worker.spawnfile + '`\n';
      message += '    stdout: `' + worker.stdout + '`\n';
      message += '    stderr: `' + worker.stderr + '`\n';
      onError(new TerminateError$1(message));
    });
    this.processing = Object.create(null); // queue with tasks currently in progress
    this.tracking = Object.create(null); // queue with tasks being monitored for cleanup status
    this.terminating = false;
    this.terminated = false;
    this.cleaning = false;
    this.terminationHandler = null;
    this.lastId = 0;
  }

  /**
   * Get a list with methods available on the worker.
   * @return {Promise.<String[], Error>} methods
   */
  WorkerHandler.prototype.methods = function () {
    return this.exec('methods');
  };

  /**
   * Execute a method with given parameters on the worker
   * @param {String} method
   * @param {Array} [params]
   * @param {{resolve: Function, reject: Function}} [resolver]
   * @param {import('./types.js').ExecOptions}  [options]
   * @return {Promise.<*, Error>} result
   */
  WorkerHandler.prototype.exec = function (method, params, resolver, options) {
    if (!resolver) {
      resolver = Promise$2.defer();
    }

    // generate a unique id for the task
    var id = ++this.lastId;

    // register a new task as being in progress
    this.processing[id] = {
      id: id,
      resolver: resolver,
      options: options
    };

    // build a JSON-RPC request
    var request = {
      message: {
        id: id,
        method: method,
        params: params
      },
      transfer: options && options.transfer
    };
    if (this.terminated) {
      resolver.reject(new TerminateError$1('Worker is terminated'));
    } else if (this.worker.ready) {
      // send the request to the worker
      this.worker.send(request.message, request.transfer);
    } else {
      this.requestQueue.push(request);
    }

    // on cancellation, force the worker to terminate
    var me = this;
    return resolver.promise.catch(function (error) {
      if (error instanceof Promise$2.CancellationError || error instanceof Promise$2.TimeoutError) {
        me.tracking[id] = {
          id: id,
          resolver: Promise$2.defer(),
          options: options,
          error: error
        };

        // remove this task from the queue. It is already rejected (hence this
        // catch event), and else it will be rejected again when terminating
        delete me.processing[id];
        me.tracking[id].resolver.promise = me.tracking[id].resolver.promise.catch(function (err) {
          delete me.tracking[id];

          // if we find the error is an instance of WrappedTimeoutError we know the error should not cause termination
          // as the response from the worker did not contain an error. We still wish to throw the original timeout error
          // to the caller.
          if (err instanceof WrappedTimeoutError) {
            throw err.error;
          }
          var promise = me.terminateAndNotify(true).then(function () {
            throw err;
          }, function (err) {
            throw err;
          });
          return promise;
        });
        me.worker.send({
          id: id,
          method: CLEANUP_METHOD_ID
        });

        /**
          * Sets a timeout to reject the cleanup operation if the message sent to the worker
          * does not receive a response. see worker.tryCleanup for worker cleanup operations.
          * Here we use the workerTerminateTimeout as the worker will be terminated if the timeout does invoke.
          * 
          * We need this timeout in either case of a Timeout or Cancellation Error as if
          * the worker does not send a message we still need to give a window of time for a response.
          * 
          * The workerTermniateTimeout is used here if this promise is rejected the worker cleanup
          * operations will occure.
        */
        me.tracking[id].timeoutId = setTimeout(function () {
          me.tracking[id].resolver.reject(error);
        }, me.workerTerminateTimeout);
        return me.tracking[id].resolver.promise;
      } else {
        throw error;
      }
    });
  };

  /**
   * Test whether the worker is processing any tasks or cleaning up before termination.
   * @return {boolean} Returns true if the worker is busy
   */
  WorkerHandler.prototype.busy = function () {
    return this.cleaning || Object.keys(this.processing).length > 0;
  };

  /**
   * Terminate the worker.
   * @param {boolean} [force=false]   If false (default), the worker is terminated
   *                                  after finishing all tasks currently in
   *                                  progress. If true, the worker will be
   *                                  terminated immediately.
   * @param {function} [callback=null] If provided, will be called when process terminates.
   */
  WorkerHandler.prototype.terminate = function (force, callback) {
    var me = this;
    if (force) {
      // cancel all tasks in progress
      for (var id in this.processing) {
        if (this.processing[id] !== undefined) {
          this.processing[id].resolver.reject(new Error('Worker terminated'));
        }
      }
      this.processing = Object.create(null);
    }

    // If we are terminating, cancel all tracked task for cleanup
    for (var _i = 0, _Object$values = Object.values(me.tracking); _i < _Object$values.length; _i++) {
      var task = _Object$values[_i];
      clearTimeout(task.timeoutId);
      task.resolver.reject(new Error('Worker Terminating'));
    }
    me.tracking = Object.create(null);
    if (typeof callback === 'function') {
      this.terminationHandler = callback;
    }
    if (!this.busy()) {
      // all tasks are finished. kill the worker
      var cleanup = function cleanup(err) {
        me.terminated = true;
        me.cleaning = false;
        if (me.worker != null && me.worker.removeAllListeners) {
          // removeAllListeners is only available for child_process
          me.worker.removeAllListeners('message');
        }
        me.worker = null;
        me.terminating = false;
        if (me.terminationHandler) {
          me.terminationHandler(err, me);
        } else if (err) {
          throw err;
        }
      };
      if (this.worker) {
        if (typeof this.worker.kill === 'function') {
          if (this.worker.killed) {
            cleanup(new Error('worker already killed!'));
            return;
          }

          // child process and worker threads
          var cleanExitTimeout = setTimeout(function () {
            if (me.worker) {
              me.worker.kill();
            }
          }, this.workerTerminateTimeout);
          this.worker.once('exit', function () {
            clearTimeout(cleanExitTimeout);
            if (me.worker) {
              me.worker.killed = true;
            }
            cleanup();
          });
          if (this.worker.ready) {
            this.worker.send(TERMINATE_METHOD_ID);
          } else {
            this.requestQueue.push({
              message: TERMINATE_METHOD_ID
            });
          }

          // mark that the worker is cleaning up resources
          // to prevent new tasks from being executed
          this.cleaning = true;
          return;
        } else if (typeof this.worker.terminate === 'function') {
          this.worker.terminate(); // web worker
          this.worker.killed = true;
        } else {
          throw new Error('Failed to terminate worker');
        }
      }
      cleanup();
    } else {
      // we can't terminate immediately, there are still tasks being executed
      this.terminating = true;
    }
  };

  /**
   * Terminate the worker, returning a Promise that resolves when the termination has been done.
   * @param {boolean} [force=false]   If false (default), the worker is terminated
   *                                  after finishing all tasks currently in
   *                                  progress. If true, the worker will be
   *                                  terminated immediately.
   * @param {number} [timeout]        If provided and non-zero, worker termination promise will be rejected
   *                                  after timeout if worker process has not been terminated.
   * @return {Promise.<WorkerHandler, Error>}
   */
  WorkerHandler.prototype.terminateAndNotify = function (force, timeout) {
    var resolver = Promise$2.defer();
    if (timeout) {
      resolver.promise.timeout(timeout);
    }
    this.terminate(force, function (err, worker) {
      if (err) {
        resolver.reject(err);
      } else {
        resolver.resolve(worker);
      }
    });
    return resolver.promise;
  };

  /**
  * Wrapper error type to denote that a TimeoutError has already been proceesed
  * and we should skip cleanup operations
  * @param {Promise.TimeoutError} timeoutError
  */
  function WrappedTimeoutError(timeoutError) {
    this.error = timeoutError;
    this.stack = new Error().stack;
  }
  var TerminateError$1 = /*#__PURE__*/function (_Error) {
    /**
     * Create a timeout error
     * @param {String} [message]
     * @param {Error=} [cause]
     */
    function TerminateError(message, cause) {
      var _this;
      _classCallCheck(this, TerminateError);
      _this = _callSuper(this, TerminateError, [message || 'worker terminated']);
      _this.cause = cause;
      return _this;
    }
    _inherits(TerminateError, _Error);
    return _createClass(TerminateError);
  }(/*#__PURE__*/_wrapNativeSuper(Error));
  WorkerHandler$1.exports = WorkerHandler;
  WorkerHandler$1.exports._tryRequireWorkerThreads = tryRequireWorkerThreads;
  WorkerHandler$1.exports._setupProcessWorker = setupProcessWorker;
  WorkerHandler$1.exports._setupBrowserWorker = setupBrowserWorker;
  WorkerHandler$1.exports._setupWorkerThreadWorker = setupWorkerThreadWorker;
  WorkerHandler$1.exports.ensureWorkerThreads = ensureWorkerThreads;
  WorkerHandler$1.exports.TerminateError = TerminateError$1;
  var WorkerHandlerExports = WorkerHandler$1.exports;

  /**
   * FIFO Queue implementation
   * @template [T=any]
   * @constructor
   * @implements {import('./types').TaskQueue<T>}
   */
  var queues;
  var hasRequiredQueues;
  function requireQueues() {
    if (hasRequiredQueues) return queues;
    hasRequiredQueues = 1;
    function FIFOQueue() {
      /** @type {import('./types').Task<T>[]} */
      this.tasks = [];
    }

    /**
     * @param {import('./types').Task<T>} task
     * @returns {void}
     */
    FIFOQueue.prototype.push = function (task) {
      this.tasks.push(task);
    };

    /**
     * @returns {import('./types').Task<T> | undefined}
     */
    FIFOQueue.prototype.pop = function () {
      return this.tasks.shift();
    };

    /**
     * @returns {number}
     */
    FIFOQueue.prototype.size = function () {
      return this.tasks.length;
    };

    /**
     * @param {import('./types').Task<T>} task
     * @returns {boolean}
     */
    FIFOQueue.prototype.contains = function (task) {
      return this.tasks.includes(task);
    };

    /**
     * @returns {void}
     */
    FIFOQueue.prototype.clear = function () {
      this.tasks.length = 0;
    };

    /**
     * LIFO Queue implementation
     * @template [T=any]
     * @constructor
     * @implements {import('./types').TaskQueue<T>}
     */
    function LIFOQueue() {
      /** @type {import('./types').Task<T>[]} */
      this.tasks = [];
    }

    /**
     * @param {import('./types').Task<T>} task
     * @returns {void}
     */
    LIFOQueue.prototype.push = function (task) {
      this.tasks.push(task);
    };

    /**
     * @returns {import('./types').Task<T> | undefined}
     */
    LIFOQueue.prototype.pop = function () {
      return this.tasks.pop();
    };

    /**
     * @returns {number}
     */
    LIFOQueue.prototype.size = function () {
      return this.tasks.length;
    };

    /**
     * @param {import('./types').Task<T>} task
     * @returns {boolean}
     */
    LIFOQueue.prototype.contains = function (task) {
      return this.tasks.includes(task);
    };

    /**
     * @returns {void}
     */
    LIFOQueue.prototype.clear = function () {
      this.tasks.length = 0;
    };
    queues = {
      FIFOQueue: FIFOQueue,
      LIFOQueue: LIFOQueue
    };
    return queues;
  }

  var debugPortAllocator;
  var hasRequiredDebugPortAllocator;
  function requireDebugPortAllocator() {
    if (hasRequiredDebugPortAllocator) return debugPortAllocator;
    hasRequiredDebugPortAllocator = 1;
    var MAX_PORTS = 65535;
    debugPortAllocator = DebugPortAllocator;
    function DebugPortAllocator() {
      this.ports = Object.create(null);
      this.length = 0;
    }
    DebugPortAllocator.prototype.nextAvailableStartingAt = function (starting) {
      while (this.ports[starting] === true) {
        starting++;
      }
      if (starting >= MAX_PORTS) {
        throw new Error('WorkerPool debug port limit reached: ' + starting + '>= ' + MAX_PORTS);
      }
      this.ports[starting] = true;
      this.length++;
      return starting;
    };
    DebugPortAllocator.prototype.releasePort = function (port) {
      delete this.ports[port];
      this.length--;
    };
    return debugPortAllocator;
  }

  var capabilities$1 = {};

  /**
   * Capabilities Detection API
   *
   * Provides runtime capability detection for workerpool.
   * Helps applications choose optimal data transfer strategies.
   */
  var hasRequiredCapabilities;
  function requireCapabilities() {
    if (hasRequiredCapabilities) return capabilities$1;
    hasRequiredCapabilities = 1;
    var environment = environmentExports;

    // ============================================================================
    // Feature Detection Functions
    // ============================================================================

    /**
     * Check if WebAssembly is available
     * @returns {boolean}
     */
    function hasWebAssembly() {
      return typeof WebAssembly !== 'undefined' && typeof WebAssembly.instantiate === 'function';
    }

    /**
     * Check if SharedArrayBuffer is available and usable
     * @returns {boolean}
     */
    function hasSharedArrayBuffer() {
      try {
        if (typeof SharedArrayBuffer === 'undefined') {
          return false;
        }
        var buffer = new SharedArrayBuffer(1);
        return buffer.byteLength === 1;
      } catch (e) {
        return false;
      }
    }

    /**
     * Check if Atomics API is available
     * @returns {boolean}
     */
    function hasAtomics() {
      return typeof Atomics !== 'undefined' && typeof Atomics.load === 'function' && typeof Atomics.store === 'function' && typeof Atomics.compareExchange === 'function';
    }

    /**
     * Check if Transferable objects are supported
     * @returns {boolean}
     */
    function hasTransferable() {
      try {
        if (environment.platform === 'node') {
          return environment.hasWorkerThreads;
        }
        return typeof ArrayBuffer !== 'undefined' && typeof MessageChannel !== 'undefined';
      } catch (e) {
        return false;
      }
    }

    /**
     * Check if ES module workers are supported
     * @returns {boolean}
     */
    function hasWorkerModules() {
      if (environment.platform === 'node') {
        return environment.hasWorkerThreads;
      }
      try {
        var blob = new Blob([''], {
          type: 'application/javascript'
        });
        var url = URL.createObjectURL(blob);
        var worker = new Worker(url, {
          type: 'module'
        });
        worker.terminate();
        URL.revokeObjectURL(url);
        return true;
      } catch (e) {
        return false;
      }
    }

    /**
     * Detect cross-origin isolation status
     * @returns {boolean}
     */
    function isCrossOriginIsolated() {
      if (environment.platform === 'node') {
        return true;
      }
      if (typeof self !== 'undefined' && 'crossOriginIsolated' in self) {
        return self.crossOriginIsolated === true;
      }
      return hasSharedArrayBuffer();
    }

    /**
     * Estimate available memory limit
     * @returns {number}
     */
    function getEstimatedMemoryLimit() {
      if (environment.platform === 'node') {
        try {
          var v8 = require('v8');
          var heapStats = v8.getHeapStatistics();
          return heapStats.heap_size_limit || heapStats.total_available_size || 2 * 1024 * 1024 * 1024;
        } catch (e) {
          return 2 * 1024 * 1024 * 1024;
        }
      }
      if (typeof performance !== 'undefined' && performance.memory) {
        return performance.memory.jsHeapSizeLimit;
      }
      return 2 * 1024 * 1024 * 1024;
    }

    /**
     * Determine the recommended data transfer method
     * @returns {'shared'|'transferable'|'binary'|'json'}
     */
    function getRecommendedTransfer() {
      if (hasSharedArrayBuffer() && hasAtomics()) {
        return 'shared';
      }
      if (hasTransferable()) {
        return 'transferable';
      }
      return 'binary';
    }

    /**
     * Check if WASM with threading is available
     * @returns {boolean}
     */
    function hasWASMThreads() {
      if (!hasWebAssembly()) {
        return false;
      }
      try {
        var memory = new WebAssembly.Memory({
          initial: 1,
          maximum: 1,
          shared: true
        });
        return memory.buffer instanceof SharedArrayBuffer;
      } catch (e) {
        return false;
      }
    }

    /**
     * Check if running in secure context
     * @returns {boolean}
     */
    function isSecureContext() {
      if (typeof self !== 'undefined' && 'isSecureContext' in self) {
        return self.isSecureContext;
      }
      if (typeof process !== 'undefined' && process.versions && process.versions.node) {
        return true;
      }
      return false;
    }

    // ============================================================================
    // Main API
    // ============================================================================

    /**
     * Get complete capability information for the current environment
     * @returns {object}
     */
    function getCapabilities() {
      return {
        sharedArrayBuffer: hasSharedArrayBuffer(),
        transferable: hasTransferable(),
        workerModules: hasWorkerModules(),
        atomics: hasAtomics(),
        crossOriginIsolated: isCrossOriginIsolated(),
        maxWorkers: environment.cpus,
        estimatedMemoryLimit: getEstimatedMemoryLimit(),
        webAssembly: hasWebAssembly(),
        wasmThreads: hasWASMThreads(),
        platform: environment.platform,
        workerThreads: environment.hasWorkerThreads,
        secureContext: isSecureContext(),
        recommendedTransfer: getRecommendedTransfer()
      };
    }

    // Cached capabilities
    var _capabilitiesCache = null;

    /**
     * Get cached capabilities
     * @returns {object}
     */
    function getCachedCapabilities() {
      if (_capabilitiesCache === null) {
        _capabilitiesCache = getCapabilities();
      }
      return _capabilitiesCache;
    }

    /**
     * Check if optimal numerical computing features are available
     * @returns {boolean}
     */
    function canUseOptimalTransfer() {
      return hasSharedArrayBuffer() && hasAtomics();
    }

    /**
     * Check if any form of zero-copy transfer is available
     * @returns {boolean}
     */
    function canUseZeroCopy() {
      return hasSharedArrayBuffer() || hasTransferable();
    }

    /**
     * Get a human-readable capability report
     * @returns {string}
     */
    function getCapabilityReport() {
      var caps = getCapabilities();
      var lines = ['=== Workerpool Capabilities Report ===', 'Platform: ' + caps.platform, 'Max Workers: ' + caps.maxWorkers, 'Estimated Memory: ' + Math.round(caps.estimatedMemoryLimit / (1024 * 1024)) + 'MB', '', '--- Data Transfer ---', 'SharedArrayBuffer: ' + (caps.sharedArrayBuffer ? 'YES' : 'NO'), 'Transferable: ' + (caps.transferable ? 'YES' : 'NO'), 'Atomics: ' + (caps.atomics ? 'YES' : 'NO'), 'Recommended Transfer: ' + caps.recommendedTransfer, '', '--- Advanced Features ---', 'WebAssembly: ' + (caps.webAssembly ? 'YES' : 'NO'), 'WASM Threads: ' + (caps.wasmThreads ? 'YES' : 'NO'), 'Worker Modules: ' + (caps.workerModules ? 'YES' : 'NO'), 'Worker Threads (Node): ' + (caps.workerThreads ? 'YES' : 'NO'), '', '--- Security ---', 'Secure Context: ' + (caps.secureContext ? 'YES' : 'NO'), 'Cross-Origin Isolated: ' + (caps.crossOriginIsolated ? 'YES' : 'NO'), '======================================'];
      return lines.join('\n');
    }

    // Pre-computed capabilities
    var capabilities = getCapabilities();

    // ============================================================================
    // Exports
    // ============================================================================

    capabilities$1.capabilities = capabilities;
    capabilities$1.getCapabilities = getCapabilities;
    capabilities$1.getCachedCapabilities = getCachedCapabilities;
    capabilities$1.canUseOptimalTransfer = canUseOptimalTransfer;
    capabilities$1.canUseZeroCopy = canUseZeroCopy;
    capabilities$1.getCapabilityReport = getCapabilityReport;
    capabilities$1.hasSharedArrayBuffer = hasSharedArrayBuffer;
    capabilities$1.hasTransferable = hasTransferable;
    capabilities$1.hasAtomics = hasAtomics;
    capabilities$1.hasWebAssembly = hasWebAssembly;
    capabilities$1.hasWASMThreads = hasWASMThreads;
    return capabilities$1;
  }

  var Pool_1$1;
  var hasRequiredPool;
  function requirePool() {
    if (hasRequiredPool) return Pool_1$1;
    hasRequiredPool = 1;
    var _require$$ = require_Promise(),
      Promise = _require$$.Promise;
    var WorkerHandler = WorkerHandlerExports;
    var environment = environmentExports;
    var _require$$2 = requireQueues(),
      FIFOQueue = _require$$2.FIFOQueue,
      LIFOQueue = _require$$2.LIFOQueue;
    var DebugPortAllocator = requireDebugPortAllocator();
    var DEBUG_PORT_ALLOCATOR = new DebugPortAllocator();

    /**
     * A pool to manage workers, which can be created using the function workerpool.pool.
     *
     * Enhanced features:
     * - pool.ready promise for eager initialization
     * - pool.warmup() method for pre-spawning workers
     * - Event emitter for monitoring (taskStart, taskComplete, taskError, etc.)
     * - Automatic task retry with exponential backoff
     * - Circuit breaker pattern for error recovery
     * - Memory-aware scheduling
     * - Health checks
     *
     * @param {String} [script]   Optional worker script
     * @param {import('./types.js').WorkerPoolOptions} [options]  See docs
     * @constructor
     */
    function Pool(script, options) {
      var _options$circuitBreak, _options$circuitBreak2, _options$circuitBreak3, _options$circuitBreak4, _options$circuitBreak5, _options$circuitBreak6, _options$circuitBreak7, _options$circuitBreak8, _options$retry$maxRet, _options$retry, _options$retry$retryD, _options$retry2, _options$retry$retryO, _options$retry3, _options$retry$backof, _options$retry4, _options$memory$maxQu, _options$memory, _options$memory$onMem, _options$memory2, _options$healthCheck$, _options$healthCheck, _options$healthCheck$2, _options$healthCheck2, _options$healthCheck$3, _options$healthCheck3, _options$healthCheck$4, _options$healthCheck4, _options$dataTransfer;
      if (typeof script === "string") {
        /** @readonly */
        this.script = script || null;
      } else {
        this.script = null;
        options = script;
      }

      /** @private */
      this.workers = []; // queue with all workers

      /** @private */
      this.taskQueue = this._createQueue(options && options.queueStrategy || "fifo"); // queue with tasks awaiting execution

      options = options || {};

      /** @readonly */
      this.forkArgs = Object.freeze(options.forkArgs || []);
      /** @readonly */
      this.forkOpts = Object.freeze(options.forkOpts || {});
      /** @readonly */
      this.workerOpts = Object.freeze(options.workerOpts || {});
      /** @readonly */
      this.workerThreadOpts = Object.freeze(options.workerThreadOpts || {});
      /** @private */
      this.debugPortStart = options.debugPortStart || 43210;
      /** @readonly @deprecated */
      this.nodeWorker = options.nodeWorker;
      /** @readonly
       * @type {'auto' | 'web' | 'process' | 'thread'}
       */
      this.workerType = options.workerType || options.nodeWorker || "auto";
      /** @readonly */
      this.maxQueueSize = options.maxQueueSize || Infinity;
      /** @readonly */
      this.workerTerminateTimeout = options.workerTerminateTimeout || 1000;

      /** @readonly */
      this.onCreateWorker = options.onCreateWorker || function () {
        return null;
      };
      /** @readonly */
      this.onTerminateWorker = options.onTerminateWorker || function () {
        return null;
      };

      /** @readonly */
      this.emitStdStreams = options.emitStdStreams || false;

      // configuration
      if (options && "maxWorkers" in options) {
        validateMaxWorkers(options.maxWorkers);
        /** @readonly */
        this.maxWorkers = options.maxWorkers;
      } else {
        this.maxWorkers = Math.max((environment.cpus || 4) - 1, 1);
      }
      if (options && "minWorkers" in options) {
        if (options.minWorkers === "max") {
          /** @readonly */
          this.minWorkers = this.maxWorkers;
        } else {
          validateMinWorkers(options.minWorkers);
          this.minWorkers = options.minWorkers;
          this.maxWorkers = Math.max(this.minWorkers, this.maxWorkers); // in case minWorkers is higher than maxWorkers
        }
        this._ensureMinWorkers();
      }

      /** @private */
      this._boundNext = this._next.bind(this);
      if (this.workerType === "thread") {
        WorkerHandler.ensureWorkerThreads();
      }

      // ============================================================================
      // Enhanced Features Initialization
      // ============================================================================

      /** @private */
      this._options = options;

      /** @private - Event emitter storage */
      this._eventListeners = new Map();

      /** @private - Ready state */
      this._isReady = false;
      var self = this;
      /** @private */
      this._readyPromise = new Promise(function (resolve) {
        self._readyResolver = resolve;
      });

      /** @private - Circuit breaker state */
      this._circuitState = 'closed';
      this._circuitErrorCount = 0;
      this._circuitResetTimer = null;
      this._circuitHalfOpenSuccess = 0;
      this._circuitOptions = {
        enabled: (_options$circuitBreak = (_options$circuitBreak2 = options.circuitBreaker) === null || _options$circuitBreak2 === void 0 ? void 0 : _options$circuitBreak2.enabled) !== null && _options$circuitBreak !== void 0 ? _options$circuitBreak : false,
        errorThreshold: (_options$circuitBreak3 = (_options$circuitBreak4 = options.circuitBreaker) === null || _options$circuitBreak4 === void 0 ? void 0 : _options$circuitBreak4.errorThreshold) !== null && _options$circuitBreak3 !== void 0 ? _options$circuitBreak3 : 5,
        resetTimeout: (_options$circuitBreak5 = (_options$circuitBreak6 = options.circuitBreaker) === null || _options$circuitBreak6 === void 0 ? void 0 : _options$circuitBreak6.resetTimeout) !== null && _options$circuitBreak5 !== void 0 ? _options$circuitBreak5 : 30000,
        halfOpenRequests: (_options$circuitBreak7 = (_options$circuitBreak8 = options.circuitBreaker) === null || _options$circuitBreak8 === void 0 ? void 0 : _options$circuitBreak8.halfOpenRequests) !== null && _options$circuitBreak7 !== void 0 ? _options$circuitBreak7 : 2
      };

      /** @private - Retry configuration */
      this._retryOptions = {
        maxRetries: (_options$retry$maxRet = (_options$retry = options.retry) === null || _options$retry === void 0 ? void 0 : _options$retry.maxRetries) !== null && _options$retry$maxRet !== void 0 ? _options$retry$maxRet : 0,
        retryDelay: (_options$retry$retryD = (_options$retry2 = options.retry) === null || _options$retry2 === void 0 ? void 0 : _options$retry2.retryDelay) !== null && _options$retry$retryD !== void 0 ? _options$retry$retryD : 100,
        retryOn: (_options$retry$retryO = (_options$retry3 = options.retry) === null || _options$retry3 === void 0 ? void 0 : _options$retry3.retryOn) !== null && _options$retry$retryO !== void 0 ? _options$retry$retryO : ['WorkerTerminatedError', 'TimeoutError'],
        backoffMultiplier: (_options$retry$backof = (_options$retry4 = options.retry) === null || _options$retry4 === void 0 ? void 0 : _options$retry4.backoffMultiplier) !== null && _options$retry$backof !== void 0 ? _options$retry$backof : 2
      };

      /** @private - Memory management */
      this._memoryOptions = {
        maxQueueMemory: (_options$memory$maxQu = (_options$memory = options.memory) === null || _options$memory === void 0 ? void 0 : _options$memory.maxQueueMemory) !== null && _options$memory$maxQu !== void 0 ? _options$memory$maxQu : Infinity,
        onMemoryPressure: (_options$memory$onMem = (_options$memory2 = options.memory) === null || _options$memory2 === void 0 ? void 0 : _options$memory2.onMemoryPressure) !== null && _options$memory$onMem !== void 0 ? _options$memory$onMem : 'reject'
      };
      this._estimatedQueueMemory = 0;

      /** @private - Health checks */
      this._healthCheckTimer = null;
      this._healthCheckOptions = {
        enabled: (_options$healthCheck$ = (_options$healthCheck = options.healthCheck) === null || _options$healthCheck === void 0 ? void 0 : _options$healthCheck.enabled) !== null && _options$healthCheck$ !== void 0 ? _options$healthCheck$ : false,
        interval: (_options$healthCheck$2 = (_options$healthCheck2 = options.healthCheck) === null || _options$healthCheck2 === void 0 ? void 0 : _options$healthCheck2.interval) !== null && _options$healthCheck$2 !== void 0 ? _options$healthCheck$2 : 5000,
        timeout: (_options$healthCheck$3 = (_options$healthCheck3 = options.healthCheck) === null || _options$healthCheck3 === void 0 ? void 0 : _options$healthCheck3.timeout) !== null && _options$healthCheck$3 !== void 0 ? _options$healthCheck$3 : 1000,
        action: (_options$healthCheck$4 = (_options$healthCheck4 = options.healthCheck) === null || _options$healthCheck4 === void 0 ? void 0 : _options$healthCheck4.action) !== null && _options$healthCheck$4 !== void 0 ? _options$healthCheck$4 : 'restart'
      };

      /** @private - Data transfer strategy */
      this._dataTransfer = (_options$dataTransfer = options.dataTransfer) !== null && _options$dataTransfer !== void 0 ? _options$dataTransfer : 'auto';

      /** @private - Task tracking */
      this._taskIdCounter = 0;

      // Start health checks if enabled
      if (this._healthCheckOptions.enabled) {
        this._startHealthChecks();
      }

      // Handle initialization based on eagerInit option
      if (options.eagerInit) {
        this._eagerInitialize();
      } else {
        // Mark ready immediately if not eagerly initializing
        this._markReady();
      }
    }

    // ============================================================================
    // Enhanced Properties
    // ============================================================================

    /**
     * Promise that resolves when the pool is ready
     * @type {Promise<void>}
     */
    Object.defineProperty(Pool.prototype, 'ready', {
      get: function get() {
        return this._readyPromise;
      }
    });

    /**
     * Check if pool is ready
     * @type {boolean}
     */
    Object.defineProperty(Pool.prototype, 'isReady', {
      get: function get() {
        return this._isReady;
      }
    });

    /**
     * Get current runtime capabilities
     * @type {object}
     */
    Object.defineProperty(Pool.prototype, 'capabilities', {
      get: function get() {
        var capabilities = requireCapabilities();
        return capabilities.getCapabilities();
      }
    });

    // ============================================================================
    // Original Pool Methods
    // ============================================================================

    /**
     * Execute a function on a worker.
     *
     * Example usage:
     *
     *   var pool = new Pool()
     *
     *   // call a function available on the worker
     *   pool.exec('fibonacci', [6])
     *
     *   // offload a function
     *   function add(a, b) {
     *     return a + b
     *   };
     *   pool.exec(add, [2, 4])
     *       .then(function (result) {
     *         console.log(result); // outputs 6
     *       })
     *       .catch(function(error) {
     *         console.log(error);
     *       });
     * @template { (...args: any[]) => any } T
     * @param {String | T} method  Function name or function.
     *                                    If `method` is a string, the corresponding
     *                                    method on the worker will be executed
     *                                    If `method` is a Function, the function
     *                                    will be stringified and executed via the
     *                                    workers built-in function `run(fn, args)`.
     * @param {Parameters<T> | null} [params]  Function arguments applied when calling the function
     * @param {import('./types.js').ExecOptions} [options]  Options
     * @return {Promise<ReturnType<T>>}
     */
    Pool.prototype.exec = function (method, params, options) {
      var self = this;

      // validate type of arguments
      if (params && !Array.isArray(params)) {
        throw new TypeError('Array expected as argument "params"');
      }

      // Check circuit breaker
      if (this._circuitOptions.enabled && this._circuitState === 'open') {
        var circuitError = new Error('Circuit breaker is open');
        circuitError.name = 'CircuitBreakerError';
        return Promise.reject(circuitError);
      }

      // Check memory pressure
      if (options && options.estimatedSize) {
        var newEstimate = this._estimatedQueueMemory + options.estimatedSize;
        if (newEstimate > this._memoryOptions.maxQueueMemory) {
          this._emit('memoryPressure', {
            usedBytes: this._estimatedQueueMemory,
            maxBytes: this._memoryOptions.maxQueueMemory,
            action: this._memoryOptions.onMemoryPressure,
            timestamp: Date.now()
          });
          if (this._memoryOptions.onMemoryPressure === 'reject') {
            var memError = new Error('Queue memory limit exceeded');
            memError.name = 'MemoryPressureError';
            return Promise.reject(memError);
          }
        }
        this._estimatedQueueMemory = newEstimate;
      }
      if (typeof method === "string") {
        // AbortSignal integration. If the caller supplied an `options.signal`,
        // a pre-aborted signal short-circuits to a rejected Promise; an active
        // signal subscribes a one-shot listener that calls `.cancel()` on the
        // returned promise. The listener is detached on settle so the same
        // signal can be reused for many submissions without piling up
        // listeners. This is the standard Node ecosystem cancellation pattern
        // (fetch, child_process, fs all accept AbortSignal).
        var signal = options && options.signal;
        if (signal && signal.aborted) {
          var preAbortErr = new Error('promise cancelled');
          preAbortErr.name = 'CancellationError';
          return Promise.reject(preAbortErr);
        }
        var resolver = Promise.defer();
        if (this.taskQueue.size() >= this.maxQueueSize) {
          throw new Error("Max queue size of " + this.maxQueueSize + " reached");
        }
        var abortHandler = null;
        if (signal) {
          abortHandler = function abortHandler() {
            resolver.promise.cancel();
          };
          signal.addEventListener('abort', abortHandler);
        }

        // Generate task ID and track start time
        var taskId = ++this._taskIdCounter;
        var startTime = Date.now();

        // Emit task start event
        this._emit('taskStart', {
          taskId: taskId,
          method: method,
          workerIndex: -1,
          timestamp: startTime
        });

        // add a new task to the queue
        var task = {
          method: method,
          params: params,
          resolver: resolver,
          timeout: null,
          options: options,
          taskId: taskId,
          startTime: startTime
        };
        this.taskQueue.push(task);

        // replace the timeout method of the Promise with our own,
        // which starts the timer as soon as the task is actually started
        var originalTimeout = resolver.promise.timeout;
        var taskQueue = this.taskQueue;
        resolver.promise.timeout = function timeout(delay) {
          if (taskQueue.contains(task)) {
            // task is still queued -> start the timer later on
            task.timeout = delay;
            return resolver.promise;
          } else {
            // task is already being executed -> start timer immediately
            return originalTimeout.call(resolver.promise, delay);
          }
        };

        // Add completion tracking for enhanced features
        var originalPromise = resolver.promise;
        var cleanupSignalListener = function cleanupSignalListener() {
          if (signal && abortHandler) {
            signal.removeEventListener('abort', abortHandler);
            abortHandler = null;
          }
        };
        originalPromise.then(function (result) {
          cleanupSignalListener();
          var duration = Date.now() - startTime;
          self._onTaskComplete(taskId, duration, result, options && options.estimatedSize);
          if (self._circuitOptions.enabled) {
            self._circuitOnSuccess();
          }
        }, function (error) {
          cleanupSignalListener();
          var duration = Date.now() - startTime;
          self._onTaskError(taskId, error, duration, options && options.estimatedSize);
          if (self._circuitOptions.enabled) {
            self._circuitOnError();
          }
        });

        // trigger task execution
        this._next();
        return resolver.promise;
      } else if (typeof method === "function") {
        // send stringified function and function arguments to worker
        return this.exec("run", [String(method), params], options);
      } else {
        throw new TypeError('Function or string expected as argument "method"');
      }
    };

    /**
     * Create a proxy for current worker. Returns an object containing all
     * methods available on the worker. All methods return promises resolving the methods result.
     * @template { { [k: string]: (...args: any[]) => any } } T
     * @return {Promise<import('./types.js').Proxy<T>, Error>} Returns a promise which resolves with a proxy object
     */
    Pool.prototype.proxy = function () {
      if (arguments.length > 0) {
        throw new Error("No arguments expected");
      }
      var pool = this;
      return this.exec("methods").then(function (methods) {
        var proxy = {};
        methods.forEach(function (method) {
          proxy[method] = function () {
            return pool.exec(method, Array.prototype.slice.call(arguments));
          };
        });
        return proxy;
      });
    };

    /**
     * Creates new array with the results of calling a provided callback function
     * on every element in this array.
     * @param {Array} array
     * @param {function} callback  Function taking two arguments:
     *                             `callback(currentValue, index)`
     * @return {Promise.<Array>} Returns a promise which resolves  with an Array
     *                           containing the results of the callback function
     *                           executed for each of the array elements.
     */
    /* TODO: implement map
    Pool.prototype.map = function (array, callback) {
    };
    */

    /**
     * Grab the first task from the queue, find a free worker, and assign the
     * worker to the task.
     * @private
     */
    Pool.prototype._next = function () {
      if (this.taskQueue.size() > 0) {
        // there are tasks in the queue

        // find an available worker
        var worker = this._getWorker();
        if (worker) {
          // get the first task from the queue
          var me = this;
          var task = this.taskQueue.pop();

          // check if the task is still pending (and not cancelled -> promise rejected)
          if (task.resolver.promise.pending) {
            // send the request to the worker
            var promise = worker.exec(task.method, task.params, task.resolver, task.options).then(me._boundNext).catch(function () {
              // if the worker crashed and terminated, remove it from the pool
              if (worker.terminated) {
                return me._removeWorker(worker);
              }
            }).then(function () {
              me._next(); // trigger next task in the queue
            });

            // start queued timer now
            if (typeof task.timeout === "number") {
              promise.timeout(task.timeout);
            }
          } else {
            // The task taken was already complete (either rejected or resolved), so just trigger next task in the queue
            me._next();
          }
        }
      }
    };

    /**
     * Get an available worker. If no worker is available and the maximum number
     * of workers isn't yet reached, a new worker will be created and returned.
     * If no worker is available and the maximum number of workers is reached,
     * null will be returned.
     *
     * @return {WorkerHandler | null} worker
     * @private
     */
    Pool.prototype._getWorker = function () {
      // find a non-busy worker
      var workers = this.workers;
      for (var i = 0; i < workers.length; i++) {
        var worker = workers[i];
        if (worker.busy() === false) {
          return worker;
        }
      }
      if (workers.length < this.maxWorkers) {
        // create a new worker
        worker = this._createWorkerHandler();
        workers.push(worker);
        return worker;
      }
      return null;
    };

    /**
     * Remove a worker from the pool.
     * Attempts to terminate worker if not already terminated, and ensures the minimum
     * pool size is met.
     * @param {WorkerHandler} worker
     * @return {Promise<WorkerHandler>}
     * @private
     */
    Pool.prototype._removeWorker = function (worker) {
      var me = this;
      DEBUG_PORT_ALLOCATOR.releasePort(worker.debugPort);
      // _removeWorker will call this, but we need it to be removed synchronously
      this._removeWorkerFromList(worker);
      // If minWorkers set, spin up new workers to replace the crashed ones
      this._ensureMinWorkers();
      // terminate the worker (if not already terminated)
      return new Promise(function (resolve, reject) {
        worker.terminate(false, function (err) {
          me.onTerminateWorker({
            forkArgs: worker.forkArgs,
            forkOpts: worker.forkOpts,
            workerThreadOpts: worker.workerThreadOpts,
            script: worker.script
          });
          if (err) {
            reject(err);
          } else {
            resolve(worker);
          }
        });
      });
    };

    /**
     * Remove a worker from the pool list.
     * @param {WorkerHandler} worker
     * @private
     */
    Pool.prototype._removeWorkerFromList = function (worker) {
      // remove from the list with workers
      var index = this.workers.indexOf(worker);
      if (index !== -1) {
        this.workers.splice(index, 1);
      }
    };

    /**
     * Close all active workers. Tasks currently being executed will be finished first.
     * @param {boolean} [force=false]   If false (default), the workers are terminated
     *                                  after finishing all tasks currently in
     *                                  progress. If true, the workers will be
     *                                  terminated immediately.
     * @param {number} [timeout]        If provided and non-zero, worker termination promise will be rejected
     *                                  after timeout if worker process has not been terminated.
     * @return {Promise.<void, Error>}
     */
    Pool.prototype.terminate = function (force, timeout) {
      var me = this;

      // Stop health checks
      if (this._healthCheckTimer) {
        clearInterval(this._healthCheckTimer);
        this._healthCheckTimer = null;
      }

      // Stop circuit breaker timer
      if (this._circuitResetTimer) {
        clearTimeout(this._circuitResetTimer);
        this._circuitResetTimer = null;
      }

      // cancel any pending tasks
      var taskQueue = this.taskQueue;
      while (taskQueue.size() > 0) {
        var task = taskQueue.pop();
        if (task) {
          task.resolver.reject(new Error("Pool terminated"));
        } else {
          break;
        }
      }
      taskQueue.clear();
      var f = function f(worker) {
        DEBUG_PORT_ALLOCATOR.releasePort(worker.debugPort);
        this._removeWorkerFromList(worker);
      };
      var removeWorker = f.bind(this);
      var promises = [];
      var workers = this.workers.slice();
      workers.forEach(function (worker) {
        var termPromise = worker.terminateAndNotify(force, timeout).then(removeWorker).always(function () {
          me.onTerminateWorker({
            forkArgs: worker.forkArgs,
            forkOpts: worker.forkOpts,
            workerThreadOpts: worker.workerThreadOpts,
            script: worker.script
          });
        });
        promises.push(termPromise);
      });
      return Promise.all(promises);
    };

    /**
     * Retrieve statistics on tasks and workers.
     *
     * Previously `@return {object}`, which erased the entire shape — `pool.stats().activeTasks`
     * did not typecheck (TS2339). The shape below mirrors the object literal returned.
     *
     * @return {{
     *   totalWorkers: number,
     *   busyWorkers: number,
     *   idleWorkers: number,
     *   pendingTasks: number,
     *   activeTasks: number,
     *   circuitState: string,
     *   estimatedQueueMemory: number
     * }} Statistics on tasks and workers, including enhanced metrics.
     */
    Pool.prototype.stats = function () {
      var totalWorkers = this.workers.length;
      var busyWorkers = this.workers.filter(function (worker) {
        return worker.busy();
      }).length;
      return {
        totalWorkers: totalWorkers,
        busyWorkers: busyWorkers,
        idleWorkers: totalWorkers - busyWorkers,
        pendingTasks: this.taskQueue.size(),
        activeTasks: busyWorkers,
        // Enhanced statistics
        circuitState: this._circuitState,
        estimatedQueueMemory: this._estimatedQueueMemory
      };
    };

    /**
     * Ensures that a minimum of minWorkers is up and running
     * @private
     */
    Pool.prototype._ensureMinWorkers = function () {
      if (this.minWorkers) {
        for (var i = this.workers.length; i < this.minWorkers; i++) {
          this.workers.push(this._createWorkerHandler());
        }
      }
    };

    /**
     * Helper function to create a new WorkerHandler and pass all options.
     * @return {WorkerHandler}
     * @private
     */
    Pool.prototype._createWorkerHandler = function () {
      var overriddenParams = this.onCreateWorker({
        forkArgs: this.forkArgs,
        forkOpts: this.forkOpts,
        workerOpts: this.workerOpts,
        workerThreadOpts: this.workerThreadOpts,
        script: this.script
      }) || {};
      return new WorkerHandler(overriddenParams.script || this.script, {
        forkArgs: overriddenParams.forkArgs || this.forkArgs,
        forkOpts: overriddenParams.forkOpts || this.forkOpts,
        workerOpts: overriddenParams.workerOpts || this.workerOpts,
        workerThreadOpts: overriddenParams.workerThreadOpts || this.workerThreadOpts,
        debugPort: DEBUG_PORT_ALLOCATOR.nextAvailableStartingAt(this.debugPortStart),
        workerType: this.workerType,
        workerTerminateTimeout: this.workerTerminateTimeout,
        emitStdStreams: this.emitStdStreams
      });
    };

    /**
     * Create queue instance based on strategy
     * @param {'fifo' | 'lifo' | import('./types').TaskQueue} strategy
     * @returns {import('./types').TaskQueue} Queue instance
     * @private
     */
    Pool.prototype._createQueue = function (strategy) {
      if (typeof strategy === "string") {
        switch (strategy) {
          case "fifo":
            return new FIFOQueue();
          case "lifo":
            return new LIFOQueue();
          default:
            throw new Error("Unknown queue strategy: " + strategy);
        }
      }
      if (!strategy) {
        throw new Error("Queue strategy cannot be null or undefined");
      }

      // validate if custom queue implements required methods
      var requiredMethods = ["push", "pop", "size", "contains", "clear"];
      for (var i = 0; i < requiredMethods.length; i++) {
        var method = requiredMethods[i];
        if (typeof strategy[method] !== "function") {
          throw new Error("Queue strategy must implement method: " + method);
        }
      }
      return strategy;
    };

    // ============================================================================
    // Enhanced Features - Event Emitter
    // ============================================================================

    /**
     * Add event listener
     * @param {string} event - Event name (taskStart, taskComplete, taskError, etc.)
     * @param {Function} listener - Listener function
     * @returns {Pool} this for chaining
     */
    Pool.prototype.on = function (event, listener) {
      var listeners = this._eventListeners.get(event);
      if (!listeners) {
        listeners = new Set();
        this._eventListeners.set(event, listeners);
      }
      listeners.add(listener);
      return this;
    };

    /**
     * Remove event listener
     * @param {string} event - Event name
     * @param {Function} listener - Listener function
     * @returns {Pool} this for chaining
     */
    Pool.prototype.off = function (event, listener) {
      var listeners = this._eventListeners.get(event);
      if (listeners) {
        listeners.delete(listener);
      }
      return this;
    };

    /**
     * Add one-time event listener
     * @param {string} event - Event name
     * @param {Function} listener - Listener function
     * @returns {Pool} this for chaining
     */
    Pool.prototype.once = function (event, listener) {
      var self = this;
      var _onceWrapper = function onceWrapper(evt) {
        self.off(event, _onceWrapper);
        listener(evt);
      };
      return this.on(event, _onceWrapper);
    };

    /**
     * Emit an event
     * @param {string} event - Event name
     * @param {*} payload - Event payload
     * @private
     */
    Pool.prototype._emit = function (event, payload) {
      var listeners = this._eventListeners.get(event);
      if (listeners) {
        listeners.forEach(function (listener) {
          try {
            listener(payload);
          } catch (e) {
            // Ignore listener errors
          }
        });
      }
    };

    // ============================================================================
    // Enhanced Features - Ready State & Warmup
    // ============================================================================

    /**
     * Warm up the pool by ensuring workers are spawned and ready
     * @param {object} [options] - Warmup options
     * @param {number} [options.count] - Number of workers to warm up
     * @returns {Promise<void>}
     */
    Pool.prototype.warmup = function (options) {
      var self = this;
      var targetCount = options && options.count || this.minWorkers || this.maxWorkers;
      var promises = [];
      for (var i = 0; i < targetCount; i++) {
        promises.push(this._warmupWorker());
      }
      return Promise.all(promises).then(function () {
        self._markReady();
      });
    };

    /**
     * Mark pool as ready
     * @private
     */
    Pool.prototype._markReady = function () {
      if (!this._isReady) {
        this._isReady = true;
        this._readyResolver();
      }
    };

    /**
     * Eager initialize workers
     * @private
     */
    Pool.prototype._eagerInitialize = function () {
      var self = this;
      var targetCount = this.minWorkers || Math.min(2, this.maxWorkers);
      var promises = [];
      for (var i = 0; i < targetCount; i++) {
        promises.push(this._warmupWorker());
      }
      Promise.all(promises).then(function () {
        self._markReady();
      });
    };

    /**
     * Warm up a single worker
     * @private
     */
    Pool.prototype._warmupWorker = function () {
      return this.exec('methods').catch(function () {
        // Ignore errors during warmup
      });
    };

    // ============================================================================
    // Enhanced Features - Task Tracking
    // ============================================================================

    /**
     * Handle task completion
     * @private
     */
    Pool.prototype._onTaskComplete = function (taskId, duration, result, estimatedSize) {
      if (estimatedSize) {
        this._estimatedQueueMemory = Math.max(0, this._estimatedQueueMemory - estimatedSize);
      }
      this._emit('taskComplete', {
        taskId: taskId,
        duration: duration,
        result: result,
        timestamp: Date.now()
      });
    };

    /**
     * Handle task error
     * @private
     */
    Pool.prototype._onTaskError = function (taskId, error, duration, estimatedSize) {
      if (estimatedSize) {
        this._estimatedQueueMemory = Math.max(0, this._estimatedQueueMemory - estimatedSize);
      }
      this._emit('taskError', {
        taskId: taskId,
        error: error,
        duration: duration,
        timestamp: Date.now()
      });
    };

    // ============================================================================
    // Enhanced Features - Circuit Breaker
    // ============================================================================

    /**
     * Circuit breaker: record success
     * @private
     */
    Pool.prototype._circuitOnSuccess = function () {
      if (this._circuitState === 'half-open') {
        this._circuitHalfOpenSuccess++;
        if (this._circuitHalfOpenSuccess >= this._circuitOptions.halfOpenRequests) {
          this._closeCircuit();
        }
      }
    };

    /**
     * Circuit breaker: record error
     * @private
     */
    Pool.prototype._circuitOnError = function () {
      if (this._circuitState === 'half-open') {
        this._openCircuit();
        return;
      }
      this._circuitErrorCount++;
      if (this._circuitErrorCount >= this._circuitOptions.errorThreshold) {
        this._openCircuit();
      }
    };

    /**
     * Open the circuit breaker
     * @private
     */
    Pool.prototype._openCircuit = function () {
      var self = this;
      if (this._circuitState !== 'open') {
        this._circuitState = 'open';
        this._emit('circuitOpen', {
          errorCount: this._circuitErrorCount,
          threshold: this._circuitOptions.errorThreshold,
          timestamp: Date.now()
        });

        // Schedule reset
        this._circuitResetTimer = setTimeout(function () {
          self._halfOpenCircuit();
        }, this._circuitOptions.resetTimeout);
      }
    };

    /**
     * Move circuit to half-open state
     * @private
     */
    Pool.prototype._halfOpenCircuit = function () {
      this._circuitState = 'half-open';
      this._circuitHalfOpenSuccess = 0;
      this._emit('circuitHalfOpen', {
        timestamp: Date.now()
      });
    };

    /**
     * Close the circuit breaker
     * @private
     */
    Pool.prototype._closeCircuit = function () {
      this._circuitState = 'closed';
      this._circuitErrorCount = 0;
      this._circuitHalfOpenSuccess = 0;
      if (this._circuitResetTimer) {
        clearTimeout(this._circuitResetTimer);
        this._circuitResetTimer = null;
      }
      this._emit('circuitClose', {
        timestamp: Date.now()
      });
    };

    // ============================================================================
    // Enhanced Features - Health Checks
    // ============================================================================

    /**
     * Start health check interval
     * @private
     */
    Pool.prototype._startHealthChecks = function () {
      var self = this;
      this._healthCheckTimer = setInterval(function () {
        self._runHealthCheck();
      }, this._healthCheckOptions.interval);
    };

    /**
     * Run health check
     * @private
     */
    Pool.prototype._runHealthCheck = function () {
      var self = this;
      var promise = this.exec('methods');
      var timeoutPromise = new Promise(function (_, reject) {
        setTimeout(function () {
          reject(new Error('Health check timeout'));
        }, self._healthCheckOptions.timeout);
      });
      Promise.race([promise, timeoutPromise]).catch(function (error) {
        if (self._healthCheckOptions.action === 'warn') {
          console.warn('[workerpool] Health check failed:', error);
        }
      });
    };

    // ============================================================================
    // Validation Functions
    // ============================================================================

    /**
     * Ensure that the maxWorkers option is an integer >= 1
     * @param {*} maxWorkers
     * @returns {boolean} returns true maxWorkers has a valid value
     */
    function validateMaxWorkers(maxWorkers) {
      if (!isNumber(maxWorkers) || !isInteger(maxWorkers) || maxWorkers < 1) {
        throw new TypeError("Option maxWorkers must be an integer number >= 1");
      }
    }

    /**
     * Ensure that the minWorkers option is an integer >= 0
     * @param {*} minWorkers
     * @returns {boolean} returns true when minWorkers has a valid value
     */
    function validateMinWorkers(minWorkers) {
      if (!isNumber(minWorkers) || !isInteger(minWorkers) || minWorkers < 0) {
        throw new TypeError("Option minWorkers must be an integer number >= 0");
      }
    }

    /**
     * Test whether a variable is a number
     * @param {*} value
     * @returns {boolean} returns true when value is a number
     */
    function isNumber(value) {
      return typeof value === "number";
    }

    /**
     * Test whether a number is an integer
     * @param {number} value
     * @returns {boolean} Returns true if value is an integer
     */
    function isInteger(value) {
      return Number.isInteger(value);
    }

    // ============================================================================
    // Shared Pool Singleton
    // ============================================================================

    var _sharedPool = null;

    /**
     * Get or create a shared pool singleton
     * @param {object} [options] - Pool options (only used on first call)
     * @returns {Pool}
     */
    Pool.getSharedPool = function (options) {
      if (!_sharedPool) {
        _sharedPool = new Pool(Object.assign({
          eagerInit: true
        }, options || {}));
      }
      return _sharedPool;
    };

    /**
     * Terminate and clear the shared pool
     * @param {boolean} [force] - Force terminate
     * @returns {Promise<void>}
     */
    Pool.terminateSharedPool = function (force) {
      if (_sharedPool) {
        return _sharedPool.terminate(force).then(function () {
          _sharedPool = null;
        });
      }
      // Use the custom Promise's defer() pattern instead of Promise.resolve()
      var deferred = Promise.defer();
      deferred.resolve();
      return deferred.promise;
    };

    /**
     * Check if a shared pool exists
     * @returns {boolean}
     */
    Pool.hasSharedPool = function () {
      return _sharedPool !== null;
    };
    Pool_1$1 = Pool;
    return Pool_1$1;
  }

  var worker$1 = {};

  /**
   * The helper class for transferring data from the worker to the main thread.
   *
   * @param {Object} message The object to deliver to the main thread.
   * @param {Object[]} transfer An array of transferable Objects to transfer ownership of.
   */
  var transfer;
  var hasRequiredTransfer;
  function requireTransfer() {
    if (hasRequiredTransfer) return transfer;
    hasRequiredTransfer = 1;
    function Transfer(message, transfer) {
      this.message = message;
      this.transfer = transfer;
    }
    transfer = Transfer;
    return transfer;
  }

  var hasRequiredWorker;
  function requireWorker() {
    if (hasRequiredWorker) return worker$1;
    hasRequiredWorker = 1;
    (function (exports) {
      var Transfer = requireTransfer();

      /**
       * worker must handle async cleanup handlers. Use custom Promise implementation. 
      */
      var Promise = require_Promise().Promise;
      /**
       * Special message sent by parent which causes the worker to terminate itself.
       * Not a "message object"; this string is the entire message.
       */
      var TERMINATE_METHOD_ID = '__workerpool-terminate__';

      /**
       * Special message by parent which causes a child process worker to perform cleaup
       * steps before determining if the child process worker should be terminated.
      */
      var CLEANUP_METHOD_ID = '__workerpool-cleanup__';
      // var nodeOSPlatform = require('./environment').nodeOSPlatform;

      var TIMEOUT_DEFAULT = 1000;

      // create a worker API for sending and receiving messages which works both on
      // node.js and in the browser
      var worker = {
        exit: function exit() {}
      };

      // api for in worker communication with parent process
      // works in both node.js and the browser
      var publicWorker = {
        /**
         * Registers listeners which will trigger when a task is timed out or cancled. If all listeners resolve, the worker executing the given task will not be terminated.
         * *Note*: If there is a blocking operation within a listener, the worker will be terminated.
         * @param {() => Promise<void>} listener
        */
        addAbortListener: function addAbortListener(listener) {
          worker.abortListeners.push(listener);
        },
        /**
          * Emit an event from the worker thread to the main thread.
          * @param {any} payload
        */
        emit: worker.emit
      };

      // True when this script runs inside a node:worker_threads Worker.
      //
      // Checked before the browser globals because Bun defines `self`,
      // `postMessage` and `addEventListener` inside worker_threads Workers, but
      // delivers the parent's `worker.postMessage()` only to `parentPort`. Taking
      // the browser branch there means the worker never receives a task.
      // Real Web Workers have no `process`, so they are not affected.
      function isNodeWorkerThread() {
        if (typeof process === 'undefined' || !process.versions || !process.versions.node) {
          return false;
        }
        try {
          var WorkerThreads = require('worker_threads');
          return !!(WorkerThreads && WorkerThreads.parentPort);
        } catch (error) {
          return false;
        }
      }
      if (!isNodeWorkerThread() && typeof self !== 'undefined' && typeof postMessage === 'function' && typeof addEventListener === 'function') {
        // worker in the browser
        worker.on = function (event, callback) {
          addEventListener(event, function (message) {
            callback(message.data);
          });
        };
        worker.send = function (message, transfer) {
          transfer ? postMessage(message, transfer) : postMessage(message);
        };
      } else if (typeof process !== 'undefined') {
        // node.js

        var WorkerThreads;
        try {
          WorkerThreads = require('worker_threads');
        } catch (error) {
          if (_typeof(error) === 'object' && error !== null && error.code === 'MODULE_NOT_FOUND') ; else {
            throw error;
          }
        }
        if (WorkerThreads && /* if there is a parentPort, we are in a WorkerThread */
        WorkerThreads.parentPort !== null) {
          var parentPort = WorkerThreads.parentPort;
          worker.send = parentPort.postMessage.bind(parentPort);
          worker.on = parentPort.on.bind(parentPort);
          worker.exit = process.exit.bind(process);
        } else {
          worker.on = process.on.bind(process);
          // ignore transfer argument since it is not supported by process
          worker.send = function (message) {
            process.send(message);
          };
          // register disconnect handler only for subprocess worker to exit when parent is killed unexpectedly
          worker.on('disconnect', function () {
            process.exit(1);
          });
          worker.exit = process.exit.bind(process);
        }
      } else {
        throw new Error('Script must be executed as a worker');
      }
      function convertError(error) {
        if (error && error.toJSON) {
          return JSON.parse(JSON.stringify(error));
        }

        // turn a class like Error (having non-enumerable properties) into a plain object
        return JSON.parse(JSON.stringify(error, Object.getOwnPropertyNames(error)));
      }

      /**
       * Test whether a value is a Promise via duck typing.
       * @param {*} value
       * @returns {boolean} Returns true when given value is an object
       *                    having functions `then` and `catch`.
       */
      function isPromise(value) {
        return value && typeof value.then === 'function' && typeof value.catch === 'function';
      }

      // functions available externally
      worker.methods = {};

      /**
       * Execute a function with provided arguments
       * @param {String} fn     Stringified function
       * @param {Array} [args]  Function arguments
       * @returns {*}
       */
      worker.methods.run = function run(fn, args) {
        var f = new Function('return (' + fn + ').apply(this, arguments);');
        f.worker = publicWorker;
        return f.apply(f, args);
      };

      /**
       * Get a list with methods available on this worker
       * @return {String[]} methods
       */
      worker.methods.methods = function methods() {
        return Object.keys(worker.methods);
      };

      /**
       * Custom handler for when the worker is terminated.
       */
      worker.terminationHandler = undefined;
      worker.abortListenerTimeout = TIMEOUT_DEFAULT;

      /**
       * Abort handlers for resolving errors which may cause a timeout or cancellation
       * to occur from a worker context
       */
      worker.abortListeners = [];

      /**
       * Cleanup and exit the worker.
       * @param {Number} code 
       * @returns {Promise<void>}
       */
      worker.terminateAndExit = function (code) {
        var _exit = function _exit() {
          worker.exit(code);
        };
        if (!worker.terminationHandler) {
          return _exit();
        }
        var result = worker.terminationHandler(code);
        if (isPromise(result)) {
          result.then(_exit, _exit);
          return result;
        } else {
          _exit();
          return new Promise(function (_resolve, reject) {
            reject(new Error("Worker terminating"));
          });
        }
      };

      /**
        * Called within the worker message handler to run abort handlers if registered to perform cleanup operations.
        * @param {Integer} [requestId] id of task which is currently executing in the worker
        * @return {Promise<void>}
      */
      worker.cleanup = function (requestId) {
        if (!worker.abortListeners.length) {
          worker.send({
            id: requestId,
            method: CLEANUP_METHOD_ID,
            error: convertError(new Error('Worker terminating'))
          });

          // If there are no handlers registered, reject the promise with an error as we want the handler to be notified
          // that cleanup should begin and the handler should be GCed.
          return new Promise(function (resolve) {
            resolve();
          });
        }
        var _exit = function _exit() {
          worker.exit();
        };
        var _abort = function _abort() {
          if (!worker.abortListeners.length) {
            worker.abortListeners = [];
          }
        };
        var promises = worker.abortListeners.map(function (listener) {
          return listener();
        });
        var timerId;
        var timeoutPromise = new Promise(function (_resolve, reject) {
          timerId = setTimeout(function () {
            reject(new Error('Timeout occured waiting for abort handler, killing worker'));
          }, worker.abortListenerTimeout);
        });

        // Once a promise settles we need to clear the timeout to prevet fulfulling the promise twice 
        var settlePromise = Promise.all(promises).then(function () {
          clearTimeout(timerId);
          _abort();
        }, function () {
          clearTimeout(timerId);
          _exit();
        });

        // Returns a promise which will result in one of the following cases
        // - Resolve once all handlers resolve
        // - Reject if one or more handlers exceed the 'abortListenerTimeout' interval
        // - Reject if one or more handlers reject
        // Upon one of the above cases a message will be sent to the handler with the result of the handler execution
        // which will either kill the worker if the result contains an error, or keep it in the pool if the result
        // does not contain an error.
        return new Promise(function (resolve, reject) {
          settlePromise.then(resolve, reject);
          timeoutPromise.then(resolve, reject);
        }).then(function () {
          worker.send({
            id: requestId,
            method: CLEANUP_METHOD_ID,
            error: null
          });
        }, function (err) {
          worker.send({
            id: requestId,
            method: CLEANUP_METHOD_ID,
            error: err ? convertError(err) : null
          });
        });
      };
      var currentRequestId = null;
      worker.on('message', function (request) {
        if (request === TERMINATE_METHOD_ID) {
          return worker.terminateAndExit(0);
        }
        if (request.method === CLEANUP_METHOD_ID) {
          return worker.cleanup(request.id);
        }
        try {
          var method = Object.prototype.hasOwnProperty.call(worker.methods, request.method)
            ? worker.methods[request.method]
            : undefined;
          if (method) {
            currentRequestId = request.id;

            // execute the function
            var result = method.apply(method, request.params);
            if (isPromise(result)) {
              // promise returned, resolve this and then return
              result.then(function (result) {
                if (result instanceof Transfer) {
                  worker.send({
                    id: request.id,
                    result: result.message,
                    error: null
                  }, result.transfer);
                } else {
                  worker.send({
                    id: request.id,
                    result: result,
                    error: null
                  });
                }
                currentRequestId = null;
              }).catch(function (err) {
                worker.send({
                  id: request.id,
                  result: null,
                  error: convertError(err)
                });
                currentRequestId = null;
              });
            } else {
              // immediate result
              if (result instanceof Transfer) {
                worker.send({
                  id: request.id,
                  result: result.message,
                  error: null
                }, result.transfer);
              } else {
                worker.send({
                  id: request.id,
                  result: result,
                  error: null
                });
              }
              currentRequestId = null;
            }
          } else {
            throw new Error('Unknown method "' + request.method + '"');
          }
        } catch (err) {
          worker.send({
            id: request.id,
            result: null,
            error: convertError(err)
          });
        }
      });

      /**
       * Register methods to the worker
       * @param {Object} [methods]
       * @param {import('./types.js').WorkerRegisterOptions} [options]
       */
      worker.register = function (methods, options) {
        if (methods) {
          for (var name in methods) {
            if (Object.prototype.hasOwnProperty.call(methods, name)) {
              worker.methods[name] = methods[name];
              worker.methods[name].worker = publicWorker;
            }
          }
        }
        if (options) {
          worker.terminationHandler = options.onTerminate;
          // register listener timeout or default to 1 second
          worker.abortListenerTimeout = options.abortListenerTimeout || TIMEOUT_DEFAULT;
        }
        worker.send('ready');
      };
      worker.emit = function (payload) {
        if (currentRequestId) {
          if (payload instanceof Transfer) {
            worker.send({
              id: currentRequestId,
              isEvent: true,
              payload: payload.message
            }, payload.transfer);
            return;
          }
          worker.send({
            id: currentRequestId,
            isEvent: true,
            payload: payload
          });
        }
      };
      {
        exports.add = worker.register;
        exports.emit = worker.emit;
      }
    })(worker$1);
    return worker$1;
  }

  var workerUrl = {};

  /**
   * Worker URL Utilities
   *
   * Utilities for resolving and managing worker URLs across different environments.
   */
  var hasRequiredWorkerUrl;
  function requireWorkerUrl() {
    if (hasRequiredWorkerUrl) return workerUrl;
    hasRequiredWorkerUrl = 1;
    var environment = environmentExports;

    // ============================================================================
    // Worker URL Resolution
    // ============================================================================

    /**
     * Resolve a worker URL for use in bundlers
     * @param {string|URL} url - The worker URL to resolve
     * @param {object} [options] - Resolution options
     * @param {string} [options.type] - Worker type ('classic' or 'module')
     * @returns {string} Resolved URL
     */
    function resolveWorkerUrl(url, options) {
      var urlString = url instanceof URL ? url.href : String(url);
      if (environment.platform === 'node') {
        // Node.js: resolve to absolute path
        try {
          var path = require('path');
          if (!path.isAbsolute(urlString) && !urlString.startsWith('file://')) {
            return path.resolve(process.cwd(), urlString);
          }
        } catch (e) {
          // Fallback to original URL
        }
      }
      return urlString;
    }

    /**
     * Create a blob URL from worker code
     * @param {string} code - JavaScript code for the worker
     * @param {object} [options] - Creation options
     * @param {string} [options.type] - Worker type ('classic' or 'module')
     * @returns {string} Blob URL
     */
    function createWorkerBlobUrl(code, options) {
      if (environment.platform === 'node') {
        throw new Error('Blob URLs are not supported in Node.js');
      }
      var type = options && options.type === 'module' ? 'application/javascript' : 'text/javascript';
      var blob = new Blob([code], {
        type: type
      });
      return URL.createObjectURL(blob);
    }

    /**
     * Revoke a blob URL
     * @param {string} url - The blob URL to revoke
     */
    function revokeWorkerBlobUrl(url) {
      if (environment.platform !== 'node' && url.startsWith('blob:')) {
        URL.revokeObjectURL(url);
      }
    }

    /**
     * Get worker configuration based on environment
     * @param {string} url - Worker URL
     * @param {object} [options] - Configuration options
     * @returns {object} Worker configuration
     */
    function getWorkerConfig(url, options) {
      var config = {
        url: resolveWorkerUrl(url),
        type: options && options.type || 'classic',
        credentials: options && options.credentials || 'same-origin'
      };
      if (environment.platform === 'browser') {
        config.name = options && options.name || undefined;
      }
      return config;
    }

    /**
     * Check if module workers are supported
     * @returns {boolean}
     */
    function supportsWorkerModules() {
      if (environment.platform === 'node') {
        // Ensure we return a boolean, not undefined
        return Boolean(environment.hasWorkerThreads);
      }
      try {
        var blob = new Blob([''], {
          type: 'application/javascript'
        });
        var url = URL.createObjectURL(blob);
        var worker = new Worker(url, {
          type: 'module'
        });
        worker.terminate();
        URL.revokeObjectURL(url);
        return true;
      } catch (e) {
        return false;
      }
    }

    /**
     * Get the current module URL (for relative imports)
     * @returns {string|undefined}
     */
    function getCurrentModuleUrl() {
      try {
        // Try to get import.meta.url dynamically
        var getUrl = new Function('return typeof import.meta !== "undefined" ? import.meta.url : undefined');
        return getUrl();
      } catch (e) {
        return undefined;
      }
    }

    // ============================================================================
    // Exports
    // ============================================================================

    workerUrl.resolveWorkerUrl = resolveWorkerUrl;
    workerUrl.createWorkerBlobUrl = createWorkerBlobUrl;
    workerUrl.revokeWorkerBlobUrl = revokeWorkerBlobUrl;
    workerUrl.getWorkerConfig = getWorkerConfig;
    workerUrl.supportsWorkerModules = supportsWorkerModules;
    workerUrl.getCurrentModuleUrl = getCurrentModuleUrl;
    return workerUrl;
  }

  var binarySerializer = {};

  var hasRequiredBinarySerializer;
  function requireBinarySerializer() {
    if (hasRequiredBinarySerializer) return binarySerializer;
    hasRequiredBinarySerializer = 1;
    // ============================================================================
    // Type Codes
    // ============================================================================

    var TypeCode = {
      NULL: 0,
      UNDEFINED: 1,
      BOOLEAN: 2,
      NUMBER: 3,
      STRING: 4,
      ARRAY: 5,
      OBJECT: 6,
      INT8_ARRAY: 10,
      UINT8_ARRAY: 11,
      UINT8_CLAMPED_ARRAY: 12,
      INT16_ARRAY: 13,
      UINT16_ARRAY: 14,
      INT32_ARRAY: 15,
      UINT32_ARRAY: 16,
      FLOAT32_ARRAY: 17,
      FLOAT64_ARRAY: 18,
      BIGINT64_ARRAY: 19,
      BIGUINT64_ARRAY: 20,
      ARRAY_BUFFER: 30,
      SHARED_ARRAY_BUFFER: 31,
      DATA_VIEW: 32
    };

    // ============================================================================
    // Serialization
    // ============================================================================

    /**
     * Serialize data to binary format
     * @param {*} data - Data to serialize
     * @returns {object} Serialized result with buffer and metadata
     */
    function serializeBinary(data) {
      var buffers = [];
      var metadata = serializeValue(data, {
        buffers: buffers});
      return {
        metadata: metadata,
        buffers: buffers
      };
    }

    /**
     * Serialize a single value
     * @private
     */
    function serializeValue(value, ctx) {
      if (value === null) {
        return {
          type: TypeCode.NULL
        };
      }
      if (value === undefined) {
        return {
          type: TypeCode.UNDEFINED
        };
      }
      if (typeof value === 'boolean') {
        return {
          type: TypeCode.BOOLEAN,
          value: value
        };
      }
      if (typeof value === 'number') {
        return {
          type: TypeCode.NUMBER,
          value: value
        };
      }
      if (typeof value === 'string') {
        return {
          type: TypeCode.STRING,
          value: value
        };
      }

      // TypedArrays
      if (ArrayBuffer.isView(value) && !(value instanceof DataView)) {
        return serializeTypedArray(value, ctx);
      }

      // DataView
      if (value instanceof DataView) {
        var dvBuffer = new ArrayBuffer(value.byteLength);
        new Uint8Array(dvBuffer).set(new Uint8Array(value.buffer, value.byteOffset, value.byteLength));
        ctx.buffers.push(dvBuffer);
        return {
          type: TypeCode.DATA_VIEW,
          bufferIndex: ctx.buffers.length - 1,
          byteLength: value.byteLength
        };
      }

      // ArrayBuffer
      if (value instanceof ArrayBuffer) {
        var copy = value.slice(0);
        ctx.buffers.push(copy);
        return {
          type: TypeCode.ARRAY_BUFFER,
          bufferIndex: ctx.buffers.length - 1,
          byteLength: value.byteLength
        };
      }

      // SharedArrayBuffer
      if (typeof SharedArrayBuffer !== 'undefined' && value instanceof SharedArrayBuffer) {
        // SharedArrayBuffer can be shared directly, no need to copy
        ctx.buffers.push(value);
        return {
          type: TypeCode.SHARED_ARRAY_BUFFER,
          bufferIndex: ctx.buffers.length - 1,
          byteLength: value.byteLength
        };
      }

      // Array
      if (Array.isArray(value)) {
        var items = value.map(function (item) {
          return serializeValue(item, ctx);
        });
        return {
          type: TypeCode.ARRAY,
          items: items
        };
      }

      // Object
      if (_typeof(value) === 'object') {
        var props = {};
        for (var key in value) {
          if (Object.prototype.hasOwnProperty.call(value, key)) {
            props[key] = serializeValue(value[key], ctx);
          }
        }
        return {
          type: TypeCode.OBJECT,
          properties: props
        };
      }

      // Fallback to JSON-like representation
      return {
        type: TypeCode.STRING,
        value: String(value)
      };
    }

    /**
     * Serialize a TypedArray
     * @private
     */
    function serializeTypedArray(typedArray, ctx) {
      var typeCode;
      var constructor = typedArray.constructor.name;
      switch (constructor) {
        case 'Int8Array':
          typeCode = TypeCode.INT8_ARRAY;
          break;
        case 'Uint8Array':
          typeCode = TypeCode.UINT8_ARRAY;
          break;
        case 'Uint8ClampedArray':
          typeCode = TypeCode.UINT8_CLAMPED_ARRAY;
          break;
        case 'Int16Array':
          typeCode = TypeCode.INT16_ARRAY;
          break;
        case 'Uint16Array':
          typeCode = TypeCode.UINT16_ARRAY;
          break;
        case 'Int32Array':
          typeCode = TypeCode.INT32_ARRAY;
          break;
        case 'Uint32Array':
          typeCode = TypeCode.UINT32_ARRAY;
          break;
        case 'Float32Array':
          typeCode = TypeCode.FLOAT32_ARRAY;
          break;
        case 'Float64Array':
          typeCode = TypeCode.FLOAT64_ARRAY;
          break;
        case 'BigInt64Array':
          typeCode = TypeCode.BIGINT64_ARRAY;
          break;
        case 'BigUint64Array':
          typeCode = TypeCode.BIGUINT64_ARRAY;
          break;
        default:
          // Unknown typed array, serialize as regular array
          return serializeValue(Array.from(typedArray), ctx);
      }

      // Copy the buffer data
      var sourceView = new Uint8Array(typedArray.buffer, typedArray.byteOffset, typedArray.byteLength);
      var copy = new ArrayBuffer(typedArray.byteLength);
      new Uint8Array(copy).set(sourceView);
      ctx.buffers.push(copy);
      return {
        type: typeCode,
        bufferIndex: ctx.buffers.length - 1,
        byteLength: typedArray.byteLength,
        length: typedArray.length
      };
    }

    // ============================================================================
    // Deserialization
    // ============================================================================

    /**
     * Deserialize binary data
     * @param {object} serialized - Serialized data with metadata and buffers
     * @returns {*} Deserialized value
     */
    function deserializeBinary(serialized) {
      return deserializeValue(serialized.metadata, serialized.buffers);
    }

    /**
     * Deserialize a single value
     * @private
     */
    function deserializeValue(meta, buffers) {
      switch (meta.type) {
        case TypeCode.NULL:
          return null;
        case TypeCode.UNDEFINED:
          return undefined;
        case TypeCode.BOOLEAN:
        case TypeCode.NUMBER:
        case TypeCode.STRING:
          return meta.value;
        case TypeCode.ARRAY:
          return meta.items.map(function (item) {
            return deserializeValue(item, buffers);
          });
        case TypeCode.OBJECT:
          var obj = {};
          for (var key in meta.properties) {
            if (Object.prototype.hasOwnProperty.call(meta.properties, key)) {
              obj[key] = deserializeValue(meta.properties[key], buffers);
            }
          }
          return obj;
        case TypeCode.ARRAY_BUFFER:
          return buffers[meta.bufferIndex];
        case TypeCode.SHARED_ARRAY_BUFFER:
          return buffers[meta.bufferIndex];
        case TypeCode.DATA_VIEW:
          return new DataView(buffers[meta.bufferIndex]);
        default:
          return deserializeTypedArray(meta, buffers);
      }
    }

    /**
     * Deserialize a TypedArray
     * @private
     */
    function deserializeTypedArray(meta, buffers) {
      var buffer = buffers[meta.bufferIndex];
      var Constructor;
      switch (meta.type) {
        case TypeCode.INT8_ARRAY:
          Constructor = Int8Array;
          break;
        case TypeCode.UINT8_ARRAY:
          Constructor = Uint8Array;
          break;
        case TypeCode.UINT8_CLAMPED_ARRAY:
          Constructor = Uint8ClampedArray;
          break;
        case TypeCode.INT16_ARRAY:
          Constructor = Int16Array;
          break;
        case TypeCode.UINT16_ARRAY:
          Constructor = Uint16Array;
          break;
        case TypeCode.INT32_ARRAY:
          Constructor = Int32Array;
          break;
        case TypeCode.UINT32_ARRAY:
          Constructor = Uint32Array;
          break;
        case TypeCode.FLOAT32_ARRAY:
          Constructor = Float32Array;
          break;
        case TypeCode.FLOAT64_ARRAY:
          Constructor = Float64Array;
          break;
        case TypeCode.BIGINT64_ARRAY:
          Constructor = BigInt64Array;
          break;
        case TypeCode.BIGUINT64_ARRAY:
          Constructor = BigUint64Array;
          break;
        default:
          throw new Error('Unknown type code: ' + meta.type);
      }
      return new Constructor(buffer);
    }

    // ============================================================================
    // Utilities
    // ============================================================================

    /**
     * Check if binary serialization should be used for data
     * @param {*} data - Data to check
     * @param {number} [threshold=1024] - Size threshold in bytes
     * @returns {boolean}
     */
    function shouldUseBinarySerialization(data, threshold) {
      threshold = threshold || 1024;
      var size = estimateBinarySize(data);
      return size > threshold && containsTypedArrays(data);
    }

    /**
     * Estimate the binary size of data
     * @param {*} data - Data to estimate
     * @returns {number} Estimated size in bytes
     */
    function estimateBinarySize(data) {
      if (data === null || data === undefined) {
        return 1;
      }
      if (typeof data === 'boolean') {
        return 2;
      }
      if (typeof data === 'number') {
        return 9;
      }
      if (typeof data === 'string') {
        return data.length * 2 + 4;
      }
      if (ArrayBuffer.isView(data)) {
        return data.byteLength + 16;
      }
      if (data instanceof ArrayBuffer) {
        return data.byteLength + 8;
      }
      if (typeof SharedArrayBuffer !== 'undefined' && data instanceof SharedArrayBuffer) {
        return data.byteLength + 8;
      }
      if (Array.isArray(data)) {
        var arraySize = 8;
        for (var i = 0; i < data.length; i++) {
          arraySize += estimateBinarySize(data[i]);
        }
        return arraySize;
      }
      if (_typeof(data) === 'object') {
        var objSize = 8;
        for (var key in data) {
          if (Object.prototype.hasOwnProperty.call(data, key)) {
            objSize += key.length * 2 + estimateBinarySize(data[key]);
          }
        }
        return objSize;
      }
      return 16;
    }

    /**
     * Check if data contains TypedArrays
     * @param {*} data - Data to check
     * @returns {boolean}
     */
    function containsTypedArrays(data) {
      if (ArrayBuffer.isView(data)) {
        return true;
      }
      if (data instanceof ArrayBuffer) {
        return true;
      }
      if (typeof SharedArrayBuffer !== 'undefined' && data instanceof SharedArrayBuffer) {
        return true;
      }
      if (Array.isArray(data)) {
        for (var i = 0; i < data.length; i++) {
          if (containsTypedArrays(data[i])) {
            return true;
          }
        }
      }
      if (data && _typeof(data) === 'object') {
        for (var key in data) {
          if (Object.prototype.hasOwnProperty.call(data, key) && containsTypedArrays(data[key])) {
            return true;
          }
        }
      }
      return false;
    }

    // ============================================================================
    // Exports
    // ============================================================================

    binarySerializer.serializeBinary = serializeBinary;
    binarySerializer.deserializeBinary = deserializeBinary;
    binarySerializer.shouldUseBinarySerialization = shouldUseBinarySerialization;
    binarySerializer.estimateBinarySize = estimateBinarySize;
    binarySerializer.containsTypedArrays = containsTypedArrays;
    binarySerializer.TypeCode = TypeCode;
    return binarySerializer;
  }

  var platform = environmentExports.platform,
    isMainThread = environmentExports.isMainThread,
    cpus = environmentExports.cpus;
  var TerminateError = WorkerHandlerExports.TerminateError;

  // NOTE: named WorkerPool, not Pool: a JSDoc typedef `Pool` would merge with the
  // module-level `var Pool = require("./Pool")` value below and break declaration
  // emit (TS2395), which is why types/index.d.ts was previously unusable.
  /** @typedef {import("./Pool")} WorkerPool */
  /** @typedef {import("./types.js").WorkerPoolOptions} WorkerPoolOptions */
  /** @typedef {import("./types.js").WorkerRegisterOptions} WorkerRegisterOptions */

  /**
   * @template { { [k: string]: (...args: any[]) => any } } T
   * @typedef {import('./types.js').Proxy<T>} Proxy<T>
   */

  /**
   * @overload
   * Create a new worker pool
   * @param {WorkerPoolOptions} [script]
   * @returns {WorkerPool} pool
   */
  /**
   * @overload
   * Create a new worker pool
   * @param {string} [script]
   * @param {WorkerPoolOptions} [options]
   * @returns {WorkerPool} pool
   */
  function pool(script, options) {
    var Pool = requirePool();
    return new Pool(script, options);
  }
  var pool_1 = js.pool = pool;

  /**
   * Create a worker and optionally register a set of methods to the worker.
   * @param {{ [k: string]: (...args: any[]) => any }} [methods]
   * @param {WorkerRegisterOptions} [options]
   */
  function worker(methods, options) {
    var worker = requireWorker();
    worker.add(methods, options);
  }
  var worker_1 = js.worker = worker;

  /**
   * Sends an event to the parent worker pool.
   * @param {any} payload
   */
  function workerEmit(payload) {
    var worker = requireWorker();
    worker.emit(payload);
  }
  var workerEmit_1 = js.workerEmit = workerEmit;
  var _require$$ = require_Promise(),
    Promise$1 = _require$$.Promise;
  var _Promise = js.Promise = Promise$1;
  var Transfer = js.Transfer = requireTransfer();
  var platform_1 = js.platform = platform;
  var isMainThread_1 = js.isMainThread = isMainThread;
  var cpus_1 = js.cpus = cpus;
  var TerminateError_1 = js.TerminateError = TerminateError;

  // ============================================================================
  // New features from WORKERPOOL_IMPROVEMENTS.md
  // These features are now integrated directly into Pool class.
  // ============================================================================

  // The Pool class now includes all enhanced features:
  // - Event emitter (taskStart, taskComplete, taskError, etc.)
  // - pool.ready promise for eager initialization
  // - pool.warmup() method for pre-spawning workers
  // - Circuit breaker pattern for error recovery
  // - Memory-aware scheduling
  // - Health checks
  // - Shared pool singleton

  var Pool = requirePool();

  // Export Pool static methods for shared pool functionality.
  // Bound to locals first: `exports.x = Pool.x` makes TypeScript emit an export name
  // with no backing declaration (TS2304 "Cannot find name 'getSharedPool'"), which
  // broke types/index.d.ts. Behaviour is identical.
  var getSharedPool = Pool.getSharedPool;
  var terminateSharedPool = Pool.terminateSharedPool;
  var hasSharedPool = Pool.hasSharedPool;
  var getSharedPool_1 = js.getSharedPool = getSharedPool;
  var terminateSharedPool_1 = js.terminateSharedPool = terminateSharedPool;
  var hasSharedPool_1 = js.hasSharedPool = hasSharedPool;

  // Export the Pool class itself, so consumers can reference the TYPE:
  //     const p: wp.Pool = wp.pool();
  // It was reachable only as `PoolEnhanced`, so `wp.Pool` did not typecheck (TS2724).
  var Pool_1 = js.Pool = Pool;

  // Backward compatibility: PoolEnhanced is now an alias for Pool
  // All enhanced features are built into the base Pool class
  var PoolEnhanced = js.PoolEnhanced = Pool;
  var enhancedPool = js.enhancedPool = function (script, options) {
    return new Pool(script, options);
  };

  // Capabilities API (Issue 8.1)
  var _require$$2 = requireCapabilities(),
    capabilities = _require$$2.capabilities,
    getCapabilities = _require$$2.getCapabilities,
    canUseOptimalTransfer = _require$$2.canUseOptimalTransfer,
    canUseZeroCopy = _require$$2.canUseZeroCopy,
    getCapabilityReport = _require$$2.getCapabilityReport;
  var capabilities_1 = js.capabilities = capabilities;
  var getCapabilities_1 = js.getCapabilities = getCapabilities;
  var canUseOptimalTransfer_1 = js.canUseOptimalTransfer = canUseOptimalTransfer;
  var canUseZeroCopy_1 = js.canUseZeroCopy = canUseZeroCopy;
  var getCapabilityReport_1 = js.getCapabilityReport = getCapabilityReport;

  // Worker URL utilities (Issue 4.2)
  var _require$$3 = requireWorkerUrl(),
    resolveWorkerUrl = _require$$3.resolveWorkerUrl,
    createWorkerBlobUrl = _require$$3.createWorkerBlobUrl,
    revokeWorkerBlobUrl = _require$$3.revokeWorkerBlobUrl,
    getWorkerConfig = _require$$3.getWorkerConfig,
    supportsWorkerModules = _require$$3.supportsWorkerModules;
  var resolveWorkerUrl_1 = js.resolveWorkerUrl = resolveWorkerUrl;
  var createWorkerBlobUrl_1 = js.createWorkerBlobUrl = createWorkerBlobUrl;
  var revokeWorkerBlobUrl_1 = js.revokeWorkerBlobUrl = revokeWorkerBlobUrl;
  var getWorkerConfig_1 = js.getWorkerConfig = getWorkerConfig;
  var supportsWorkerModules_1 = js.supportsWorkerModules = supportsWorkerModules;

  // Binary serialization (Issue 1.3)
  var _require$$4 = requireBinarySerializer(),
    serializeBinary = _require$$4.serializeBinary,
    deserializeBinary = _require$$4.deserializeBinary,
    shouldUseBinarySerialization = _require$$4.shouldUseBinarySerialization,
    estimateBinarySize = _require$$4.estimateBinarySize;
  var serializeBinary_1 = js.serializeBinary = serializeBinary;
  var deserializeBinary_1 = js.deserializeBinary = deserializeBinary;
  var shouldUseBinarySerialization_1 = js.shouldUseBinarySerialization = shouldUseBinarySerialization;
  var estimateBinarySize_1 = js.estimateBinarySize = estimateBinarySize;

  exports.Pool = Pool_1;
  exports.PoolEnhanced = PoolEnhanced;
  exports.Promise = _Promise;
  exports.TerminateError = TerminateError_1;
  exports.Transfer = Transfer;
  exports.canUseOptimalTransfer = canUseOptimalTransfer_1;
  exports.canUseZeroCopy = canUseZeroCopy_1;
  exports.capabilities = capabilities_1;
  exports.cpus = cpus_1;
  exports.createWorkerBlobUrl = createWorkerBlobUrl_1;
  exports.default = js;
  exports.deserializeBinary = deserializeBinary_1;
  exports.enhancedPool = enhancedPool;
  exports.estimateBinarySize = estimateBinarySize_1;
  exports.getCapabilities = getCapabilities_1;
  exports.getCapabilityReport = getCapabilityReport_1;
  exports.getSharedPool = getSharedPool_1;
  exports.getWorkerConfig = getWorkerConfig_1;
  exports.hasSharedPool = hasSharedPool_1;
  exports.isMainThread = isMainThread_1;
  exports.platform = platform_1;
  exports.pool = pool_1;
  exports.resolveWorkerUrl = resolveWorkerUrl_1;
  exports.revokeWorkerBlobUrl = revokeWorkerBlobUrl_1;
  exports.serializeBinary = serializeBinary_1;
  exports.shouldUseBinarySerialization = shouldUseBinarySerialization_1;
  exports.supportsWorkerModules = supportsWorkerModules_1;
  exports.terminateSharedPool = terminateSharedPool_1;
  exports.worker = worker_1;
  exports.workerEmit = workerEmit_1;

  Object.defineProperty(exports, '__esModule', { value: true });

}));
//# sourceMappingURL=workerpool.js.map
