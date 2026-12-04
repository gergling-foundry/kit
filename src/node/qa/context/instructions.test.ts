import { describe, it, expect } from 'vitest';
import { taskInstructions } from './instructions';

describe('taskInstructions', () => {
  it('generates instructions for fix-types tasks', () => {
    const result = taskInstructions({
      kind: 'fix-types',
      filePath: 'src/core/example.ts',
      targetOutputPath: 'src/core/example.ts',
    });

    expect(result).toBe(
      [
        '<instructions>',
        'Fix all TypeScript compiler errors listed in <diagnostics> inside src/core/example.ts.',
        'Return the COMPLETE, corrected TypeScript file for src/core/example.ts.',
        'Output ONLY raw TypeScript code—no JSON, no markdown fences, and no explanations.',
        '</instructions>',
      ].join('\n'),
    );
  });

  it('generates instructions for improve-coverage tasks', () => {
    const result = taskInstructions({
      kind: 'improve-coverage',
      filePath: 'src/core/example.ts',
      targetOutputPath: 'src/core/example.test.ts',
    });

    expect(result).toBe(
      [
        '<instructions>',
        'Write a complete Vitest unit test suite for src/core/example.ts to cover all branches and edge cases.',
        "Import test helpers from 'vitest' (import { describe, it, expect } from 'vitest';).",
        "Import the functions under test from 'src/core/example.ts' using a relative path.",
        'Return the COMPLETE TypeScript test file for src/core/example.test.ts.',
        'Output ONLY raw TypeScript code—no JSON, no markdown fences, and no explanations.',
        '</instructions>',
      ].join('\n'),
    );
  });

  it('preserves distinct filePath and targetOutputPath values for fix-types', () => {
    const result = taskInstructions({
      kind: 'fix-types',
      filePath: 'src/input.ts',
      targetOutputPath: 'dist/output.ts',
    });

    expect(result).toContain('inside src/input.ts.');
    expect(result).toContain('for dist/output.ts.');
  });
});
