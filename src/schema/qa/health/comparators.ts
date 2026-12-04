import { ComparatorFactory } from "@/core";
import { ActionableTask } from "../types";

export const compareActionableTasks = ComparatorFactory.instantiate<ActionableTask>([
  // ASC: Priority. Tasks are provided with a hard-coded priority type.
  (a, b) => a.priority - b.priority,
  (a, b) => {
    // DESC: Total type errors, in which more type errors are prioritised.
    if (a.kind === 'fix-types' && b.kind === 'fix-types') {
      return b.diagnostics.length - a.diagnostics.length;
    }
    // ASC: Lower coverage branch %age is prioritised.
    if (a.kind === 'improve-coverage' && b.kind === 'improve-coverage') {
      // 1. Synchronous files first (easier for small models to test cleanly)
      if (a.isAsync !== b.isAsync) {
        return Number(a.isAsync) - Number(b.isAsync);
      }
      // 2. Most-imported files first (highest regression impact)
      if (a.importedByCount !== b.importedByCount) {
        return b.importedByCount - a.importedByCount;
      }
      // 3. Lowest branch coverage first
      return a.branchPct - b.branchPct;
    }
    return 0;
  },
]);
