#!/usr/bin/env node
// Independent verifier of the generated YFI_BANKTRANSFER_ADT (Context .sfpf.xml + layout .sfpf.xdp) - re-check passes 1, 3 (coverage),
// 5, 8 and 11 of rulebook section 8. Reads the generated files and the legacy export, never the generator.
// Pattern: tools/ycreditnoteform/verify.mjs (Window-5).   node tools/yfi_banktransfer/verify.mjs [xdp] [sfpf.xml] [sfpi.xml]
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseXml } from '../xmlmini.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const P = (rel, i) => process.argv[2 + i] || path.join(root, rel);
const xdp = fs.readFileSync(P('src/yfi_banktransfer_adt.sfpf.xdp', 0), 'utf8');
const sfpf = fs.readFileSync(P('src/yfi_banktransfer_adt.sfpf.xml', 1), 'utf8');
const sfpi = fs.readFileSync(P('src/yfi_banktransfer_int.sfpi.xml', 2), 'utf8');
const extract = JSON.parse(fs.readFileSync(path.join(root, 'docs/legacy_grab/YFI_BANKTRANSFER_extract.json'), 'utf8'));
const raw = fs.readFileSync(path.join(root, 'vernasofttechie-yfi_banktransfer/yfi_banktransfer.xml'), 'utf8');
const rx = raw.replace(/\r?\n/g, '');
const convMap = fs.readFileSync(path.join(root, 'docs/legacy_grab/YFI_BANKTRANSFER_conversion_map.md'), 'utf8');
const git = (a) => spawnSync('git', ['-C', root, ...a], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).stdout;
const baseXdp = git(['show', 'ed11b83:src/yfi_banktransfer_adt.sfpf.xdp']).replace(/\r\n/g, '\n');
const baseSfpf = git(['show', 'ed11b83:src/yfi_banktransfer_adt.sfpf.xml']).replace(/\r\n/g, '\n');

let fails = 0; let passes = 0;
const fail = (m) => { fails++; console.log(`FAIL  ${m}`); };
const ok = (m) => { passes++; if (process.env.V) console.log(`PASS  ${m}`); };
const check = (cond, m) => (cond ? ok(m) : fail(m));

// ---------------------------------------------------------------- 1. strict well-formedness
function strict(src, label) {
  const stack = []; let err = null;
  const re = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[[\s\S]*?\]\]>|<(\/?)([A-Za-z_][\w:.-]*)((?:\s+[\w:.-]+\s*=\s*(?:"[^"<]*"|'[^'<]*'))*)\s*(\/?)>|([^<]+)|(<)/g;
  let m;
  while ((m = re.exec(src)) && !err) {
    if (m[6]) err = `stray '<' at ${m.index}`;
    else if (m[5] !== undefined) { if (/&(?!(lt|gt|amp|quot|apos|#\d+|#x[0-9a-fA-F]+);)/.test(m[5])) err = `unescaped & near ${m.index}`; }
    else if (m[2]) { if (m[1]) { const t = stack.pop(); if (t !== m[2]) err = `</${m[2]}> closes <${t}> at ${m.index}`; } else if (!m[4]) stack.push(m[2]); }
  }
  if (!err && stack.length) err = `unclosed <${stack.pop()}>`;
  check(!err, `${label}: strict XML${err ? ` - ${err}` : ''}`);
}
strict(xdp, 'layout'); strict(sfpf, 'Context'); strict(sfpi, 'interface');

// ---------------------------------------------------------------- 1. the client's baseline is unchanged outside the template body / datasets
const cut = (s) => s.replace(/<pageSet>[\s\S]*?<proto\/>/, '#BODY#').replace(/<xfa:datasets[\s\S]*?<\/xfa:datasets>/, '#DATASETS#').replace(/\r\n/g, '\n');
check(cut(xdp) === cut(baseXdp), 'layout: everything outside the pageSet / body and the datasets is the client\'s baseline unchanged');
{
  const gen = sfpf.replace(/\r\n/g, '\n');
  check(gen.split('<cls:CL_FP_CONTEXT id="o2">')[0] === baseSfpf.split('<cls:CL_FP_CONTEXT id="o2">')[0], 'Context file: header, interface name, layout object unchanged vs the baseline');
  const r1 = gen.match(/<cls:CL_FP_CONTEXT id="o2">[\s\S]*?<\/cls:CL_FP_CONTEXT>/)[0]; const r0 = baseSfpf.match(/<cls:CL_FP_CONTEXT id="o2">[\s\S]*?<\/cls:CL_FP_CONTEXT>/)[0];
  check(r1.replace(/<CHILD href="#o\d+"\/>/, '<CHILD/>') === r0, 'Context root node: only CHILD set');
}

// ---------------------------------------------------------------- Context graph (independent reader)
const heap = sfpf.match(/<asx:heap[\s\S]*<\/asx:heap>/)[0];
const objs = new Map();
for (const m of heap.matchAll(/<cls:(CL_FP_\w+) id="(o\d+)">([\s\S]*?)<\/cls:\1>/g)) {
  const b = m[3]; const ref = (t) => (b.match(new RegExp(`<${t} href="#(o\\d+)"\\/>`)) || [])[1] || null;
  objs.set(m[2], { cls: m[1], id: m[2], name: (b.match(/<NAME>([^<]*)<\/NAME>/) || [])[1], guid: (b.match(/<ID>([^<]*)<\/ID>/) || [])[1], parent: ref('PARENT'), succ: ref('SUCCESSOR'), child: ref('CHILD'), cond: ref('CONDITION'), field: (b.match(/<FIELD>([^<]*)<\/FIELD>/) || [])[1], gen: /<GENERATED>X</.test(b), body: b });
}
const nodes = [...objs.values()].filter((o) => o.cls !== 'CL_FP_CONDITION' && o.cls !== 'CL_FP_LAYOUT');
const guids = nodes.map((n) => n.guid);
check(new Set(guids).size === guids.length && guids.every((x) => /^[0-9A-F]{32}$/.test(x)), `Context: ${nodes.length} nodes with unique 32-hex ids`);
for (const n of nodes) {
  if (n.cls === 'CL_FP_CONTEXT') continue;
  const c = objs.get(n.cond);
  if (!objs.get(n.parent)) fail(`Context node ${n.name}: parent missing`);
  if (!c || c.cls !== 'CL_FP_CONDITION' || !c.body.includes(`<NODE href="#${n.id}"/>`)) fail(`Context node ${n.name}: condition object missing or not pointing back`);
  if (n.name.length > 30) fail(`Context node name over 30 characters (F84): ${n.name}`);
}
const tree = {};
for (const n of nodes) {
  if (!n.child) continue;
  const seen = []; let cur = n.child;
  while (cur) { if (seen.includes(cur)) { fail(`Context: successor loop under ${n.name}`); break; } seen.push(cur); const o = objs.get(cur); if (!o) { fail(`Context: dangling ${cur}`); break; } if (o.parent !== n.id) fail(`Context: ${o.name} chained under ${n.name} but PARENT is ${o.parent}`); cur = o.succ; }
  tree[n.id] = seen;
}
const reach = new Set(); (function walk(id) { reach.add(id); (tree[id] || []).forEach(walk); }('o2'));
check(nodes.every((n) => reach.has(n.id)), 'Context: every node reachable from CONTEXT (no orphan)');
const top = (tree.o2 || []).map((id) => objs.get(id));
const scalars = top.filter((o) => o.cls === 'CL_FP_DATA');
const loop = top.find((o) => o.cls === 'CL_FP_LOOP');
check(scalars.every((o) => o.name === o.field.replace(/-/g, '_') && o.gen), 'Context: scalar nodes flat (NAME = FIELD with - -> _, as SFP names dragged structure fields) and GENERATED = X');
const loopData = loop && objs.get(loop.child);
const loopFields = loopData ? (tree[loopData.id] || []).map((id) => objs.get(id)) : [];
check(loop && loop.name === 'GT_XFER_ROWS' && /<TABLE_NAME>GT_XFER_ROWS<\/TABLE_NAME>/.test(loop.body) && /<WORK_AREA>GT_XFER_ROWS</.test(loop.body) && /<WHERE_CONDITION href="#o\d+"\/>/.test(loop.body) && loopData.cls === 'CL_FP_LOOP_DATA' && loopData.name === 'DATA', 'Context: loop GT_XFER_ROWS / DATA with work area and where-condition objects');
check(loopFields.length === 8 && loopFields.every((o) => o.field === `GT_XFER_ROWS-${o.name}` && o.gen), 'Context: 8 loop leaves FIELD = GT_XFER_ROWS-<comp>, GENERATED = X');

// ---------------------------------------------------------------- interface: every Context field exists and is filled
const globals = new Map([...sfpi.matchAll(/<SFPGDATA><NAME>([^<]+)<\/NAME><TYPING>[^<]*<\/TYPING><TYPENAME>([^<]+)</g)].map((m) => [m[1], m[2]]));
const imports = new Map([...sfpi.matchAll(/<SFPIOPAR><NAME>([^<]+)<\/NAME><TYPING>[^<]*<\/TYPING><TYPENAME>([^<]+)</g)].map((m) => [m[1], m[2]]));
const outs = new Set([...sfpi.match(/<OUTPUT_PARAMETERS>([\s\S]*?)<\/OUTPUT_PARAMETERS>/)[1].matchAll(/<FPPARAMETER>([^<]+)</g)].map((m) => m[1]));
for (const s of scalars) {
  const head = s.field.split('-')[0];
  if (imports.has(head)) ok(`${s.field}: import parameter`);
  else if (globals.has(s.field) && outs.has(s.field)) ok(`${s.field}: global filled by the Initialization`);
  else fail(`Context field ${s.field} is neither an import parameter nor a global filled by the Initialization`);
}
check(imports.get('IS_BNKA') === 'BNKA', 'IS_BNKA is the import parameter of type BNKA (its components are BANKA, BRNCH, STRAS, ORT01, PROVZ)');
const types = sfpi.match(/<TYPES>([\s\S]*?)<\/TYPES>/)[1];
const comps = [...types.matchAll(/<FPCLINE>\s*(\w+)\s+TYPE string,?<\/FPCLINE>/g)].map((m) => m[1].toUpperCase());
check(globals.get('GT_XFER_ROWS') === 'TY_XFER_TAB' && loopFields.every((o) => comps.includes(o.name)), `interface: GT_XFER_ROWS components ${comps.join(', ')} cover the loop leaves`);
check((sfpi.match(/<TYPES[\s/>]/g) || []).length === 1, 'interface: exactly one TYPES element (F89)');

// ---------------------------------------------------------------- layout: bindings, data description
const T = parseXml(xdp.match(/<template[\s\S]*<\/template>/)[0]);
const all = []; (function walk(e, anc) { all.push({ e, anc }); e.children.forEach((c) => walk(c, [...anc, e])); }(T, []));
const named = (n) => all.filter((x) => x.e.attrs.name === n);
const binds = all.filter((x) => x.e.name === 'bind' && x.e.attrs.match === 'dataRef');
const ctxNames = new Set([...scalars.map((s) => s.name), 'GT_XFER_ROWS']);
const bound = new Set();
for (const b of binds) {
  const ref = b.e.attrs.ref; const owner = b.anc[b.anc.length - 1];
  const inData = b.anc.some((a) => a.attrs.name === 'DATA');
  if (ref.startsWith('$record.')) { const n = ref.slice(8); if (!ctxNames.has(n)) fail(`bind ${ref} (${owner.attrs.name}) has no Context node`); else { bound.add(n); ok(`bind ${ref}`); } }
  else if (ref === '$.DATA[*]') check(owner.attrs.name === 'DATA' && owner.attrs.layout === 'row' && b.anc.some((a) => a.attrs.name === 'XFER'), 'row DATA bound $.DATA[*] in table XFER');
  else if (ref.startsWith('$.') && inData) check(loopFields.some((o) => o.name === ref.slice(2)), `row field ${owner.attrs.name} bound ${ref} = loop leaf`);
  else fail(`unexpected bind ${ref} on ${owner.attrs.name}`);
  const conn = owner.children.find((c) => c.name === 'connect');
  if (conn && conn.attrs.connection !== 'YFI_BANKTRANSFER_ADT') fail(`connect on ${owner.attrs.name} names ${conn.attrs.connection}`);
}
for (const n of ctxNames) if (!bound.has(n)) fail(`Context node ${n} is not used by the layout (rulebook 4: nothing unused)`);
ok('every Context node is bound, every bind resolves');
{
  const dd = xdp.match(/<dd:dataDescription[\s\S]*?<\/dd:dataDescription>/)[0];
  check([...dd.matchAll(/^\s{9}<(\w+)/gm)].map((m) => m[1]).join() === [...scalars.map((s) => s.name), 'GT_XFER_ROWS'].join(), 'data description: the Context nodes in Context order');
  check([...dd.matchAll(/^\s{15}<(\w+)\/>/gm)].map((m) => m[1]).join() === loopFields.map((o) => o.name).join() && /<GT_XFER_ROWS dd:minOccur="0">\s*<DATA dd:maxOccur="-1">/.test(dd), 'data description: GT_XFER_ROWS / DATA (0..n) with the loop leaves');
}

// ---------------------------------------------------------------- layout: geometry, table, borders, scripts, readability
const num = (v) => (v == null ? null : Number(String(v).replace('mm', '')));
const cmv = (s) => Math.round(Number(String(s || '0').replace(/\s*CM/i, '') || 0) * 1000) / 100;
const legacyWin = {}; (function w(n) { if (n.type === 'WI') legacyWin[n.name] = n; (n.children || []).forEach(w); }(extract.tree));
const pa = named('Page1')[0].e;
const ca = pa.children.find((c) => c.name === 'contentArea');
const g = legacyWin.MAIN.geometry;
check(num(ca.attrs.x) === cmv(g.left) && num(ca.attrs.y) === cmv(g.top) && num(ca.attrs.w) === cmv(g.width) && num(ca.attrs.h) === cmv(g.height), 'content area = legacy MAIN window');
check(pa.children.some((c) => c.name === 'medium' && c.attrs.stock === 'a4'), 'page area: A4 (legacy DINA4)');
const occ = pa.children.find((c) => c.name === 'occur');
check(occ && occ.attrs.min === '1' && occ.attrs.max === '-1', 'page area repeats for every page');
for (const c of pa.children.filter((x) => ['field', 'draw', 'subform'].includes(x.name))) {
  const x = num(c.attrs.x); const y = num(c.attrs.y); const wd = num(c.attrs.w); const h = num(c.attrs.h) || 0;
  if (x < 0 || y < 0 || x + wd > 210.001 || y + h > 297.001) fail(`${c.attrs.name} outside the A4 page`);
}
ok('page-area objects inside the A4 page');
const tblLeft = Number((rx.match(/<INAME>%TABLE1<\/INAME>.*?<LEFTMARGIN>([\d.]+)</) || [])[1]) * 10;
const body = named('TABLE1')[0].e;
check(num(body.children.find((c) => c.name === 'margin').attrs.leftInset) === tblLeft, `table starts ${tblLeft} mm inside the main window (legacy LEFTMARGIN)`);
const xfer = named('XFER')[0].e;
const ws = xfer.attrs.columnWidths.split(' ').map(num);
const lt1 = extract.tree && (function f(n) { if (n.name === '%TABLE1') return n; for (const c of n.children || []) { const r = f(c); if (r) return r; } return null; }(extract.tree)).columns['%LTYPE1'].map(cmv);
check(ws.join() === lt1.join(), `table columns ${ws.join(' / ')} mm = %LTYPE1`);
const rows = xfer.children.filter((c) => c.attrs.layout === 'row');
check(rows.length === 2 && rows[0].attrs.name === 'HeaderRow' && rows[0].children.some((c) => c.name === 'assist' && c.attrs.role === 'TH') && rows[0].children.some((c) => c.name === 'occur' && c.attrs.max === '-1') && xfer.children.some((c) => c.name === 'overflow' && c.attrs.leader === 'HeaderRow'), 'heading row repeats on a new page (TH, occur max -1, overflow leader on the table - legacy OTABHEADER = A, as the ZMMET wizard form)');
{
  const cellsXml = rx.match(/<CELLS>.*?<\/CELLS>/)[0]; const lt = {};
  for (const it of cellsXml.match(/<item><NAME>%LTYPE\d<\/NAME>.*?<\/BORDERS><\/item>/g)) { const gg = (t) => (it.match(new RegExp(`<${t}>([^<]*)<`)) || [])[1]; (lt[gg('NAME')] ||= []).push([gg('LTOP'), gg('LRIGHT'), gg('LBOTTOM'), gg('LLEFT')].map((v) => (Number(v) ? `${Number(v) / 20}pt` : 'hidden'))); }
  for (const r of rows) {
    const cells = r.children.filter((c) => c.name === 'field' || c.name === 'draw');
    if (cells.length !== ws.length) fail(`${r.attrs.name}: ${cells.length} cells for ${ws.length} columns`);
    cells.forEach((c, i) => {
      if (Math.abs(num(c.attrs.w) - ws[i]) > 0.001) fail(`${r.attrs.name}/${c.attrs.name}: width ${c.attrs.w} != column ${ws[i]}`);
      const edges = c.children.find((x) => x.name === 'border').children.filter((x) => x.name === 'edge').map((e) => (e.attrs.presence === 'hidden' ? 'hidden' : e.attrs.thickness));
      if (edges.join() !== lt['%LTYPE1'][i].join()) fail(`${r.attrs.name}/${c.attrs.name}: edges ${edges.join(' ')} != %LTYPE1 cell ${i + 1}`);
    });
  }
  ok('heading and item cells: widths and borders = %LTYPE1 (top, right, bottom, left)');
  check(lt['%LTYPE2'].every((e) => e.every((v) => v === 'hidden')) && !named('CLOSING')[0].e.children.some((c) => c.children?.some((x) => x.name === 'border')), 'closing lines (%LTYPE2 has no borders): no borders drawn');
  const cl = named('CLOSING')[0].e;
  check(cl.children.some((c) => c.name === 'keep' && c.attrs.intact === 'contentArea') && num(cl.attrs.w) === ws.reduce((a, b) => a + b, 0), 'closing block: one table line, kept on one page, as wide as the table');
}
const scripts = all.filter((x) => x.e.name === 'script');
check(scripts.length === 0, `scripts: ${scripts.length} (every variant is prepared data)`);
check(!all.some((x) => x.e.attrs.presence === 'hidden' && ['subform', 'field', 'draw'].includes(x.e.name)), 'nothing hidden by default');
check(all.filter((x) => ['field', 'draw', 'subform'].includes(x.e.name) && x.anc.length).every((x) => x.e.attrs.layout === 'row' || (x.e.attrs.name && !/^(TextField|Text|Subform|Table|Cell)\d*$/.test(x.e.attrs.name))), 'every layout object has a meaningful name');
// the two `1 = 2` branches are never built
check(/1 = 2/.test(legacyWin.SIGNATUREWINDOW.condition || '') && !named('SIGNATUREWINDOW').length && !xdp.includes('LETTER_SALUATION'), 'switched-off legacy branches (SIGNATUREWINDOW, LETTER_SALUATION: 1 = 2) not built');

// ---------------------------------------------------------------- 3 (coverage). every printed field and every fixed text
const layoutText = all.filter((x) => x.e.name === 'text' || x.e.name === 'p' || x.e.name === 'span').map((x) => x.e.text).join('\n');
const initText = [...(sfpi.match(/<INITIALIZATION>([\s\S]*?)<\/INITIALIZATION>/)[1]).matchAll(/<FPCLINE>([^<]*)<\/FPCLINE>|<FPCLINE\/>/g)]
  .map((m) => (m[1] || '').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&')).join('\n');
const one = initText.split(/\n/).map((l) => l.trim()).join(' ');
const PREP = {
  'IS_BNKA-BANKA': 'bind', 'IS_BNKA-BRNCH': 'bind', 'IS_BNKA-STRAS': 'bind', 'IS_BNKA-ORT01': 'bind', 'IS_BNKA-PROVZ': 'bind',
  LV_DATE2: 'gv_date_txt', IV_BANK_NAME: 'gv_body_txt', IV_BANK_ACCNT: 'gv_body_txt', IV_CURR: 'gv_body_txt', IV_AMNT_WORDS: 'gv_body_txt', IV_TRANSACTION_AMNT: ['gv_body_txt', 'lv_bolt_out'],
  LV_NAME1: 'gv_name1_txt', LV_SERIAL: ['-slno', 'lv_bolt_out'], 'LS_XFER_DETAILS-REF': ['-ref', 'lv_bolt_out'], 'LS_XFER_DETAILS-NAME1': '-beneficiary',
  'LS_XFER_DETAILS-BANKA': ['-banka', 'lv_bolt_out'], 'LS_XFER_DETAILS-BRNCH': ['-brnch', 'lv_bolt_out'], 'LS_XFER_DETAILS-BANKL': ['-bankl', 'lv_bolt_out'],
  'LS_XFER_DETAILS-BANKN': ['-bankn', 'lv_bolt_out'], 'LS_XFER_DETAILS-WRBTR': ['-wrbtr', 'lv_bolt_out'],
};
const printed = [...new Set([...raw.matchAll(/&amp;([A-Za-z0-9_-]+)(?:\([A-Z]+\))?&amp;/g)].map((m) => m[1].toUpperCase()))];
for (const f of printed) {
  const how = PREP[f]; const lf = f.toLowerCase().replace(/-/g, '\\-');
  if (!how) { fail(`printed legacy field &${f}& has no place in the Adobe form`); continue; }
  if (how === 'bind') { check(bound.has(f.replace(/-/g, '_')), `&${f}& bound`); continue; }
  const [target, via] = Array.isArray(how) ? how : [how, null];
  const t = target.replace('-', '<lfs_row>-').replace(/[<>]/g, (c) => `\\${c}`);
  const okDirect = new RegExp(`${t}\\s*=[^.]*?${lf}`).test(one);
  // via a work field: the WRITE of this field must be the statement right before the assignment that reads the work field
  // (IV_TRANSACTION_AMNT: WRITE ... TO lv_bolt_out, then the body text template reads it in the next statement)
  const okVia = via && new RegExp(`WRITE ${lf} TO ${via}(?: CURRENCY [\\w-]+)?\\. ${t}\\s*=[^.]*?${via}`).test(one);
  check(okDirect || okVia, `&${f}& prepared into ${target.toUpperCase()}`);
}
for (const s of ['Re-Printed', 'The Managing Director', 'Attention:', 'Branch Manager', 'Dear Sir', 'Fund Transfer', 'Kindly use this letter as an authority to debit our', 'with the sum of',
  'and transfer to the beneficiary(ies) detailed below :', 'S.NO', 'REF', 'Beneficiary(ies)', 'Bank', 'Branch', 'Sort Code', 'Account No.', 'Amount', 'DANGOTE CEMENT PLC',
  'Please treat as VERY URGENT.', 'Yours  faithfully', 'AUTHORISED SIGNATORY']) {
  if (!raw.includes(s)) fail(`"${s}" is not in the legacy export (verifier list wrong)`);
  check(layoutText.includes(s) || initText.includes(s), `legacy fixed text "${s}" in the layout or the prepared texts`);
}
check(named('SIGNATORY_1').length === 1 && named('SIGNATORY_2').length === 1, 'both AUTHORISED SIGNATORY lines (%TEXT18, %TEXT19) are in the layout');

// ---------------------------------------------------------------- 5 + 8. conditions vs an independent raw reader
{
  const COND = {};
  const stack = [];
  // a node opens with <sf:NODE> or <sf:NODE ID="..."> (window nodes carry an ID attribute); its conditions follow its object
  for (const m of rx.matchAll(/<sf:NODE(?:\s[^>]*)?>|<\/sf:NODE>|<INAME>([^<]*)<\/INAME>|<sf:COND>(.*?)<\/sf:COND>/g)) {
    if (/^<sf:NODE[\s>]/.test(m[0])) stack.push({ name: null });
    else if (m[0] === '</sf:NODE>') stack.pop();
    else if (m[1] !== undefined) { const t = stack[stack.length - 1]; if (t && !t.name) t.name = m[1]; }
    else if (m[2] !== undefined) {
      const t = stack[stack.length - 1];
      const items = [...m[2].matchAll(/<item>(.*?)<\/item>/g)].map((x) => x[1]).filter((x) => /<COP>/.test(x));
      (COND[t ? t.name : '?'] ||= []).push(...items.map((x) => [((x.match(/<OP1>([^<]*)/) || [])[1] || '').trim().toUpperCase(), (x.match(/<COP>([^<]*)/) || [])[1], ((x.match(/<OP2>([^<]*)/) || [])[1] || '').replace(/&apos;/g, "'").trim()]));
    }
  }
  const cops = rx.match(/<COP>[^<]*<\/COP>/g) || [];
  const readN = Object.values(COND).reduce((a, b) => a + b.length, 0);
  check(readN === cops.length && !cops.some((c) => /AND|OR/.test(c)) && Object.keys(COND).sort().join() === ['%TEXT17', '%TEXT20', '%TEXT8', 'LETTER_SALUATION', 'SIGNATUREWINDOW'].join(), `condition reader: ${cops.length} condition items in the raw export, ${readN} read on ${Object.keys(COND).length} nodes (${Object.keys(COND).join(', ')}), no AND / OR`);
  const truth = (conds, e) => conds.every(([a, op, b]) => { const lit = b.replace(/^'|'$/g, ''); const v = /^\d+$/.test(a) ? a : e[a]; return ['EQ', '='].includes(op) ? v === lit : v !== lit; });
  let n = 0;
  for (const wm of ['X', '']) for (const blart of ['BT', 'SA', '']) {
    const e = { LV_WATERMARK: wm, 'LS_XFER_DETAILS-BLART': blart };
    // watermark: %TEXT17 prints "Re-Printed" iff its condition holds; ours: gv_watermark_txt = COND #( WHEN lv_watermark = 'X' THEN `Re-Printed` )
    const legacyWm = truth(COND['%TEXT17'] || [['?', 'EQ', "'?'"]], e);
    const oursWm = /gv_watermark_txt = COND #\( WHEN lv_watermark = 'X' THEN `Re-Printed` \)/.test(initText) ? wm === 'X' : null;
    if (legacyWm !== oursWm) fail(`watermark for LV_WATERMARK='${wm}': legacy ${legacyWm}, Adobe ${oursWm}`);
    // beneficiary: %TEXT8 (fixed company) vs %TEXT20 (NAME1)
    const l8 = truth(COND['%TEXT8'] || [], e); const l20 = truth(COND['%TEXT20'] || [], e);
    const m = one.match(/beneficiary = COND #\( WHEN ls_xfer_details-blart = '(\w+)' THEN `([^`]*)`\s+ELSE ls_xfer_details-name1 \)/);
    const oursFixed = m ? blart === m[1] : null;
    if (l8 === l20 || l8 !== oursFixed || (m && m[2] !== 'DANGOTE CEMENT PLC')) fail(`beneficiary for BLART='${blart}': legacy %TEXT8 ${l8} / %TEXT20 ${l20}, Adobe fixed text ${oursFixed}`);
    n += 2;
  }
  check(COND.LETTER_SALUATION && truth(COND.LETTER_SALUATION, {}) === false && COND.SIGNATUREWINDOW && truth(COND.SIGNATUREWINDOW, {}) === false, 'the 1 = 2 conditions are false in every environment (branches never print)');
  check(true, `conditions: ${n} environment checks (LV_WATERMARK x BLART) against the raw export`);
}

// ---------------------------------------------------------------- 11. conversion map
{
  const legacyNodes = []; (function w(n) { if (['PA', 'WI', 'CO', 'SE'].includes(n.type) || /^%ROW\d/.test(n.name || '')) legacyNodes.push(n.name); (n.children || []).forEach(w); }(extract.tree));
  for (const n of new Set(legacyNodes)) if (!convMap.includes(`\`${n}\``)) fail(`conversion map has no row for legacy node ${n}`);
  const layoutCol = [...convMap.matchAll(/layout: `([A-Za-z0-9_/]+)`/g)].map((m) => m[1]);
  for (const l of layoutCol) for (const part of l.split('/')) if (!named(part).length) fail(`conversion map names layout object ${part}, not in the layout`);
  check(layoutCol.length >= 8, `conversion map: ${new Set(legacyNodes).size} legacy nodes mapped, ${layoutCol.length} layout entries named and present`);
}

console.log(fails ? `RESULT: FAIL - ${fails} fail, ${passes} passed` : `RESULT: OK - 0 fail, ${passes} passed`);
process.exit(fails ? 1 : 0);
