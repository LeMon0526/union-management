function createMemoryStorage() {
  const entries = new Map();

  return {
    clear: () => entries.clear(),
    getItem: (key) => entries.get(String(key)) ?? null,
    key: (index) => Array.from(entries.keys())[index] ?? null,
    removeItem: (key) => entries.delete(String(key)),
    setItem: (key, value) => entries.set(String(key), String(value)),
    get length() {
      return entries.size;
    }
  };
}

const storage = createMemoryStorage();

Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: storage
});

if (typeof window !== 'undefined') {
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: storage
  });
}
