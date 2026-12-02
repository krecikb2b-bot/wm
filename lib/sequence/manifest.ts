import type { ActManifest, SequenceManifest, Variant } from "./types";

export function frameUrl(act: ActManifest, variant: Variant, index: number): string {
  return act.variants[variant].urlPattern.replace("{0000}", String(index).padStart(4, "0"));
}

export function isSequenceManifest(v: unknown): v is SequenceManifest {
  if (!v || typeof v !== "object") return false;
  const m = v as Partial<SequenceManifest>;
  return m.version === 1 && Array.isArray(m.acts);
}

export function pickActs(manifest: SequenceManifest, ids: readonly string[]): ActManifest[] {
  return ids
    .map((id) => manifest.acts.find((a) => a.id === id))
    .filter((a): a is ActManifest => Boolean(a));
}
