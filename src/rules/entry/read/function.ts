export function readRulesEntry<T_Entry>(
  rules: Readonly<Partial<Record<string, T_Entry>>>,
  rule: string
): T_Entry | undefined {
  const found = Object.entries(rules).find(([name]) => name === rule)
  if (found === undefined) {
    return undefined
  }
  const [, entry] = found
  return entry
}
