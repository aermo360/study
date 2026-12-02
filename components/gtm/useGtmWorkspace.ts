"use client";

import type { GtmBackend, OpenedGtm } from "@/lib/gtm/api-types";
import type { ContainerIssue } from "@/lib/gtm/engine";
import type { GtmDoc } from "@/lib/gtm/model";
import { useSimWorkspace } from "@/components/sim/useSimWorkspace";

export type { Message, SaveState } from "@/components/sim/useSimWorkspace";

/** Obszar roboczy GTM: wspólny autozapis i publikacja symulatorów (components/sim/useSimWorkspace). */
export function useGtmWorkspace({ backend, opened, onChanged }: { backend: GtmBackend; opened: OpenedGtm; onChanged?: () => void }) {
  return useSimWorkspace<GtmDoc, ContainerIssue>({ backend, opened, onChanged, prefix: "study-gtm-draft" });
}
