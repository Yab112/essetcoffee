// Reads the first sheet of an Excel .xlsx file in the browser, as rows of
// text. An .xlsx is a zip of XML files; the browser's own DecompressionStream
// unpacks it, so no spreadsheet library is needed. Formulas come through as
// their last calculated value; dates as Excel's day numbers (rarely in a
// contact list).

type Entry = { name: string; method: number; size: number; offset: number };

function entries(buf: ArrayBuffer): Map<string, Entry> {
  const v = new DataView(buf);
  let eocd = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66_000); i--) {
    if (v.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("This doesn’t look like an Excel file. Save it as .xlsx or .csv and try again.");
  const count = v.getUint16(eocd + 10, true);
  let p = v.getUint32(eocd + 16, true);
  const dec = new TextDecoder();
  const out = new Map<string, Entry>();
  for (let n = 0; n < count && p + 46 <= buf.byteLength; n++) {
    if (v.getUint32(p, true) !== 0x02014b50) break;
    const method = v.getUint16(p + 10, true);
    const size = v.getUint32(p + 20, true);
    const nameLen = v.getUint16(p + 28, true);
    const extra = v.getUint16(p + 30, true);
    const comment = v.getUint16(p + 32, true);
    const offset = v.getUint32(p + 42, true);
    const name = dec.decode(new Uint8Array(buf, p + 46, nameLen));
    out.set(name, { name, method, size, offset });
    p += 46 + nameLen + extra + comment;
  }
  return out;
}

async function read(buf: ArrayBuffer, e: Entry): Promise<string> {
  const v = new DataView(buf);
  const nameLen = v.getUint16(e.offset + 26, true);
  const extra = v.getUint16(e.offset + 28, true);
  const data = new Uint8Array(buf, e.offset + 30 + nameLen + extra, e.size);
  if (e.method === 0) return new TextDecoder().decode(data);
  if (e.method !== 8) throw new Error("This Excel file uses a format we can’t read. Save it as .csv and try again.");
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Response(stream).text();
}

const colIndex = (ref: string) => {
  const letters = /^[A-Z]+/.exec(ref)?.[0] ?? "A";
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
};

export async function readXlsx(buf: ArrayBuffer, maxRows = 20_000): Promise<string[][]> {
  const files = entries(buf);
  const sheetName =
    [...files.keys()].filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort((a, b) => Number(/\d+/.exec(a.slice(14))?.[0]) - Number(/\d+/.exec(b.slice(14))?.[0]))[0] ?? "";
  const sheet = files.get(sheetName);
  if (!sheet) throw new Error("No sheet found in this Excel file.");
  const parser = new DOMParser();
  const shared: string[] = [];
  const ss = files.get("xl/sharedStrings.xml");
  if (ss) {
    const doc = parser.parseFromString(await read(buf, ss), "application/xml");
    for (const si of Array.from(doc.getElementsByTagName("si"))) shared.push(Array.from(si.getElementsByTagName("t")).map((t) => t.textContent ?? "").join(""));
  }
  const doc = parser.parseFromString(await read(buf, sheet), "application/xml");
  const rows: string[][] = [];
  for (const row of Array.from(doc.getElementsByTagName("row"))) {
    if (rows.length >= maxRows) break;
    const cells: string[] = [];
    for (const c of Array.from(row.getElementsByTagName("c"))) {
      const t = c.getAttribute("t");
      const raw = c.getElementsByTagName("v")[0]?.textContent ?? "";
      const value = t === "s" ? (shared[Number(raw)] ?? "") : t === "inlineStr" ? Array.from(c.getElementsByTagName("t")).map((x) => x.textContent ?? "").join("") : raw;
      const ref = c.getAttribute("r");
      cells[ref ? colIndex(ref) : cells.length] = value;
    }
    rows.push(Array.from(cells, (x) => (x ?? "").trim()));
  }
  return rows.filter((r) => r.some(Boolean));
}
