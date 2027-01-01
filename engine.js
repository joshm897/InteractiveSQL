// Runs SQLite (sql.js) in a worker, or on the page itself if workers are unavailable.
// Messages: {id, op:'load', tables} and {id, op:'run', sql, trace}
const MAX_ROWS = 50000;
let SQL, db, tables = [];
const quote = n => '"' + n.replace(/"/g, '""') + '"';

function build() {
  if (db) db.close();
  db = new SQL.Database();
  db.run('BEGIN');
  for (const t of tables) {
    db.run(`CREATE TABLE ${quote(t.name)} (${t.cols.map(c => quote(c.name) + (c.type === 'number' ? ' NUMERIC' : ' TEXT')).join(', ')})`);
    const st = db.prepare(`INSERT INTO ${quote(t.name)} VALUES (${t.cols.map(() => '?').join(',')})`);
    for (const r of t.rows) st.run(r);
    st.free();
  }
  db.run('COMMIT');
}

// Returns the rows of the last statement that produces columns.
function query(sql) {
  let out = null, more = false;
  for (const st of db.iterateStatements(sql)) {
    const columns = st.getColumnNames(), rows = [];
    more = false;
    while (st.step()) {
      if (rows.length >= MAX_ROWS) { more = true; break; }
      if (columns.length) rows.push(st.get());
    }
    if (columns.length) out = { columns, rows, more };
  }
  return out;
}

async function handle(m) {
  SQL ||= await initSqlJs();
  if (m.op === 'load') { tables = m.tables; build(); return {}; }
  // Every run is rolled back, so UPDATE or DELETE never changes the pasted data.
  db.run('SAVEPOINT live');
  try {
    const result = query(m.sql);
    let trace = null;
    if (m.trace) try { trace = query(m.trace); } catch { /* highlighting is optional */ }
    return { result, trace };
  } finally {
    try { db.run('ROLLBACK TO live'); db.run('RELEASE live'); } catch { build(); }
  }
}

if (typeof document === 'undefined') {
  importScripts('sql-asm.js');
  onmessage = async e => {
    try { postMessage({ id: e.data.id, ...(await handle(e.data)) }); }
    catch (err) { postMessage({ id: e.data.id, error: String(err.message || err) }); }
  };
  postMessage({ ready: true });
}
