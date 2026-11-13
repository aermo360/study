import { libraryAspect } from "@/lib/ads/creatives/library";
import type { Aspect } from "@/lib/ads/model";

export function aspectOfLibrary(id: string): Aspect {
  return libraryAspect(id) ?? "1:1";
}
