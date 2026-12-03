// Browser replacement for the Electron backend (main.js + preload.js).
// Exposes the same `window.electronAPI` surface, but stores everything in
// IndexedDB inside the visitor's own browser. No server, no accounts: the
// data stays on the device that created it.

const DB_NAME = 'tabs-web';
const DB_VERSION = 1;

const STORES = {
  documents: { keyPath: 'file_hash' },
  files: {}, // file_hash -> ArrayBuffer (the PDF itself)
  tabs: { keyPath: 'id', autoIncrement: true },
  highlights: { keyPath: 'id', autoIncrement: true },
  stickers: { keyPath: 'id', autoIncrement: true },
  bookmark_images: { keyPath: 'id', autoIncrement: true },
  bookmark_placements: { keyPath: 'document_hash' },
  paperclips: { keyPath: 'document_hash' },
  covers: { keyPath: 'document_hash' },
  folders: { keyPath: 'document_hash' },
  notes: { keyPath: 'document_hash' },
};

let dbPromise;
function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const [name, opts] of Object.entries(STORES)) {
        if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, opts);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }).then(async (db) => {
    // Seed the built-in bookmark images once.
    const existing = await run(db, 'bookmark_images', 'readonly', (s) => s.getAll());
    if (!existing.some((b) => b.is_builtin === 1)) {
      const builtins = [
        { name: 'Star', image_path: 'emoji:⭐' },
        { name: 'Heart', image_path: 'emoji:❤️' },
        { name: 'Flag', image_path: 'emoji:🚩' },
        { name: 'Leaf', image_path: 'emoji:🍃' },
      ];
      for (const b of builtins) {
        await run(db, 'bookmark_images', 'readwrite', (s) => s.add({ ...b, is_builtin: 1 }));
      }
    }
    return db;
  });
  return dbPromise;
}

function run(db, store, mode, fn) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const req = fn(tx.objectStore(store));
    tx.oncomplete = () => resolve(req ? req.result : undefined);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

async function q(store, mode, fn) {
  const db = await openDb();
  return run(db, store, mode, fn);
}
const getAll = (store) => q(store, 'readonly', (s) => s.getAll());
const get = (store, key) => q(store, 'readonly', (s) => s.get(key));
const put = (store, value, key) => q(store, 'readwrite', (s) => (key === undefined ? s.put(value) : s.put(value, key)));
const del = (store, key) => q(store, 'readwrite', (s) => s.delete(key));

async function deleteWhere(store, field, value) {
  const rows = await getAll(store);
  for (const r of rows) if (r[field] === value) await del(store, r.id);
}

async function sha256Hex(buffer) {
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function pickFile(accept) {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.style.display = 'none';
    let settled = false;
    input.onchange = () => {
      settled = true;
      resolve(input.files && input.files[0] ? input.files[0] : null);
      input.remove();
    };
    input.oncancel = () => {
      if (!settled) resolve(null);
      input.remove();
    };
    document.body.appendChild(input);
    input.click();
  });
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

const IMAGE_ACCEPT = 'image/png,image/jpeg,image/gif';

const api = {
  // ---- documents ----
  pickPdf: () => pickFile('application/pdf,.pdf'), // returns a File (or null)

  async openDocument(file) {
    const buffer = await file.arrayBuffer();
    const fileHash = await sha256Hex(buffer);
    const title = file.name.replace(/\.pdf$/i, '');
    const existing = await get('documents', fileHash);
    if (!existing) {
      await put('documents', { file_hash: fileHash, title, file_path: null, last_page: 1, last_opened_at: null, in_library: 0 });
    }
    await put('files', buffer, fileHash);
    return { fileHash, title, bytes: new Uint8Array(buffer) };
  },

  // In the web build the "path" is simply the file hash.
  async readPdf(fileHash) {
    const buffer = await get('files', fileHash);
    return buffer ? new Uint8Array(buffer.slice(0)) : null;
  },

  async getLibrary() {
    const [docs, covers, folders] = await Promise.all([getAll('documents'), getAll('covers'), getAll('folders')]);
    const coverMap = new Map(covers.map((c) => [c.document_hash, c.cover_image_path]));
    const folderMap = new Map(folders.map((f) => [f.document_hash, f]));
    const byRecent = [...docs].sort((a, b) => (b.last_opened_at || '').localeCompare(a.last_opened_at || ''));
    const recentTop3 = new Set(byRecent.slice(0, 3).filter((d) => d.last_opened_at).map((d) => d.file_hash));
    return byRecent
      .filter((d) => d.in_library === 1 || recentTop3.has(d.file_hash))
      .map((d) => ({
        file_hash: d.file_hash,
        title: d.title,
        file_path: d.file_hash,
        in_library: d.in_library,
        cover_image_path: coverMap.get(d.file_hash) || null,
        folder_color: folderMap.get(d.file_hash)?.color || 'blue',
        folder_enabled: folderMap.has(d.file_hash) ? folderMap.get(d.file_hash).enabled : 1,
      }));
  },

  async setInLibrary({ documentHash, inLibrary }) {
    const d = await get('documents', documentHash);
    if (d) await put('documents', { ...d, in_library: inLibrary ? 1 : 0 });
  },

  async touchDocument(fileHash) {
    const d = await get('documents', fileHash);
    if (d) await put('documents', { ...d, last_opened_at: new Date().toISOString() });
  },

  async deleteDocument(fileHash) {
    for (const store of ['tabs', 'highlights', 'stickers']) await deleteWhere(store, 'document_hash', fileHash);
    for (const store of ['bookmark_placements', 'paperclips', 'covers', 'folders', 'notes']) await del(store, fileHash);
    await del('files', fileHash);
    await del('documents', fileHash);
  },

  // ---- tabs ----
  async addTab({ documentHash, page, position, color, label }) {
    return q('tabs', 'readwrite', (s) => s.add({ document_hash: documentHash, page, position, color, label }));
  },
  async getTabs(documentHash) {
    return (await getAll('tabs')).filter((t) => t.document_hash === documentHash);
  },
  async updateTab({ tabId, label }) {
    const t = await get('tabs', tabId);
    if (t) await put('tabs', { ...t, label });
  },
  async deleteTab(tabId) { await del('tabs', tabId); },

  // ---- highlights ----
  async addHighlight({ documentHash, page, text, coordinates, color }) {
    return q('highlights', 'readwrite', (s) =>
      s.add({ document_hash: documentHash, page, text, coordinates, color, note: null }));
  },
  async getHighlights(documentHash) {
    return (await getAll('highlights')).filter((h) => h.document_hash === documentHash);
  },
  async deleteHighlight(id) { await del('highlights', id); },

  // ---- paperclip ----
  async setPaperclip({ documentHash, color = 'blue' }) {
    await put('paperclips', { document_hash: documentHash, position: 'top-left', color });
  },
  async getPaperclip(documentHash) { return (await get('paperclips', documentHash)) || undefined; },
  async removePaperclip(documentHash) { await del('paperclips', documentHash); },

  // ---- bookmarks ----
  async uploadBookmarkImage() {
    const file = await pickFile(IMAGE_ACCEPT);
    if (!file) return null;
    const dataUrl = await fileToDataUrl(file);
    const row = { name: file.name, image_path: dataUrl, is_builtin: 0 };
    const id = await q('bookmark_images', 'readwrite', (s) => s.add(row));
    return { id, ...row };
  },
  async getBookmarkImages() {
    const rows = await getAll('bookmark_images');
    return rows.sort((a, b) => b.is_builtin - a.is_builtin || a.id - b.id);
  },
  async setBookmark({ documentHash, page, bookmarkImageId }) {
    await put('bookmark_placements', { document_hash: documentHash, page, bookmark_image_id: bookmarkImageId });
  },
  async getBookmark(documentHash) {
    const bp = await get('bookmark_placements', documentHash);
    if (!bp) return undefined;
    const img = await get('bookmark_images', bp.bookmark_image_id);
    if (!img) return undefined;
    return { document_hash: bp.document_hash, page: bp.page, image_id: img.id, name: img.name, image_path: img.image_path };
  },
  async removeBookmark(documentHash) { await del('bookmark_placements', documentHash); },

  // ---- stickers ----
  async uploadStickerImage() {
    const file = await pickFile(IMAGE_ACCEPT);
    return file ? fileToDataUrl(file) : null;
  },
  async addSticker({ documentHash, page, imageReference, x, y }) {
    return q('stickers', 'readwrite', (s) =>
      s.add({ document_hash: documentHash, page, image_reference: imageReference, x, y }));
  },
  async getStickers(documentHash) {
    return (await getAll('stickers')).filter((s) => s.document_hash === documentHash);
  },
  async deleteSticker(id) { await del('stickers', id); },

  // ---- covers ----
  async uploadCoverImage() {
    const file = await pickFile(IMAGE_ACCEPT);
    return file ? fileToDataUrl(file) : null;
  },
  async setCover({ documentHash, coverImagePath }) {
    await put('covers', { document_hash: documentHash, cover_image_path: coverImagePath });
  },
  async removeCover(documentHash) { await del('covers', documentHash); },
  async saveAutoCover({ documentHash, dataUrl }) {
    if (await get('covers', documentHash)) return; // never overwrite an existing cover
    await put('covers', { document_hash: documentHash, cover_image_path: dataUrl });
  },

  // ---- notes ----
  async getNotes(documentHash) { return (await get('notes', documentHash))?.content || ''; },
  async saveNotes({ documentHash, content }) {
    await put('notes', { document_hash: documentHash, content, updated_at: new Date().toISOString() });
  },

  // ---- folder settings ----
  async getFolderSetting(documentHash) {
    return (await get('folders', documentHash)) || { document_hash: documentHash, color: 'blue', enabled: 1 };
  },
  async setFolderColor({ documentHash, color }) {
    const row = { document_hash: documentHash, color, enabled: 1 };
    await put('folders', row);
    return row;
  },
  async setFolderEnabled({ documentHash, enabled }) {
    const existing = (await get('folders', documentHash)) || { document_hash: documentHash, color: 'blue' };
    const row = { ...existing, enabled: enabled ? 1 : 0 };
    await put('folders', row);
    return row;
  },
};

if (!window.electronAPI) window.electronAPI = api;
export default api;
