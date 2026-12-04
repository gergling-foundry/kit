import { normaliseFilePath } from '@/core';
import { resolveLocalTsImport } from '@/node/file';
import { FileStaticSignals } from '@/schema';
import { readdir, readFile } from 'node:fs/promises';
import { relative, resolve } from 'node:path';

const RELATIVE_IMPORT_REGEX =
  /(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"](?<specifier>\.[^'"]+)['"]/g;

const ASYNC_INDICATOR_REGEX = /\basync\s+(?:function|\(|[a-zA-Z0-9_$]+\s*=>)|:\s*Promise</;

async function collectTsFiles(dirAbs: string): Promise<string[]> {
  const entries = await readdir(dirAbs, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = resolve(dirAbs, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectTsFiles(fullPath)));
    } else if (
      entry.isFile() &&
      entry.name.endsWith('.ts') &&
      !entry.name.endsWith('.test.ts') &&
      !entry.name.endsWith('.spec.ts')
    ) {
      files.push(fullPath);
    }
  }
  return files;
}

/**
 * Scans `srcDir` to determine which files use async patterns and how many
 * other source modules import each file.
 */
export async function analyzeSourceSignals(
  rootDir: string,
  srcSubdir = 'src'
): Promise<Record<string, FileStaticSignals>> {
  const absRoot = resolve(rootDir);
  const absSrc = resolve(absRoot, srcSubdir);
  const tsFiles = await collectTsFiles(absSrc);

  const signals: Record<string, FileStaticSignals> = {};

  for (const fileAbs of tsFiles) {
    const relPath = normaliseFilePath(relative(absRoot, fileAbs));
    signals[relPath] = { importedByCount: 0, isAsync: false };
  }

  for (const fileAbs of tsFiles) {
    const relPath = normaliseFilePath(relative(absRoot, fileAbs));
    const content = await readFile(fileAbs, 'utf8');

    if (signals[relPath]) {
      signals[relPath].isAsync = ASYNC_INDICATOR_REGEX.test(content);
    }

    const seenTargets = new Set<string>();
    for (const match of content.matchAll(RELATIVE_IMPORT_REGEX)) {
      const specifier = match.groups?.specifier;
      if (!specifier) continue;

      const resolvedAbs = await resolveLocalTsImport(fileAbs, specifier, absRoot);
      if (!resolvedAbs || resolvedAbs === fileAbs || seenTargets.has(resolvedAbs)) {
        continue;
      }
      seenTargets.add(resolvedAbs);

      const targetRel = normaliseFilePath(relative(absRoot, resolvedAbs));
      if (signals[targetRel]) {
        signals[targetRel].importedByCount += 1;
      }
    }
  }

  return signals;
}
