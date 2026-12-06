import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { callChatTransformer } from '@/core';
import {
  applyAndVerifyProposal,
  extractLocalHealthReport,
  packTaskContext,
  writeFileAsync
} from '@/node';
import { getEnvVar } from './env';
import { createLocalHfTransformer } from '@/lib/huggingface';

const chatCompletionConfig = {
  baseUrl: getEnvVar('LLM_BASE_URL', 'http://localhost:11434/v1'),
  apiKey: getEnvVar('LLM_API_KEY', ''),
  model: getEnvVar('LLM_MODEL', 'qwen2.5-coder:1.5b'),
};

const transform = chatCompletionConfig.baseUrl
  ? (prompt: string) => {
    console.log('Using local:', chatCompletionConfig)
    return callChatTransformer(prompt, chatCompletionConfig);
  }
  : createLocalHfTransformer({
    model: 'onnx-community/Qwen2.5-Coder-1.5B-Instruct',
    dtype: 'q4',
  });

const report = await extractLocalHealthReport({ minBranchCoverage: 85 });
const [nextTask] = report.tasks;

if (!nextTask) {
  console.log('All files pass typechecks and coverage thresholds.');
  process.exit(0);
}

console.log(`Target: ${nextTask.filePath} (${nextTask.kind})`);
const context = await packTaskContext(nextTask);

console.log('Selected Task:', context.task);
console.log('Allowed Output:', context.targetOutputPath);
console.log('Included Files:', context.includedFiles);
console.log('Truncated Files:', context.truncatedFiles);
console.log('Total Chars:', context.totalChars);

const proposedCode = await transform(context.promptXml);

console.log('Transformation completed');

const verification = await applyAndVerifyProposal(
  context.targetOutputPath,
  proposedCode,
  { allowFailingTests: true }
);

if (!verification.ok) {
  console.error(`Rejected at [${verification.stage}]: ${verification.reason}`);
  if (verification.details) console.error(verification.details);
  process.exit(1);
}

console.log(
  `Verified ${verification.targetOutputPath} (${verification.lineCount} lines, delta: ${verification.lineDelta}). Ready for git branch/PR.`
);

// const previewPath = resolve('.acolyte-staging', 'prompt-preview.xml');
// await mkdir(dirname(previewPath), { recursive: true });
// await writeFileAsync(previewPath, context.promptXml);
// console.log(`Wrote prompt preview to ${previewPath}`);

// Pass `context.promptXml` to any async LLM function (Ollama, Gemini Flash, etc.)
// const proposedCode = await myLlmTransformer(context.promptXml);

// Write ONLY to `.acolyte-staging/<allowed_output_file>` for verification before touching src/
// const stagedPath = resolve('.acolyte-staging', context.targetOutputPath);
// await mkdir(dirname(stagedPath), { recursive: true });
// await writeFileAsync(stagedPath, proposedCode, 'utf8');

const prBody = [
  `### Automated Proposal: \`\${verification.targetOutputPath}\``,
  '',
  `- **Task:** \`${nextTask.kind}\` for \`${nextTask.filePath}\``,
  `- **Reason:** ${nextTask.reason}`,
  `- **TypeScript (\`tsc --noEmit\`):** Passed`,
  `- **Vitest:** ${verification.draft ? 'Needs assertion review (see details below)' : 'Passed'}`,
  `- **Size:** ${verification.lineCount} lines (delta: ${verification.lineDelta})`,
  ...(verification.testDetails
    ? ['', '<details><summary>Vitest Output</summary>', '', '```text', verification.testDetails, '```', '</details>']
    : []),
].join('\n');

await mkdir(resolve('.acolyte-staging'), { recursive: true });
await writeFile(resolve('.acolyte-staging', 'pr-body.md'), prBody, 'utf8');
