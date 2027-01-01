// Reads .csv .tsv .txt .json .xlsx into [{name, grid}], where a grid is rows of text, and writes files back.
const MAX_FILE = 25 * 1024 * 1024;

function decodeText(buf) {
  const b = new Uint8Array(buf);
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1252').decode(b); }
}

async function readFile(file) {
  const m = /^(.*?)(?:\.([^.]+))?$/.exec(file.name), ext = (m[2] || '').toLowerCase();
  if (file.size > MAX_FILE) throw Error(`${file.name} is over 25 MB.`);
  if (!['csv', 'tsv', 'txt', 'json', 'xlsx', 'xlsm'].includes(ext))
    throw Error(`${file.name} isn’t a supported type. Use CSV, TSV, TXT, JSON or XLSX${ext === 'xls' ? ' (open the old .xls file and save it as .xlsx)' : ''}.`);
  const buf = await file.arrayBuffer();
  let out;
  if (ext.startsWith('xls')) {
    try { out = readXlsx(new Uint8Array(buf)); } catch { throw Error(`${file.name} couldn’t be read. It may be damaged or password protected.`); }
    if (out.length === 1 && /^sheet ?1$/i.test(out[0].name)) out[0].name = m[1];
  } else if (ext === 'json') out = [{ name: m[1], grid: readJson(decodeText(buf), file.name) }];
  else {
    const text = decodeText(buf).replace(/^\uFEFF/, ''), first = text.split(/\r?\n/, 1)[0];
    const sep = ext === 'tsv' ? '\t' : ext === 'csv' ? [',', ';', '\t', '|'].map(c => [c, first.split(c).length]).sort((a, b) => b[1] - a[1])[0][0] : undefined;
    out = [{ name: m[1], grid: parseGrid(text, sep) }];
  }
  out = out.filter(s => s.grid.length);
  if (!out.length) throw Error(`${file.name} has no rows.`);
  return out;
}

function readJson(text, name) {
  let j; try { j = JSON.parse(text); } catch { throw Error(`${name} isn’t valid JSON.`); }
  if (!Array.isArray(j)) j = Object.values(j ?? {}).find(Array.isArray) || [j];
  const str = v => v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
  if (j.every(Array.isArray)) return j.map(r => r.map(str));
  const keys = new Set(); j.forEach(o => Object.keys(Object(o)).forEach(k => keys.add(k)));
  if (!keys.size) throw Error(`${name} needs a list of records.`);
  return [[...keys], ...j.map(o => [...keys].map(k => str(o?.[k])))];
}

function readXlsx(bytes) {
  const zip = fflate.unzipSync(bytes, { filter: f => /^xl\/(workbook|styles|sharedStrings)\.xml$|^xl\/_rels\/workbook|^xl\/worksheets\/[^/]+\.xml$/i.test(f.name) });
  const xml = p => zip[p] && new DOMParser().parseFromString(fflate.strFromU8(zip[p]), 'application/xml');
  const all = (n, t) => n ? [...n.getElementsByTagNameNS('*', t)] : [];
  const text = n => all(n, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('');
  const shared = all(xml('xl/sharedStrings.xml'), 'si').map(text);
  const styles = xml('xl/styles.xml'), custom = {};
  all(styles, 'numFmt').forEach(f => { custom[f.getAttribute('numFmtId')] = f.getAttribute('formatCode'); });
  const isDate = all(all(styles, 'cellXfs')[0], 'xf').map(x => {
    const id = +x.getAttribute('numFmtId'), code = (custom[id] || '').replace(/"[^"]*"|\\.|\[[^\]]*\]/g, '');
    return (id >= 14 && id <= 22) || (id >= 45 && id <= 47) || /[ymdhs]/i.test(code);
  });
  const book = xml('xl/workbook.xml'), rels = {};
  all(xml('xl/_rels/workbook.xml.rels'), 'Relationship').forEach(r => { rels[r.getAttribute('Id')] = r.getAttribute('Target').replace(/^\/?(xl\/)?/, 'xl/'); });
  const pr = all(book, 'workbookPr')[0]?.getAttribute('date1904'), shift = pr === '1' || pr === 'true' ? 1462 : 0;
  const date = n => {
    const iso = new Date(Math.round((n + shift - 25569) * 86400) * 1000).toISOString();
    return n < 1 ? iso.slice(11, 19) : n % 1 ? iso.slice(0, 19).replace('T', ' ') : iso.slice(0, 10);
  };
  const column = ref => { let n = 0; for (const c of ref.match(/^[A-Z]+/)[0]) n = n * 26 + c.charCodeAt(0) - 64; return n - 1; };
  return all(book, 'sheet').map(s => {
    const id = [...s.attributes].find(a => a.localName === 'id' && a.name !== 'sheetId')?.value;
    const grid = all(xml(rels[id]), 'row').map(r => {
      const out = []; let x = -1;
      for (const c of all(r, 'c')) {
        const ref = c.getAttribute('r'), t = c.getAttribute('t'); x = ref ? column(ref) : x + 1;
        const v = all(c, 'v')[0]?.textContent ?? '';
        out[x] = t === 's' ? shared[v] ?? '' : t === 'inlineStr' ? text(c) : t === 'b' ? (v === '1' ? 'TRUE' : 'FALSE') : t === 'str' || t === 'e' || t === 'd' || v === '' ? v
          : isDate[c.getAttribute('s')] ? date(+v) : String(+Number(v).toPrecision(15));
      }
      return Array.from(out, v => (v ?? '').trim());
    }).filter(r => r.some(Boolean));
    const w = grid.reduce((a, r) => Math.max(a, r.length), 0);
    return { name: s.getAttribute('name'), grid: grid.map(r => [...r, ...Array(w - r.length).fill('')]) };
  });
}

// sheets: [{name, cols, rows}]
function writeXlsx(sheets) {
  const x = s => String(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = 'http://schemas.openxmlformats.org/', M = NS + 'spreadsheetml/2006/main', R = NS + 'officeDocument/2006/relationships', P = NS + 'package/2006/';
  const cell = (v, s) => v === null ? '<c/>' : typeof v === 'number' && Number.isFinite(v) ? `<c><v>${v}</v></c>` : `<c t="inlineStr"${s ? ' s="1"' : ''}><is><t xml:space="preserve">${x(show(v))}</t></is></c>`;
  const used = new Set(), names = sheets.map(s => { const b = s.name.replace(/[\\/?*[\]:]/g, '_').slice(0, 28) || 'Sheet'; let n = b, k = 2; while (used.has(n.toLowerCase())) n = b + '_' + k++; used.add(n.toLowerCase()); return n; });
  const files = {
    '[Content_Types].xml': `${H}<Types xmlns="${P}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${names.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`,
    '_rels/.rels': `${H}<Relationships xmlns="${P}relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `${H}<workbook xmlns="${M}" xmlns:r="${R}"><sheets>${names.map((n, i) => `<sheet name="${x(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `${H}<Relationships xmlns="${P}relationships">${names.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rIdS" Type="${R}/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': `${H}<styleSheet xmlns="${M}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf xfId="0"/><xf xfId="0" fontId="1" applyFont="1"/></cellXfs></styleSheet>`,
  };
  sheets.forEach((s, i) => {
    files[`xl/worksheets/sheet${i + 1}.xml`] = `${H}<worksheet xmlns="${M}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetData><row>${s.cols.map(c => cell(String(c), 1)).join('')}</row>${s.rows.map(r => `<row>${r.map(v => cell(v)).join('')}</row>`).join('')}</sheetData></worksheet>`;
  });
  files['xl/workbook.xml'] = files['xl/workbook.xml'].replace('<sheets>', '<bookViews><workbookView/></bookViews><sheets>');
  return fflate.zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, fflate.strToU8(v)])));
}
const writeCSV = (cols, rows) => '\uFEFF' + [cols, ...rows].map(r => r.map(v => { const s = show(v); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\r\n');
function writeJSON(cols, rows) {
  const k = sqlNames(cols);
  return JSON.stringify(rows.map(r => Object.fromEntries(k.map((n, i) => [n, r[i] instanceof Uint8Array ? show(r[i]) : r[i]]))), null, 2);
}
