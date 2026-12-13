/**
 * Minimal SemVer range evaluation for the plugin's `engines.dsh` declaration.
 *
 * DSH gates a plugin with `semver.satisfies(runtime, engines.dsh,
 * { includePrerelease: true })`, and dsh-market evaluates the same declaration
 * the same way. The repository ships no dependencies, so this module covers the
 * comparator forms the declaration actually uses — `||` sets of `>=`, `>`,
 * `<=`, `<`, `^`, `~` and exact versions — and throws on anything else instead
 * of guessing. `scripts/check.mjs` and `scripts/compat.mjs` use it, and
 * `scripts/range.test.mjs` pins the behaviour.
 *
 * @module version-range
 */

const SEMVER = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/

/**
 * Parse one exact version.
 * @param value - the candidate string.
 * @returns `{ major, minor, patch, pre }`, or null when it is not a SemVer.
 */
export const parseVersion = (value) => {
  if (typeof value !== 'string') return null
  const match = SEMVER.exec(value.trim())
  if (match === null) return null
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    pre: match[4] === undefined ? [] : match[4].split('.'),
  }
}

const compareIdentifier = (left, right) => {
  const leftNumeric = /^\d+$/.test(left)
  const rightNumeric = /^\d+$/.test(right)
  if (leftNumeric && rightNumeric) return Number(left) - Number(right)
  if (leftNumeric) return -1
  if (rightNumeric) return 1
  return left < right ? -1 : left > right ? 1 : 0
}

/**
 * Compare two parsed versions the way SemVer orders them.
 * @param left - a parsed version.
 * @param right - a parsed version.
 * @returns a negative, zero, or positive number.
 */
export const compareVersions = (left, right) => {
  for (const key of ['major', 'minor', 'patch']) {
    if (left[key] !== right[key]) return left[key] - right[key]
  }
  if (left.pre.length === 0 && right.pre.length === 0) return 0
  if (left.pre.length === 0) return 1
  if (right.pre.length === 0) return -1
  const length = Math.max(left.pre.length, right.pre.length)
  for (let index = 0; index < length; index += 1) {
    const a = left.pre[index]
    const b = right.pre[index]
    if (a === undefined) return -1
    if (b === undefined) return 1
    const compared = compareIdentifier(a, b)
    if (compared !== 0) return compared
  }
  return 0
}

/** One comparator the declaration may use. */
const COMPARATOR = /^(>=|<=|>|<|\^|~)?(.+)$/

/**
 * Expand one comparator into plain `>=` / `<` bounds.
 * @param token - the comparator text, e.g. `^0.3.0-rc.1`.
 * @returns boundary strings.
 * @throws for forms this module does not implement.
 */
const expand = (token) => {
  const match = COMPARATOR.exec(token)
  if (match === null) throw new Error(`unsupported range token ${JSON.stringify(token)}`)
  const operator = match[1] ?? ''
  const version = parseVersion(match[2])
  if (version === null) throw new Error(`unsupported range token ${JSON.stringify(token)}`)
  const text = match[2].trim()
  const ceiling = `${version.major}.${version.minor + 1}.0-0`
  if (operator === '^') {
    return version.major > 0
      ? [`>=${text}`, `<${version.major + 1}.0.0-0`]
      : [`>=${text}`, `<${ceiling}`]
  }
  if (operator === '~') return [`>=${text}`, `<${ceiling}`]
  return [`${operator}${text}`]
}

/**
 * Evaluate one comparator against a version.
 * @param comparator - `>=1.2.3`, `<1.3.0-0`, or an exact version.
 * @param version - the parsed candidate.
 * @returns whether the comparator holds.
 */
const test = (comparator, version) => {
  const match = /^(>=|<=|>|<)?(.+)$/.exec(comparator)
  const operator = match[1] ?? '='
  const target = parseVersion(match[2])
  if (target === null) throw new Error(`unsupported comparator ${JSON.stringify(comparator)}`)
  const compared = compareVersions(version, target)
  switch (operator) {
    case '>=': return compared >= 0
    case '<=': return compared <= 0
    case '>': return compared > 0
    case '<': return compared < 0
    default: return compared === 0
  }
}

/**
 * Evaluate a range the way the host gate does (prereleases admitted).
 * @param version - the running DSH version.
 * @param range - the declared `engines.dsh` range.
 * @returns whether the host admits the plugin.
 * @throws when the version or a comparator is malformed.
 */
export const satisfiesRange = (version, range) => {
  const candidate = parseVersion(version)
  if (candidate === null) throw new Error(`invalid dsh version ${JSON.stringify(version)}`)
  if (typeof range !== 'string' || range.trim() === '') throw new Error('empty dsh range')
  // Validate every set before answering: a trailing or empty alternative is a
  // malformed declaration, and a short-circuiting `some` would hide it.
  const sets = range.split('||').map((set) => {
    const tokens = set.trim().split(/\s+/).filter(Boolean)
    if (tokens.length === 0) throw new Error(`empty range set in ${JSON.stringify(range)}`)
    return tokens.flatMap(expand)
  })
  return sets.some((comparators) => comparators.every((comparator) => test(comparator, candidate)))
}
