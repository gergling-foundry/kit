/**
 * Extracts code from a fenced markdown block if present, or returns trimmed raw text.
 */
export function extractCodeBlock(raw: string): string {
  // const fenced = /```(?:ts|typescript|js|javascript)?\(\r\)?\n([\s\(\S\)]*?)```/i.exec(raw);
  const fenced = /```(?:ts|typescript|js|javascript)?\r?\n([\s\S]*?)```/i.exec(raw);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  return raw.trim();
}
