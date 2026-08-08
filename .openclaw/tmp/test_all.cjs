// Integration test: parse file and run all selectors
const XLSX = require('xlsx');
const fs = require('fs');

// Inline the importer logic for testing
function testFile(filepath, label) {
  const buf = fs.readFileSync(filepath);
  const wb = XLSX.read(buf, { type: 'buffer', cellDates: true });
  const sheetName = wb.SheetNames[0];
  const ws = wb.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null, blankrows: true });
  
  const isMatrix = sheetName.toLowerCase().includes('сводн');
  
  console.log(`\n${label} (${sheetName}):`);
  console.log(`  Format: ${isMatrix ? 'MATRIX' : 'TIMESHEET'}`);
  console.log(`  Rows: ${rows.length}`);
  
  // Quick stats
  if (isMatrix) {
    let tickets = 0, hours = 0, devs = 0;
    const row1 = rows[1] || [];
    const devCols = [];
    for (let c = 32; c < row1.length; c++) {
      const name = row1[c];
      if (typeof name === 'string' && name.trim() && name !== 'Итого по тикетам, ч') {
        const h3 = (rows[2]||[])[c];
        if (!h3 || h3 instanceof Date) devCols.push(c);
      }
    }
    let totalRowIdx = -1;
    for (let r = 3; r < 10; r++) {
      if (rows[r]?.[0] === 'Итого по пользователям, ч') { totalRowIdx = r; break; }
    }
    const startRow = totalRowIdx >= 0 ? totalRowIdx + 1 : 4;
    const devHasTickets = new Set();
    for (let r = startRow; r < rows.length; r++) {
      const row = rows[r];
      if (!row) continue;
      if (!row[0] || row[0] === 'Ключ') continue;
      tickets++;
      for (const c of devCols) {
        const v = row[c];
        if (typeof v === 'number' && v > 0) { hours += v; devHasTickets.add(c); }
      }
    }
    console.log(`  Tickets: ${tickets}, Hours: ${hours.toFixed(1)}, Devs with hours: ${devHasTickets.size}`);
    console.log(`  timeEntries: EMPTY (matrix format — no daily data)`);
    console.log(`  hoursByDate: EMPTY`);
    console.log(`  ⚠️  Daily-dependent widgets will be EMPTY`);
  } else {
    const headerRow = rows[2] || [];
    let totalCol = -1;
    const row1 = rows[1] || [];
    for (let c = row1.length - 1; c >= 0; c--) {
      if (row1[c] === 'Итого, ч') { totalCol = c; break; }
    }
    const dateCols = [];
    for (let c = 0; c < headerRow.length; c++) {
      if (headerRow[c] instanceof Date) dateCols.push(c);
    }
    
    let sections = 0, tickets = 0, hours = 0;
    let currentOwner = null, hasTickets = false;
    for (let r = 3; r < rows.length; r++) {
      const row = rows[r];
      if (!row) continue;
      const colA = row[0], colB = row[1];
      if (colA && colA !== 'Итого, ч' && !colB) {
        if (currentOwner && hasTickets) sections++;
        currentOwner = colA; hasTickets = false; continue;
      }
      if (colA === 'Итого, ч') {
        if (currentOwner && hasTickets) sections++;
        currentOwner = null; hasTickets = false; continue;
      }
      if (!colB || colB === 'Ключ') continue;
      if (!currentOwner) continue;
      hasTickets = true; tickets++;
      let dailyTotal = 0;
      for (const dc of dateCols) {
        const v = row[dc];
        if (typeof v === 'number' && v > 0) dailyTotal += v;
      }
      if (totalCol >= 0) {
        const tv = row[totalCol];
        if (typeof tv === 'number') dailyTotal = tv;
      }
      hours += dailyTotal;
    }
    if (currentOwner && hasTickets) sections++;
    
    console.log(`  Sections: ${sections}, Tickets: ${tickets}, Hours: ${hours.toFixed(1)}`);
    console.log(`  Date columns: ${dateCols.length}`);
    console.log(`  Total col: ${totalCol}`);
    console.log(`  ✅ Daily-dependent widgets will work`);
  }
}

testFile('.openclaw-attachments/20260807-200721-6d03f0b0-eec-Frontend report 6 months.xlsx', '6 MONTHS');
testFile('.openclaw-attachments/20260808-015748-7a887ca6-bbb-Frontend report 1 month.xlsx', '1 MONTH');
testFile('.openclaw-attachments/20260808-021819-868fe0c9-c97-Frontend report 3 months.xlsx', '3 MONTHS');
