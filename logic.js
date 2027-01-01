// Pure functions: reading pasted text, working out column types, and tracing result rows to source rows.

function parseGrid(text, given) {
  text = text.replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '').replace(/\n+$/, '');
  if (!text.trim()) return [];
  const lines = text.split('\n').filter(l => l.trim());
  const every = re => lines.every(l => re.test(l.trim()));
  let grid;
  const sep = given ?? (text.includes('\t') ? '\t' : lines[0].includes(',') ? ',' : lines[0].includes(';') ? ';' : lines[0].includes('|') ? '|' : null);
  if (sep) grid = splitQuoted(text, sep);
  else if (every(/\S {2,}\S/)) grid = lines.map(l => l.trim().split(/ {2,}/));
  else {
    // Tabs are sometimes turned into single spaces; accept that only when every line splits evenly.
    const g = lines.map(l => l.trim().split(/ +/));
    grid = g.length > 1 && g[0].length > 1 && g.every(r => r.length === g[0].length) ? g : lines.map(l => [l]);
  }
  if (sep === '|' && grid.every(r => r[0].trim() === '' && r.at(-1).trim() === '')) // Markdown table
    grid = grid.map(r => r.slice(1, -1)).filter(r => !r.every(c => /^\s*:?-+:?\s*$/.test(c)));
  grid = grid.map(r => r.map(c => c.trim())).filter(r => r.some(c => c !== ''));
  const w = grid.reduce((a, r) => Math.max(a, r.length), 0);
  return grid.map(r => [...r, ...Array(w - r.length).fill('')]);
}

function splitQuoted(text, sep) {
  const rows = [[]], quoted = /"((?:[^"]|"")*)"/y;
  let cell = '', i = 0, start = true;
  const push = () => { rows.at(-1).push(cell); cell = ''; start = true; };
  while (i < text.length) {
    const c = text[i];
    if (c === '"' && start) {
      // A quoted cell must close right before a separator; otherwise the quote is ordinary text.
      quoted.lastIndex = i;
      const m = quoted.exec(text), after = m && text[i + m[0].length];
      if (m && (after === undefined || after === sep || after === '\n')) { cell = m[1].replace(/""/g, '"'); i += m[0].length; start = false; continue; }
    }
    if (c === sep) push();
    else if (c === '\n') { push(); rows.push([]); }
    else { cell += c; start = false; }
    i++;
  }
  push();
  return rows;
}

const flip = g => g.length ? g[0].map((_, i) => g.map(r => r[i] ?? '')) : [];

// mode: 'top' = first row holds names, 'side' = first column holds names, 'none'
function gridToSheet(grid, mode) {
  const g = mode === 'side' ? flip(grid) : grid;
  if (mode === 'none') return { names: (g[0] || ['']).map((_, i) => 'col' + (i + 1)), rows: g };
  return { names: g[0] || ['col1'], rows: g.slice(1) };
}
function sheetToGrid(s) {
  const g = s.mode === 'none' ? s.rows : [s.names, ...s.rows];
  return s.mode === 'side' ? flip(g) : g;
}

function sqlNames(names) {
  const seen = new Set();
  return names.map((n, i) => {
    const base = n.trim().replace(/\s+/g, ' ') || 'col' + (i + 1);
    let out = base, k = 2;
    while (seen.has(out.toLowerCase())) out = base + '_' + k++;
    seen.add(out.toLowerCase());
    return out;
  });
}

const NUM = /^[-+]?\$?(\d+|\d{1,3}(,\d{3})+)?(\.\d+)?([eE][-+]?\d+)?$/;
function toNumber(s) {
  if (!/\d/.test(s) || !NUM.test(s)) return null;
  const c = s.replace(/[$,]/g, '');
  if (/^[-+]?0\d/.test(c) || (/^[-+]?\d+$/.test(c) && c.replace(/\D/g, '').length > 15)) return null; // IDs such as 00123 stay text
  const n = Number(c);
  return Number.isFinite(n) ? n : null;
}
const DATE = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?: (\d{1,2}):(\d{2})(?::(\d{2}))?)?$/, ISO = /^\d{4}-\d\d-\d\d([ T]\d\d:\d\d(:\d\d)?)?$/;
function toDate(s, dayFirst) {
  if (ISO.test(s)) return s;
  const m = DATE.exec(s);
  if (!m) return null;
  const [d, mo] = dayFirst ? [+m[1], +m[2]] : [+m[2], +m[1]];
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const p = x => String(x).padStart(2, '0');
  return `${m[3]}-${p(mo)}-${p(d)}` + (m[4] ? ` ${p(m[4])}:${m[5]}:${m[6] || '00'}` : '');
}
const dayFirst = vals => vals.some(v => +(DATE.exec(v)?.[1] ?? 0) > 12);

function guessType(vals) {
  const v = vals.filter(x => x !== '');
  if (!v.length) return 'text';
  if (v.every(x => toNumber(x) !== null)) return 'number';
  const df = dayFirst(v);
  return v.every(x => toDate(x, df) !== null) ? 'date' : 'text';
}

function toTable(s) {
  const names = sqlNames(s.names);
  const cols = names.map((name, i) => {
    const vals = s.rows.map(r => r[i] ?? '');
    return { name, type: s.types?.[i] || guessType(vals), df: dayFirst(vals) };
  });
  const conv = (v, c) => v === '' || v === undefined ? null
    : c.type === 'number' ? toNumber(v) ?? v
    : c.type === 'date' ? toDate(v, c.df) ?? v : v;
  return { name: s.name, cols, rows: s.rows.map(r => cols.map((c, i) => conv(r[i], c))) };
}

const TOKEN = /(\s+)|(--[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|('(?:[^']|'')*(?:'|$))|("(?:[^"]|"")*(?:"|$)|`[^`]*(?:`|$)|\[[^\]]*(?:\]|$))|(\d+(?:\.\d+)?)|([\p{L}_][\p{L}\p{N}_$]*)|([\s\S])/gu;
const KINDS = ['space', 'comment', 'string', 'name', 'number', 'word', 'mark'];
function tokens(sql) {
  return [...sql.matchAll(TOKEN)].map(m => ({ kind: KINDS[m.slice(1).findIndex(x => x !== undefined)], v: m[0], s: m.index, e: m.index + m[0].length }));
}

const KEYWORDS = new Set('select distinct from where group by having order limit offset as on using join left right full inner outer cross natural and or not in is null like glob between exists case when then else end asc desc union all intersect except with recursive over partition window filter rows range preceding following unbounded current row insert into values update set delete create table cast collate nulls first last'.split(' '));
const quoteName = n => /^[A-Za-z_]\w*$/.test(n) && !KEYWORDS.has(n.toLowerCase()) ? n : '"' + n.replace(/"/g, '""') + '"';
const AGG = new Set(['count', 'sum', 'avg', 'min', 'max', 'total', 'group_concat', 'string_agg', 'json_group_array', 'json_group_object']);

// Rewrites a single SELECT so that each result row also returns the source row numbers behind it.
// Returns null for shapes it cannot follow (WITH, UNION, a subquery in FROM, several statements).
function traceQuery(sql, tableNames) {
  const t = tokens(sql).filter(x => x.kind !== 'space' && x.kind !== 'comment');
  while (t.length && t.at(-1).v === ';') t.pop();
  if (!t.length || t[0].v.toLowerCase() !== 'select') return null;
  const stack = [];
  t.forEach((x, i) => {
    if (x.v === ')') stack.pop();
    x.depth = stack.length;
    x.sub = stack.some(Boolean);
    x.w = x.kind === 'word' ? x.v.toLowerCase() : '';
    if (x.v === '(') stack.push(t[i + 1]?.v.toLowerCase() === 'select');
  });
  const top = {};
  for (let i = 1; i < t.length; i++) {
    const x = t[i];
    if (x.depth) continue;
    if (x.v === ';' || ['union', 'intersect', 'except'].includes(x.w)) return null;
    if (x.w === 'from' && i > 2 && t[i - 1].w === 'distinct') continue; // IS DISTINCT FROM
    if (['from', 'where', 'group', 'having', 'window', 'order', 'limit'].includes(x.w)) top[x.w] ??= i;
  }
  if (!top.from || top.from < 2) return null;
  const end = Math.min(top.where ?? 1e9, top.group ?? 1e9, top.having ?? 1e9, top.window ?? 1e9, top.order ?? 1e9, top.limit ?? 1e9, t.length);

  const bare = x => x.kind === 'name' ? x.v.slice(1, -1).replace(/""/g, '"') : x.v;
  const sources = [];
  for (let i = top.from; i < end; i++) {
    const x = t[i];
    if (x.depth || !(i === top.from || x.v === ',' || x.w === 'join')) continue;
    const n = t[i + 1];
    if (!n || n.v === '(') return null;
    if (t[i + 2]?.v === '(' && i + 2 < end) continue;
    const index = tableNames.findIndex(k => k.toLowerCase() === bare(n).toLowerCase());
    if (index < 0) return null;
    let a = t[i + 2];
    if (a?.w === 'as') a = t[i + 3];
    const aliased = a && a.s < (t[end]?.s ?? Infinity) && (a.kind === 'name' || (a.kind === 'word' && !KEYWORDS.has(a.w) && a.w !== 'indexed'));
    sources.push({ index, ref: (aliased ? a : n).v });
  }
  if (!sources.length) return null;

  const isAgg = (x, i) => {
    if (x.sub || !AGG.has(x.w) || t[i + 1]?.v !== '(') return false;
    let j = i + 2, commas = 0;
    while (j < t.length && !(t[j].v === ')' && t[j].depth === x.depth)) { if (t[j].v === ',' && t[j].depth === x.depth + 1) commas++; j++; }
    if ((x.w === 'min' || x.w === 'max') && commas) return false;
    if (t[j + 1]?.w === 'filter') { j += 3; while (j < t.length && !(t[j].v === ')' && t[j].depth === x.depth)) j++; }
    return t[j + 1]?.w !== 'over';
  };
  const grouped = !!(top.group || top.having) || t.some(isAgg);
  const distinct = t[1].w === 'distinct';
  const extra = sources.map(s => grouped ? `group_concat(${s.ref}._rowid_)` : `${s.ref}._rowid_`).join(', ');
  const cut = t[top.from - 1].e, stop = distinct && top.limit ? t[top.limit].s : t.at(-1).e;
  const head = distinct ? sql.slice(0, t[1].s) + sql.slice(t[1].e, cut) : sql.slice(0, cut);
  return { sql: `${head}, ${extra}${sql.slice(cut, stop)}`, sources: sources.map(s => s.index), distinct };
}

// Result row i -> [{sheet, row}], or null when the traced rows do not line up with the result.
function linkRows(result, trace, plan) {
  if (!result || !trace || result.more || trace.more) return null;
  const w = result.columns.length, key = r => JSON.stringify(r.slice(0, w));
  const src = r => plan.sources.flatMap((sheet, k) => r[w + k] == null ? [] : String(r[w + k]).split(',').map(n => ({ sheet, row: n - 1 })));
  if (plan.distinct) {
    const by = new Map();
    for (const r of trace.rows) { const k = key(r); if (!by.has(k)) by.set(k, []); by.get(k).push(...src(r)); }
    return result.rows.map(r => by.get(key(r)) || []);
  }
  if (trace.rows.length !== result.rows.length || !trace.rows.every((r, i) => key(r) === key(result.rows[i]))) return null;
  return trace.rows.map(src);
}

const show = v => v === null ? '' : typeof v === 'number' ? String(Number.isInteger(v) ? v : +v.toPrecision(12)) : v instanceof Uint8Array ? '[binary]' : String(v);
const toTSV = (cols, rows) => [cols, ...rows].map(r => r.map(v => { const s = show(v); return /[\t\n"]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join('\t')).join('\n');

if (typeof module !== 'undefined') module.exports = { parseGrid, gridToSheet, sheetToGrid, toTable, traceQuery, linkRows, tokens, toTSV, toNumber, guessType };
