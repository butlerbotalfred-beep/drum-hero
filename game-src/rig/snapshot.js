// Capture and restore everything Drum Hero saves in the browser:
// every localStorage key that starts with "drumhero." and every record in the "drumhero" IndexedDB (attached audio).
//
//   const snap = await capture(page);            // returns a plain JSON object
//   await restore(page, snap);                   // writes it into the page's storage and reloads the page

async function capture(page) {
  return page.evaluate(async () => {
    const ls = {};
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('drumhero.')) ls[k] = localStorage.getItem(k); }
    const db = await new Promise((res, rej) => { const r = indexedDB.open('drumhero', 1); r.onupgradeneeded = () => r.result.createObjectStore('audio'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const keys = await new Promise((res, rej) => { const q = db.transaction('audio').objectStore('audio').getAllKeys(); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
    const audio = [];
    for (const key of keys) {
      const blob = await new Promise((res, rej) => { const q = db.transaction('audio').objectStore('audio').get(key); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))).map(b => b.toString(16).padStart(2, '0')).join('');
      audio.push({ key, name: blob.name || null, type: blob.type || '', bytes: bytes.length, sha256: hash, base64: btoa(bin) });
    }
    db.close();
    return { localStorage: ls, indexedDB: { name: 'drumhero', version: 1, store: 'audio', records: audio } };
  });
}

async function restore(page, snap) {
  await page.evaluate(async snap => {
    for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k.startsWith('drumhero.')) localStorage.removeItem(k); }
    for (const [k, v] of Object.entries(snap.localStorage)) localStorage.setItem(k, v);
    const db = await new Promise((res, rej) => { const r = indexedDB.open(snap.indexedDB.name, snap.indexedDB.version); r.onupgradeneeded = () => r.result.createObjectStore(snap.indexedDB.store); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    await new Promise((res, rej) => {
      const t = db.transaction(snap.indexedDB.store, 'readwrite'); const st = t.objectStore(snap.indexedDB.store);
      st.clear();
      for (const a of snap.indexedDB.records) {
        const bin = atob(a.base64); const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        st.put(a.name ? new File([bytes], a.name, { type: a.type }) : new Blob([bytes], { type: a.type }), a.key);
      }
      t.oncomplete = res; t.onerror = () => rej(t.error);
    });
    db.close();
  }, snap);
  await page.reload();
  await page.waitForTimeout(300);
}

module.exports = { capture, restore };
