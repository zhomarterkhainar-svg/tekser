import type { Dataset } from '../types';
import json from './test-data.json';

// JSON не хранит литеральные типы. Корректность значений проверяет tests/data.test.ts.
export const dataset = json as Dataset;
