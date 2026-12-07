// UTM keys are appended to the URL unencoded, so only allow safe characters.
const VALID_KEY = /^utm_[a-z0-9_-]+$/

/**
 * Parse a comma-separated list of custom UTM tags into a params object.
 *
 * Format: `key=value,key=value`, e.g. `utm_campaign=summer_sale,utm_content=banner`.
 * Keys without the `utm_` prefix get it added (`campaign=x` → `utm_campaign=x`).
 * Whitespace around entries, keys and values is trimmed. Entries without a key
 * or a value, or with a key containing anything other than letters, digits,
 * `_` or `-`, are ignored. Later entries win over earlier ones with the same key.
 */
export function parseCustomUTMParams(input: string): Record<string, string> {
  const params: Record<string, string> = {}

  for (const entry of input.split(',')) {
    const separatorIndex = entry.indexOf('=')
    if (separatorIndex === -1) continue

    const rawKey = entry.slice(0, separatorIndex).trim().toLowerCase()
    const value = entry.slice(separatorIndex + 1).trim()
    if (!rawKey || !value) continue

    const key = rawKey.startsWith('utm_') ? rawKey : `utm_${rawKey}`
    if (!VALID_KEY.test(key)) continue

    params[key] = value
  }

  return params
}
