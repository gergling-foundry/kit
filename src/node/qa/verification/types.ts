import { resolve } from "node:path";
import z from "zod";

export const verifyProposalOptionsSchema = z.object({
  allowFailingTests: z.boolean().default(false)
    .describe('Keep file on disk and mark ready for a Draft PR even if Vitest assertions fail (default: false)'),
  maxLineDelta: z.number().default(120)
    .describe('Maximum allowed line-count change relative to the existing file (default: 120)'),
  maxLines: z.number().default(250)
    .describe('Maximum total lines allowed in the generated file (default: 250)'),
  rootDir: z.string().default(process.cwd())
    .describe('Root directory of the repository (defaults to process.cwd())'),
  rollbackOnFailure: z.boolean().default(true)
    .describe('Rollback if any of the verification steps fail'),
  runTests: z.boolean().default(true)
    .describe('Whether to run Vitest after tsc passes (default: true)'),
  tsconfigPath: z.string().default('tsconfig.json')
    .describe(`Path to tsconfig.json relative to rootDir (defaults to 'tsconfig.json')`),
}).transform(({ rootDir, ...options }) => ({
  ...options,
  rootDir: resolve(rootDir),
}));
export type VerifyProposalOptions = z.input<typeof verifyProposalOptionsSchema>;

export type VerificationResult = (
  | {
    draft: boolean;
    ok: true;
    lineCount: number;
    lineDelta: number;
    targetOutputPath: string;
    testDetails?: string;
  }
  | {
    details?: string;
    ok: false;
    reason: string;
    stage: 'empty-output' | 'size-limit' | 'typecheck' | 'tests';
  }
);
