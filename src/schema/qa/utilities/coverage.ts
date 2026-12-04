import { normaliseFilePath, ReducerStack } from "@/core";
import {
  FileCoverageEntry,
  ParsedCoverageSummary,
  RawCoverageSummarySchema
} from "../types";

const getCleanPath = (rawKey: string, normalisedPrefix?: string) => {
  const cleanPath = normaliseFilePath(rawKey);
  if (
    !normalisedPrefix || !cleanPath.startsWith(normalisedPrefix)
  ) return cleanPath;
  return cleanPath.slice(normalisedPrefix.length);
};

/**
 * Validates and normalizes `coverage-summary.json` into a clean map keyed by normalized file path.
 * Optionally strips a root directory prefix (e.g. `process.cwd()`) if Vitest emitted absolute paths.
 */
export const parseCoverageSummary = (
  input: unknown,
  rootPrefix?: string
): ParsedCoverageSummary => {
  const raw = RawCoverageSummarySchema.parse(input);
  const normalisedPrefix = rootPrefix
    ? `${normaliseFilePath(rootPrefix).replace(/\/$/, '')}/`
    : undefined;
  const pathCleaner = (rawKey: string) => getCleanPath(
    rawKey, normalisedPrefix
  );
  return ReducerStack.delta<
    ParsedCoverageSummary, [string, FileCoverageEntry]
  >(({ action: [rawKey, entry] }) => {
    if (rawKey === 'total') return { total: entry };

    const cleanPath = pathCleaner(rawKey);
    return { files: { [cleanPath]: entry } };
  }).reduce({ files: {}, total: null }, Object.entries(raw));
}
