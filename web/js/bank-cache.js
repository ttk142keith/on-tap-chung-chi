/* Kho khoá–giá trị trên IndexedDB (localStorage quá nhỏ cho ~4 MB câu hỏi).
   Dùng cho: bộ đệm ngân hàng câu hỏi của app, và dữ liệu giả lập của chế độ demo. */
export function makeStore(dbName, store = 'kv') {
  let dbp = null;
  const open = () => (dbp = dbp || new Promise((res, rej) => {
    const r = indexedDB.open(dbName, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(store);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.onblocked = () => rej(new Error('IndexedDB đang bị tab khác giữ'));
  }));
  const tx = async (mode, fn) => {
    const db = await open();
    return new Promise((res, rej) => {
      const t = db.transaction(store, mode), s = t.objectStore(store);
      let out;
      Promise.resolve(fn(s, v => { out = v; })).catch(rej);
      t.oncomplete = () => res(out);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error || new Error('Huỷ giao dịch IndexedDB'));
    });
  };
  return {
    get: key => tx('readonly', (s, ret) => { const r = s.get(key); r.onsuccess = () => ret(r.result); }),
    put: (key, val) => tx('readwrite', s => { s.put(val, key); }),
    del: keys => tx('readwrite', s => { [].concat(keys).forEach(k => s.delete(k)); }),
    clear: () => tx('readwrite', s => { s.clear(); }),
    /* Map key -> giá trị */
    all: () => tx('readonly', (s, ret) => {
      const m = new Map();
      const r = s.openCursor();
      r.onsuccess = () => { const c = r.result; if (c) { m.set(c.key, c.value); c.continue(); } else ret(m); };
    }),
  };
}
