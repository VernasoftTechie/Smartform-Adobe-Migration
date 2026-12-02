#!/usr/bin/env node
// YFI_BANKTRANSFER_ADT generator - step 2 of version 1 (Context + layout), Window-7, 2026-12-02.
// Version 1 = exactly the legacy design (rulebook 2a). Rerun reproduces src/yfi_banktransfer_adt.sfpf.xml + .xdp byte for byte:
//   node tools/yfi_banktransfer/gen_form.mjs
// Sources: the client's empty, activated form (commit ed11b83: everything outside the pageSet / body and the datasets stays as SAP
// wrote it), the extract (windows, text lines, effective style per node, line types), both SmartStyle exports (YFI_BANKTRANSFER1 =
// form style, YFI_BANKTRANSFER = table lines and watermark), and the raw export for what the extract drops (cell borders, the table's
// left margin, the table header flag). Pattern of tools/ycreditnoteform/gen_form.mjs (Window-5, same day).
// Geometry model (no wizard form / printout - every number UNPROVEN until the client's preview, build-issues F92):
//   legacy line i of a window has its baseline at  window top + i x 25.4 / LPI + BASE,  BASE = 0.5 mm + 0.717 em of the style's
//   standard paragraph (P1, 11 pt: 3.283 mm); an object starts at baseline - 0.717 em of its own font (no top inset).
//   Exception, stated in the status entry: the watermark is the single 70 pt line of a window sized for it (3.70 cm); it is placed
//   as SAP's migration wizard places window texts (at the window, top inset 0.5 mm), not on the 6 LPI grid.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const FORM = 'YFI_BANKTRANSFER_ADT';
const BASE_COMMIT = 'ed11b83'; // client: "Manual process done" - empty YFI_BANKTRANSFER_ADT, activated in SAP
const extract = JSON.parse(fs.readFileSync(path.join(root, 'docs/legacy_grab/YFI_BANKTRANSFER_extract.json'), 'utf8'));
const STYLES = {
  YFI_BANKTRANSFER1: fs.readFileSync(path.join(root, 'vernasofttechie-yfi_banktransfer/style_yfi_banktransfer1.xml'), 'utf8'),
  YFI_BANKTRANSFER: fs.readFileSync(path.join(root, 'vernasofttechie-yfi_banktransfer/style_yfi_banktransfer.xml'), 'utf8'),
};
const FORM_STYLE = extract.formStyle || 'YFI_BANKTRANSFER1';
const rawXml = fs.readFileSync(path.join(root, 'vernasofttechie-yfi_banktransfer/yfi_banktransfer.xml'), 'utf8').replace(/\r?\n/g, '');
const git = (args) => {
  const r = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout;
};
const baseXdp = git(['show', `${BASE_COMMIT}:src/yfi_banktransfer_adt.sfpf.xdp`]).replace(/\r\n/g, '\n');
const baseSfpf = git(['show', `${BASE_COMMIT}:src/yfi_banktransfer_adt.sfpf.xml`]).replace(/\r\n/g, '\n');

// ------------------------------------------------------------------ the legacy tree
const ALL = [];
(function walk(n) { ALL.push(n); (n.children || []).forEach(walk); }(extract.tree));
const byName = (name, type) => {
  const n = ALL.find((x) => x.name === name && (!type || x.type === type));
  if (!n) throw new Error(`legacy node ${name} not found in the extract`);
  return n;
};
const cm = (s) => { const m = String(s || '').match(/^([\d.]+)\s*CM$/i); return m ? Math.round(Number(m[1]) * 1000) / 100 : 0; };
const WIN = {};
for (const w of ALL.filter((x) => x.type === 'WI')) { const g = w.geometry; WIN[w.name] = { x: cm(g.left), y: cm(g.top), w: cm(g.width), h: cm(g.height), condition: w.condition || '' }; }
function linesOf(textName) {
  const n = byName(textName, 'TI');
  const out = [];
  for (const l of n.text.E) {
    if (l.fmt === '/*') continue;
    if (l.fmt === '=') { out[out.length - 1].line += l.line; continue; }
    out.push({ fmt: l.fmt, line: l.line });
  }
  return { node: n, lines: out, style: n.style || FORM_STYLE };
}

// ------------------------------------------------------------------ the SmartStyles
const tag = (s, t) => (s.match(new RegExp(`<${t}>([^<]*)</${t}>`)) || [])[1] ?? '';
const STY = {};
for (const [name, xml] of Object.entries(STYLES)) {
  const HEAD = xml.match(/<HEADER>[\s\S]*?<\/HEADER>/)[0];
  const PARAS = {}; for (const m of xml.matchAll(/<SSFPARAS>([\s\S]*?)<\/SSFPARAS>/g)) PARAS[tag(m[1], 'TDPARGRAPH')] = m[1];
  const CHARS = {}; for (const m of xml.matchAll(/<SSFSTRINGS>([\s\S]*?)<\/SSFSTRINGS>/g)) CHARS[tag(m[1], 'TDSTRING')] = m[1];
  STY[name] = { HEAD, PARAS, CHARS };
}
const H = STY[FORM_STYLE].HEAD;
const LPI = Number(tag(H, 'LPI')); const CPI = Number(tag(H, 'CPI'));
for (const s of Object.values(STY)) if (Number(tag(s.HEAD, 'LPI')) !== LPI || Number(tag(s.HEAD, 'CPI')) !== CPI) throw new Error('the two styles differ in LPI / CPI');
const PITCH = 25.4 / LPI; const CH = 25.4 / CPI;
const FAMILY = { TIMES: 'Times New Roman', HELVE: 'Arial', COURIER: 'Courier New' };
const unit = (v, u) => Number(v) * (u === 'CH' ? CH : u === 'CM' ? 10 : u === 'MM' ? 1 : 0);
function fontOf(styleName, pfmt, cfmts = []) {
  const S = STY[styleName];
  if (!S) throw new Error(`style ${styleName} not exported`);
  const pName = pfmt === '*' ? tag(S.HEAD, 'TDFIRSTPAR') : pfmt; // '*' = the style's standard paragraph (F91)
  const p = S.PARAS[pName];
  if (!p) throw new Error(`paragraph format ${pfmt} not in ${styleName}`);
  let fam = tag(p, 'TDFAMILY') || tag(S.HEAD, 'TDFAMILY');
  let size = Number(tag(p, 'TDHEIGHT')) || Number(tag(S.HEAD, 'TDHEIGHT'));
  const pb = tag(p, 'TDBOLD');
  let bold = pb === 'X' || (pb === '*' && tag(S.HEAD, 'TDBOLD') === 'X');
  let underline = tag(p, 'TDUNDERLIN') === 'X';
  let color = [tag(p, 'RED'), tag(p, 'GREEN'), tag(p, 'BLUE')].map(Number);
  for (const cf of cfmts) {
    const c = S.CHARS[cf];
    if (!c) throw new Error(`character format ${cf} not in ${styleName}`);
    if (tag(c, 'TDFAMILY')) fam = tag(c, 'TDFAMILY');
    if (Number(tag(c, 'TDHEIGHT'))) size = Number(tag(c, 'TDHEIGHT'));
    if (tag(c, 'TDBOLD') === 'X') bold = true; else if (tag(c, 'TDBOLD') === '') bold = false;
    if (tag(c, 'TDUNDERLIN') === 'X') underline = true; else if (tag(c, 'TDUNDERLIN') === '') underline = false;
  }
  if (!FAMILY[fam]) throw new Error(`no Adobe typeface for the SAP font family ${fam}`);
  const just = tag(p, 'TDPJUSTIFY');
  return {
    face: FAMILY[fam], pt: size / 10, bold, underline, color: color.some((x) => x) ? color : null,
    align: just === 'CENTER' ? 'center' : just === 'RIGHT' ? 'right' : 'left',
    indent: unit(tag(p, 'TDPLEFT'), tag(p, 'TDPLEFTU')), rindent: unit(tag(p, 'TDPRIGHT'), tag(p, 'TDPRIGHTU')),
    sap: `${styleName}/${pName}${cfmts.length ? `+${cfmts.join('+')}` : ''} ${fam} ${size / 10} pt${bold ? ' bold' : ''}${underline ? ' underlined' : ''}`,
  };
}
const EM = (f) => f.pt * 25.4 / 72;
const STD = fontOf(FORM_STYLE, '*');
const TOP_INSET = 0.5;
const BASE = TOP_INSET + 0.717 * EM(STD);
const topFor = (lineTop, f) => lineTop + BASE - 0.717 * EM(f);
const insetFor = (f) => Math.max(0, Math.round((BASE - 0.717 * EM(f)) * 1000) / 1000); // table cells: same baseline in a row
const lineH = (f) => Math.max(PITCH, Math.ceil(1.25 * EM(f) * 10) / 10);

// ------------------------------------------------------------------ raw-export facts the extract does not carry
const twToPt = (tw) => `${Math.round((Number(tw) / 20) * 100) / 100}pt`;
const CELLS = (() => {
  const cells = rawXml.match(/<CELLS>.*?<\/CELLS>/)[0];
  const out = {};
  for (const it of cells.match(/<item><NAME>%LTYPE\d<\/NAME>.*?<\/BORDERS><\/item>/g)) {
    const g = (t) => (it.match(new RegExp(`<${t}>([^<]*)<`)) || [])[1];
    (out[g('NAME')] ||= []).push({ w: Number(g('CWIDTH')) * 10, t: Number(g('LTOP')), r: Number(g('LRIGHT')), b: Number(g('LBOTTOM')), l: Number(g('LLEFT')) });
  }
  return out;
})();
const TABLE_LEFT = (() => { const m = rawXml.match(/<INAME>%TABLE1<\/INAME>.*?<LEFTMARGIN>([\d.]+)<\/LEFTMARGIN><U_LEFT>CM<\/U_LEFT>/); return m ? Number(m[1]) * 10 : 0; })();

// ------------------------------------------------------------------ XML helpers
const X = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const mm = (v) => `${Math.round(v * 1000) / 1000}mm`;
const out = [];
let ind = 3;
const w = (s) => out.push(`${'  '.repeat(ind)}${s}`);
const open = (s) => { w(s); ind += 1; };
const close = (s) => { ind -= 1; w(s); };
const USED = new Map();
const LOOP = { table: 'GT_XFER_ROWS', fields: [] };
const fontXml = (f) => {
  const a = `<font size="${f.pt}pt" typeface="${f.face}"${f.bold ? ' weight="bold"' : ''}${f.underline ? ' underline="1"' : ''}`;
  return f.color ? `${a}><fill><color value="${f.color.join(',')}"/></fill></font>` : `${a}/>`;
};
const marginXml = (t, l, r = 0, b = 0) => `<margin bottomInset="${mm(b)}" leftInset="${mm(l)}" rightInset="${mm(r)}" topInset="${mm(t)}"/>`;
const paraXml = (a, lh) => `<para hAlign="${a}"${lh ? ` lineHeight="${mm(lh)}"` : ''} vAlign="top"/>`;
const EDGE = (pt) => (pt ? `<edge thickness="${pt}"/>` : '<edge presence="hidden"/>');
const borderXml = (c) => `<border>${EDGE(c.t && twToPt(c.t))}${EDGE(c.r && twToPt(c.r))}${EDGE(c.b && twToPt(c.b))}${EDGE(c.l && twToPt(c.l))}</border>`; // top, right, bottom, left
const bindXml = (ref) => `<bind match="dataRef" ref="${ref}"/><connect connection="${FORM}" ref="$.${ref.replace(/^\$record\./, '').replace(/^\$\./, '')}" usage="importOnly"/>`;
const field = ({ name, x, y, wd, h, minH, f, inset = {}, lh, ref, def, multi, border, caption }) => {
  const ui = multi ? '<ui><textEdit multiLine="1"><border presence="hidden"/><margin/></textEdit></ui>' : '<ui><textEdit/></ui>';
  const geo = `${minH != null ? `minH="${mm(minH)}"` : `h="${mm(h)}"`} name="${name}"${x != null ? ` x="${mm(x)}" y="${mm(y)}"` : ''} w="${mm(wd)}"`;
  const dv = def != null ? `<value><text>${X(def)}</text></value>` : '';
  w(`<field ${geo}>${ui}${fontXml(f)}${marginXml(inset.t ?? 0, (inset.l ?? 0) + f.indent, (inset.r ?? 0) + f.rindent)}${paraXml(f.align, lh)}${caption || ''}${border ? borderXml(border) : ''}${dv}${bindXml(ref)}</field>`);
};
const draw = ({ name, x, y, wd, h, f, inset = {}, text, border, rich }) => {
  const geo = `h="${mm(h)}" name="${name}"${x != null ? ` x="${mm(x)}" y="${mm(y)}"` : ''} w="${mm(wd)}"`;
  const value = rich ? `<value><exData contentType="text/html"><body xmlns="http://www.w3.org/1999/xhtml" xmlns:xfa="http://www.xfa.org/schema/xfa-data/1.0/">${rich}</body></exData></value>` : `<value><text>${X(text)}</text></value>`;
  w(`<draw ${geo}><ui><textEdit/></ui>${value}${fontXml(f)}${marginXml(inset.t ?? 0, (inset.l ?? 0) + f.indent, (inset.r ?? 0) + f.rindent)}${paraXml(f.align)}${border ? borderXml(border) : ''}</draw>`);
};
const scalar = (fieldName, where) => { USED.set(fieldName, where); return `$record.${fieldName}`; };
const flat = (f) => f.toUpperCase().replace(/-/g, '_'); // structure component -> flat Context node (S08: IS_BNKA-BANKA -> IS_BNKA_BANKA)

// ------------------------------------------------------------------ mapping of every printed legacy line (checked against the export)
const cFmts = (line) => [...line.matchAll(/<(C\d)>/g)].map((m) => m[1]);
const strip = (line) => line.replace(/<\/?(C\d)?>/g, '');
function lineAt(textName, i, expect) {
  const { lines, style } = linesOf(textName);
  const l = lines[i];
  if (!l || !expect.test(l.line)) throw new Error(`${textName} line ${i}: export has "${l && l.line}", mapping expects ${expect}`);
  return { ...l, style };
}
const placed = [];
function windowLine(win, textName, i, expect, spec) {
  const W = WIN[win];
  const l = lineAt(textName, i, expect);
  const f = fontOf(l.style, l.fmt, cFmts(l.line));
  const lineTop = W.y + i * PITCH;
  const base = { name: spec.name, x: W.x, y: topFor(lineTop, f), wd: W.w, h: spec.h ?? lineH(f), f, lh: spec.lh, multi: spec.multi };
  if (spec.ref) field({ ...base, ref: scalar(spec.ref, `${win} ${textName} line ${i}`), def: spec.def });
  else if (spec.rich) draw({ ...base, rich: spec.rich(l) });
  else draw({ ...base, text: strip(l.line) });
  placed.push({ name: spec.name, lineTop, baseline: lineTop + BASE, font: f.sap });
}

// ================================================================== page area: the secondary windows (every page)
const MAIN = WIN.MAIN;
open('<pageSet>');
open('<pageArea id="Page1" name="Page1">');
w(`<contentArea h="${mm(MAIN.h)}" name="MAIN" w="${mm(MAIN.w)}" x="${mm(MAIN.x)}" y="${mm(MAIN.y)}"/>`);
w('<medium long="297mm" short="210mm" stock="a4"/>');
// WATERMARK %TEXT17 (only if LV_WATERMARK = 'X'): prepared GV_WATERMARK_TXT, empty when not a reprint -> nothing prints (data decides)
{
  const W = WIN.WATERMARK;
  const l = lineAt('%TEXT17', 0, /^Re-Printed$/);
  const f = fontOf(l.style, l.fmt, cFmts(l.line));
  field({ name: 'WATERMARK', x: W.x, y: W.y, wd: W.w, h: W.h, f, inset: { t: TOP_INSET }, ref: scalar('GV_WATERMARK_TXT', 'WATERMARK %TEXT17'), def: 'Re-Printed' });
  placed.push({ name: 'WATERMARK', lineTop: W.y, baseline: W.y + TOP_INSET + 0.717 * EM(f), font: f.sap });
}
// BANK_ADDRESS (+ %CODE1 in the Initialization): blank / date / blank / The Managing Director / bank name, branch, street, city, province
windowLine('BANK_ADDRESS', 'BANK_ADDRESS', 1, /^<C2>&lv_date2\(C\)&<\/>$/, { name: 'DATE_TXT', ref: 'GV_DATE_TXT', def: 'December 2, 2026' });
windowLine('BANK_ADDRESS', 'BANK_ADDRESS', 3, /^<C2>The Managing Director<\/>$/, { name: 'MD_LINE' });
[['banka', 4], ['brnch', 5], ['stras', 6], ['ort01', 7], ['provz', 8]].forEach(([c, i]) => windowLine('BANK_ADDRESS', 'BANK_ADDRESS', i, new RegExp(`^<C2>&is_bnka-${c}&</>(<C2> </>)?$`, 'i'), { name: `IS_BNKA_${c.toUpperCase()}`, ref: flat(`IS_BNKA-${c}`) }));
// LETTER_SALUTATION %TEXT21 (LETTER_SALUATION is `1 = 2`: never printed, not built)
{
  if (!/1 = 2/.test(byName('LETTER_SALUATION', 'TI').condition || '')) throw new Error('LETTER_SALUATION is no longer switched off in the export');
  windowLine('LETTER_SALUTATION', '%TEXT21', 0, /^<C4>Attention:<\/> <C3>Branch Manager<\/>$/, {
    name: 'ATTENTION',
    // one line, three formats: C4 "Attention:" (Helvetica 11 bold underlined), a blank in the paragraph font P5, C3 "Branch Manager"
    rich: (l) => {
      const c4 = fontOf(l.style, l.fmt, ['C4']); const p5 = fontOf(l.style, l.fmt); const c3 = fontOf(l.style, l.fmt, ['C3']);
      const css = (f) => `font-family:${f.face.includes(' ') ? `'${f.face}'` : f.face};font-size:${f.pt}pt;font-weight:${f.bold ? 'bold' : 'normal'};text-decoration:${f.underline ? 'underline' : 'none'}`;
      return `<p style="${css(c4)}"><span style="${css(c4)}">Attention:</span><span style="${css(p5)};xfa-spacerun:yes"> </span><span style="${css(c3)}">Branch Manager</span></p>`;
    },
  });
  windowLine('LETTER_SALUTATION', '%TEXT21', 2, /^<C2>Dear Sir<\/>$/, { name: 'DEAR_SIR' });
}
// LETER_BODY: "Fund Transfer" / blank / the authority sentence (P1 + two continuation lines = one paragraph, prepared GV_BODY_TXT)
{
  windowLine('LETER_BODY', 'LETTER_BODY', 0, /^<C2><C3>Fund Transfer<\/><\/>$/, { name: 'FUND_TRANSFER' });
  const { lines } = linesOf('LETTER_BODY');
  if (lines.length !== 5 || lines[3].fmt.trim() !== '' || lines[4].fmt.trim() !== '') throw new Error('LETTER_BODY: expected the sentence + two continuation lines');
  const W = WIN.LETER_BODY;
  const l = lineAt('LETTER_BODY', 2, /^Kindly use this letter as an authority to debit our &iv_bank_name&$/);
  const f = fontOf(l.style, l.fmt);
  const y = topFor(W.y + 2 * PITCH, f);
  // the paragraph wraps at the window width with the 6 LPI pitch; the field ends at the window bottom (a secondary window clips)
  field({ name: 'BODY_TXT', x: W.x, y, wd: W.w, h: W.y + W.h - y, f, lh: PITCH, multi: true, ref: scalar('GV_BODY_TXT', 'LETER_BODY LETTER_BODY lines 2-4'), def: 'Kindly use this letter as an authority to debit our ...' });
  placed.push({ name: 'BODY_TXT', lineTop: W.y + 2 * PITCH, baseline: W.y + 2 * PITCH + BASE, font: f.sap });
}
if (!/1 = 2/.test(WIN.SIGNATUREWINDOW.condition)) throw new Error('SIGNATUREWINDOW is no longer switched off in the export');
w('<occur max="-1" min="1"/>');
close('</pageArea>');
close('</pageSet>');

// ================================================================== body = MAIN window: %TABLE1 + its footer event
const tbl = byName('%TABLE1', 'SE');
const colW = tbl.columns['%LTYPE1'].map(cm);
const footW = tbl.columns['%LTYPE2'].map(cm);
const TW = cm(tbl.width);
if (Math.abs(colW.reduce((a, b) => a + b, 0) - TW) > 0.01 || Math.abs(footW.reduce((a, b) => a + b, 0) - TW) > 0.01) throw new Error('line types do not add up to the table width');
if (TABLE_LEFT + TW > MAIN.w + 0.001) throw new Error('table wider than the main window');
open(`<subform layout="tb" name="TABLE1" w="${mm(MAIN.w)}">`);
w(`<margin bottomInset="0mm" leftInset="${mm(TABLE_LEFT)}" rightInset="0mm" topInset="0mm"/>`);
{
  const B1 = CELLS['%LTYPE1'];
  // header event %ROW1 (style of the line: YFI_BANKTRANSFER): 8 headings, P3; the amount heading is 2 lines (Amount / [currency])
  const heads = [['%TEXT1', /^S\.NO$/, 'H_SLNO'], ['%TEXT15', /^REF$/, 'H_REF'], ['%TEXT2', /^Beneficiary\(ies\)$/, 'H_BENEF'], ['%TEXT3', /^Bank$/, 'H_BANK'],
    ['%TEXT4', /^Branch$/, 'H_BRANCH'], ['%TEXT5', /^Sort Code$/, 'H_SORT'], ['%TEXT6', /^Account No\.$/, 'H_ACCOUNT']];
  const amt0 = lineAt('%TEXT7', 0, /^Amount$/); lineAt('%TEXT7', 1, /^\[&iv_curr&\]$/);
  const rowH = linesOf('%TEXT7').lines.length * PITCH;
  open(`<subform columnWidths="${colW.map(mm).join(' ')}" layout="table" name="XFER">`);
  open('<subform layout="row" name="HeaderRow">');
  w('<assist role="TH"/>');
  heads.forEach(([t, re, name], i) => { const l = lineAt(t, 0, re); const f = fontOf(l.style, l.fmt); draw({ name, wd: colW[i], h: rowH, f, inset: { t: insetFor(f) }, text: strip(l.line), border: B1[i] }); });
  {
    const f = fontOf(amt0.style, amt0.fmt);
    const caption = `<caption placement="top" reserve="${mm(PITCH)}"><value><text>Amount</text></value>${fontXml(f)}${paraXml(f.align)}</caption>`;
    field({ name: 'H_AMOUNT', wd: colW[7], h: rowH, f, inset: { t: insetFor(f) }, caption, ref: scalar('GV_CURR_TXT', '%ROW1 %TEXT7 line 1'), def: '[NGN]', border: B1[7] });
  }
  w('<occur max="-1"/>');
  w('<bind match="none"/>');
  close('</subform>');
  // main area %ROW2: one row per IT_XFER_DETAILS line, prepared GT_XFER_ROWS (row number = the legacy table counter CNT)
  open('<subform layout="row" name="DATA">');
  w('<assist role="TR"/>');
  const cols = [['%TEXT14', /^&Lv_serial\(C\)&$/, 'SLNO'], ['%TEXT16', /^&ls_xfer_details-ref&$/, 'REF'], ['%TEXT20', /^&LS_XFER_DETAILS-name1&$/, 'BENEFICIARY'],
    ['%TEXT9', /^&Ls_xfer_details-BANKA&$/, 'BANKA'], ['%TEXT10', /^&LS_XFER_DETAILS-brnch&$/, 'BRNCH'], ['%TEXT11', /^&LS_XFER_DETAILS-bankl&$/, 'BANKL'],
    ['%TEXT12', /^&LS_XFER_DETAILS-bankn&$/, 'BANKN'], ['%TEXT13', /^&LS_XFER_DETAILS-wrbtr&$/, 'WRBTR']];
  lineAt('%TEXT8', 0, /^DANGOTE CEMENT PLC$/);
  cols.forEach(([t, re, name], i) => {
    const l = lineAt(t, 0, re); const f0 = fontOf(l.style, l.fmt);
    // the amount is printed without (C): SAPscript right-justifies a number in its output length - right-aligned (status entry)
    const f = name === 'WRBTR' ? { ...f0, align: 'right' } : f0;
    const ins = insetFor(f);
    LOOP.fields.push(name);
    field({ name, wd: colW[i], minH: PITCH, f, inset: { t: ins }, lh: PITCH - ins, multi: true, ref: `$.${name}`, border: B1[i] });
  });
  w('<occur max="-1" min="0"/>');
  w(`<bind match="dataRef" ref="$.DATA[*]"/><connect connection="${FORM}" ref="$.DATA" usage="importOnly"/>`);
  close('</subform>');
  w('<overflow leader="HeaderRow"/>');
  w(`<bind match="dataRef" ref="$record.${LOOP.table}"/><connect connection="${FORM}" ref="$.${LOOP.table}" usage="importOnly"/>`);
  close('</subform>');
}
// footer event %ROW3 (%LTYPE2, no borders): two cells of fixed text lines; a table line is never split across pages -> keep intact
{
  const B2 = CELLS['%LTYPE2'];
  if (B2.some((c) => c.t || c.r || c.b || c.l)) throw new Error('%LTYPE2 has borders now - the footer block must draw them');
  const L18 = linesOf('%TEXT18').lines; const L19 = linesOf('%TEXT19').lines;
  const rows = Math.max(L18.length, L19.length);
  open(`<subform h="${mm(rows * PITCH)}" layout="position" name="CLOSING" w="${mm(TW)}">`);
  w('<keep intact="contentArea"/>');
  const at = (textName, i, re, x, wd, spec = {}) => {
    const l = lineAt(textName, i, re); const f = fontOf(l.style, l.fmt, cFmts(l.line));
    const y = topFor(i * PITCH, f);
    if (spec.ref) field({ name: spec.name, x, y, wd, h: lineH(f), f, ref: scalar(spec.ref, `%ROW3 ${textName} line ${i}`), def: spec.def });
    else draw({ name: spec.name, x, y, wd, h: lineH(f), f, text: strip(l.line) });
  };
  at('%TEXT18', 1, /^Please treat as VERY URGENT\.$/, 0, footW[0], { name: 'URGENT' });
  at('%TEXT18', 3, /^Yours\s+faithfully$/, 0, footW[0], { name: 'YOURS' });
  at('%TEXT18', 4, /^&lv_name1\(C\)&$/, 0, footW[0], { name: 'NAME1_TXT', ref: 'GV_NAME1_TXT', def: 'DANGOTE CEMENT PLC' });
  at('%TEXT18', 9, /^AUTHORISED SIGNATORY$/, 0, footW[0], { name: 'SIGNATORY_1' });
  at('%TEXT19', 10, /^AUTHORISED SIGNATORY$/, footW[0], footW[1], { name: 'SIGNATORY_2' });
  w('<bind match="none"/>');
  close('</subform>');
}
w('<bind match="none"/>');
close('</subform>');

// ================================================================== Context (shapes of the activated client forms; deterministic ids)
const guid = (key) => crypto.createHash('md5').update(`${FORM}/${key}`).digest('hex').toUpperCase();
function buildContext(xml) {
  if (/<CHILD href=/.test(xml.split('</cls:CL_FP_CONTEXT>')[0])) throw new Error('baseline Context is not empty');
  let next = Math.max(...[...xml.matchAll(/ id="o(\d+)"/g)].map((m) => Number(m[1]))) + 1;
  const newId = () => `o${next++}`;
  const objs = [];
  const cond = (id, nodeId) => `   <cls:CL_FP_CONDITION id="${id}">\n    <CL_FP_CONDITION classVersion="1">\n     <NODE href="#${nodeId}"/>\n     <CONDITIONS/>\n    </CL_FP_CONDITION>\n   </cls:CL_FP_CONDITION>`;
  const head = (cls, id, name, gen, c, parent, succ, child, key) => `   <cls:${cls} id="${id}">\n    <CL_FP_NODE classVersion="1">\n     <ID>${guid(key)}</ID>\n     <NAME>${name}</NAME>\n     ${gen ? '<GENERATED>X</GENERATED>' : '<GENERATED/>'}\n     <STATE>A</STATE>\n     <CONDITION href="#${c}"/>\n     <PARENT href="#${parent}"/>\n     ${succ ? `<SUCCESSOR href="#${succ}"/>` : '<SUCCESSOR/>'}\n     ${child ? `<CHILD href="#${child}"/>` : '<CHILD/>'}\n    </CL_FP_NODE>`;
  const data = (id, c, name, fieldName, parent, succ, key) => `${head('CL_FP_DATA', id, name, true, c, parent, succ, null, key)}\n    <CL_FP_DATA classVersion="1">\n     <FIELD>${fieldName}</FIELD>\n     <FIELD_LABEL/>\n    </CL_FP_DATA>\n   </cls:CL_FP_DATA>`;
  const tops = [];
  for (const [f, src] of USED) {
    const d = newId(); const c = newId(); const o = { xml: data(d, c, f, src.field, 'o2', null, f) };
    objs.push(o, { xml: cond(c, d) }); tops.push({ id: d, o });
  }
  {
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
// Context field of each scalar: a flat node of a structure component keeps the component path in FIELD (IS_BNKA-BANKA)
for (const [k, v] of USED) USED.set(k, { where: v, field: k.startsWith('IS_BNKA_') ? `IS_BNKA-${k.slice(8)}` : k });
const longNames = [...USED.keys(), LOOP.table, ...LOOP.fields].filter((n) => n.length > 30);
if (longNames.length) throw new Error(`Context node names over 30 characters (F84): ${longNames.join(', ')}`);

// ================================================================== write
const body = out.join('\n').replace(/^\s+/, '');
const re = /<pageSet>[\s\S]*?<\/pageSet>\s*<subform h="10\.5in" w="8in"\/>/;
if (!re.test(baseXdp)) throw new Error('client baseline structure not as expected (empty pageSet + body subform)');
let xdp = baseXdp.replace(re, () => body);
const dd = ['<xfa:datasets xmlns:xfa="http://www.xfa.org/schema/xfa-data/1.0/">', '   <xfa:data xfa:dataNode="dataGroup"/>',
  '   <dd:dataDescription xmlns:dd="http://ns.adobe.com/data-description/" dd:name="data">', '      <data>'];
for (const f of USED.keys()) dd.push(`         <${f}/>`);
dd.push(`         <${LOOP.table} dd:minOccur="0">`, '            <DATA dd:maxOccur="-1">');
for (const f of LOOP.fields) dd.push(`               <${f}/>`);
dd.push('            </DATA>', `         </${LOOP.table}>`, '      </data>', '   </dd:dataDescription>', '</xfa:datasets>');
if (!/<xfa:datasets[\s\S]*?<\/xfa:datasets>/.test(xdp)) throw new Error('baseline has no datasets packet');
xdp = xdp.replace(/<xfa:datasets[\s\S]*?<\/xfa:datasets>/, () => dd.join('\n'));
fs.writeFileSync(path.join(root, 'src/yfi_banktransfer_adt.sfpf.xdp'), xdp, 'utf8');
fs.writeFileSync(path.join(root, 'src/yfi_banktransfer_adt.sfpf.xml'), buildContext(baseSfpf), 'utf8');
const r3 = (v) => Math.round(v * 1000) / 1000;
fs.writeFileSync(path.join(root, 'docs/legacy_grab/yfi_banktransfer_layout_plan.json'), `${JSON.stringify({
  model: { lpi: LPI, pitchMm: r3(PITCH), baselineMm: r3(BASE), standardParagraph: STD.sap, tableLeftMm: TABLE_LEFT },
  scalars: Object.fromEntries([...USED].map(([k, v]) => [k, v])), loop: LOOP, placed: placed.map((p) => ({ ...p, lineTop: r3(p.lineTop), baseline: r3(p.baseline) })),
}, null, 1)}\n`, 'utf8');
console.log(`layout ${out.length} lines; Context ${USED.size} scalars + loop ${LOOP.table}(${LOOP.fields.join(', ')})`);
