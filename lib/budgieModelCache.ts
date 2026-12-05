"use client";

const bufferPromises = new Map<string, Promise<ArrayBuffer>>();

/**
 * Fetches a glTF/GLB asset only once per session and shares its ArrayBuffer
 * across all Budgie3DStage instances to avoid redundant 8MB+ downloads.
 */
export function fetchBudgieModelBuffer(url: string): Promise<ArrayBuffer> {
  const existing = bufferPromises.get(url);
  if (existing) {
    return existing.then((buf) => buf.slice(0));
  }

  const promise = fetch(url).then((res) => {
    if (!res.ok) {
      throw new Error(`Failed to fetch 3D model (${res.status})`);
    }
    return res.arrayBuffer();
  });

  bufferPromises.set(url, promise);
  return promise.then((buf) => buf.slice(0));
}
