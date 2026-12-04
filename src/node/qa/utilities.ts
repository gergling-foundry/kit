import { resolve } from "node:path";
import { ActionableTask } from "@/schema";
import {
  assertWithinRoot,
  readFileAsync,
  resolveTargetOutputPath
} from "@/node/file";
import { execFileAsync } from "../lib";

export const readTarget = async ({
  rootDir,
  task,
}: {
  rootDir: string;
  task: ActionableTask;
}) => {
  const targetAbs = assertWithinRoot(rootDir, resolve(rootDir, task.filePath));
  const targetContent = await readFileAsync(targetAbs);
  const targetOutputPath = resolveTargetOutputPath(task);
  return { targetAbs, targetContent, targetOutputPath };
};


/**
 * Runs `tsc --noEmit --pretty false` and returns stdout/stderr even when type errors exist.
 */
export async function executeTsc(rootDir: string, tsconfigPath: string): Promise<string> {
  const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  try {
    const { stdout, stderr } = await execFileAsync(
      npxCmd,
      ['tsc', '--noEmit', '--pretty', 'false', '-p', tsconfigPath],
      { cwd: rootDir, shell: process.platform === 'win32' }
    );
    return `${stdout}\n${stderr}`;
  } catch (err: unknown) {
    // tsc exits with code 1 or 2 when type errors are found; extract its output safely
    if (err && typeof err === 'object' && 'stdout' in err) {
      const execErr = err as { stdout?: string; stderr?: string };
      return `${execErr.stdout ?? ''}\n${execErr.stderr ?? ''}`;
    }
    throw err;
  }
}