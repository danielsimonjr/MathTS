/**
 * Tests for unit-aware plot axes (Row 22 of #1709): plotting `Unit[]` and
 * `QuantityArray` series with automatic unit normalization and axis labels.
 */
import { describe, it, expect } from 'vitest';
import { Unit, QuantityArray } from '@danielsimonjr/mathts-core';
import { line, scatter, bar } from '../src/index.js';

describe('units in plots (axis units, #1709)', () => {
  it('renders SVG with automatic axis unit labels for Unit[] series', () => {
    const xs = [new Unit(0, 's'), new Unit(1, 's'), new Unit(2, 's')];
    const ys = [new Unit(0, 'm'), new Unit(50, 'cm'), new Unit(2, 'm')];
    const svg = line(xs, ys, { xLabel: 'Time', yLabel: 'Distance' });
    expect(svg).toContain('<svg');
    expect(svg).toContain('Time (s)');
    expect(svg).toContain('Distance (m)');
  });

  it('converts series to explicit xUnit / yUnit or AxisSpec.unit targets', () => {
    const xs = QuantityArray([0, 1, 2], 'min');
    const ys = QuantityArray([0, 1, 2], 'km');
    const svg = scatter(xs, ys, { x: { label: 't', unit: 's' }, yUnit: 'm' });
    expect(svg).toContain('t (s)');
    expect(svg).toContain('>m<');
    expect(svg).toContain('2000');
  });

  it('supports QuantityArray y-only bar plots with inferred unit label', () => {
    const ys = QuantityArray([10, 20, 30], 'kg');
    const svg = bar(undefined, ys, { yLabel: 'Mass' });
    expect(svg).toContain('<svg');
    expect(svg).toContain('Mass (kg)');
  });
});
