import { describe, it, expect } from 'vitest';
import {
  binaryShader,
  reduceShader,
  unaryShader,
  type WebGL2BinaryOp,
  type WebGL2ElementwiseOp,
  type WebGL2ReduceOp,
} from '../src/webgl/shaders.js';

describe('WebGL2 shader builders reject unsupported op names', () => {
  it('builds shaders for the documented ops', () => {
    expect(unaryShader('sin')).toContain('return sin(x);');
    expect(binaryShader('add')).toContain('a + b');
    expect(reduceShader('sum')).toContain('x + y');
  });

  it('does not interpolate Object.prototype members into GLSL source', () => {
    for (const name of ['toString', 'constructor', 'hasOwnProperty', 'valueOf']) {
      expect(() => unaryShader(name as WebGL2ElementwiseOp)).toThrow(TypeError);
      expect(() => binaryShader(name as WebGL2BinaryOp)).toThrow(TypeError);
      expect(() => reduceShader(name as WebGL2ReduceOp)).toThrow(TypeError);
    }
  });
});
