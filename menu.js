// The SQL menu: main clauses, ready-made templates, and every other feature by group.
// In a snippet, ¦ marks where the cursor goes; selected text is wrapped there.

const MAIN = [
  ['select', 'SELECT', 'Choose the columns to show'], ['from', 'FROM', 'Choose the table'], ['where', 'WHERE', 'Keep rows that match'],
  ['group', 'GROUP BY', 'Combine rows that share a value'], ['having', 'HAVING', 'Keep groups that match'],
  ['order', 'ORDER BY', 'Sort the result'], ['limit', 'LIMIT', 'Show only the first rows'],
];

const FEATURES = [
  ['Filters', [
    ['AND', 'AND ¦', 'Both must be true'], ['OR', 'OR ¦', 'Either can be true'], ['NOT', 'NOT ¦', 'Reverse a condition'], ['IN', "IN (¦)", 'Matches any in a list'],
    ['BETWEEN', 'BETWEEN ¦ AND ', 'Within a range, ends included'], ['LIKE', "LIKE '%¦%'", 'Contains text; % is anything, _ is one character'], ['GLOB', "GLOB '*¦*'", 'Case-sensitive pattern'],
    ['IS NULL', 'IS NULL¦', 'The cell is empty'], ['IS NOT NULL', 'IS NOT NULL¦', 'The cell has a value'], ['EXISTS', 'EXISTS (¦)', 'A subquery finds at least one row'],
    ['=', '= ¦', 'Equal'], ['<>', '<> ¦', 'Not equal'], ['<', '< ¦', 'Less than'], ['<=', '<= ¦', 'At most'], ['>', '> ¦', 'Greater than'], ['>=', '>= ¦', 'At least']]],
  ['Columns and order', [
    ['DISTINCT', 'DISTINCT ¦', 'Remove duplicate rows'], ['AS', 'AS ¦', 'Rename a column or table'], ['CASE', 'CASE WHEN ¦ THEN  ELSE  END', 'If / then / else'],
    ['ASC', 'ASC¦', 'Smallest first'], ['DESC', 'DESC¦', 'Largest first'], ['NULLS LAST', 'NULLS LAST¦', 'Put empty cells at the end'], ['OFFSET', 'OFFSET ¦', 'Skip rows, after LIMIT'], ['COLLATE NOCASE', 'COLLATE NOCASE¦', 'Ignore upper and lower case']]],
  ['Totals', [
    ['COUNT(*)', 'COUNT(*)¦', 'Number of rows'], ['COUNT', 'COUNT(¦)', 'Number of cells that aren’t empty'], ['COUNT DISTINCT', 'COUNT(DISTINCT ¦)', 'Number of different values'],
    ['SUM', 'SUM(¦)', 'Add up'], ['AVG', 'AVG(¦)', 'Average'], ['MEDIAN', 'MEDIAN(¦)', 'Middle value'], ['MIN', 'MIN(¦)', 'Smallest'], ['MAX', 'MAX(¦)', 'Largest'], ['GROUP_CONCAT', "GROUP_CONCAT(¦, ', ')", 'Join values into one cell'], ['FILTER', 'FILTER (WHERE ¦)', 'Total only matching rows; goes after SUM(…)']]],
  ['Joins', [
    ['JOIN', 'JOIN ¦ ON ', 'Rows that match in both tables', 1], ['LEFT JOIN', 'LEFT JOIN ¦ ON ', 'All rows from the first table', 1], ['RIGHT JOIN', 'RIGHT JOIN ¦ ON ', 'All rows from the second table', 1],
    ['FULL JOIN', 'FULL JOIN ¦ ON ', 'All rows from both tables', 1], ['CROSS JOIN', 'CROSS JOIN ¦', 'Every combination of rows', 1], ['NATURAL JOIN', 'NATURAL JOIN ¦', 'Match on all shared column names', 1], ['ON', 'ON ¦', 'How the rows match'], ['USING', 'USING (¦)', 'Match on a shared column name']]],
  ['Combine queries', [
    ['UNION', 'UNION\n¦', 'Stack results, no duplicates', 1], ['UNION ALL', 'UNION ALL\n¦', 'Stack results, keep duplicates', 1], ['INTERSECT', 'INTERSECT\n¦', 'Rows in both results', 1], ['EXCEPT', 'EXCEPT\n¦', 'Rows only in the first result', 1],
    ['WITH', 'WITH step AS (\n  ¦\n)\n', 'Name a query, then use it like a table', 1], ['WITH RECURSIVE', 'WITH RECURSIVE n(i) AS (\n  SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 10¦\n)\n', 'Repeat a step, such as counting up', 1], ['Subquery', '(SELECT ¦)', 'A query inside a query'], ['VALUES', 'VALUES (¦)', 'Type rows by hand', 1]]],
  ['Window functions', [
    ['OVER', 'OVER (¦)', 'Calculate across rows without grouping them'], ['PARTITION BY', 'PARTITION BY ¦', 'Restart for each group; goes inside OVER'], ['ROW_NUMBER', 'ROW_NUMBER() OVER (ORDER BY ¦)', 'Number the rows'], ['RANK', 'RANK() OVER (ORDER BY ¦)', 'Rank, with gaps after ties'], ['DENSE_RANK', 'DENSE_RANK() OVER (ORDER BY ¦)', 'Rank, no gaps'],
    ['NTILE', 'NTILE(4) OVER (ORDER BY ¦)', 'Split into equal buckets'], ['PERCENT_RANK', 'PERCENT_RANK() OVER (ORDER BY ¦)', 'Rank from 0 to 1'], ['CUME_DIST', 'CUME_DIST() OVER (ORDER BY ¦)', 'Share of rows at or below'], ['LAG', 'LAG(¦) OVER (ORDER BY )', 'Value from the row before'], ['LEAD', 'LEAD(¦) OVER (ORDER BY )', 'Value from the row after'],
    ['FIRST_VALUE', 'FIRST_VALUE(¦) OVER (ORDER BY )', 'First value in the window'], ['LAST_VALUE', 'LAST_VALUE(¦) OVER ()', 'Last value in the window'], ['NTH_VALUE', 'NTH_VALUE(¦, 2) OVER ()', 'Nth value in the window'], ['ROWS BETWEEN', 'ROWS BETWEEN 2 PRECEDING AND CURRENT ROW¦', 'Moving window; goes inside OVER'], ['WINDOW', 'WINDOW w AS (¦)', 'Name a window to reuse', 1]]],
  ['Text', [
    ['||', '|| ¦', 'Join two pieces of text'], ['CONCAT_WS', "CONCAT_WS(' ', ¦)", 'Join with a separator'], ['UPPER', 'UPPER(¦)', 'To upper case'], ['LOWER', 'LOWER(¦)', 'To lower case'], ['LENGTH', 'LENGTH(¦)', 'Number of characters'], ['TRIM', 'TRIM(¦)', 'Remove outer spaces'],
    ['SUBSTR', 'SUBSTR(¦, 1, 3)', 'Part of the text'], ['INSTR', "INSTR(¦, '')", 'Position of some text'], ['REPLACE', "REPLACE(¦, '', '')", 'Swap one text for another'], ['PRINTF', "PRINTF('%.2f', ¦)", 'Format, such as 2 decimals']]],
  ['Numbers', [
    ['ROUND', 'ROUND(¦, 2)', 'Round to decimals'], ['CEIL', 'CEIL(¦)', 'Round up'], ['FLOOR', 'FLOOR(¦)', 'Round down'], ['ABS', 'ABS(¦)', 'Distance from zero'], ['SIGN', 'SIGN(¦)', '-1, 0 or 1'], ['%', '% ¦', 'Remainder'], ['POWER', 'POWER(¦, 2)', 'Raise to a power'], ['SQRT', 'SQRT(¦)', 'Square root'], ['EXP', 'EXP(¦)', 'e to a power'], ['LN', 'LN(¦)', 'Natural log'], ['LOG10', 'LOG10(¦)', 'Base 10 log'], ['RANDOM', 'RANDOM()¦', 'Random number, new on every run']]],
  ['Dates', [
    ['DATE', 'DATE(¦)', 'Just the date'], ['TIME', 'TIME(¦)', 'Just the time'], ['DATETIME', 'DATETIME(¦)', 'Date and time'], ['STRFTIME', "STRFTIME('%Y-%m', ¦)", 'Part of a date, here the month'], ['JULIANDAY', 'JULIANDAY(¦)', 'Day number; subtract two for days between'], ['UNIXEPOCH', 'UNIXEPOCH(¦)', 'Seconds since 1970'], ['Today', "DATE('now', 'localtime')¦", 'Today’s date'], ['Add days', "DATE(¦, '+7 days')", 'Move a date']]],
  ['Empty cells, types and JSON', [
    ['COALESCE', 'COALESCE(¦, 0)', 'First value that isn’t empty'], ['NULLIF', "NULLIF(¦, '')", 'Turn a value into empty'], ['IIF', 'IIF(¦, , )', 'Short if / then / else'], ['CAST', 'CAST(¦ AS REAL)', 'Change type: REAL, INTEGER or TEXT'], ['TYPEOF', 'TYPEOF(¦)', 'Which type a value has'], ['JSON_EXTRACT', "JSON_EXTRACT(¦, '$.key')", 'Read a value out of JSON']]],
  ['Change rows (your data stays as it is)', [
    ['UPDATE', 'UPDATE ¦ SET ', 'Edit rows; add ; then a SELECT to see it', 1], ['DELETE', 'DELETE FROM ¦ WHERE ', 'Remove rows; add ; then a SELECT to see it', 1], ['INSERT', 'INSERT INTO ¦ VALUES ()', 'Add rows; add ; then a SELECT to see it', 1], ['Comment', '-- ¦', 'A note the query ignores', 1]]],
];

// The columns that suit each job: a category, something to sort by, and something to group on.
function picks(t) {
  const c = t.cols.map((x, i) => { const v = t.rows.map(r => r[i]).filter(y => y !== null); return { ...x, q: quoteName(x.name), v, n: new Set(v).size }; });
  const few = (a, b) => a.n - b.n, lit = v => typeof v === 'number' ? v : `'${String(v ?? '').replace(/'/g, "''")}'`;
  const cat = c.filter(x => x.type === 'text' && x.n).sort(few)[0] || c.filter(x => x.n).sort(few)[0] || c[0];
  const num = c.filter(x => x.type !== 'text' && x !== cat).sort((a, b) => b.n - a.n)[0] || c.find(x => x !== cat) || cat;
  const key = c.find(x => x !== cat && x !== num && x.n && x.n < t.rows.length) || c.find(x => x !== num) || cat;
  return { T: quoteName(t.name), c, cat, num, key, lit };
}

function templates(list, at) {
  const t = list[at], { T, c, cat, num, key, lit } = picks(t), other = list.find((_, i) => i !== at), val = lit(cat.v[0]);
  const both = other && t.cols.find(x => other.cols.some(y => y.name.toLowerCase() === x.name.toLowerCase()));
  const B = other || t, U = quoteName(B.name), l = quoteName((both || (other ? t.cols[0] : key)).name);
  const r = quoteName(both ? B.cols.find(y => y.name.toLowerCase() === both.name.toLowerCase()).name : other ? B.cols[0].name : key.name);
  const bq = quoteName((other ? B.cols.find(x => quoteName(x.name) !== r) || B.cols[0] : num).name);
  const on = `a.${l} = b.${r}`, join = k => `SELECT a.*, b.${bq} AS other_${bq.replace(/\W/g, '') || 'value'}\nFROM ${T} AS a\n${k} JOIN ${U} AS b\n  ON ${on}`;
  const vals = [...new Set(cat.v)].slice(0, 8);
  return [
    ['Basics', [
      ['SELECT FROM WHERE', 'Rows that match a condition', `SELECT *\nFROM ${T}\nWHERE ${cat.q} = ${val}`],
      ['ORDER BY DESC LIMIT', 'The top rows', `SELECT *\nFROM ${T}\nORDER BY ${num.q} DESC\nLIMIT 3`],
      ['GROUP BY HAVING', 'Groups with more than one row', `SELECT ${cat.q}, COUNT(*) AS total\nFROM ${T}\nGROUP BY ${cat.q}\nHAVING COUNT(*) > 1`],
      ['All clauses together', 'Every main clause in order', `SELECT ${cat.q}, COUNT(*) AS total, MAX(${num.q}) AS highest\nFROM ${T}\nWHERE ${num.q} IS NOT NULL\nGROUP BY ${cat.q}\nHAVING COUNT(*) >= 1\nORDER BY total DESC\nLIMIT 10`],
      ['SELECT DISTINCT', 'Each value once', `SELECT DISTINCT ${cat.q}\nFROM ${T}`],
      ['CASE WHEN', 'Label rows by a rule', `SELECT *,\n  CASE WHEN ${cat.q} = ${val} THEN 'yes' ELSE 'no' END AS matches\nFROM ${T}`]]],
    ['Joins', [
      ['CROSS JOIN', other ? 'Every combination of both sheets' : 'Every row paired with every row', `SELECT a.${cat.q}, b.${bq} AS other_${bq.replace(/\W/g, '') || 'value'}\nFROM ${T} AS a\nCROSS JOIN ${U} AS b\nLIMIT 100`],
      ['INNER JOIN', 'Only rows with a match', join('INNER')], ['LEFT JOIN', 'All rows, matched or not', join('LEFT')], ['FULL JOIN', 'All rows from both sides', join('FULL')],
      ['Rows with no match', other ? `In ${t.name} but not ${B.name}` : 'With nothing else in their group', `SELECT a.*\nFROM ${T} AS a\nWHERE NOT EXISTS (\n  SELECT 1 FROM ${U} AS b\n  WHERE ${on}${other ? '' : ' AND a._rowid_ <> b._rowid_'}\n)`],
      ['Self join', 'Pairs of rows in one sheet', `SELECT a.${key.q}, a.${num.q} AS first, b.${num.q} AS second\nFROM ${T} AS a\nJOIN ${T} AS b\n  ON a.${key.q} = b.${key.q} AND a.${num.q} < b.${num.q}`]]],
    ['Going further', [
      ['Pivot', 'Turn values into columns', `SELECT ${key.q},\n${vals.map(v => `  SUM(${cat.q} = ${lit(v)}) AS ${quoteName(String(v))}`).join(',\n')}\nFROM ${T}\nGROUP BY ${key.q}`],
      ['Latest per group', 'One row for each group', `SELECT *\nFROM (\n  SELECT *, ROW_NUMBER() OVER (\n    PARTITION BY ${key.q} ORDER BY ${num.q} DESC\n  ) AS place\n  FROM ${T}\n)\nWHERE place = 1`],
      ['Running total', 'Adds up row by row', `SELECT *,\n  COUNT(*) OVER (PARTITION BY ${key.q} ORDER BY ${num.q}) AS running_count,\n  SUM(${num.q}) OVER (PARTITION BY ${key.q} ORDER BY ${num.q}) AS running_total\nFROM ${T}`],
      ['Change from last row', 'Compare with the row before', `SELECT *,\n  ${num.q} - LAG(${num.q}) OVER (PARTITION BY ${key.q} ORDER BY ${num.q}) AS change\nFROM ${T}`],
      ['WITH', 'Build a query in steps', `WITH totals AS (\n  SELECT ${cat.q}, COUNT(*) AS total\n  FROM ${T}\n  GROUP BY ${cat.q}\n)\nSELECT *\nFROM totals\nWHERE total > 1`],
      ['Subquery', 'Compare each row to the average', `SELECT *\nFROM ${T}\nWHERE ${num.q} > (SELECT AVG(${num.q}) FROM ${T})`],
      ['UNION ALL', 'Stack two results', `SELECT 'first' AS part, ${cat.q} FROM ${T}\nUNION ALL\nSELECT 'second', ${quoteName((other && both ? both : other ? B.cols[0] : cat).name)} FROM ${U}`]]],
  ];
}

// Where a main clause belongs in a simple SELECT. Returns the edit to make: {s, e, text, a, b} with a..b selected after.
function placeClause(sql, name, t) {
  const { T, cat, num, lit } = picks(t), word = Object.fromEntries(MAIN.map(m => [m[0], m[1]]));
  const body = { select: '*', from: T, where: `${cat.q} = ${lit(cat.v[0])}`, group: cat.q, having: 'COUNT(*) > 1', order: `${num.q} DESC`, limit: '10' }[name];
  const k = tokens(sql).filter(x => x.kind !== 'space' && x.kind !== 'comment'), order = MAIN.map(m => m[0]), at = {};
  let d = 0;
  for (let i = 0; i < k.length; i++) {
    if (k[i].v === ')') d--;
    const w = k[i].kind === 'word' && !d ? k[i].v.toLowerCase() : '';
    if (k[i].v === ';' || ['union', 'intersect', 'except', 'with', 'window'].includes(w)) return null;
    if (order.includes(w) && !(w === 'from' && k[i - 1]?.v.toLowerCase() === 'distinct' && i > 2)) at[w] ??= i;
    if (k[i].v === '(') d++;
  }
  if (k.length && at.select !== 0) return null;
  const later = order.slice(order.indexOf(name) + 1).map(w => at[w]).filter(x => x !== undefined).sort((a, b) => a - b)[0];
  if (at[name] !== undefined) { // already there: select what follows it
    const first = at[name] + (name === 'group' || name === 'order' ? 2 : 1), stop = later ?? k.length;
    const a = k[first]?.s ?? k[first - 1].e, b = stop > first ? k[stop - 1].e : a;
    return { s: a, e: a, text: '', a, b };
  }
  const s = later !== undefined ? k[later].s : k.length ? k.at(-1).e : 0, pre = later === undefined && k.length ? '\n' : '';
  const text = `${pre}${word[name]} ${body}${later !== undefined ? '\n' : ''}`, a = s + pre.length + word[name].length + 1;
  return { s, e: k.length ? s : sql.length, text, a, b: a + body.length };
}
