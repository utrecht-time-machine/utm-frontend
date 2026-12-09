export class AsyncCache<V> {
  private readonly entries = new Map<string, Promise<V>>();

  constructor(private readonly maxEntries = Infinity) {}

  get(key: string): Promise<V> | undefined {
    return this.entries.get(key);
  }

  getOrLoad(key: string, load: () => Promise<V>): Promise<V> {
    let entry = this.entries.get(key);
    if (!entry) {
      const loading = load();
      entry = loading;
      this.entries.set(key, loading);
      if (this.entries.size > this.maxEntries) {
        this.entries.delete(this.entries.keys().next().value!);
      }
      loading.catch(() => {
        if (this.entries.get(key) === loading) {
          this.entries.delete(key);
        }
      });
    }
    return entry;
  }
}
