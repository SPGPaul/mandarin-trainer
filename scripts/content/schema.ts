// A tiny structural schema for the content YAML: just enough to report precise
// `file` + `at` errors before the content rules run on well-formed data.

export type Report = (at: string, message: string) => void
export type Schema = (value: unknown, at: string, report: Report) => void

const join = (at: string, key: string | number) =>
  typeof key === 'number' ? `${at}[${key}]` : at ? `${at}.${key}` : key

export const string: Schema = (value, at, report) => {
  if (typeof value !== 'string' || value.trim() === '') report(at, 'must be a non-empty string')
}

export const integer: Schema = (value, at, report) => {
  if (!Number.isInteger(value) || (value as number) < 0) report(at, 'must be a whole number ≥ 0')
}

export const boolean: Schema = (value, at, report) => {
  if (typeof value !== 'boolean') report(at, 'must be true or false')
}

export function oneOf(values: readonly unknown[]): Schema {
  return (value, at, report) => {
    if (!values.includes(value)) report(at, `must be one of ${values.map((v) => JSON.stringify(v)).join(', ')}`)
  }
}

export function list(element: Schema, { min = 0 } = {}): Schema {
  return (value, at, report) => {
    if (!Array.isArray(value)) return report(at, 'must be a list')
    if (value.length < min) report(at, `must have at least ${min === 1 ? 'one entry' : `${min} entries`}`)
    value.forEach((v, i) => element(v, join(at, i), report))
  }
}

/** Marks an object field as optional. */
export function optional(schema: Schema): Schema & { optional: true } {
  return Object.assign((value: unknown, at: string, report: Report) => schema(value, at, report), { optional: true as const })
}

export function object(shape: Record<string, Schema & { optional?: true }>): Schema {
  return (value, at, report) => {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return report(at, 'must be a mapping')
    const record = value as Record<string, unknown>
    for (const [key, schema] of Object.entries(shape)) {
      if (record[key] === undefined) {
        if (!schema.optional) report(join(at, key), 'required')
      } else schema(record[key], join(at, key), report)
    }
    for (const key of Object.keys(record)) {
      if (!(key in shape)) report(join(at, key), `unknown field (expected ${Object.keys(shape).join(', ')})`)
    }
  }
}
