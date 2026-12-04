import { Mandatory } from "@/core";
import { parseTscOutput } from "@/schema";
import { executeTsc } from "../utilities";
import { HealthExtractConfig } from "./types";
import { analyzeSourceSignals } from "./signals";

type CommonMandatoryPropNames = 'rootDir';
type CommonProps = Pick<HealthExtractConfig, CommonMandatoryPropNames | 'runTsc' | 'srcDir' | 'tsconfigPath'>;

type RunTscParams = Mandatory<
  CommonProps,
  CommonMandatoryPropNames | 'tsconfigPath'
>;
const handleRunTsc = async ({ rootDir, runTsc, tsconfigPath }: RunTscParams) => {
  if (!runTsc) return '';
  return executeTsc(rootDir, tsconfigPath);
};

type ExtractParams = Mandatory<CommonProps, CommonMandatoryPropNames>;
export const extractTscDiagnostics = async (
  params: ExtractParams
) => {
  const { rootDir, srcDir, ...config } = params;
  const tsconfigPath = config.tsconfigPath ?? 'tsconfig.json';
  const rawTscPromise = handleRunTsc({ ...params, tsconfigPath });
  const [rawTsc, signals] = await Promise.all([
    rawTscPromise,
    analyzeSourceSignals(rootDir, srcDir),
  ]);
  const tscDiagnostics = parseTscOutput(rawTsc);
  return { signals, tscDiagnostics };
};
