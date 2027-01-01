export function readRulesEntry<T_Entry>(
  rules: Readonly<Partial<Record<string, T_Entry>>>,
  rule: string
): T_Entry | undefined {
  const found: TypedPropertyDescriptor<T_Entry> | undefined =
    Object.getOwnPropertyDescriptor(rules, rule)
  return found?.value
}
