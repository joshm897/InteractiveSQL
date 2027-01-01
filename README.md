# Sheet SQL

Paste or upload spreadsheet data and query it with SQL. The result updates as you type, and the original rows show which ones were kept or dropped.

Everything runs in the browser. Your data isn't uploaded anywhere.

## Features

- Paste from Google Sheets or Excel, or open CSV, TSV, TXT, JSON and XLSX files
- Live SQLite queries, with joins across several sheets
- SQL menu with templates and a searchable list of features
- Editable cells, undo and saved queries
- Export to CSV, Excel or JSON

## Run it

There is no build step. Serve the folder and open the address it prints:

    python3 -m http.server

It also works on GitHub Pages as is.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page, styles and interface code |
| `logic.js` | Reads pasted text, detects column types, traces result rows to source rows |
| `menu.js` | SQL menu and templates |
| `files.js` | Reads and writes files |
| `engine.js` | Runs SQLite in a web worker |
| `sql-asm.js` | [sql.js](https://github.com/sql-js/sql.js) 1.17.0 |
| `fflate.js` | [fflate](https://github.com/101arrowz/fflate) 0.8.2 |
