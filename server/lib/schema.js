// Tiny JSON-shape validator (no dependencies). Schemas are plain objects:
//   { type: 'object', required: ['a'], properties: { a: { type: 'string' } } }
//   { type: 'array', items: {...}, minItems, maxItems }   { type: 'number', min, max }   { enum: [...] }
// Returns a list of human-readable errors; [] means valid. Used to reject malformed LLM output
// before it ever reaches the UI (the retry prompt quotes these errors back to the model).
function validate(schema, value, at) {
  at = at || '$';
  const errs = [];
  if (!schema) return errs;
  if (value == null) { if (!schema.nullable) errs.push(`${at} is missing`); return errs; }
  if (schema.enum && !schema.enum.includes(value)) errs.push(`${at} must be one of ${schema.enum.join(', ')} (got ${JSON.stringify(value)})`);
  const t = schema.type;
  if (t === 'object') {
    if (typeof value !== 'object' || Array.isArray(value)) return [`${at} must be an object`];
    // a missing nullable field means null (models often omit "unknown" fields instead of sending null)
    (schema.required || []).forEach((k) => {
      const nullable = schema.properties && schema.properties[k] && schema.properties[k].nullable;
      if (value[k] == null && nullable) value[k] = null;
      else if (value[k] == null) errs.push(`${at}.${k} is required`);
    });
    Object.keys(schema.properties || {}).forEach((k) => { if (value[k] != null) errs.push(...validate(schema.properties[k], value[k], `${at}.${k}`)); });
  } else if (t === 'array') {
    if (!Array.isArray(value)) return [`${at} must be an array`];
    if (schema.minItems != null && value.length < schema.minItems) errs.push(`${at} needs at least ${schema.minItems} items`);
    if (schema.maxItems != null && value.length > schema.maxItems) errs.push(`${at} allows at most ${schema.maxItems} items`);
    value.forEach((v, i) => errs.push(...validate(schema.items, v, `${at}[${i}]`)));
  } else if (t === 'string') {
    if (typeof value !== 'string') errs.push(`${at} must be a string`);
  } else if (t === 'number') {
    if (typeof value !== 'number' || Number.isNaN(value)) errs.push(`${at} must be a number`);
    else {
      if (schema.min != null && value < schema.min) errs.push(`${at} must be ≥ ${schema.min}`);
      if (schema.max != null && value > schema.max) errs.push(`${at} must be ≤ ${schema.max}`);
    }
  } else if (t === 'boolean') {
    if (typeof value !== 'boolean') errs.push(`${at} must be true/false`);
  }
  return errs.slice(0, 12);
}

// Short aliases to keep schema definitions readable.
const S = {
  str: (o) => Object.assign({ type: 'string' }, o),
  num: (min, max) => ({ type: 'number', min, max }),
  bool: () => ({ type: 'boolean' }),
  arr: (items, minItems, maxItems) => ({ type: 'array', items, minItems, maxItems }),
  obj: (properties, required) => ({ type: 'object', properties, required: required || Object.keys(properties) }),
  oneOf: (...values) => ({ type: 'string', enum: values }),
};

// Renders a schema as a compact type sketch the model can follow.
function sketch(schema, indent) {
  indent = indent || '';
  if (!schema) return 'any';
  if (schema.enum) return schema.enum.map((v) => JSON.stringify(v)).join(' | ') + (schema.nullable ? ' | null' : '');
  if (schema.type === 'object') {
    const req = schema.required || [];
    const lines = Object.keys(schema.properties || {}).map((k) => `${indent}  "${k}"${req.includes(k) ? '' : '?'}: ${sketch(schema.properties[k], `${indent}  `)}`);
    return `{\n${lines.join(',\n')}\n${indent}}`;
  }
  if (schema.type === 'array') return `[ ${sketch(schema.items, indent)} ]${schema.minItems != null || schema.maxItems != null ? ` (${schema.minItems || 0}–${schema.maxItems || 'n'} items)` : ''}`;
  if (schema.type === 'number') return `number${schema.min != null ? ` ${schema.min}–${schema.max}` : ''}`;
  return (schema.type || 'any') + (schema.nullable ? ' | null' : '');
}

module.exports = { validate, sketch, S };
