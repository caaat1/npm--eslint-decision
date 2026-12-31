import { isDeepStrictEqual } from 'node:util'

import type { Linter } from 'eslint'

import { splitRuleEntry } from '../../rule/entry/split/function.ts'
import type { RuleEntry } from '../../rule/entry/type.ts'
import type { RulesDifference } from '../difference/type.ts'
import { readRulesEntry } from '../entry/read/function.ts'
import type { Rules } from '../type.ts'

const severity = { error: 2, off: 0, warn: 1 } as const

function readSeverity(level: Linter.RuleSeverity): Linter.Severity {
  if (level === 'error') {
    return severity.error
  }
  if (level === 'off') {
    return severity.off
  }
  if (level === 'warn') {
    return severity.warn
  }
  return level
}

function normalize(entry: RuleEntry | undefined): readonly unknown[] {
  if (entry === undefined) {
    return [0]
  }
  const [level, ...options] = splitRuleEntry(entry)
  const number = readSeverity(level)
  if (number === severity.off) {
    return [0]
  }
  return [number, ...options]
}

export function compareRules(
  expected: Rules,
  actual: Rules
): RulesDifference[] {
  const ids = new Set([...Object.keys(expected), ...Object.keys(actual)])
  return [...ids]
    .toSorted((left, right) => left.localeCompare(right))
    .flatMap((rule) => {
      const want = readRulesEntry(expected, rule) ?? 'off'
      const have = readRulesEntry(actual, rule) ?? 'off'
      if (isDeepStrictEqual(normalize(want), normalize(have))) {
        return []
      }
      return { actual: have, expected: want, rule }
    })
}
