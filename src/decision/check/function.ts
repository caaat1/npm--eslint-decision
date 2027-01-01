import { isDeepStrictEqual } from 'node:util'

import { ESLint, type Linter } from 'eslint'

import type { ProjectBuildSubject } from '../../project/build/subject/type.ts'
import { buildProjectConfig } from '../../project/config/build/function.ts'
import { splitRuleEntry } from '../../rule/entry/split/function.ts'
import type { RuleEntry } from '../../rule/entry/type.ts'
import { compareRules } from '../../rules/compare/function.ts'
import { readRulesEntry } from '../../rules/entry/read/function.ts'
import { readRules } from '../../rules/read/function.ts'
import type { Rules } from '../../rules/type.ts'
import type { Decision } from '../type.ts'

import type { DecisionCheckOwned } from './owned/type.ts'
import type { DecisionCheckSubject } from './subject/type.ts'
import type { DecisionCheck } from './type.ts'
import type { DecisionCheckUndecided } from './undecided/type.ts'
import type { DecisionCheckUnowned } from './unowned/type.ts'

async function readEach(
  options: ESLint.Options,
  files: readonly string[]
): Promise<Linter.RulesRecord[]> {
  const eslint = new ESLint(options)
  return await Promise.all(
    files.map(async (file) => await readRules(eslint, file))
  )
}

function expect(cwd: string, declared: ProjectBuildSubject): ESLint.Options {
  return {
    cwd,
    overrideConfig: buildProjectConfig(declared),
    overrideConfigFile: true,
  }
}

function keepRule(config: Linter.Config, rule: string): Linter.Config {
  const entry = readRulesEntry(config.rules ?? {}, rule)
  if (entry === undefined) {
    return { ...config, rules: {} }
  }
  return { ...config, rules: { [rule]: entry } }
}

function listSample(rulesEach: readonly Rules[]): number[] {
  return rulesEach.map((rules) => rulesEach.indexOf(rules))
}

async function readRuleEach({
  cwd,
  declared,
  files,
  rule,
  sample,
}: Readonly<{
  cwd: string
  declared: ProjectBuildSubject
  files: readonly string[]
  rule: string
  sample: readonly number[]
}>): Promise<(Linter.RuleEntry | undefined)[]> {
  const eslint = new ESLint({
    cwd,
    overrideConfig: buildProjectConfig(declared).map((config) =>
      keepRule(config, rule)
    ),
    overrideConfigFile: true,
  })
  const entryBySample = new Map(
    await Promise.all(
      files
        .entries()
        .filter(([index]) => sample.at(index) === index)
        .map(async ([index, file]) => {
          const rules = await readRules(eslint, file)
          return [index, readRulesEntry(rules, rule)] as const
        })
    )
  )
  return sample.map((index) => entryBySample.get(index))
}

function without(
  { decision, layer }: DecisionCheckSubject,
  removed: Decision
): ProjectBuildSubject {
  return {
    decision: decision.filter((each) => each !== removed),
    layer: layer.map((each) => ({
      ...each,
      decision: each.decision.filter((one) => one !== removed),
    })),
  }
}

function isOn(entry: RuleEntry | undefined): boolean {
  if (entry === undefined) {
    return false
  }
  const [severity] = splitRuleEntry(entry)
  return severity !== 0 && severity !== 'off'
}

function findUnowned({
  decision,
  files,
  withIt,
  withoutIt,
}: Readonly<{
  decision: Decision
  files: readonly string[]
  withIt: readonly Rules[]
  withoutIt: readonly (RuleEntry | undefined)[]
}>): DecisionCheckUnowned[] {
  if (decision.kind !== 'handover') {
    return []
  }
  return files.flatMap((file, index) => {
    const rules = withIt.at(index) ?? {}
    const isHandedOver =
      isOn(withoutIt.at(index)) && !isOn(readRulesEntry(rules, decision.rule))
    const isOwned = isOn(readRulesEntry(rules, decision.by))
    if (isHandedOver && !isOwned) {
      return { decision, file }
    }
    return []
  })
}

function isSuperseded(
  owned: readonly DecisionCheckOwned[],
  index: number
): boolean {
  const current = owned.at(index)
  if (current === undefined) {
    return false
  }
  return owned
    .slice(index + 1)
    .some(
      ({ decision, owner }) =>
        owner !== current.owner && decision.rule === current.decision.rule
    )
}

function listOwned({
  decision,
  layer,
}: DecisionCheckSubject): DecisionCheckOwned[] {
  return [
    ...layer.flatMap((each, owner) =>
      each.decision.map((record) => ({ decision: record, owner }))
    ),
    ...decision.map((record) => ({ decision: record, owner: layer.length })),
  ]
}

export async function checkDecision(
  subject: DecisionCheckSubject
): Promise<DecisionCheck> {
  const { actual, cwd, files } = subject
  const [expected, found] = await Promise.all([
    readEach(expect(cwd, subject), files),
    readEach(actual, files),
  ])
  const undecided: DecisionCheckUndecided[] = files.flatMap((file, index) =>
    compareRules(expected.at(index) ?? {}, found.at(index) ?? {}).map(
      (difference) => ({ difference, file })
    )
  )
  const owned = listOwned(subject)
  const every = owned.map(({ decision }) => decision)
  const sample = listSample(expected)
  const rest = await Promise.all(
    every.map(
      async (decision) =>
        await readRuleEach({
          cwd,
          declared: without(subject, decision),
          files,
          rule: decision.rule,
          sample,
        })
    )
  )
  return {
    stale: every.filter(
      (decision, index) =>
        isDeepStrictEqual(
          rest.at(index),
          expected.map((rules) => readRulesEntry(rules, decision.rule))
        ) && !isSuperseded(owned, index)
    ),
    undecided,
    unowned: every.flatMap((decision, index) =>
      findUnowned({
        decision,
        files,
        withIt: expected,
        withoutIt: rest.at(index) ?? [],
      })
    ),
  }
}
