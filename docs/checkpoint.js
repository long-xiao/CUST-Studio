// Keep the upstream file intact. Only validated data may be written to IndexedDB.
// The storage key binds the architecture and the exact release to a schema version.
const custCheckpoint = (() => {
  'use strict';
  const url = 'https://raw.githubusercontent.com/jwgdmkj/CUST/037bfa9d912a44bfa4b3454276ce1db66150c7ac/experiments/pretrained_model/cust_small_x4.pth';
  const size = 2719995;
  const sha = '0c7f4fe58b6819e2f1e23b8af293d2bde734f9e7327ec6bf5739f16b41cfab29';
  const key = 'small-x4:v1:' + sha;
  const storeName = 'weights';

  function store(action, value, signal) {
    return new Promise((resolve,reject) => {
      let db, tx, result, done = false;
      function finish(error) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        signal.removeEventListener('abort',cancel);
        if (error && tx) { try { tx.abort(); } catch {} }
        db?.close();
        if (error) reject(error);
        else resolve(result);
      }
      function cancel() { finish(new Error('storage unavailable')); }
      const timer = setTimeout(cancel,4000);
      if (signal.aborted) return cancel();
      signal.addEventListener('abort',cancel,{once:true});
      try {
        const request = indexedDB.open('CUST-Studio.checkpoints',1);
        request.onerror = request.onblocked = cancel;
        request.onupgradeneeded = () => {
          if (done) return request.transaction.abort();
          request.result.createObjectStore(storeName);
        };
        request.onsuccess = () => {
          db = request.result;
          if (done) return db.close();
          db.onversionchange = () => db.close();
          try {
            tx = db.transaction(storeName,action === 'get' ? 'readonly' : 'readwrite');
            tx.onabort = tx.onerror = cancel;
            tx.oncomplete = () => finish();
            const bucket = tx.objectStore(storeName);
            const op = action === 'put' ? bucket.put(value,key) :
              action === 'delete' ? bucket.delete(key) : bucket.get(key);
            op.onsuccess = () => { result=op.result; };
          } catch { cancel(); }
        };
      } catch { cancel(); }
    });
  }

  // Enforce the size limit even if Content-Length is missing or misleading.
  async function download(signal, progress) {
    const net = new AbortController();
    const stop = () => net.abort();
    if (signal.aborted) throw new Error('cancelled');
    signal.addEventListener('abort',stop,{once:true});
    const timer = setTimeout(stop,25000);
    try {
      const res = await fetch(url, {
        method:'GET', mode:'cors', credentials:'omit', redirect:'error',
        referrerPolicy:'no-referrer', cache:'no-store', signal:net.signal
      });
      if (res.status !== 200 || !res.body) throw new Error('response');
      const length = res.headers.get('Content-Length');
      if (length && Number(length) !== size) throw new Error('size');
      const reader = res.body.getReader();
      const raw = new Uint8Array(size);
      let offset = 0;
      for (;;) {
        const {done,value} = await reader.read();
        if (done) break;
        if (offset + value.length > size) throw new Error('size');
        raw.set(value,offset);
        offset += value.length;
        progress(Math.floor(offset*100/size));
      }
      if (offset !== size) throw new Error('size');
      return raw.buffer;
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort',stop);
      stop();
    }
  }
  return Object.freeze({size,sha,store,download});
})();
