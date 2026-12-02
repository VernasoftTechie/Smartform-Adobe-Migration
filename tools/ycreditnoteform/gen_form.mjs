#!/usr/bin/env node
// YCREDITNOTEFORM_ADT generator - step 2 of version 1 (Context + layout), Window-5, 2026-12-02.
// Version 1 = exactly the legacy design (rulebook 2a, the client answered "proceed with defaults").
// Rerun reproduces src/ycreditnoteform_adt.sfpf.xml and src/ycreditnoteform_adt.sfpf.xdp byte for byte:
//   node tools/ycreditnoteform/gen_form.mjs
// Sources (nothing typed by hand except the mapping table below, which the generator checks against the export):
//   - the client's empty form (commit fb467eb = their recreated form f0a6e5c): everything outside <pageSet> + body and the datasets stays as SAP wrote it;
//   - the extract of the legacy export (window positions, text lines, paragraph formats, table line types);
//   - the SmartStyle YCREDITSTYLE export (fonts, sizes, bold, alignment, indent, 6 LPI);
//   - the raw export for what the extract drops (line-type cell borders, title box border, the leading blank of the title line).
// Geometry model (no wizard form / printout supplied - every number below is UNPROVEN until the client's preview):
//   each legacy paragraph line i of a window starts at  window top + i x 25.4 / LPI  (6 LPI = 4.233 mm; the HEADER window is
//   exactly 5 lines high, which supports it); the Adobe object is placed at that line top with a 0.5 mm top inset, i.e. the
//   construct SAP's own migration wizard produced for window texts on ZMMET_PO_SF (top inset 0.5 mm, line pitch = style LPI).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const FORM = 'YCREDITNOTEFORM_ADT';
const BASE_COMMIT = 'fb467eb'; // client's recreated empty YCREDITNOTEFORM_ADT (f0a6e5c, 2026-12-02 08:54; first baseline da7851d was lost in SAP)
const extract = JSON.parse(fs.readFileSync(path.join(root, 'docs/legacy_grab/YCREDITNOTEFORM_extract.json'), 'utf8'));
const styleXml = fs.readFileSync(path.join(root, 'vernasofttechie-ycreditnoteform/style_ycreditstyle.xml'), 'utf8');
const rawXml = fs.readFileSync(path.join(root, 'vernasofttechie-ycreditnoteform/ycreditnoteform.xml'), 'utf8').replace(/\r?\n/g, '');
const git = (args) => {
  const r = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout;
};
const baseXdp = git(['show', `${BASE_COMMIT}:src/ycreditnoteform_adt.sfpf.xdp`]).replace(/\r\n/g, '\n');
const baseSfpf = git(['show', `${BASE_COMMIT}:src/ycreditnoteform_adt.sfpf.xml`]).replace(/\r\n/g, '\n');

// ------------------------------------------------------------------ the legacy tree
const ALL = [];
(function walk(n) { ALL.push(n); (n.children || []).forEach(walk); }(extract.tree));
const byName = (name, type) => {
  const n = ALL.find((x) => x.name === name && (!type || x.type === type));
  if (!n) throw new Error(`legacy node ${name} not found in the extract`);
  return n;
};
const cm = (s) => { const m = String(s || '').match(/^([\d.]+)\s*CM$/i); return m ? Math.round(Number(m[1]) * 1000) / 100 : 0; }; // -> mm
const WIN = {};
for (const w of ALL.filter((x) => x.type === 'WI')) {
  const g = w.geometry;
  WIN[w.name] = { x: cm(g.left), y: cm(g.top), w: cm(g.width), h: cm(g.height) };
}
// printed lines of a text node: "/*" lines are comments (never print); "=" continues the previous line (no new line)
function linesOf(textName) {
  const n = byName(textName, 'TI');
  const out = [];
  for (const l of n.text.E) {
    if (l.fmt === '/*') continue;
    if (l.fmt === '=') { out[out.length - 1].line += l.line; continue; }
    out.push({ fmt: l.fmt, line: l.line });
  }
  return { node: n, lines: out };
}

// ------------------------------------------------------------------ the SmartStyle
const tag = (s, t) => (s.match(new RegExp(`<${t}>([^<]*)</${t}>`)) || [])[1] ?? '';
const HEAD = styleXml.match(/<HEADER>[\s\S]*?<\/HEADER>/)[0];
const PARAS = {}; for (const m of styleXml.matchAll(/<SSFPARAS>([\s\S]*?)<\/SSFPARAS>/g)) PARAS[tag(m[1], 'TDPARGRAPH')] = m[1];
const CHARS = {}; for (const m of styleXml.matchAll(/<SSFSTRINGS>([\s\S]*?)<\/SSFSTRINGS>/g)) CHARS[tag(m[1], 'TDSTRING')] = m[1];
const LPI = Number(tag(HEAD, 'LPI')); const CPI = Number(tag(HEAD, 'CPI'));
const PITCH = 25.4 / LPI;       // 4.233 mm
const CH = 25.4 / CPI;          // one character (TDPLEFT unit CH) = 2.54 mm
// SAP printer font families -> Adobe typefaces. COURIER and TIMES have direct equivalents; THDRAFT has none (it is a printer
// font of the legacy output device) - Arial is used and flagged as unproven in the status entry.
const FAMILY = { COURIER: 'Courier New', TIMES: 'Times New Roman', THDRAFT: 'Arial' };
const STD_PARA = tag(HEAD, 'TDFIRSTPAR'); // '*' in a text = the style's standard paragraph (P1)
function fontOf(pfmt, cfmt) {
  const pName = pfmt === '*' ? STD_PARA : pfmt;
  const p = PARAS[pName];
  if (!p) throw new Error(`paragraph format ${pfmt} not in YCREDITSTYLE`);
  let fam = tag(p, 'TDFAMILY') || tag(HEAD, 'TDFAMILY');
  let size = Number(tag(p, 'TDHEIGHT')) || Number(tag(HEAD, 'TDHEIGHT'));
  const pb = tag(p, 'TDBOLD');
  let bold = pb === 'X' || (pb === '*' && tag(HEAD, 'TDBOLD') === 'X');
  let underline = tag(p, 'TDUNDERLIN') === 'X';
  if (cfmt) {
    const c = CHARS[cfmt];
    if (!c) throw new Error(`character format ${cfmt} not in YCREDITSTYLE`);
    if (tag(c, 'TDFAMILY')) fam = tag(c, 'TDFAMILY');
    if (Number(tag(c, 'TDHEIGHT'))) size = Number(tag(c, 'TDHEIGHT'));
    if (tag(c, 'TDBOLD') === 'X') bold = true; else if (tag(c, 'TDBOLD') === '') bold = false;
    if (tag(c, 'TDUNDERLIN') === 'X') underline = true;
  }
  if (!FAMILY[fam]) throw new Error(`no Adobe typeface for the SAP font family ${fam}`);
  const just = tag(p, 'TDPJUSTIFY');
  const left = Number(tag(p, 'TDPLEFT')) * (tag(p, 'TDPLEFTU') === 'CH' ? CH : tag(p, 'TDPLEFTU') === 'CM' ? 10 : 0);
  return { face: FAMILY[fam], pt: size / 10, bold, underline, align: just === 'CENTER' ? 'center' : just === 'RIGHT' ? 'right' : 'left', indent: left, sap: `${pName}${cfmt ? `+${cfmt}` : ''} ${fam} ${size / 10} pt${bold ? ' bold' : ''}${underline ? ' underlined' : ''}` };
}

// ------------------------------------------------------------------ raw-export facts the extract does not carry
const twToPt = (tw) => `${Math.round((Number(tw) / 20) * 100) / 100}pt`; // 20 twips = 1 pt
const CELLS = (() => {
  const cells = rawXml.match(/<CELLS>.*?<\/CELLS>/)[0];
  const out = {};
  for (const it of cells.match(/<item><NAME>%LTYPE\d<\/NAME>.*?<\/BORDERS><\/item>/g)) {
    const g = (t) => (it.match(new RegExp(`<${t}>([^<]*)<`)) || [])[1];
    const lt = g('NAME');
    (out[lt] ||= []).push({ w: Number(g('CWIDTH')) * 10, t: Number(g('LTOP')), r: Number(g('LRIGHT')), b: Number(g('LBOTTOM')), l: Number(g('LLEFT')) });
  }
  return out;
})();
const TITLE_BOX = (() => {
  const i = rawXml.indexOf('<INAME>%TEXT15</INAME>');
  const seg = rawXml.slice(rawXml.lastIndexOf('<sf:NODE>', i), i);
  const b = seg.match(/<BORDER>(.*?)<\/BORDER>/) || rawXml.slice(i, i + 8000).match(/<BORDER>(.*?)<\/BORDER>/);
  const th = [...b[1].matchAll(/<THICKNESS>([\d.]+)<\/THICKNESS>/g)].map((m) => Number(m[1]));
  if (th.length !== 4 || th.some((x) => x !== th[0])) throw new Error('title box: expected four equal border edges');
  return { thickness: twToPt(th[0]) };
})();
// the title line is " <C2>CREDIT NOTE</>" in the raw export: one blank in the paragraph font before the title
const TITLE_LEADING_BLANK = /<TDLINE> &lt;C2&gt;CREDIT NOTE/.test(rawXml);

// ------------------------------------------------------------------ XML helpers
const X = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const mm = (v) => `${Math.round(v * 1000) / 1000}mm`;
const out = [];
let ind = 3;
const w = (s) => out.push(`${'  '.repeat(ind)}${s}`);
const open = (s) => { w(s); ind += 1; };
const close = (s) => { ind -= 1; w(s); };
const USED = new Map(); // Context scalar -> where it is bound
const LOOP = { table: 'GT_ITEMS', fields: [] };
const fontXml = (f) => `<font size="${f.pt}pt" typeface="${f.face}"${f.bold ? ' weight="bold"' : ''}${f.underline ? ' underline="1"' : ''}/>`;
const marginXml = (t, l, r = 0, b = 0) => `<margin bottomInset="${mm(b)}" leftInset="${mm(l)}" rightInset="${mm(r)}" topInset="${mm(t)}"/>`;
const paraXml = (a, lh) => `<para hAlign="${a}"${lh ? ` lineHeight="${mm(lh)}"` : ''} vAlign="top"/>`;
const EDGE = (pt) => (pt ? `<edge thickness="${pt}"/>` : '<edge presence="hidden"/>');
// XFA edge order is top, right, bottom, left (rulebook 5.1)
const borderXml = (c) => `<border>${EDGE(c.t && twToPt(c.t))}${EDGE(c.r && twToPt(c.r))}${EDGE(c.b && twToPt(c.b))}${EDGE(c.l && twToPt(c.l))}</border>`;
const bindXml = (ref) => `<bind match="dataRef" ref="${ref}"/><connect connection="${FORM}" ref="$.${ref.replace(/^\$record\./, '').replace(/^\$\./, '')}" usage="importOnly"/>`;
const readyHide = (cond) => `<event activity="ready" name="event__ready" ref="$form"><script contentType="application/x-formcalc" runAt="server">${X(`if (${cond}) then $.presence = "hidden" endif`)}</script></event>`;
const TOP_INSET = 0.5;
// object height of one legacy line: the line pitch, or more for a large font so that nothing is clipped (the next line's object
// may overlap it; nothing has a border there)
const lineH = (f) => Math.max(PITCH, Math.ceil((TOP_INSET + 1.25 * f.pt * 25.4 / 72) * 10) / 10);
const field = ({ name, x, y, wd, h, minH, f, inset = {}, lh, ref, def, multi, border }) => {
  const ui = multi ? '<ui><textEdit multiLine="1"><border presence="hidden"/><margin/></textEdit></ui>' : '<ui><textEdit/></ui>';
  const geo = `${minH != null ? `minH="${mm(minH)}"` : `h="${mm(h)}"`} name="${name}"${x != null ? ` x="${mm(x)}" y="${mm(y)}"` : ''} w="${mm(wd)}"`;
  const dv = def != null ? `<value><text>${X(def)}</text></value>` : '';
  w(`<field ${geo}>${ui}${fontXml(f)}${marginXml(inset.t ?? TOP_INSET, (inset.l ?? 0) + f.indent, inset.r ?? 0)}${paraXml(f.align, lh)}${border ? borderXml(border) : ''}${dv}${bindXml(ref)}</field>`);
};
const draw = ({ name, x, y, wd, h, f, inset = {}, text, border }) => {
  const geo = `h="${mm(h)}" name="${name}"${x != null ? ` x="${mm(x)}" y="${mm(y)}"` : ''} w="${mm(wd)}"`;
  w(`<draw ${geo}><ui><textEdit/></ui><value><text>${X(text)}</text></value>${fontXml(f)}${marginXml(inset.t ?? TOP_INSET, (inset.l ?? 0) + f.indent, inset.r ?? 0)}${paraXml(f.align)}${border ? borderXml(border) : ''}</draw>`);
};
const scalar = (fieldName, where) => { USED.set(fieldName, where); return `$record.${fieldName}`; };

// ------------------------------------------------------------------ mapping of every printed legacy line (checked against the export)
// kind static: the legacy text is printed as is; kind bind: the line is exactly one field (or a prepared GV_ text, see interface)
const cFmt = (line) => (line.match(/^\s*<(C\d)>/) || [])[1] || null;
const strip = (line) => line.replace(/<\/?(C\d)?>/g, '');
function lineAt(textName, i, expect) {
  const { lines } = linesOf(textName);
  const l = lines[i];
  if (!l || !expect.test(l.line)) throw new Error(`${textName} line ${i}: export has "${l && l.line}", mapping expects ${expect}`);
  return l;
}
// One baseline for every legacy line, whatever its font: BASE mm below the line top - the place the 12 pt standard line of the style
// gets with the 0.5 mm top inset (0.5 + 0.717 em = 3.535 mm). A larger font (20 pt title) therefore moves UP, as a SAPscript line
// keeps its baseline when the font is taller than the line pitch; the object starts at baseline - 0.717 em with no top inset.
const EM = (f) => f.pt * 25.4 / 72;
const BASE = TOP_INSET + 0.717 * EM({ pt: Number(tag(HEAD, 'TDHEIGHT')) / 10 });
const topFor = (lineTop, f) => lineTop + BASE - 0.717 * EM(f);
function windowLine(win, textName, i, expect, spec) {
  const W = WIN[win];
  const l = lineAt(textName, i, expect);
  const f = spec.font || fontOf(l.fmt, cFmt(l.line));
  const lineTop = W.y + i * PITCH;
  const base = { name: spec.name, x: W.x + (spec.dx || 0), y: topFor(lineTop, f), wd: spec.wd ?? W.w - (spec.dx || 0), h: lineH(f), f, inset: { t: 0, ...(spec.inset || {}) } };
  if (spec.ref) field({ ...base, ref: scalar(spec.ref, `${win} ${textName} line ${i}`), def: spec.def });
  else draw({ ...base, text: strip(l.line) });
  return { win, textName, i, y: lineTop, baseline: lineTop + BASE, f };
}

// ================================================================== page area: the secondary windows (every page, as %PAGE1 -> %PAGE1)
const MAIN = WIN.MAIN;
const placed = [];
open('<pageSet>');
open('<pageArea id="Page1" name="Page1">');
w(`<contentArea h="${mm(MAIN.h)}" name="MAIN" w="${mm(MAIN.w)}" x="${mm(MAIN.x)}" y="${mm(MAIN.y)}"/>`);
w('<medium long="297mm" short="210mm" stock="a4"/>');
// %GRAPHIC1: GRAPHICS / DANGOTE LOGO / BMAP colour, read at run time into GV_LOGO (Context graphic node GRAPHIC)
{
  const g = byName('%GRAPHIC1', 'GR').graphic;
  if (g.name !== 'DANGOTE LOGO' || g.id !== 'BMAP' || g.btype !== 'BCOL') throw new Error('graphic changed in the export');
  const L = WIN['%GRAPHIC1'];
  // binding as in the client's ZSDAF_V3_SEA001, whose page-area logo prints: `$.<graphic node>` (2026-12-02: `$record.GRAPHIC` without
  // the GV_LOGO data node showed no logo in the client's preview - F99)
  w(`<field h="${mm(L.h)}" name="LOGO" w="${mm(L.w)}" x="${mm(L.x)}" y="${mm(L.y)}"><ui><imageEdit/></ui><bind match="dataRef" ref="$.GRAPHIC"/></field>`);
  placed.push({ name: 'LOGO', y: L.y });
}
// HEADERWINDOW %TEXT1: company title / blank / plant / blank / TIN line
placed.push(windowLine('HEADERWINDOW', '%TEXT1', 0, /^&LV_TITLE&$/, { name: 'LV_TITLE', ref: 'LV_TITLE' }));
placed.push(windowLine('HEADERWINDOW', '%TEXT1', 2, /^&LV_PLANT_DES&$/, { name: 'LV_PLANT_DES', ref: 'LV_PLANT_DES' }));
placed.push(windowLine('HEADERWINDOW', '%TEXT1', 4, /^TIN &LV_TINNO&$/, { name: 'TIN_LINE', ref: 'GV_TIN_LINE', def: 'TIN ' }));
// DATEWINDOW %TEXT2 (ZG2) / %TEXT21 (ZL2): prepared lines GV_DOC_NO_LINE / GV_DATE_LINE (same place, same format)
lineAt('%TEXT21', 0, /^DN NO:&V1_VBELN&$/); lineAt('%TEXT21', 1, /^DATE :&V_DATE&$/);
placed.push(windowLine('DATEWINDOW', '%TEXT2', 0, /^CN NO:&V1_VBELN&$/, { name: 'DOC_NO_LINE', ref: 'GV_DOC_NO_LINE', def: 'CN NO:' }));
placed.push(windowLine('DATEWINDOW', '%TEXT2', 1, /^DATE :&V_DATE&$/, { name: 'DATE_LINE', ref: 'GV_DATE_LINE', def: 'DATE :' }));
// CREDETNOTE %TEXT15 (ZG2) / %TEXT11 (ZL2): blank line + title (C2), box drawn by the text node borders (2 lines high)
{
  const W = WIN.CREDETNOTE;
  lineAt('%TEXT11', 1, /^<C2>DEBIT NOTE<\/>$/);
  const l = lineAt('%TEXT15', 1, /^<C2>CREDIT NOTE<\/>$/);
  const f = fontOf(l.fmt, cFmt(l.line));
  const pf = fontOf(l.fmt, null);
  const blank = TITLE_LEADING_BLANK ? Math.round(0.278 * pf.pt * 25.4 / 72 * 1000) / 1000 : 0; // one blank in the paragraph font (Arial: 0.278 em)
  const lines = linesOf('%TEXT15').lines.length;
  // no fixed height: the subform grows to the title field, nothing is clipped
  open(`<subform layout="position" name="TITLE" w="${mm(W.w)}" x="${mm(W.x)}" y="${mm(W.y)}">`);
  w(`<draw h="${mm(lines * PITCH)}" name="TITLE_BOX" w="${mm(W.w)}" x="0mm" y="0mm"><value><rectangle>${`<edge thickness="${TITLE_BOX.thickness}"/>`}</rectangle></value></draw>`);
  field({ name: 'DOC_TITLE', x: 0, y: topFor(PITCH, f), wd: W.w, h: lineH(f), f, inset: { t: 0, l: blank }, ref: scalar('GV_DOC_TITLE', 'CREDETNOTE %TEXT15 / %TEXT11 line 1'), def: 'CREDIT NOTE' });
  w(readyHide('Len($record.GV_DOC_TITLE.value) == 0'));
  w('<bind match="none"/>');
  close('</subform>');
  placed.push({ name: 'TITLE', y: W.y + PITCH, baseline: W.y + PITCH + BASE, f });
}
// ADDRESSWINDOW %TEXT3: TO: + five address lines
placed.push(windowLine('ADDRESSWINDOW', '%TEXT3', 0, /^TO:$/, { name: 'TO_LABEL' }));
['C_NAME1', 'C_STRAS', 'C_ORT01', 'LANDX50', 'C_PSTLZ'].forEach((fld, k) => placed.push(windowLine('ADDRESSWINDOW', '%TEXT3', k + 1, new RegExp(`^&${fld}&$`), { name: fld, ref: fld })));
// TEXTWINDOW %TEXT19 (ZL2, P1) / %TEXT20 (ZG2, '*' = standard paragraph P1): one prepared line GV_ADVICE_TEXT
lineAt('%TEXT19', 0, /^Be advised that your account has been debited as shown below:$/);
if (fontOf(linesOf('%TEXT19').lines[0].fmt).sap !== fontOf(linesOf('%TEXT20').lines[0].fmt).sap) throw new Error('advice texts differ in format');
placed.push(windowLine('TEXTWINDOW', '%TEXT20', 0, /^Be advised that your account has been credited as shown below:$/, { name: 'ADVICE_TEXT', ref: 'GV_ADVICE_TEXT', def: 'Be advised that your account has been credited as shown below:' }));
// FOOTERWINDOW %TEXT4: signature lines (static, every page)
placed.push(windowLine('FOOTERWINDOW', '%TEXT4', 0, /^<C1>_+\s+_+\s+_+<\/>$/, { name: 'SIGN_LINES' }));
placed.push(windowLine('FOOTERWINDOW', '%TEXT4', 1, /^<C1> Prepared By\s+Checked By\s+Approved By<\/>$/, { name: 'SIGN_LABELS' }));
w('<occur max="-1" min="1"/>');
close('</pageArea>');
close('</pageSet>');

// ================================================================== body = MAIN window: %TABLE1 (only if V_FLAG = 'Y': GV_SHOW_TABLE = X)
const tbl = byName('%TABLE1', 'SE');
const colW = tbl.columns['%LTYPE1'].map(cm);
for (const lt of ['%LTYPE2', '%LTYPE3']) if (tbl.columns[lt].map(cm).join() !== colW.join()) throw new Error(`${lt} widths differ from %LTYPE1`);
if (Math.abs(colW.reduce((a, b) => a + b, 0) - MAIN.w) > 0.01) throw new Error('table width differs from the main window');
const tableOpen = (name, widths) => open(`<subform columnWidths="${widths.map(mm).join(' ')}" layout="table" name="${name}">`);
const rowOpen = (name, role) => { open(`<subform layout="row" name="${name}">`); w(`<assist role="${role}"/>`); };
const lineObj = (textName, i, expect) => { const l = lineAt(textName, i, expect); return { l, f: fontOf(l.fmt, cFmt(l.line)) }; };

open(`<subform layout="tb" name="TABLE1" w="${mm(MAIN.w)}">`);
// header event %ROW1 (%LTYPE1, borders on all four sides): "S/NO" + blank line, "DETAILS" + blank line, &LV_CURR_DES&
{
  const B = CELLS['%LTYPE1'];
  const rowH = Math.max(...['%TEXT5', '%TEXT6', '%TEXT7'].map((t) => linesOf(t).lines.length)) * PITCH;
  tableOpen('HEADER', colW);
  rowOpen('HeaderRow', 'TH');
  const a = lineObj('%TEXT5', 0, /^S\/NO$/); draw({ name: 'H_SLNO', wd: colW[0], h: rowH, f: a.f, text: 'S/NO', border: B[0] });
  const b = lineObj('%TEXT6', 0, /^DETAILS$/); draw({ name: 'H_DETAILS', wd: colW[1], h: rowH, f: b.f, text: 'DETAILS', border: B[1] });
  const c = lineObj('%TEXT7', 0, /^&LV_CURR_DES&$/); field({ name: 'LV_CURR_DES', wd: colW[2], h: rowH, f: c.f, ref: scalar('LV_CURR_DES', '%ROW1 %TEXT7'), border: B[2] });
  w('<bind match="none"/>');
  close('</subform>');
  w('<bind match="none"/>');
  close('</subform>');
}
// main area: per item %ROW2 (%LTYPE2) then %ROW3 TOTAL (%LTYPE3) - GT_ITEMS keeps both texts (interface step 1)
{
  open(`<subform layout="tb" name="GT_ITEMS" w="${mm(MAIN.w)}">`);
  open(`<subform layout="tb" name="DATA" w="${mm(MAIN.w)}">`);
  w('<occur max="-1" min="0"/>');
  w(`<bind match="dataRef" ref="$.DATA[*]"/><connect connection="${FORM}" ref="$.DATA" usage="importOnly"/>`);
  const B2 = CELLS['%LTYPE2']; const B3 = CELLS['%LTYPE3'];
  tableOpen('ITEM', colW);
  rowOpen('Row1', 'TR');
  const s = lineObj('%TEXT14', 0, /^&V_SLNO&$/); LOOP.fields.push('SLNO');
  field({ name: 'SLNO', wd: colW[0], h: PITCH, f: s.f, ref: '$.SLNO', border: B2[0] });
  const d = lineObj('%TEXT18', 0, /^&V2_BEZEI& in respect of sales order no &WA_VBRP-AUBEL& date$/); LOOP.fields.push('DETAILS');
  lineAt('%TEXT18', 1, /^&WA_VBRP-ERDAT& as per attached\.$/);
  field({ name: 'DETAILS', wd: colW[1], minH: PITCH, f: d.f, lh: PITCH - TOP_INSET, multi: true, ref: '$.DETAILS', border: B2[1] });
  const m = lineObj('%TEXT12', 0, /^&V_NETWR&$/); LOOP.fields.push('AMOUNT');
  field({ name: 'AMOUNT', wd: colW[2], h: PITCH, f: m.f, ref: '$.AMOUNT', border: B2[2] });
  w('<bind match="none"/>');
  close('</subform>');
  w('<bind match="none"/>');
  close('</subform>');
  tableOpen('TOTAL', colW);
  rowOpen('Row1', 'TR');
  draw({ name: 'T_EMPTY', wd: colW[0], h: PITCH, f: s.f, text: '', border: B3[0] });
  const t = lineObj('%TEXT9', 0, /^<C1> TOTAL<\/>$/);
  draw({ name: 'T_LABEL', wd: colW[1], h: PITCH, f: t.f, text: strip(t.l.line), border: B3[1] });
  const v = lineObj('%TEXT13', 0, /^<C1> &TOT_NETWR&<\/>$/); LOOP.fields.push('TOTAL');
  field({ name: 'TOTAL', wd: colW[2], h: PITCH, f: v.f, ref: '$.TOTAL', border: B3[2] });
  w('<bind match="none"/>');
  close('</subform>');
  w('<bind match="none"/>');
  close('</subform>');
  close('</subform>');
  w(`<bind match="dataRef" ref="$record.${LOOP.table}"/><connect connection="${FORM}" ref="$.${LOOP.table}" usage="importOnly"/>`);
  close('</subform>');
}
// footer event %ROW4 (%LTYPE4, one cell): amount in words, prepared GV_WORDS_LINE
{
  const B4 = CELLS['%LTYPE4'];
  const wl = lineObj('%TEXT10', 0, /^<C1>AMOUNT IN WORDS:&lv_totwords&\.<\/>$/);
  tableOpen('WORDS', [MAIN.w]);
  rowOpen('Row1', 'TR');
  field({ name: 'WORDS_LINE', wd: MAIN.w, minH: PITCH, f: wl.f, lh: PITCH - TOP_INSET, multi: true, ref: scalar('GV_WORDS_LINE', '%ROW4 %TEXT10'), def: 'AMOUNT IN WORDS:', border: B4[0] });
  w('<bind match="none"/>');
  close('</subform>');
  w('<bind match="none"/>');
  close('</subform>');
}
w(readyHide(`${scalar('GV_SHOW_TABLE', '%TABLE1 condition V_FLAG = Y')}.value ne "X"`));
w('<bind match="none"/>');
close('</subform>');

// ================================================================== Context (SFP node shapes of the activated client forms; deterministic ids)
const guid = (key) => crypto.createHash('md5').update(`${FORM}/${key}`).digest('hex').toUpperCase();
function buildContext(xml) {
  if (/<NAME>CONTEXT<\/NAME>[\s\S]*?<CHILD href=/.test(xml.split('</cls:CL_FP_CONTEXT>')[0])) throw new Error('baseline Context is not empty');
  let next = Math.max(...[...xml.matchAll(/ id="o(\d+)"/g)].map((m) => Number(m[1]))) + 1;
  const newId = () => `o${next++}`;
  const objs = [];
  const cond = (id, nodeId) => `   <cls:CL_FP_CONDITION id="${id}">\n    <CL_FP_CONDITION classVersion="1">\n     <NODE href="#${nodeId}"/>\n     <CONDITIONS/>\n    </CL_FP_CONDITION>\n   </cls:CL_FP_CONDITION>`;
  const head = (cls, id, name, gen, c, parent, succ, child, key) => `   <cls:${cls} id="${id}">\n    <CL_FP_NODE classVersion="1">\n     <ID>${guid(key)}</ID>\n     <NAME>${name}</NAME>\n     ${gen ? '<GENERATED>X</GENERATED>' : '<GENERATED/>'}\n     <STATE>A</STATE>\n     <CONDITION href="#${c}"/>\n     <PARENT href="#${parent}"/>\n     ${succ ? `<SUCCESSOR href="#${succ}"/>` : '<SUCCESSOR/>'}\n     ${child ? `<CHILD href="#${child}"/>` : '<CHILD/>'}\n    </CL_FP_NODE>`;
  const data = (id, c, name, fieldName, parent, succ, key) => `${head('CL_FP_DATA', id, name, true, c, parent, succ, null, key)}\n    <CL_FP_DATA classVersion="1">\n     <FIELD>${fieldName}</FIELD>\n     <FIELD_LABEL/>\n    </CL_FP_DATA>\n   </cls:CL_FP_DATA>`;
  const tops = [];
  for (const f of USED.keys()) {
    const d = newId(); const c = newId(); const o = { xml: data(d, c, f, f, 'o2', null, f) };
    objs.push(o, { xml: cond(c, d) }); tops.push({ id: d, o });
  }
  { // the XSTRING global as a Context data node right before its graphic node: both client forms whose run-time logo prints have
    // it (ZSD_IVORY_FORM: LOGO = LOGO, GENERATED blank; ZSDAF_V3_SEA001: G_LOGO = G_LOGO) - F99
    const d = newId(); const c = newId();
    const o = { xml: data(d, c, 'GV_LOGO', 'GV_LOGO', 'o2', null, 'GV_LOGO').replace('<GENERATED>X</GENERATED>', '<GENERATED/>') };
    objs.push(o, { xml: cond(c, d) }); tops.push({ id: d, o });
  }
  { // graphic content node, shape of ZSD_IVORY_FORM (client form, activated): GRAPHIC_FIELD = the XSTRING global, MIME IMAGE/BMP
    const g = newId(); const c = newId();
    const o = { xml: `${head('CL_FP_GRAPHIC_CONTENT', g, 'GRAPHIC', false, c, 'o2', null, null, 'GRAPHIC')}\n    <CL_FP_GRAPHIC classVersion="1"/>\n    <CL_FP_GRAPHIC_CONTENT classVersion="1">\n     <GRAPHIC_FIELD>GV_LOGO</GRAPHIC_FIELD>\n     <GRAPHIC_MIME>\n      <MIME>IMAGE/BMP</MIME>\n      <MIMEFIELD/>\n     </GRAPHIC_MIME>\n    </CL_FP_GRAPHIC_CONTENT>\n   </cls:CL_FP_GRAPHIC_CONTENT>` };
    objs.push(o, { xml: cond(c, g) }); tops.push({ id: g, o });
  }
  { // table loop GT_ITEMS (shape of sfp_context.mjs / ZSD_IVORY_FORM GT_ITEM)
    const L = newId(); const lc = newId(); const wc = newId(); const D = newId(); const dc = newId();
    const o = { xml: '' }; const od = { xml: '' };
    objs.push(o, { xml: cond(lc, L) }, { xml: cond(wc, L) }, od, { xml: cond(dc, D) });
    const rows = LOOP.fields.map(() => ({ d: newId(), c: newId() }));
    LOOP.fields.forEach((f, i) => objs.push({ xml: data(rows[i].d, rows[i].c, f, `${LOOP.table}-${f}`, D, rows[i + 1]?.d, `${LOOP.table}-${f}`) }, { xml: cond(rows[i].c, rows[i].d) }));
    o.xml = `${head('CL_FP_LOOP', L, LOOP.table, false, lc, 'o2', null, D, LOOP.table)}\n    <CL_FP_LOOP classVersion="1">\n     <TABLE_NAME>${LOOP.table}</TABLE_NAME>\n     <LOOP_INTO>X</LOOP_INTO>\n     <WORK_AREA>${LOOP.table}</WORK_AREA>\n     <FIRST_LINE>0000000000</FIRST_LINE>\n     <LAST_LINE>0000000000</LAST_LINE>\n     <WHERE_CONDITION href="#${wc}"/>\n     <SORTED/>\n     <CONTROL_LEVEL/>\n    </CL_FP_LOOP>\n   </cls:CL_FP_LOOP>`;
    od.xml = `${head('CL_FP_LOOP_DATA', D, 'DATA', false, dc, L, null, rows[0].d, `${LOOP.table}/DATA`)}\n    <CL_FP_LOOP_DATA classVersion="1"/>\n   </cls:CL_FP_LOOP_DATA>`;
    tops.push({ id: L, o });
  }
  for (let i = 0; i < tops.length - 1; i++) tops[i].o.xml = tops[i].o.xml.replace('<SUCCESSOR/>', `<SUCCESSOR href="#${tops[i + 1].id}"/>`);
  let s = xml.replace(/(<NAME>CONTEXT<\/NAME>[\s\S]*?<CHILD)\/>/, `$1 href="#${tops[0].id}"/>`);
  s = s.replace('</asx:heap>', () => `${objs.map((x) => x.xml).join('\n')}\n  </asx:heap>`);
  return s;
}
const longNames = [...USED.keys(), 'GRAPHIC', LOOP.table, ...LOOP.fields].filter((n) => n.length > 30);
if (longNames.length) throw new Error(`Context node names over 30 characters (F84): ${longNames.join(', ')}`);

// ================================================================== write: patch only the template body and the data description
const body = out.join('\n').replace(/^\s+/, '');
const re = /<pageSet>[\s\S]*?<\/pageSet>\s*<subform h="10\.5in" w="8in"\/>/;
if (!re.test(baseXdp)) throw new Error('client baseline structure not as expected (empty pageSet + body subform)');
let xdp = baseXdp.replace(re, () => body);
const dd = ['<xfa:datasets xmlns:xfa="http://www.xfa.org/schema/xfa-data/1.0/">', '   <xfa:data xfa:dataNode="dataGroup"/>',
  '   <dd:dataDescription xmlns:dd="http://ns.adobe.com/data-description/" dd:name="data">', '      <data>'];
for (const f of USED.keys()) dd.push(`         <${f}/>`);
dd.push('         <GV_LOGO/>', '         <GRAPHIC/>',`         <${LOOP.table} dd:minOccur="0">`, '            <DATA dd:maxOccur="-1">');
for (const f of LOOP.fields) dd.push(`               <${f}/>`);
dd.push('            </DATA>', `         </${LOOP.table}>`, '      </data>', '   </dd:dataDescription>', '</xfa:datasets>');
if (!/<xfa:datasets[\s\S]*?<\/xfa:datasets>/.test(xdp)) throw new Error('baseline has no datasets packet');
xdp = xdp.replace(/<xfa:datasets[\s\S]*?<\/xfa:datasets>/, () => dd.join('\n'));
fs.writeFileSync(path.join(root, 'src/ycreditnoteform_adt.sfpf.xdp'), xdp, 'utf8');
fs.writeFileSync(path.join(root, 'src/ycreditnoteform_adt.sfpf.xml'), buildContext(baseSfpf), 'utf8');
// what was placed where, for the verifier and the status entry
const placedOut = placed.map((p) => ({ name: p.name || `${p.win} ${p.textName} ${p.i}`, lineTop: Math.round(p.y * 1000) / 1000, baseline: p.baseline == null ? null : Math.round(p.baseline * 1000) / 1000, font: p.f ? p.f.sap : 'graphic' }));
fs.writeFileSync(path.join(root, 'docs/legacy_grab/ycreditnoteform_layout_plan.json'), `${JSON.stringify({ model: { lpi: LPI, pitchMm: Math.round(PITCH * 1000) / 1000, topInsetMm: TOP_INSET, characterMm: CH }, scalars: Object.fromEntries(USED), loop: LOOP, placed: placedOut }, null, 1)}\n`, 'utf8');
console.log(`layout ${out.length} lines; Context ${USED.size} scalars + GRAPHIC + loop ${LOOP.table}(${LOOP.fields.join(', ')})`);
