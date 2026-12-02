import type { Level } from '../types';
import { day01 } from './day01';

export const LEVELS: Record<number, Level> = {
  1: day01,
};

export const BUILT_DAYS = Object.keys(LEVELS).length;
