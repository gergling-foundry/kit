type StatusType = (
  /**
   * Long-term operational failure mode for a model.
   */
  | 'fatal-identified'
  /**
   * Provider-level short-term failure modes.
   */
  | 'unavailable-rate-limit'
  | 'unavailable-traffic'
  /**
   * Incompatible outputs indicate probable long-term failure modes.
   */
  | 'incompatible-json'
  | 'incompatible-structure'
  /**
   * Unknown failure mode type.
   */
  | 'unidentified'
  /**
   * Successful.
   */
  | 'successful'
);

export type GenerationAttempt = {
  model: string;
  operation: string;
  provider: string;
  runtime: number;
  status: StatusType;
  timestamp: number;
};
