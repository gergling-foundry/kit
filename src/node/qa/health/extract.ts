import { ActionableTask, buildHealthQueue, FileHealth } from "@/schema";
import { HealthExtractConfig } from "./types";
import { resolve } from "node:path";
import { extractTscDiagnostics } from "./tsc";
import { readCoverage } from "./coverage";

export interface HealthReport {
  generatedAt: string;
  rootDir: string;
  summary: {
    totalFiles: number;
    filesWithTypeErrors: number;
    actionableTasks: number;
    overallBranchPct: number | null;
  };
  files: FileHealth[];
  tasks: ActionableTask[];
}

/**
 * Extracts TypeScript diagnostics and Vitest coverage from disk and produces
 * a unified, priority-ranked health report.
 */
export async function extractLocalHealthReport(
  config: HealthExtractConfig = {}
): Promise<HealthReport> {
  const rootDir = resolve(config.rootDir ?? process.cwd());

  // 1. Extract tsc diagnostics
  const { signals, tscDiagnostics } = await extractTscDiagnostics(
    { ...config, rootDir }
  );

  // 2. Extract coverage summary (gracefully handles missing coverage file)
  const coverageSummary = await readCoverage(rootDir, config.coverageSummaryPath);

  // 3. Merge and rank via @gergling-foundry/kit/schema
  const { files, tasks } = buildHealthQueue(tscDiagnostics, coverageSummary, {
    minBranchCoverage: config.minBranchCoverage,
    ignorePatterns: config.ignorePatterns,
    signals
  });

  return {
    generatedAt: new Date().toISOString(),
    rootDir,
    summary: {
      totalFiles: files.length,
      filesWithTypeErrors: files.filter((f) => f.tscErrors.length > 0).length,
      actionableTasks: tasks.length,
      overallBranchPct: coverageSummary.total?.branches.pct ?? null,
    },
    files,
    tasks,
  };
}
