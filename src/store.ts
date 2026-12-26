/** Keeps downloads between visits. Losing them only costs a new download. */
export interface Store {
  get(key: string): Promise<Blob | undefined>;
  put(key: string, value: Blob): Promise<void>;
}

const NAME = "pixelhawk-1";
// The browser wants addresses as keys. Nothing is ever requested from these.
const address = (key: string) => `/saved/${encodeURIComponent(key)}`;

/** Saves in the browser. Where that isn't allowed, it remembers nothing. */
export const browserStore: Store = {
  async get(key) {
    try {
      const cache = await caches.open(NAME);
      return await (await cache.match(address(key)))?.blob();
    } catch {
      return undefined;
    }
  },

  async put(key, value) {
    try {
      const cache = await caches.open(NAME);
      const save = () => cache.put(address(key), new Response(value));
      try {
        await save();
      } catch {
        // Probably full, so make room by dropping the older half.
        const saved = await cache.keys();
        const older = saved.slice(0, Math.ceil(saved.length / 2));
        await Promise.all(older.map((request) => cache.delete(request)));
        await save();
      }
    } catch {
      // Not saved, so it is downloaded again next time.
    }
  },
};

/** Forgets everything that was saved. */
export const clearBrowserStore = () => caches.delete(NAME);
