import { BuildHealthOptions } from "@/schema";

export interface HealthExtractConfig extends Omit<BuildHealthOptions, 'signals'> {
  /** Root directory of the target repository (defaults to process.cwd()) */
  rootDir?: string;
  /** Source directory relative to rootDir to scan for static signals (defaults to 'src') */
  srcDir?: string;
  /** Path to tsconfig.json relative to rootDir (defaults to 'tsconfig.json') */
  tsconfigPath?: string;
  /** Path to coverage-summary.json relative to rootDir (defaults to 'coverage/coverage-summary.json') */
  coverageSummaryPath?: string;
  /** Whether to execute tsc as part of extraction (defaults to true) */
  runTsc?: boolean;
}
