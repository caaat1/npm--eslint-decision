import type { Decision } from '../../../decision/type.ts'
import { message } from '../../../message.ts'
import { hasProjectFinding } from '../finding/has/function.ts'
import type { ProjectCheck } from '../type.ts'

const { check: text } = message

function describeScope(files: readonly string[] | undefined): string {
  if (files === undefined) {
    return ''
  }
  return text.scope(files)
}

function describeStale({ files, kind, rule }: Decision): string {
  return text.stale.record({ kind, rule, scope: describeScope(files) })
}

function describeOutgrown({ files, kind, rule }: Decision): string {
  return text.outgrown.record({ kind, rule, scope: describeScope(files) })
}

function describeUndecided({ check }: ProjectCheck): string[] {
  const byChange = Map.groupBy(check.undecided, ({ difference }) =>
    JSON.stringify([difference.rule, difference.expected, difference.actual])
  )
  return byChange
    .values()
    .flatMap((group) => {
      const [first] = group
      if (first === undefined) {
        return []
      }
      const {
        difference: { actual, expected, rule },
      } = first
      return [
        text.undecided.change({
          actual: JSON.stringify(actual),
          expected: JSON.stringify(expected),
          files: group.map(({ file }) => file),
          rule,
        }),
      ]
    })
    .toArray()
}

function describeUnowned({ check }: ProjectCheck): string[] {
  const byHandover = Map.groupBy(check.unowned, ({ decision }) => decision)
  return [...byHandover].map(([{ by, rule }, group]) =>
    text.unowned.handover({ by, files: group.map(({ file }) => file), rule })
  )
}

function describeSection(title: string, body: readonly string[]): string[] {
  if (body.length === 0) {
    return []
  }
  return [title, ...body]
}

function describeClean(result: ProjectCheck): string[] {
  if (hasProjectFinding(result)) {
    return []
  }
  return [text.clean]
}

export function formatProjectCheck(
  result: ProjectCheck,
  command: string
): string {
  const { check, configFile, files, outgrown } = result
  const lines = [
    text.head({ command, configFile, count: files.length }),
    ...describeSection(text.undecided.title, describeUndecided(result)),
    ...describeSection(
      text.stale.title,
      check.stale.map((stale) => describeStale(stale))
    ),
    ...describeSection(
      text.outgrown.title,
      outgrown.map((decision) => describeOutgrown(decision))
    ),
    ...describeSection(text.unowned.title, describeUnowned(result)),
    ...describeClean(result),
  ]
  return `${lines.join('\n')}\n`
}
