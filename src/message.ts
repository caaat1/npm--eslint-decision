import { packageName } from './package/name/const.ts'

function countFile(count: number): string {
  return `${String(count)} file(s)`
}

function nameRecord({
  kind,
  rule,
  scope,
}: Readonly<{ kind: string; rule: string; scope: string }>): string {
  return `  ${kind} of ${rule}${scope}`
}

export const message = {
  check: {
    clean: 'every change is decided, no record is stale or outgrown',
    head: ({
      configFile,
      count,
    }: Readonly<{ configFile: string; count: number }>): string =>
      `${packageName}: ${configFile}, ${countFile(count)} checked`,
    outgrown: {
      record: (
        record: Readonly<{ kind: string; rule: string; scope: string }>
      ): string => `${nameRecord(record)}: the code no longer needs it`,
      title: 'outgrown:',
    },
    scope: (files: readonly string[]): string => ` (${files.join(', ')})`,
    stale: {
      record: (
        record: Readonly<{ kind: string; rule: string; scope: string }>
      ): string => `${nameRecord(record)}: changes nothing`,
      title: 'stale:',
    },
    undecided: {
      change: ({
        actual,
        expected,
        files,
        rule,
      }: Readonly<{
        actual: string
        expected: string
        files: readonly string[]
        rule: string
      }>): string =>
        `  ${rule}: expected ${expected}, found ${actual} in ` +
        `${countFile(files.length)}: ${files.join(', ')}`,
      title: 'undecided:',
    },
    unowned: {
      handover: ({
        by,
        files,
        rule,
      }: Readonly<{
        by: string
        files: readonly string[]
        rule: string
      }>): string =>
        `  ${rule} is handed over to ${by}, which is off in ` +
        `${countFile(files.length)}: ${files.join(', ')}`,
      title: 'unowned:',
    },
  },
  disable: {
    everyRule: '(every rule)',
    head: (count: number): string => `inline disables: ${String(count)}`,
    noReason: '(no reason)',
    none: 'inline disables: none',
    place: ({
      file,
      line,
      reason,
    }: Readonly<{ file: string; line: number; reason: string }>): string =>
      `    ${file}:${String(line)} ${reason}`,
    rule: ({
      count,
      rule,
    }: Readonly<{ count: number; rule: string }>): string =>
      `  ${rule} (${String(count)}):`,
  },
} as const
