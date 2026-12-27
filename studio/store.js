/* Nothing gets lost: every change is written at once (localStorage), and kept as a step in the history (IndexedDB). */
window.Store = (function () {
  'use strict';
  var DB = 'intellect-studio', DRAFT = 'intellect-studio.draft', db = null, memory = { history: {}, assets: {} }, seq = 0, broken = false;

  function open() {
    return new Promise(function (ok) {
      var req;
      try { req = indexedDB.open(DB, 1); } catch (e) { broken = true; return ok(); }
      req.onupgradeneeded = function () {
        var d = req.result;
        d.createObjectStore('history', { keyPath: 'id', autoIncrement: true });
        d.createObjectStore('assets', { keyPath: 'id' });
      };
      req.onsuccess = function () { db = req.result; ok(); };
      req.onerror = req.onblocked = function () { broken = true; ok(); };
    });
  }
  function run(store, mode, fn) {
    return new Promise(function (ok, fail) {
      var tx = db.transaction(store, mode), out = fn(tx.objectStore(store));
      tx.oncomplete = function () { ok(out && out.result); };
      tx.onerror = tx.onabort = function () { fail(tx.error); };
    });
  }
  return {
    KEY: DRAFT,
    open: open,
    broken: function () { return broken; },
    /* synchronous: survives an accidental reload the very next instant */
    saveDraft: function (draft) { try { localStorage.setItem(DRAFT, JSON.stringify(draft)); return true; } catch (e) { return false; } },
    readDraft: function () { try { return JSON.parse(localStorage.getItem(DRAFT)); } catch (e) { return null; } },
    add: function (entry) {
      if (!db) { entry.id = ++seq; memory.history[entry.id] = entry; return Promise.resolve(entry.id); }
      return run('history', 'readwrite', function (s) { return s.add(entry); });
    },
    put: function (entry) {
      if (!db) { memory.history[entry.id] = entry; return Promise.resolve(); }
      return run('history', 'readwrite', function (s) { return s.put(entry); });
    },
    get: function (id) {
      if (id == null) return Promise.resolve(undefined);
      if (!db) return Promise.resolve(memory.history[id]);
      return run('history', 'readonly', function (s) { return s.get(id); });
    },
    all: function () {
      if (!db) return Promise.resolve(Object.keys(memory.history).map(function (k) { return memory.history[k]; }));
      return run('history', 'readonly', function (s) { return s.getAll(); });
    },
    prune: function (keep) {
      return this.all().then(function (list) {
        var spare = list.filter(function (e) { return !e.name; });
        if (!db || spare.length <= keep) return;
        return run('history', 'readwrite', function (s) { spare.slice(0, spare.length - keep).forEach(function (e) { s.delete(e.id); }); });
      });
    },
    putAsset: function (a) {
      if (!db) { memory.assets[a.id] = a; return Promise.resolve(); }
      return new Response(a.blob).arrayBuffer().then(function (buf) {
        var row = { id: a.id, buf: buf, type: a.blob.type, w: a.w, h: a.h, name: a.name, ts: a.ts, cut: a.cut };
        return run('assets', 'readwrite', function (s) { return s.put(row); });
      });
    },
    delAsset: function (id) {
      if (!db) { delete memory.assets[id]; return Promise.resolve(); }
      return run('assets', 'readwrite', function (s) { return s.delete(id); });
    },
    assets: function () {
      if (!db) return Promise.resolve(Object.keys(memory.assets).map(function (k) { return memory.assets[k]; }));
      return run('assets', 'readonly', function (s) { return s.getAll(); }).then(function (rows) {
        return rows.map(function (r) { if (r.buf) r.blob = new Blob([r.buf], { type: r.type }); return r; });
      });
    }
  };
})();
