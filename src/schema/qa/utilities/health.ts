import {
  ActionableTask,
  BuildHealthOptions,
  buildHealthOptionsSchema,
  FileHealth,
  ParsedCoverageSummary,
  TscDiagnostic
} from '../types'
import { compareActionableTasks, transformFileHealthMap } from '../health';

const testSomePatterns = (
  patterns: RegExp[]
) => (filePath: string) => patterns.some((pattern) => pattern.test(filePath));

/**
 * Merges tsc diagnostics and coverage summaries into per-file health records
 * and returns a priority-ordered queue of single-file AI tasks.
 */
export function buildHealthQueue(
  tscDiagnostics: TscDiagnostic[],
  coverageSummary: ParsedCoverageSummary,
  options: BuildHealthOptions = {}
): { files: FileHealth[]; tasks: ActionableTask[] } {
  const {
    ignorePatterns, minBranchCoverage, signals, testPatterns
  } = buildHealthOptionsSchema.decode(options);

  const isIgnored = testSomePatterns(ignorePatterns);
  const isTestPattern = testSomePatterns(testPatterns);

  const fileMap = transformFileHealthMap(
    { coverageSummary, signals, tscDiagnostics }
  );

  const files = Array.from(Object.values(fileMap)).sort(
    (a, b) => a.filePath.localeCompare(b.filePath)
  );

  const tasks = files.reduce((tasks, { filePath, ...file }): ActionableTask[] => {
    if (isIgnored(filePath)) return tasks;

    // Gate 1: Type errors block test generation for this file
    if (file.tscErrors.length > 0) return [
      ...tasks, {
        filePath, kind: 'fix-types', priority: 1,
        reason: `${file.tscErrors.length} TypeScript error(s) must be resolved before testing.`,
        diagnostics: file.tscErrors,
      }
    ];

    if (isTestPattern(filePath)) return tasks;

    // Gate 2: Only suggest coverage improvements if the file compiles cleanly
    if (file.coverage && file.coverage.branches.pct < minBranchCoverage) return [
      ...tasks, {
        ...file,
        filePath, kind: 'improve-coverage', priority: 2,
        reason: `Branch coverage is ${file.coverage.branches.pct}% (target: ${minBranchCoverage}%).`,
        branchPct: file.coverage.branches.pct,
        linePct: file.coverage.lines.pct,
      }
    ];

    return tasks;
  }, []).sort(compareActionableTasks.run);

  return { files, tasks };
}
