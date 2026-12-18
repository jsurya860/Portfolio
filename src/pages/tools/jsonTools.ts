/* Small, dependency-free JSON helpers for the JSON & API Response Checker. */

export type Json = null | boolean | number | string | Json[] | { [k: string]: Json };

export function parseJson(text: string): { value?: Json; error?: string } {
  if (!text.trim()) return { error: 'Empty input' };
  try {
    return { value: JSON.parse(text) as Json };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const m = /position (\d+)/.exec(msg);
    if (m) {
      const pos = Number(m[1]);
      const before = text.slice(0, pos);
      const line = before.split('\n').length;
      const col = pos - before.lastIndexOf('\n');
      return { error: `${msg} (line ${line}, column ${col})` };
    }
    return { error: msg };
  }
}

const typeOf = (v: Json): string => {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  if (typeof v === 'number') return Number.isInteger(v) ? 'integer' : 'number';
  return typeof v;
};

const matchesType = (v: Json, t: string) => {
  const actual = typeOf(v);
  return actual === t || (t === 'number' && actual === 'integer');
};

type Schema = {
  type?: string | string[];
  properties?: Record<string, Schema>;
  required?: string[];
  additionalProperties?: boolean | Schema;
  items?: Schema;
  minItems?: number;
  maxItems?: number;
  uniqueItems?: boolean;
  enum?: Json[];
  const?: Json;
  minimum?: number;
  maximum?: number;
  exclusiveMinimum?: number;
  exclusiveMaximum?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  format?: string;
  anyOf?: Schema[];
  oneOf?: Schema[];
  allOf?: Schema[];
  nullable?: boolean;
};

const FORMATS: Record<string, RegExp> = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  uri: /^[a-z][a-z0-9+.-]*:\/\/\S+$/i,
  'date-time': /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/,
  date: /^\d{4}-\d{2}-\d{2}$/,
  uuid: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
};

/**
 * Validates the common JSON Schema keywords (draft-07 style). Unknown keywords
 * are ignored, which is what most API contract checks need.
 */
export function validate(value: Json, schema: Schema, path = '$'): string[] {
  const errors: string[] = [];
  if (!schema || typeof schema !== 'object') return errors;

  if (schema.nullable && value === null) return errors;

  if (schema.type) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!types.some((t) => matchesType(value, t))) {
      errors.push(`${path}: expected ${types.join(' or ')}, got ${typeOf(value)}`);
      return errors;
    }
  }
  if (schema.const !== undefined && JSON.stringify(schema.const) !== JSON.stringify(value)) {
    errors.push(`${path}: must equal ${JSON.stringify(schema.const)}`);
  }
  if (schema.enum && !schema.enum.some((e) => JSON.stringify(e) === JSON.stringify(value))) {
    errors.push(`${path}: ${JSON.stringify(value)} is not one of ${schema.enum.map((e) => JSON.stringify(e)).join(', ')}`);
  }

  if (typeof value === 'number') {
    if (schema.minimum !== undefined && value < schema.minimum) errors.push(`${path}: ${value} < minimum ${schema.minimum}`);
    if (schema.maximum !== undefined && value > schema.maximum) errors.push(`${path}: ${value} > maximum ${schema.maximum}`);
    if (schema.exclusiveMinimum !== undefined && value <= schema.exclusiveMinimum) errors.push(`${path}: ${value} must be > ${schema.exclusiveMinimum}`);
    if (schema.exclusiveMaximum !== undefined && value >= schema.exclusiveMaximum) errors.push(`${path}: ${value} must be < ${schema.exclusiveMaximum}`);
  }

  if (typeof value === 'string') {
    const len = [...value].length;
    if (schema.minLength !== undefined && len < schema.minLength) errors.push(`${path}: length ${len} < minLength ${schema.minLength}`);
    if (schema.maxLength !== undefined && len > schema.maxLength) errors.push(`${path}: length ${len} > maxLength ${schema.maxLength}`);
    if (schema.pattern) {
      try {
        if (!new RegExp(schema.pattern, 'u').test(value)) errors.push(`${path}: does not match pattern ${schema.pattern}`);
      } catch {
        errors.push(`${path}: schema pattern is not a valid regex`);
      }
    }
    if (schema.format && FORMATS[schema.format] && !FORMATS[schema.format].test(value)) {
      errors.push(`${path}: not a valid ${schema.format}`);
    }
  }

  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) errors.push(`${path}: ${value.length} items < minItems ${schema.minItems}`);
    if (schema.maxItems !== undefined && value.length > schema.maxItems) errors.push(`${path}: ${value.length} items > maxItems ${schema.maxItems}`);
    if (schema.uniqueItems) {
      const seen = new Set(value.map((v) => JSON.stringify(v)));
      if (seen.size !== value.length) errors.push(`${path}: items must be unique`);
    }
    if (schema.items) value.forEach((v, i) => errors.push(...validate(v, schema.items!, `${path}[${i}]`)));
  }

  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const key of schema.required ?? []) {
      if (!(key in value)) errors.push(`${path}: missing required property "${key}"`);
    }
    const props = schema.properties ?? {};
    for (const [k, v] of Object.entries(value)) {
      if (props[k]) errors.push(...validate(v, props[k], `${path}.${k}`));
      else if (schema.additionalProperties === false) errors.push(`${path}: unexpected property "${k}"`);
      else if (typeof schema.additionalProperties === 'object') errors.push(...validate(v, schema.additionalProperties, `${path}.${k}`));
    }
  }

  if (schema.allOf) schema.allOf.forEach((s) => errors.push(...validate(value, s, path)));
  if (schema.anyOf && !schema.anyOf.some((s) => validate(value, s, path).length === 0)) {
    errors.push(`${path}: does not match any of the allowed shapes (anyOf)`);
  }
  if (schema.oneOf) {
    const n = schema.oneOf.filter((s) => validate(value, s, path).length === 0).length;
    if (n !== 1) errors.push(`${path}: must match exactly one shape (oneOf), matched ${n}`);
  }
  return errors;
}

/** Builds a starter schema from an example response: types + all keys required. */
export function inferSchema(value: Json): Schema {
  const t = typeOf(value);
  if (t === 'array') {
    const arr = value as Json[];
    return arr.length ? { type: 'array', items: inferSchema(arr[0]) } : { type: 'array' };
  }
  if (t === 'object') {
    const obj = value as Record<string, Json>;
    const properties: Record<string, Schema> = {};
    for (const [k, v] of Object.entries(obj)) properties[k] = inferSchema(v);
    return { type: 'object', properties, required: Object.keys(obj) };
  }
  return { type: t };
}

export interface DiffLine {
  kind: 'added' | 'removed' | 'changed';
  path: string;
  before?: string;
  after?: string;
}

const show = (v: Json | undefined) => (v === undefined ? '' : JSON.stringify(v));

/** Structural diff by path. Arrays are compared index by index. */
export function diff(a: Json | undefined, b: Json | undefined, path = '$', out: DiffLine[] = []): DiffLine[] {
  if (a === undefined && b !== undefined) {
    out.push({ kind: 'added', path, after: show(b) });
    return out;
  }
  if (b === undefined && a !== undefined) {
    out.push({ kind: 'removed', path, before: show(a) });
    return out;
  }
  const ta = typeOf(a as Json);
  const tb = typeOf(b as Json);
  if (ta === 'object' && tb === 'object') {
    const oa = a as Record<string, Json>;
    const ob = b as Record<string, Json>;
    const keys = Array.from(new Set([...Object.keys(oa), ...Object.keys(ob)]));
    for (const k of keys) diff(oa[k], ob[k], `${path}.${k}`, out);
    return out;
  }
  if (ta === 'array' && tb === 'array') {
    const aa = a as Json[];
    const ab = b as Json[];
    for (let i = 0; i < Math.max(aa.length, ab.length); i++) diff(aa[i], ab[i], `${path}[${i}]`, out);
    return out;
  }
  if (JSON.stringify(a) !== JSON.stringify(b)) out.push({ kind: 'changed', path, before: show(a), after: show(b) });
  return out;
}
