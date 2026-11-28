// Private storage for submissions, the list of known companies and, in
// simulated mode, the messages that would have gone to Slack.
//
// Live: Netlify Blobs, inside Meritus's Netlify account.
// Tests and local preview: memory.

export function memoryStore() {
  const items = new Map();
  return {
    async get(key) {
      return items.has(key) ? structuredClone(items.get(key)) : null;
    },
    async set(key, value) {
      items.set(key, structuredClone(value));
    },
    async list(prefix) {
      return [...items.keys()].filter((k) => k.startsWith(prefix)).sort();
    },
  };
}

export async function blobStore(name = "lead-brief") {
  const { getStore } = await import("@netlify/blobs");
  const store = getStore(name);
  return {
    async get(key) {
      return store.get(key, { type: "json" });
    },
    async set(key, value) {
      await store.setJSON(key, value);
    },
    async list(prefix) {
      const { blobs } = await store.list({ prefix });
      return blobs.map((b) => b.key).sort();
    },
  };
}

let shared;
// One store per running process. Netlify Blobs when it is available; memory
// otherwise (local preview).
export async function defaultStore() {
  if (!shared) {
    shared = process.env.NETLIFY || process.env.NETLIFY_BLOBS_CONTEXT ? await blobStore() : memoryStore();
  }
  return shared;
}
