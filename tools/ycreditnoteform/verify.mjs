#!/usr/bin/env node
// Independent verifier of the generated YCREDITNOTEFORM_ADT (Context .sfpf.xml + layout .sfpf.xdp) - re-check passes 1, 3 (coverage
// part), 5, 8 and 11 of rulebook section 8. It reads the generated files and the legacy export, never the generator.
//   node tools/ycreditnoteform/verify.mjs [xdp] [sfpf.xml] [sfpi.xml]
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseXml } from '../xmlmini.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const P = (rel, i) => process.argv[2 + i] || path.join(root, rel);
const xdp = fs.readFileSync(P('src/ycreditnoteform_adt.sfpf.xdp', 0), 'utf8');
const sfpf = fs.readFileSync(P('src/ycreditnoteform_adt.sfpf.xml', 1), 'utf8');
const sfpi = fs.readFileSync(P('src/ycreditnoteform_int.sfpi.xml', 2), 'utf8');
const extract = JSON.parse(fs.readFileSync(path.join(root, 'docs/legacy_grab/YCREDITNOTEFORM_extract.json'), 'utf8'));
const raw = fs.readFileSync(path.join(root, 'vernasofttechie-ycreditnoteform/ycreditnoteform.xml'), 'utf8');
const convMap = fs.readFileSync(path.join(root, 'docs/legacy_grab/YCREDITNOTEFORM_conversion_map.md'), 'utf8');
const git = (a) => spawnSync('git', ['-C', root, ...a], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).stdout;
const baseXdp = git(['show', 'fb467eb:src/ycreditnoteform_adt.sfpf.xdp']).replace(/\r\n/g, '\n');
const baseSfpf = git(['show', 'fb467eb:src/ycreditnoteform_adt.sfpf.xml']).replace(/\r\n/g, '\n');

let fails = 0; let passes = 0; const warns = [];
const fail = (m) => { fails++; console.log(`FAIL  ${m}`); };
const ok = (m) => { passes++; if (process.env.V) console.log(`PASS  ${m}`); };
const check = (cond, m) => (cond ? ok(m) : fail(m));

// ---------------------------------------------------------------- 1. strict well-formedness (names must match, no stray markup)
function strict(src, label) {
  const stack = []; let err = null;
  const re = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[[\s\S]*?\]\]>|<(\/?)([A-Za-z_][\w:.-]*)((?:\s+[\w:.-]+\s*=\s*(?:"[^"<]*"|'[^'<]*'))*)\s*(\/?)>|([^<]+)|(<)/g;
  let m;
  while ((m = re.exec(src)) && !err) {
    if (m[6]) err = `stray '<' at ${m.index}`;
    else if (m[5] !== undefined) { if (/&(?!(lt|gt|amp|quot|apos|#\d+|#x[0-9a-fA-F]+);)/.test(m[5])) err = `unescaped & near ${m.index}`; }
    else if (m[2]) {
      if (m[1]) { const t = stack.pop(); if (t !== m[2]) err = `</${m[2]}> closes <${t}> at ${m.index}`; }
      else if (!m[4]) stack.push(m[2]);
    }
  }
  if (!err && stack.length) err = `unclosed <${stack.pop()}>`;
  check(!err, `${label}: strict XML${err ? ` - ${err}` : ''}`);
}
strict(xdp, 'layout'); strict(sfpf, 'Context'); strict(sfpi, 'interface');

// ---------------------------------------------------------------- 1. nothing outside the template body / datasets changed vs the client's baseline
const cut = (s) => s.replace(/<pageSet>[\s\S]*?<proto\/>/, '#BODY#').replace(/<xfa:datasets[\s\S]*?<\/xfa:datasets>/, '#DATASETS#').replace(/\r\n/g, '\n');
check(cut(xdp) === cut(baseXdp.replace(/<pageSet>[\s\S]*?<subform h="10\.5in" w="8in"\/>\s*<proto\/>/, '<pageSet></pageSet><proto/>')), 'layout: everything outside the pageSet / body and the datasets is the client\'s baseline unchanged');
{
  const gen = sfpf.replace(/\r\n/g, '\n');
  const headGen = gen.split('<cls:CL_FP_CONTEXT id="o2">')[0]; const headBase = baseSfpf.split('<cls:CL_FP_CONTEXT id="o2">')[0];
  check(headGen === headBase, 'Context file: header, interface name, layout object unchanged vs the baseline');
  const rootGen = gen.match(/<cls:CL_FP_CONTEXT id="o2">[\s\S]*?<\/cls:CL_FP_CONTEXT>/)[0];
  const rootBase = baseSfpf.match(/<cls:CL_FP_CONTEXT id="o2">[\s\S]*?<\/cls:CL_FP_CONTEXT>/)[0];
  check(rootGen.replace(/<CHILD href="#o\d+"\/>/, '<CHILD/>') === rootBase, 'Context root node: only CHILD set (id, name, state as SAP wrote them)');
}

// ---------------------------------------------------------------- Context graph (independent reader)
const heap = sfpf.match(/<asx:heap[\s\S]*<\/asx:heap>/)[0];
const objs = new Map();
for (const m of heap.matchAll(/<cls:(CL_FP_\w+) id="(o\d+)">([\s\S]*?)<\/cls:\1>/g)) {
  const b = m[3]; const g = (t) => (b.match(new RegExp(`<${t}(?: href="#(o\\d+)")?>([^<]*)<\\/${t}>|<${t} href="#(o\\d+)"\\/>`)) || []);
  const ref = (t) => { const x = g(t); return x[3] || x[1] || null; };
  objs.set(m[2], { cls: m[1], id: m[2], name: (b.match(/<NAME>([^<]*)<\/NAME>/) || [])[1], guid: (b.match(/<ID>([^<]*)<\/ID>/) || [])[1], parent: ref('PARENT'), succ: ref('SUCCESSOR'), child: ref('CHILD'), cond: ref('CONDITION'), field: (b.match(/<FIELD>([^<]*)<\/FIELD>/) || [])[1], gfield: (b.match(/<GRAPHIC_FIELD>([^<]*)</) || [])[1], gen: /<GENERATED>X</.test(b), body: b });
}
const nodes = [...objs.values()].filter((o) => o.cls !== 'CL_FP_CONDITION' && o.cls !== 'CL_FP_LAYOUT');
const guids = nodes.map((n) => n.guid);
check(new Set(guids).size === guids.length && guids.every((x) => /^[0-9A-F]{32}$/.test(x)), `Context: ${nodes.length} nodes with unique 32-hex ids`);
for (const n of nodes) {
  if (n.cls === 'CL_FP_CONTEXT') continue;
  const p = objs.get(n.parent); const c = objs.get(n.cond);
  if (!p) fail(`Context node ${n.name}: parent ${n.parent} missing`);
  if (!c || c.cls !== 'CL_FP_CONDITION' || !c.body.includes(`<NODE href="#${n.id}"/>`)) fail(`Context node ${n.name}: condition object missing or not pointing back`);
  if (n.name.length > 30) fail(`Context node name over 30 characters (F84): ${n.name}`);
}
// sibling chains: every child of a node reachable exactly once via CHILD + SUCCESSOR
const tree = {};
for (const n of nodes) {
  if (!n.child) continue;
  const seen = []; let cur = n.child;
  while (cur) { if (seen.includes(cur)) { fail(`Context: successor loop under ${n.name}`); break; } seen.push(cur); const o = objs.get(cur); if (!o) { fail(`Context: dangling ${cur}`); break; } if (o.parent !== n.id) fail(`Context: ${o.name} chained under ${n.name} but PARENT is ${o.parent}`); cur = o.succ; }
  tree[n.id] = seen;
}
const reach = new Set(); (function walk(id) { reach.add(id); (tree[id] || []).forEach(walk); }('o2'));
check(nodes.every((n) => reach.has(n.id)), 'Context: every node reachable from CONTEXT through CHILD / SUCCESSOR (no orphan)');
const top = (tree.o2 || []).map((id) => objs.get(id));
// the graphic node's source field GV_LOGO is a data node of its own right before the graphic node (F99: ZSD_IVORY_FORM LOGO,
// ZSDAF_V3_SEA001 G_LOGO - both print their run-time logo); it is read by the graphic node, not bound by the layout
const logoData = top.find((o) => o.cls === 'CL_FP_DATA' && o.name === 'GV_LOGO');
const scalars = top.filter((o) => o.cls === 'CL_FP_DATA' && o !== logoData);
const graphic = top.find((o) => o.cls === 'CL_FP_GRAPHIC_CONTENT');
const loop = top.find((o) => o.cls === 'CL_FP_LOOP');
check(scalars.every((o) => o.name === o.field && o.gen), 'Context: scalar nodes are flat (NAME = FIELD) and GENERATED = X');
check(graphic && graphic.name === 'GRAPHIC' && graphic.gfield === 'GV_LOGO' && /<MIME>IMAGE\/BMP<\/MIME>/.test(graphic.body), 'Context: graphic node GRAPHIC -> GV_LOGO, IMAGE/BMP (shape of ZSD_IVORY_FORM)');
check(logoData && logoData.field === 'GV_LOGO' && logoData.succ === graphic.id && !logoData.gen, 'Context: data node GV_LOGO (the XSTRING) right before the graphic node, as in the client forms whose logo prints (F99)');
const loopData = loop && objs.get(loop.child);
const loopFields = loopData ? (tree[loopData.id] || []).map((id) => objs.get(id)) : [];
check(loop && loop.name === 'GT_ITEMS' && /<TABLE_NAME>GT_ITEMS<\/TABLE_NAME>/.test(loop.body) && /<WORK_AREA>GT_ITEMS</.test(loop.body) && /<WHERE_CONDITION href="#o\d+"\/>/.test(loop.body) && loopData.cls === 'CL_FP_LOOP_DATA' && loopData.name === 'DATA', 'Context: loop GT_ITEMS / DATA with work area and where-condition objects');
check(loopFields.every((o) => o.field === `GT_ITEMS-${o.name}` && o.gen), 'Context: loop leaves FIELD = GT_ITEMS-<comp>, GENERATED = X');

// ---------------------------------------------------------------- interface: every Context field exists and is filled
const globals = new Map([...sfpi.matchAll(/<SFPGDATA><NAME>([^<]+)<\/NAME><TYPING>[^<]*<\/TYPING><TYPENAME>([^<]+)</g)].map((m) => [m[1], m[2]]));
const imports = new Set([...sfpi.matchAll(/<SFPIOPAR><NAME>([^<]+)</g)].map((m) => m[1]));
const outs = new Set([...sfpi.match(/<OUTPUT_PARAMETERS>([\s\S]*?)<\/OUTPUT_PARAMETERS>/)[1].matchAll(/<FPPARAMETER>([^<]+)</g)].map((m) => m[1]));
for (const s of scalars) {
  if (imports.has(s.field)) ok(`${s.field} import parameter`);
  else if (globals.has(s.field) && outs.has(s.field)) ok(`${s.field} global and Initialization output`);
  else fail(`Context field ${s.field} is neither an import parameter nor a global filled by the Initialization`);
}
check(globals.get('GV_LOGO') === 'XSTRING' && outs.has('GV_LOGO') && /get_bds_graphic_as_bmp\(/.test(sfpi) && sfpi.includes("p_name         = &apos;DANGOTE LOGO&apos;"), 'interface: GV_LOGO XSTRING filled from SE78 DANGOTE LOGO in the Initialization');
const types = sfpi.match(/<TYPES>([\s\S]*?)<\/TYPES>/)[1];
const comps = [...types.matchAll(/<FPCLINE>\s*(\w+)\s+TYPE string,?<\/FPCLINE>/g)].map((m) => m[1].toUpperCase());
check(globals.get('GT_ITEMS') === 'TY_ITEM_TAB' && loopFields.every((o) => comps.includes(o.name)), `interface: GT_ITEMS components ${comps.join(', ')} cover the loop leaves`);
check((sfpi.match(/<TYPES[\s/>]/g) || []).length === 1, 'interface: exactly one TYPES element (F89)');

// ---------------------------------------------------------------- layout: bindings, data description
const T = parseXml(xdp.match(/<template[\s\S]*<\/template>/)[0]);
const all = []; (function walk(e, anc) { all.push({ e, anc }); e.children.forEach((c) => walk(c, [...anc, e])); }(T, []));
const named = (n) => all.filter((x) => x.e.attrs.name === n);
const binds = all.filter((x) => x.e.name === 'bind' && x.e.attrs.match === 'dataRef');
const ctxNames = new Set([...scalars.map((s) => s.name), 'GRAPHIC', 'GT_ITEMS']);
const boundScalars = new Set();
for (const b of binds) {
  const ref = b.e.attrs.ref; const owner = b.anc[b.anc.length - 1];
  const inData = b.anc.some((a) => a.attrs.name === 'DATA' && a.name === 'subform');
  if (ref.startsWith('$record.')) { const n = ref.slice(8); if (!ctxNames.has(n)) fail(`bind ${ref} (${owner.attrs.name}) has no Context node`); else { ok(`bind ${ref}`); boundScalars.add(n); } }
  else if (ref === '$.GRAPHIC') { check(owner.attrs.name === 'LOGO' && owner.children.some((c) => c.name === 'ui' && c.children.some((u) => u.name === 'imageEdit')), 'logo image field bound $.GRAPHIC (ZSDAF_V3_SEA001 page-area pattern, F99)'); boundScalars.add('GRAPHIC'); }
  else if (ref === '$.DATA[*]') check(owner.attrs.name === 'DATA' && b.anc.some((a) => a.attrs.name === 'GT_ITEMS'), 'row subform DATA bound $.DATA[*] inside GT_ITEMS');
  else if (ref.startsWith('$.') && inData) { const n = ref.slice(2); check(loopFields.some((o) => o.name === n), `row field ${owner.attrs.name} bound ${ref} = loop leaf`); }
  else fail(`unexpected bind ${ref} on ${owner.attrs.name}`);
  const conn = owner.children.find((c) => c.name === 'connect');
  if (conn && conn.attrs.connection !== 'YCREDITNOTEFORM_ADT') fail(`connect on ${owner.attrs.name} names ${conn.attrs.connection}`);
}
for (const x of all.filter((y) => y.e.name === 'script')) for (const m of x.e.text.matchAll(/\$record\.(\w+)/g)) boundScalars.add(m[1]);
for (const n of ctxNames) if (!boundScalars.has(n)) fail(`Context node ${n} is not used by the layout (rulebook 4: nothing unused)`);
if (!fails) ok('every Context node is bound, every bind resolves');
{
  const dd = xdp.match(/<dd:dataDescription[\s\S]*?<\/dd:dataDescription>/)[0];
  const ddTop = [...dd.matchAll(/^\s{9}<(\w+)/gm)].map((m) => m[1]);
  check(ddTop.join() === [...scalars.map((s) => s.name), 'GV_LOGO', 'GRAPHIC', 'GT_ITEMS'].join(), 'data description: the Context nodes in Context order (GV_LOGO before GRAPHIC, as ZSD_IVORY_FORM: LOGO, GRAPHIC)');
  const ddRow = [...dd.matchAll(/^\s{15}<(\w+)\/>/gm)].map((m) => m[1]);
  check(ddRow.join() === loopFields.map((o) => o.name).join() && /<GT_ITEMS dd:minOccur="0">\s*<DATA dd:maxOccur="-1">/.test(dd), 'data description: GT_ITEMS / DATA (0..n) with the loop leaves');
}

// ---------------------------------------------------------------- layout: geometry, borders, scripts, design-view readability
const num = (v) => (v == null ? null : Number(String(v).replace('mm', '')));
const pa = named('Page1')[0].e;
const ca = pa.children.find((c) => c.name === 'contentArea');
const legacyWin = Object.fromEntries((function () { const o = []; (function w(n) { if (n.type === 'WI') o.push([n.name, n.geometry]); (n.children || []).forEach(w); }(extract.tree)); return o; }()));
const cmv = (s) => Math.round(Number(String(s || '0').replace(/\s*CM/i, '') || 0) * 1000) / 100;
check(num(ca.attrs.x) === cmv(legacyWin.MAIN.left) && num(ca.attrs.y) === cmv(legacyWin.MAIN.top) && num(ca.attrs.w) === cmv(legacyWin.MAIN.width) && num(ca.attrs.h) === cmv(legacyWin.MAIN.height), 'content area = legacy MAIN window (x, y, w, h)');
check(pa.children.some((c) => c.name === 'medium' && c.attrs.stock === 'a4' && c.attrs.short === '210mm' && c.attrs.long === '297mm'), 'page area: A4 (legacy DINA4)');
const occ = pa.children.find((c) => c.name === 'occur');
check(occ && occ.attrs.min === '1' && occ.attrs.max === '-1', 'page area repeats for every page (legacy %PAGE1 next page = %PAGE1)');
for (const c of pa.children.filter((x) => ['field', 'draw', 'subform'].includes(x.name))) {
  const x = num(c.attrs.x); const y = num(c.attrs.y); const wd = num(c.attrs.w); const h = num(c.attrs.h) || 0;
  if (x < 0 || y < 0 || x + wd > 210.001 || y + h > 297.001) fail(`${c.attrs.name} outside the A4 page (${x}, ${y}, ${wd} x ${h})`);
}
ok('page-area objects inside the A4 page');
for (const t of all.filter((x) => x.e.attrs.layout === 'table')) {
  const ws = t.e.attrs.columnWidths.split(' ').map(num);
  if (Math.abs(ws.reduce((a, b) => a + b, 0) - 171) > 0.001) fail(`table ${t.e.attrs.name}: columns ${ws.join(' + ')} != 171 mm (legacy table width 17.10 cm)`);
  for (const r of t.e.children.filter((c) => c.attrs.layout === 'row')) {
    const cells = r.children.filter((c) => c.name === 'field' || c.name === 'draw');
    if (cells.length !== ws.length) fail(`table ${t.e.attrs.name}/${r.attrs.name}: ${cells.length} cells for ${ws.length} columns`);
    cells.forEach((c, i) => { if (Math.abs(num(c.attrs.w) - ws[i]) > 0.001) fail(`table ${t.e.attrs.name}: cell ${c.attrs.name} width ${c.attrs.w} != column ${ws[i]}`); });
  }
}
ok('table cells match their column widths');
// cell borders = the line types of the raw export (top, right, bottom, left; 15 TW = 0.75 pt)
{
  const cellsXml = raw.replace(/\r?\n/g, '').match(/<CELLS>.*?<\/CELLS>/)[0];
  const lt = {};
  for (const it of cellsXml.match(/<item><NAME>%LTYPE\d<\/NAME>.*?<\/BORDERS><\/item>/g)) { const g = (t) => (it.match(new RegExp(`<${t}>([^<]*)<`)) || [])[1]; (lt[g('NAME')] ||= []).push([g('LTOP'), g('LRIGHT'), g('LBOTTOM'), g('LLEFT')].map((v) => (Number(v) ? `${Number(v) / 20}pt` : 'hidden'))); }
  const rowsOf = { HEADER: '%LTYPE1', ITEM: '%LTYPE2', TOTAL: '%LTYPE3', WORDS: '%LTYPE4' };
  for (const [tbl, ltName] of Object.entries(rowsOf)) {
    const t = named(tbl).find((x) => x.e.attrs.layout === 'table');
    if (!t) { fail(`table ${tbl} missing`); continue; }
    const cells = t.e.children.find((c) => c.attrs.layout === 'row').children.filter((c) => c.name === 'field' || c.name === 'draw');
    cells.forEach((c, i) => {
      const edges = c.children.find((x) => x.name === 'border').children.filter((x) => x.name === 'edge').map((e) => (e.attrs.presence === 'hidden' ? 'hidden' : e.attrs.thickness));
      if (edges.join() !== lt[ltName][i].join()) fail(`${tbl}/${c.attrs.name}: edges ${edges.join(' ')} != ${ltName} cell ${i + 1} ${lt[ltName][i].join(' ')}`);
    });
  }
  ok('table cell borders = the legacy line types (edge order top, right, bottom, left)');
}
const scripts = all.filter((x) => x.e.name === 'script');
check(scripts.length <= 10, `scripts: ${scripts.length} (class A target <= 10)`);
check(scripts.every((s) => s.e.attrs.runAt === 'server' && s.anc[s.anc.length - 1].attrs.activity === 'ready'), 'every script is a ready@$form hide that runs on the server (rulebook 5.3c)');
check(!all.some((x) => x.e.name === 'presence' || x.e.attrs.presence === 'hidden' && ['subform', 'field', 'draw'].includes(x.e.name)), 'nothing hidden by default (rulebook 1.6)');
check(all.filter((x) => ['field', 'draw', 'subform'].includes(x.e.name) && x.anc.length).every((x) => x.e.attrs.layout === 'row' || (x.e.attrs.name && !/^(TextField|Text|Subform|Table|Cell)\d*$/.test(x.e.attrs.name))), 'every layout object has a meaningful name (Design View; table rows HeaderRow / Row1 as in the wizard forms)');

// ---------------------------------------------------------------- 3 (coverage). every printed legacy field and every static legacy text is in the layout or prepared
const layoutText = all.filter((x) => x.e.name === 'text').map((x) => x.e.text).join('\n');
const initText = (sfpi.match(/<INITIALIZATION>([\s\S]*?)<\/INITIALIZATION>/)[1]).replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const PREP = { // legacy printed field -> where the Adobe form gets it (bound field, or prepared text / table column of the interface)
  C_NAME1: 'bind', C_ORT01: 'bind', C_PSTLZ: 'bind', C_STRAS: 'bind', LANDX50: 'bind', LV_CURR_DES: 'bind', LV_PLANT_DES: 'bind', LV_TITLE: 'bind',
  LV_TINNO: 'gv_tin_line', V1_VBELN: 'gv_doc_no_line', V_DATE: 'gv_date_line', LV_TOTWORDS: 'gv_words_line',
  V_SLNO: 'slno', V2_BEZEI: 'details', 'WA_VBRP-AUBEL': 'details', 'WA_VBRP-ERDAT': 'details', V_NETWR: ['amount', 'lv_bolt_amount'], TOT_NETWR: ['total', 'lv_bolt_total'],
};
const printed = [...new Set([...raw.matchAll(/&amp;([A-Za-z0-9_-]+)&amp;/g)].map((m) => m[1].toUpperCase()))];
for (const f of printed) {
  const how = PREP[f];
  if (!how) { fail(`printed legacy field &${f}& has no place in the Adobe form`); continue; }
  if (how === 'bind') check(boundScalars.has(f), `&${f}& bound`);
  else if (Array.isArray(how)) {
    const oneLine = initText.split(/\n/).join(' ');
    check(new RegExp(`WRITE ${f.toLowerCase()} TO ${how[1]}\\.`).test(initText) && new RegExp(`${how[0]}\\s+=[^)]*?${how[1]}`).test(oneLine), `&${f}& prepared into ${how[0].toUpperCase()} (WRITE, the Smart Form output conversion)`);
  }
  else {
    const re = new RegExp(`${how}\\s*=[^.]*${f.toLowerCase().replace('-', '\\-')}`, 's');
    const stmt = initText.split(/\n/).join(' ');
    check(re.test(stmt) || (['slno', 'details', 'amount', 'total'].includes(how) && new RegExp(`${how}\\s+=[^)]*?${f.toLowerCase().replace('-', '\\-')}`).test(stmt)), `&${f}& prepared into ${how.toUpperCase()}`);
  }
}
const statics = ['TO:', 'S/NO', 'DETAILS', ' TOTAL', 'CREDIT NOTE', 'DEBIT NOTE', 'Be advised that your account has been debited as shown below:', 'Be advised that your account has been credited as shown below:',
  'CN NO:', 'DN NO:', 'DATE :', 'TIN ', 'AMOUNT IN WORDS:', ' in respect of sales order no ', ' date ', ' as per attached.'];
for (const s of statics) {
  if (!raw.includes(s.replace(/&/g, '&amp;').trim())) fail(`static "${s}" is not in the legacy export (verifier list wrong)`);
  check(layoutText.includes(s) || initText.includes(s), `legacy static text "${s.trim()}" in the layout or the prepared texts`);
}
for (const s of ['______________           ________________          _______________', ' Prepared By                Checked By               Approved By']) check(layoutText.includes(s), `footer line "${s.trim().slice(0, 24)}..." with the legacy spacing`);

// ---------------------------------------------------------------- 5. conditions: the prepared texts against the legacy node conditions (V1_FKART x V_FLAG)
{
  const rx = raw.replace(/\r?\n/g, '');
  // independent raw reader: walk <sf:NODE> nesting; a <sf:COND> belongs to the innermost open node; the node's name is its first INAME
  const COND = {};
  {
    const stack = [];
    // window nodes open with <sf:NODE ID="..."> (found on YFI_BANKTRANSFER, F95): match the tag with or without attributes
    for (const m of rx.matchAll(/<sf:NODE(?:\s[^>]*)?>|<\/sf:NODE>|<INAME>([^<]*)<\/INAME>|<sf:COND>(.*?)<\/sf:COND>/g)) {
      if (/^<sf:NODE[\s>]/.test(m[0])) stack.push({ name: null });
      else if (m[0] === '</sf:NODE>') stack.pop();
      else if (m[1] !== undefined) { const t = stack[stack.length - 1]; if (t && !t.name) t.name = m[1]; }
      else if (m[2] !== undefined) {
        const t = stack[stack.length - 1];
        const items = [...m[2].matchAll(/<item>(.*?)<\/item>/g)].map((x) => x[1]).filter((x) => /<COP>/.test(x));
        (COND[t.name] ||= []).push(...items.map((x) => [(x.match(/<OP1>([^<]*)/) || [])[1].trim().toUpperCase(), (x.match(/<COP>([^<]*)/) || [])[1], (x.match(/<OP2>([^<]*)/) || [])[1].replace(/&apos;/g, "'").trim()]));
      }
    }
  }
  const condOf = (iname) => COND[iname] || [];
  const env = (fk, fl) => ({ V1_FKART: fk, V_FLAG: fl });
  const truth = (conds, e) => conds.every(([a, op, b]) => { const v = e[a]; const lit = b.replace(/^'|'$/g, ''); return op === '=' || op === 'EQ' ? v === lit : v !== lit; });
  const sw = (v, fk) => { const m = initText.match(new RegExp(`${v}\\s*=\\s*SWITCH #\\( v1_fkart([\\s\\S]*?)\\)\\.`)); if (!m) return null; for (const w of m[1].matchAll(/WHEN '(\w+)' THEN [`|]([^`|{]*)/g)) if (w[1] === fk) return w[2]; return ''; };
  const legacyNodes = { '%TEXT15': ['gv_doc_title', 'CREDIT NOTE'], '%TEXT11': ['gv_doc_title', 'DEBIT NOTE'], '%TEXT19': ['gv_advice_text', 'Be advised that your account has been debited'], '%TEXT20': ['gv_advice_text', 'Be advised that your account has been credited'], '%TEXT2': ['gv_doc_no_line', 'CN NO:'], '%TEXT21': ['gv_doc_no_line', 'DN NO:'] };
  let n = 0;
  for (const fk of ['ZG2', 'ZL2', 'F2']) for (const fl of ['Y', 'N', '']) {
    const e = env(fk, fl);
    for (const [node, [gv, text]] of Object.entries(legacyNodes)) {
      const c = condOf(node); if (!c.length) { fail(`no legacy condition read for ${node}`); continue; }
      const legacyPrints = truth(c, e); const ours = (sw(gv, fk) || '').startsWith(text);
      if (legacyPrints !== ours) fail(`${node} (${c.map((x) => x.join(' ')).join(' AND ')}) for V1_FKART=${fk}: legacy ${legacyPrints ? 'prints' : 'does not print'} "${text}", Adobe ${ours ? 'prints' : 'does not'}`);
      n++;
    }
    const tc = condOf('%TABLE1'); const show = truth(tc, e);
    const ours = /gv_show_table = COND #\( WHEN v_flag = 'Y' THEN abap_true ELSE abap_false \)/.test(initText) ? fl === 'Y' : null;
    if (show !== ours) fail(`%TABLE1 (${tc.map((x) => x.join(' ')).join(' ')}) V_FLAG=${fl}: legacy ${show}, Adobe ${ours}`);
    n++;
  }
  const hideTable = scripts.find((s) => /GV_SHOW_TABLE/.test(s.e.text));
  check(hideTable && /ne "X"/.test(hideTable.e.text) && hideTable.anc.some((a) => a.attrs.name === 'TABLE1'), 'table block hidden when GV_SHOW_TABLE is not X (legacy %TABLE1 only if V_FLAG = Y)');
  check(true, `conditions: ${n} environment checks (V1_FKART ZG2 / ZL2 / other x V_FLAG Y / N / blank) against the raw export`);
  // 8. condition reader: the raw export has no AND / OR operators; every condition has one operand pair
  const cops = rx.match(/<COP>[^<]*<\/COP>/g) || [];
  const lop = cops.filter((c) => /AND|OR/.test(c)).length;
  const readN = Object.values(COND).reduce((a, b) => a + b.length, 0);
  check(lop === 0 && readN === cops.length && Object.keys(COND).sort().join() === ['%TABLE1', '%TEXT11', '%TEXT15', '%TEXT19', '%TEXT2', '%TEXT20', '%TEXT21'].join(),
    `condition reader: ${cops.length} condition items in the raw export, ${readN} read on ${Object.keys(COND).length} nodes, ${lop} AND / OR operators`);
}

// ---------------------------------------------------------------- 11. conversion map (S12): every legacy node has a row; every named layout object exists
{
  const legacyNodes = []; (function w(n) { if (['PA', 'WI', 'GR', 'CO', 'SE'].includes(n.type) || /^%ROW\d/.test(n.name || '')) legacyNodes.push(n.name); (n.children || []).forEach(w); }(extract.tree));
  for (const n of new Set(legacyNodes)) if (!convMap.includes(`\`${n}\``)) fail(`conversion map has no row for legacy node ${n}`);
  const layoutCol = [...convMap.matchAll(/layout: `([A-Za-z0-9_/]+)`/g)].map((m) => m[1]);
  for (const l of layoutCol) for (const part of l.split('/')) if (!named(part).length) fail(`conversion map names layout object ${part}, not in the layout`);
  check(layoutCol.length >= 10, `conversion map: ${new Set(legacyNodes).size} legacy nodes mapped, ${layoutCol.length} layout objects named and present`);
}

console.log(fails ? `RESULT: FAIL - ${fails} fail, ${warns.length} warn, ${passes} passed` : `RESULT: OK - 0 fail, ${warns.length} warn, ${passes} passed`);
process.exit(fails ? 1 : 0);
