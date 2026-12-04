import { getObjectKeys, Mandatory, stackReducers } from "@/core";
import {
  BuildHealthOptions,
  ParsedCoverageSummary,
  TscDiagnostic
} from "../types";
import {
  FileHealthMap,
  reduceCoverageMapping,
  reduceSignalMapping,
  reduceTscMapping
} from "./reducers";

export const transformFileHealthMap = ({
  coverageSummary, signals, tscDiagnostics
}: {
  coverageSummary: ParsedCoverageSummary;
  signals: Mandatory<BuildHealthOptions, 'signals'>['signals'];
  tscDiagnostics: TscDiagnostic[];
}) => stackReducers<FileHealthMap, unknown>([
  (state) => reduceSignalMapping(state, signals),
  (state) => reduceTscMapping(state, tscDiagnostics),
  (state) => reduceCoverageMapping(state, coverageSummary),
])({}, '');
