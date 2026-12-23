/**
 * Compact ATLAS standard generators `(a, b)` of the sporadic groups that have a permutation
 * representation of degree at most 4060, and of the Tits group (#1664).
 *
 * The data comes from `functions/tests/combinatorics/sporadic-groups-1664-ref.g` (GAP), which
 * picks the pair and relabels the points so that `b` needs only its cycle lengths:
 *
 * - `bCycles` lists `[length, count]`; the cycles of `b` are consecutive runs of `0, 1, 2, ...`.
 * - `a` is an involution (or fixes the point). The string holds, in base 64, the image of each
 *   point that is not already the image of a smaller point: one digit when the degree is at
 *   most 64, two digits otherwise.
 *
 * @packageDocumentation
 */

import { cycles } from './permutations.js';
import type { PermutationGroup } from './permutation-groups.js';

/** Base-64 digits of the involution strings. */
const DIGITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Compact form of one standard generator pair. */
interface PackedGenerators {
  readonly degree: number;
  readonly bCycles: readonly (readonly [number, number])[];
  readonly a: string;
}

/** Groups with a stored generator pair. */
export type MaterializedSporadicName =
  'M11' | 'M12' | 'M22' | 'M23' | 'M24' | 'McL' | 'T' | 'Suz' | 'Ru';

const PACKED: Readonly<Record<MaterializedSporadicName, PackedGenerators>> = {
  M11: {
    degree: 11,
    bCycles: [
      [1, 3],
      [4, 2],
    ],
    a: 'DIJEHGK',
  },
  M12: {
    degree: 12,
    bCycles: [[3, 4]],
    a: 'AFIELHJK',
  },
  M22: {
    degree: 22,
    bCycles: [
      [1, 2],
      [2, 2],
      [4, 4],
    ],
    a: 'JSKFOGHLQTPRUV',
  },
  M23: {
    degree: 23,
    bCycles: [
      [1, 3],
      [2, 2],
      [4, 4],
    ],
    a: 'JRUFESPVOLMNQTW',
  },
  M24: {
    degree: 24,
    bCycles: [
      [1, 6],
      [3, 6],
    ],
    a: 'ILJQXRMUWOTV',
  },
  McL: {
    degree: 275,
    bCycles: [[5, 55]],
    a: 'DHAtEFAoCtDmEAANAqCSB3ALDNDfD4AQBuB0AbDGDBDEDbDrBIC5CdAdAeBxClBfDTBcBUAlA7D3D8CnCNDPBiESDvBmBoCUDRCyCxA4B2BdBkA9B5BBBDEHB9DnCaBPCqCOBlBMDoBnDFBRCJC6CWDUBgB1D5BaCzBzDeCvD2BqCFC0B8B7CZEQCoB6CsB/CXDLDdCKDVEGDWC8EODlCPCQCREIDDCYDYERCpCfDwDMCiC+CkC2DtCuCwC1C3DsD/C/DAENEJDQDXDODuDZDaDqDjDkEDD1EEDyDzEBD6D7EKECELEMEP',
  },
  T: {
    degree: 1600,
    bCycles: [
      [1, 7],
      [3, 531],
    ],
    a: 'MLJ7QOIoJ8XPLWUqVGQPToDeVBY7ChFuJYBzSuBgRkFBWqVeEyO3DJKrV0GZFyFGJfWOREBYTaCLBQRLOHIxYKIWQgERGrUxYaKELAG7EjOXGbIgU4ORUUTqGnRWJAUmXKSeUuE9TNHbBODINeGaKjTQWcK/WeDZS8EcQSDXVbS+LoWRXUGGVrPpMlR1WWX8VJN/VnEbX2LhMVLySZVcUsStGxWDXkCbV2XxCESWRyCtP0N0OcUiGeH2HOO8GfDCLTNJWFMmKAC6JjIRDaKNPXSlVjO2IHOFPQM6DSLsJ9KgW2G1MhDGICTiLJSBU6HGUyRND3E8WrDyXgVaSUWdEkRIMEXnJgQtKXG3D2XIJOFPYVIORaNxSEKoU9Q1LjRvX0Q7JVNTW4XON8UIKfSkGWS0GRW6YeY2Y9P2L6KSLnIVEEQjWkJSSDK3LULYPnYpRmJhKRMREGElFxUzPUWMFbY1XLIyPZViPJXrN5OMTXN6J0GsG5SxNLNnJZUdMUPeOBLqPaFXRKPGYkFwGHMcFnHtGoUWNGYsKuIjJtYjOCGCRcYMINHXUSMBSTRiWLJ4O0IeWGLtQKWhYCXzWAGuUoF0IIP+OQP6LdV9WtN4OlYTNrYdM4MpT6TcXTX5OOM8WuQTXiO6VRNOKtJTHxSQJeRFSbGPR7IJPVVuXbVWUKSfMeKWNSRAKqL/NBYNYgO4OSTwXyRTK7UrO5SyN9SHU3SGX9X7NINqU5SJIXS5TPQITZKPHIOuXHYiXjYrMQOqQ5MsT1U+YWMJLrY8VkQ/IfQyMYYyNFTUWJH+TxWPUaTLHyX3ImXBHwYRRoTONhWHW7T+UTP9UERQVsJkR5ReSYXQYZJvYvRMSqPPJEY0QvMCXSJNYnP8JFKeI2UPUNYuKkYJNMKJOTL1VCLRL7PfVER+VYQZItQARxRXYOSIUlWgYXS6OIVVTCJ1T2P1OmRPVvK5RrQkThVpMuQBS3OzY3PcLSM7VFMTWNLaQzOgV/VDOwOAPDWzL3M5OeNsPzNVV+QeYAYPMXKvOfK9MDMAWjNRMjWaMZTzRZNjSwP3PyK4MMXsYYOkR9RjY+U/W3YzTjQ9QQVMPuR4LHL5RVMKVIOoP4PST0QqSoXYUBSSQsP7WbU8XJOnQDSzOWODVONmTfXZNlXCMoO+SXXDN1WnQ3SONCNfX4QxU7SdR3TsRHVhMdShONNNPHXdQ2S7WxXvTANuUDVTPRXpSLWSTmRtVUTuQaW+QHUeUwNvWmNcYSV1PmR6YLXuX6WpWKUnUAW8Q4RGYcWwOhXVQpXmO7TrPLPwSRTYOZWVPjQmT9Y5WfVZUcScSFWXU2VHQEUQY/UhQdXfR0UVYETDSgQCRuPFYfRJX/TgVmXcSCXWVyTSQ6SVQlVNQuROR8TETHRwR2SiWEULYtTMVtQhR/T7YhWZS9XtYQRlUtXFVQYwXESnW0XeW5TpTJVKU0RpUCT8VdTVUgWUYGT/TRUHYbWCTeS4UZTBYlUpUfSsVgVoXRVwUvTTWyV5W/TkVlXlXMVSVPXXVAUXXaXAUkX1YmUOVXYUW9V4V3YIYoXoXqWoWvWsWBY4W1YqXhXNXwWlX+YxY6YH',
  },
  Suz: {
    degree: 1782,
    bCycles: [[3, 594]],
    a: 'FgYaZQC/N0ZaQzOlX+YgQuJ1EmA0HaNvHGCvNmG+WKWaAWKXG1aeK6KAJMXrDWZsAgMwMdKZEAWzMyRvYLB1UIXcBmREBJGXDvCfXoLnHWNwHjA4ZgSETvX8LrQ7F7VWRLGGDBU7TGVoMOYFJiBzZbPBaFR1F0QiXABtDbDyXKalD3KELpRbatT/IhHICTRxFKKDJUZGJYMtSIL+bOTsN8IfFNWEZCPkJWIYLgazI8R7B8GiB+IVMRUzFGHMN1bPUSXOLsKFHrFjTUaETfFCbJUwEyZVMxNiLIEnLYCaRuGPL2W9Q5SCX/EhGSaxLhKuUgXLJhTaLNH9XtOKK1C7VzWYEiUFYNUqEDZybgRDRRNcFYIiX4L/anKbOramZKPSECWyQ+V6bSGNDUE9MZXCKaJkKOKgHAIxKWJ0Y6JTIsTuOBIlXYMmZ3DqGUGtJnMiGdRgVsD0TXVKPVQqNZSOEPQLUjRhRFYeJ2Kva/ZnYEMLU0EMY3ESTYQbPPXgKNQlbmYbSwa0VHKwHoK9F+bAF4QDJCRVJ6TebEPAPXJGR+ZUMgYubUSNIQIWMuWPLwaOJJFdaoQpKKZXFaH7Z/bIWrUoOtHZK0PpL6XELBZuMWQMP1RrZTI9NVRyV2OTG2NIbbbXaiJ4H+NgP6LUYYYGO2HKUVajWMWhJEQgSVacJeIRURPmYMQdROM2YOX1JbMeKRUdYwV0YsIjaPYDO1WdQQVgMqW5M1PIWGQYZOP+SWPfNLVGM0JRQ2QfN+T8HkVIUpWuQvH6U3aXING8ZIXxNdVTHiOuSRUGKkWpbaNEWVOfV1HVUEUaR4blHbWqW1NrSGMhHhXIPFUAICQxJfJ3XUN3HwYtTZLRInOFOjTIZwONXSIwKTLENKVePRLLSaLFLkOvSDKUaJPTVSTxToJjReLSaYKeJaLzKzQGQnKsN6b1OMSTYQRMU2YWSlQyUPMpVZahI6YSVLNaRqVhUcSAUBZZU6bFJNMcOWZzU1JVQSNSXkWxKnNUboKHLoM/LjK7SYWSSjbWaNPyRzRYPaMvPnSZOnL7OSXWLPZpTAP7Y7O9NAZ7VdWfL5Z6LMTkYUPuabL1OkWkSybeXpTROPK3WwMAYkZhQXMfZebubHVcYHN/P9OzXZNyXiXaR3S/aDSSUYWeS7RwPvXeQwa8PxSxWtNfMBTqVPT4L9MCa+QNX2a1VbWDTdSrZmMNO5MQTMTEMUXRXMPNW4Z9asYcbkOhSnZoNpNeM3YCM+Y4PGUybNS2ZJY9VYVVSQTONWQ9PWPlPsSeTTPUWXQANhbdQCYxOpTKVXZRQ1OEOUTnbVSJTwaBQRYBRaO+W2WOR9aaSqOOR5OZQTaSW0RdOmUWYISpVjX9YobnRnSbT+auT5R0WHZ4VwUXP0YyUOa9V3TgPKVfThQFYiadULQWP2PtXuWLaZVuZFSPUUYAXyV5RoSKWNR8WlQBWjbTaLZfaQaqVvRIWQWBTiUrZtSLbZSUS3bvW/TBS1WsX3RWYmWZV9XVXhUkbsbqXPW7ZMS9UnRSakZYUbZAZrRfYpYKT7aWa3VRVDbcTzTpTLawW6TcVlSXTDY0VAZPbCSvYXTNYjZEUiY2UlUNS4aKbyT6TbUvX0UtUTZHWnaCbpbRX7TlWUV+T9aTU5T1T2YPUCZLbfbMaIXTXDXqZ1XFU/YJVpVmXGaAX5YzZSXHZ8bwW+XvVka6YRXmVUXbbGXzZWZ5biXBXwV4aHa5aRYvWcZjbhWWbKZdZqZcXsZvayYZZ0XNXfbQYhaVXnZxaMY+YVafYrbrYqa7Y8Y/apbtbYbDb0a2bjagaGaUbzavbBbx',
  },
  Ru: {
    degree: 4060,
    bCycles: [
      [1, 32],
      [2, 30],
      [4, 992],
    ],
    a: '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',
  },
};

/** Decode the stored pair `(a, b)` of `name` into an explicit permutation representation. */
export function sporadicRepresentation(
  name: MaterializedSporadicName
): Pick<PermutationGroup, 'degree' | 'generators'> {
  const { degree, bCycles, a } = PACKED[name];
  const width = degree > 64 ? 2 : 1;
  const paired = new Uint8Array(degree);
  const aCycles: number[][] = [];
  let pos = 0;
  for (let x = 0; x < degree; x++) {
    if (paired[x] === 1) continue;
    let y = 0;
    for (let k = 0; k < width; k++) y = y * 64 + DIGITS.indexOf(a.charAt(pos++));
    paired[y] = 1;
    if (y !== x) aCycles.push([x, y]);
  }
  const bList: number[][] = [];
  let start = 0;
  for (const [length, count] of bCycles) {
    for (let c = 0; c < count; c++, start += length) {
      if (length > 1) bList.push(Array.from({ length }, (_, i) => start + i));
    }
  }
  return { degree, generators: [cycles(aCycles), cycles(bList)] };
}
