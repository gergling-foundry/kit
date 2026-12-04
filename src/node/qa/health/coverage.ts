import { resolve } from 'node:path';
import { parseCoverageSummary, ParsedCoverageSummary } from "@/schema";
import { fileExists, readFileAsync } from '@/node/file';

export const readCoverage = async (
  rootDir: string, coverageSummaryPath?: string
): Promise<ParsedCoverageSummary> => {
  const coverageFile = resolve(
    rootDir,
    coverageSummaryPath ?? 'coverage/coverage-summary.json'
  );
  const exists = await fileExists(coverageFile);
  if (!exists) return { total: null, files: {} };
  const rawJson = JSON.parse(await readFileAsync(coverageFile));
  return parseCoverageSummary(rawJson, rootDir);
};
