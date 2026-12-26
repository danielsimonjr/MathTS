import { describe, it, expect } from 'vitest';
import { Fraction } from '@danielsimonjr/mathts-core';
import { parse } from '@danielsimonjr/mathts-functions';
import { encodeValue, decodeValue, readCertificate } from '../src/write/certificate.js';
import { checkJointWitness, evaluateRational } from '../src/write/witness.js';

describe('certificate codec', () => {
  it('round trips exact numbers, special values and literal tags', () => {
    const f = new Fraction(-9007199254740997n, 3n);
    const input = {
      values: [
        null,
        true,
        12.5,
        NaN,
        Infinity,
        -Infinity,
        -0,
        13n,
        f,
        '~NaN',
        '~bigint:12',
        '~~',
        '~fraction:2/3',
        'x+1',
      ],
    };
    expect(decodeValue(JSON.parse(JSON.stringify(encodeValue(input))))).toEqual(input);
    expect(decodeValue(encodeValue(f.toJSON()))).toEqual(f);
    expect(decodeValue(encodeValue({ mathjs: 'Fraction', n: -2, d: '3' }))).toEqual(
      new Fraction(-2, 3)
    );
  });
  it('rejects ambiguous, lossy and excessive inputs', () => {
    for (const item of [
      '~bigint:1.5',
      '~fraction:2',
      '~fraction:1/0',
      '~raw',
      Infinity,
      { mathts: 'Fraction', n: 1, d: 3 },
    ])
      expect(() => decodeValue(item)).toThrow();
    for (const value of [
      undefined,
      new Date(),
      { mathts: 'Fraction', n: 2 ** 54, d: 1 },
      Array.from({ length: 10001 }),
    ])
      expect(() => encodeValue(value)).toThrow();
    const cyclic: unknown[] = [];
    cyclic.push(cyclic);
    expect(() => encodeValue(cyclic)).toThrow('size limit');
  });
  it('checks the envelope without accepting stored statements or proof text', () => {
    const sample = {
      version: 1,
      kind: 'polynomial-identity',
      call: { fn: 'factor', args: ['x^2-1'], result: '(x+1)*(x-1)' },
      witness: {},
    };
    expect(readCertificate(sample)).toEqual(sample);
    const extra = { ...sample, data: encodeValue([1n]) };
    expect(readCertificate(extra)).toEqual(extra);
    for (const patch of [
      { version: 2 },
      { proof: 'trivial' },
      { statement: 'True' },
      { kind: '' },
      { call: { ...sample.call, proof: 'sorry' } },
      { witness: { x: 1 } },
      { data: '~malformed' },
    ])
      expect(() => readCertificate({ ...sample, ...patch })).toThrow();
  });
});

describe('joint exact witness', () => {
  it('requires one common point across all denominators on both sides', () => {
    const sides = [parse('a/x'), parse('1/(x-1)')];
    const invalid: Record<string, string>[] = [
      {},
      { x: '0' },
      { x: '1' },
      { x: '1/0' },
      { x: '0.5' },
    ];
    for (const point of invalid) expect(checkJointWitness(sides, point)).toBe(false);
    expect(checkJointWitness(sides, { x: '-3/2' })).toBe(true);
    expect(checkJointWitness([parse('a+b')], {})).toBe(true);
    expect(checkJointWitness([], {})).toBe(false);
  });
  it('retains cancelled, nested and negative-power conditions', () => {
    expect(checkJointWitness([parse('1/(x-x)')], { x: '2' })).toBe(false);
    expect(checkJointWitness([parse('x/x')], { x: '0' })).toBe(false);
    expect(checkJointWitness([parse('1/(1/x)')], {})).toBe(false);
    expect(checkJointWitness([parse('x^(-2)')], { x: '0' })).toBe(false);
    expect(checkJointWitness([parse('x^(-2)')], { x: '-2' })).toBe(true);
    expect(checkJointWitness([parse('1/(x-0.1)')], { x: '1/10' })).toBe(false);
  });
  it('evaluates exact rational expressions and rejects unsupported nodes', () => {
    expect(evaluateRational(parse('2*x^(-2)-(+1)/3'), { x: '-2' })).toEqual(new Fraction(1, 6));
    expect(evaluateRational(parse('1e-7+0.2'), {})).toEqual(new Fraction(2000001, 10000000));
    expect(evaluateRational({ type: 'ConstantNode', value: 123n }, {})).toEqual(new Fraction(123));
    expect(() => evaluateRational(parse('x'), {})).toThrow('Missing variable');
    expect(() => evaluateRational(parse('x^1025'), { x: '1' })).toThrow('Exponent limit');
    expect(() => evaluateRational(parse('x^1024'), { x: '100000' })).toThrow('size limit');
    expect(() => evaluateRational(parse('sin(1)'), {})).toThrow();
  });
});
