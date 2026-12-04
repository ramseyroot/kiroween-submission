// The Ghana FDA reader: the fetch adapter, built for the one host whose certificate check is skipped.
// Ghana FDA's certificate has expired (spec ghana-scrape, requirement 3). This is the only reader that lists an
// insecure host, and it reaches no other host. Tests pass their own hosts to run the contract suite.

import type { RegisterReader } from "../../../ports/reader.ts";
import { createFetchReader } from "../fetch/index.ts";
import type { FetchReaderOptions } from "../fetch/index.ts";

export const GHANA_HOSTS: readonly string[] = ["verifypermit.fdaghana.gov.gh"];

export type GhanaReaderOptions = Omit<FetchReaderOptions, "hosts" | "insecureHosts"> & {
  hosts?: readonly string[];
  insecureHosts?: readonly string[];
};

export function createGhanaReader(options: GhanaReaderOptions = {}): RegisterReader {
  const { hosts, insecureHosts, ...rest } = options;
  return { ...createFetchReader({ ...rest, hosts: hosts ?? GHANA_HOSTS, insecureHosts: insecureHosts ?? GHANA_HOSTS }), name: "fetch-ghana" };
}
