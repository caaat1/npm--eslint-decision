import { message } from '../../../message.ts'
import type { ProjectDisable } from '../type.ts'

const { disable: text } = message

function listRule(disable: ProjectDisable): readonly string[] {
  if (disable.rule.length === 0) {
    return [text.everyRule]
  }
  return disable.rule
}

function describeReason(reason: string): string {
  if (reason === '') {
    return text.noReason
  }
  return reason
}

function describeRule(
  rule: string,
  entries: readonly Readonly<{ disable: ProjectDisable }>[]
): string[] {
  return [
    text.rule({ count: entries.length, rule }),
    ...entries.map(({ disable: { file, line, reason } }) =>
      text.place({ file, line, reason: describeReason(reason) })
    ),
  ]
}

export function formatProjectDisable(list: readonly ProjectDisable[]): string {
  if (list.length === 0) {
    return `${text.none}\n`
  }
  const byRule = Map.groupBy(
    list.flatMap((disable) =>
      listRule(disable).map((rule) => ({ disable, rule }))
    ),
    ({ rule }) => rule
  )
  const rules = byRule
    .keys()
    .toArray()
    .toSorted((left, right) => left.localeCompare(right))
  const lines = [
    text.head(list.length),
    ...rules.flatMap((rule) => describeRule(rule, byRule.get(rule) ?? [])),
  ]
  return `${lines.join('\n')}\n`
}
