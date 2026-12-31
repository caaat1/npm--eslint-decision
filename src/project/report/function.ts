import { packageName } from '../../package/name/const.ts'
import { hasProjectFinding } from '../check/finding/has/function.ts'
import { formatProjectCheck } from '../check/format/function.ts'
import { checkProject } from '../check/function.ts'
import { formatProjectDisable } from '../disable/format/function.ts'
import { listProjectDisable } from '../disable/list/function.ts'
import { projectExport } from '../export/const.ts'

import type { ProjectReportSubject } from './subject/type.ts'
import type { ProjectReport } from './type.ts'

export async function reportProject({
  command = packageName,
  cwd,
  exportName = projectExport,
}: ProjectReportSubject): Promise<ProjectReport> {
  const result = await checkProject(cwd, exportName)
  const disable = await listProjectDisable({ cwd, files: result.files })
  return {
    isPassed: !hasProjectFinding(result),
    text: formatProjectCheck(result, command) + formatProjectDisable(disable),
  }
}
