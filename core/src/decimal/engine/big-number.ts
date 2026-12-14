import type { Decimal, DecimalConfig } from './decimal.js';
import type { JsonTagged } from '../../types/json-tag.js';

/**
 * JSON representation of a BigNumber
 */
export type BigNumberJSON = JsonTagged<'BigNumber', { value: string }>;

/**
 * Value accepted by a BigNumber constructor
 */
export type BigNumberValue = Decimal | number | string;

/**
 * BigNumber class constructor interface
 */
export interface BigNumberClass {
  new (value: BigNumberValue): BigNumberInstance;
  fromJSON(json: BigNumberJSON): BigNumberInstance;
  config(options: DecimalConfig): BigNumberClass;
}

/**
 * BigNumber instance interface with mathjs-specific properties
 */
export interface BigNumberInstance extends Decimal {
  type: 'BigNumber';
  isBigNumber: true;
  toJSON(): BigNumberJSON;
}

/** Type alias for convenience */
export type BigNumber = BigNumberInstance;
