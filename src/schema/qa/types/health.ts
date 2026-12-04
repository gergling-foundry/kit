import z from "zod";
import { TscDiagnosticSchema } from "./tsc";
import { FileCoverageEntrySchema } from "./coverage";

const importedByCount = z.number().int().nonnegative();
const isAsync = z.boolean();
const baseShape = { importedByCount, isAsync };

const fileStaticSignalsSchema = z.object(baseShape);

export type FileStaticSignals = z.infer<typeof fileStaticSignalsSchema>;

export const fileHealthSchema = z.object({
  coverage: FileCoverageEntrySchema.nullable().default(null),
  extraMetrics: z.record(z.string(), z.unknown()).default({}).describe(
    'Placeholder map for future signals (e.g. eslint, knip, complexity)'
  ),
  filePath: z.string(),
  importedByCount: importedByCount.default(0),
  isAsync: isAsync.default(false),
  tscErrors: z.array(TscDiagnosticSchema).default([]),
});

export type FileHealth = z.infer<typeof fileHealthSchema>;

export const ActionableTaskSchema = z.object({
  filePath: z.string(),
  reason: z.string(),
}).and(z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('fix-types'),
    priority: z.literal(1),
    diagnostics: z.array(TscDiagnosticSchema).min(1),
  }),
  z.object({
    ...baseShape,
    kind: z.literal('improve-coverage'),
    priority: z.literal(2),
    branchPct: z.number(),
    linePct: z.number(),
  }),
]));

export type ActionableTask = z.infer<typeof ActionableTaskSchema>;

const DEFAULT_IGNORES = [/\/index\.ts$/];
const DEFAULT_TEST_PATTERNS = [/\.test\.ts$/, /\.spec\.ts$/];

export const buildHealthOptionsSchema = z.object({
  ignorePatterns: z.array(z.instanceof(RegExp)).default(DEFAULT_IGNORES),
  minBranchCoverage: z.number().default(80),
  signals: z.record(z.string(), fileStaticSignalsSchema).default({}),
  testPatterns: z.array(z.instanceof(RegExp)).default(DEFAULT_TEST_PATTERNS),
});

export type BuildHealthOptions = z.input<typeof buildHealthOptionsSchema>;
