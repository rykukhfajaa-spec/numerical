/* SQLite in its own thread. Every query starts from a fresh copy of the course's database. */
importScripts('sql-wasm.js');
const lib = initSqlJs({ locateFile: f => f });
lib.then(() => postMessage({ ready: true }), e => postMessage({ dead: String(e && e.message || e) }));
onmessage = async e => {
  const { id, make, sql } = e.data; let SQL;
  try { SQL = await lib; } catch { return; }
  postMessage({ id, began: true });
  const db = new SQL.Database();
  try {
    db.run(make); const got = db.exec(sql), last = got[got.length - 1];
    postMessage({ id, value: last ? { cols: last.columns, rows: last.values.slice(0, 200), more: Math.max(0, last.values.length - 200) } : { cols: [], rows: [], more: 0 } });
  } catch (x) { postMessage({ id, value: { err: String(x && x.message || x) } }); } finally { db.close(); }
};
