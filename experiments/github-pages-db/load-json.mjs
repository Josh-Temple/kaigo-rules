// Prefer the losslessly compressed sharded indexes; keep an uncompressed
// fallback for browsers without DecompressionStream or hosts with unusual gzip
// handling. Automatically decodes Sharded V2 payloads into standard row objects.
import { decodeSearchDataset } from "./codec.mjs";

export { decodeSearchDataset };

const COMPRESSED_SHARDS = ["/core.json", "/qa.json"];

export async function loadJson(file, { fetcher = (...args) => globalThis.fetch(...args), decompress = globalThis.DecompressionStream } = {}) {
  let payload;
  if (COMPRESSED_SHARDS.some((suffix) => file.endsWith(suffix)) && typeof decompress === "function") {
    try {
      const compressed = await fetcher(file + ".gz");
      if (!compressed.ok || !compressed.body) throw new Error("compressed data unavailable");
      payload = await new Response(compressed.body.pipeThrough(new decompress("gzip"))).json();
      return decodeSearchDataset(payload);
    } catch {
      // Do not weaken search or drop records when compression is unavailable.
    }
  }
  const response = await fetcher(file);
  if (!response.ok) throw new Error("データを読み込めませんでした。");
  payload = await response.json();
  return decodeSearchDataset(payload);
}
