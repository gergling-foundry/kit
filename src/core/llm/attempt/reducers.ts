import { deepReduce, ReducerStack } from "@/core/reducers";
import { GenerationAttempt } from "./types";

type Model = Pick<GenerationAttempt, 'model' | 'provider'>;
type Timestamp = Pick<GenerationAttempt, 'timestamp'>;
type Status = Pick<GenerationAttempt, 'status'>;
type PhaseStreamingBase = { stream: (Timestamp & { data: string; })[]; };

type PhaseTypeBase<T extends string> = { type: T };
type PhaseType<
  T extends string,
  U extends object = {},
  V extends PhaseTypeBase<string> & { timeline?: Record<string, number> } = PhaseTypeBase<''>
> = PhaseTypeBase<T> & U & {
  timeline: Record<
    T | (V['type'] extends "" ? never : V['type']), number
  > & V['timeline'];
};

type PostSelection = Model & PhaseStreamingBase;

type PhaseIdle = PhaseTypeBase<'idle'>;
type PhaseInitiated = PhaseType<'initiated'>;
type PhaseSelected = PhaseType<
  'selected', PostSelection, PhaseInitiated
>;
type PhaseGenerating = PhaseType<
  'generating', PostSelection, PhaseSelected
>;
type PhaseCompleted = PhaseType<
  'completed', PostSelection & Status, PhaseGenerating
>;

type Phase = (
  | PhaseIdle
  | PhaseInitiated
  | PhaseSelected
  | PhaseGenerating
  | PhaseCompleted
);

type State = {
  attempts: Omit<GenerationAttempt, 'operation'>[];
  phase: Phase;
};

type Action = Timestamp & (
  /**
   * About to select a model.
   */
  | { type: 'initiate' }
  /**
   * Selected a model.
   */
  | ({ type: 'select' } & Model)
  /**
   * Started an attempt.
   */
  | { type: 'start' }
  /**
   * Adding to the text stream.
   */
  | { type: 'stream'; data: string; }
  /**
   * Completed the attempt.
   */
  | ({ type: 'complete' } & Status)
);

const reduceGenerationAttempts = ReducerStack.create<State, Action>().reducer((state, action) => {
  switch (action.type) {
    case 'initiate': return deepReduce(state, {
      phase: { type: 'initiated', timeline: { initiated: action.timestamp } }
    });
    case 'select': return deepReduce(state, {
      phase: {
        ...action, type: 'selected', timeline: { selected: action.timestamp }
      }
    });
    case 'start': if (state.phase.type !== 'selected') {
      throw new Error('Cannot start before selecting a model');
    } else return deepReduce(state, {
      phase: { type: 'generating', timeline: { generating: action.timestamp } }
    });
    case 'complete': if (state.phase.type !== 'generating') {
      throw new Error('Cannot complete if not generating');
    } else return deepReduce(state, {
      phase: { type: 'completed', timeline: { completed: action.timestamp } }
    });
    default: return state;
  }
}).delta(({ action, state }) => {
  if (action.type === 'stream') switch (state.phase.type) {
    case 'completed': case 'generating': case 'selected': return {
      phase: { stream: [...state.phase.stream, action] }
    };
  }
}).delta(({ state }) => {
  // If it's been completed, we append to the attempts.
  if (state.phase.type === 'completed') {
    const timestamp = state.phase.timeline.generating;
    const runtime = state.phase.timeline.completed - timestamp;
    const attempt: State['attempts'][number] = {
      ...state.phase, runtime, timestamp,
    };
    return { attempts: [...state.attempts, attempt] };
  }
  return state;
});
