#!/usr/bin/env node
// Proves for ZCUST_RCP_FORM_INT what sfp_check does not:
//  1. the legacy global initialization is in the Initialization verbatim and in order, before the BOLT block;
//  2. every field the legacy form prints (extract section 8) is read by the BOLT block into a prepared GV_ value;
//  3. every GV_ value is a declared global and a coding output parameter;
//  4. exactly one TYPES element (F89), every '*' comment in column 1.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const extract = JSON.parse(fs.readFileSync(path.join(root, 'docs/legacy_grab/ZCUST_RCP_FORM_extract.json'), 'utf8'));
const xml = fs.readFileSync(process.argv[2] || path.join(root, 'src/zcust_rcp_form_int.sfpi.xml'), 'utf8');
const un = (s) => s.replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const init = xml.match(/<INITIALIZATION>([\s\S]*?)<\/INITIALIZATION>/)[1].split('\n').filter((l) => l.includes('FPCLINE'))
  .map((l) => (l.trim() === '<FPCLINE/>' ? '' : un(l.trim().replace(/^<FPCLINE>/, '').replace(/<\/FPCLINE>$/, ''))));
let fails = 0;
const fail = (m) => { fails++; console.log(`FAIL  ${m}`); };
const pass = (m) => console.log(`PASS  ${m}`);

// 1. legacy code verbatim, in order, before the BOLT block
const boltAt = init.findIndex((l) => l.startsWith('" ===== BOLT'));
if (boltAt < 0) fail('BOLT block missing');
const legacy = extract.globalCoding.filter((l) => l.trim());
let pos = -1;
for (const l of legacy) {
  const at = init.findIndex((x, i) => i > pos && x === l);
  if (at < 0 || at > boltAt) { fail(`legacy line not found in order before the BOLT block: ${l}`); break; }
  pos = at;
}
if (!fails) pass(`legacy initialization: ${legacy.length} non-blank lines verbatim, in order, before the BOLT block`);

// 2. every printed field read by the BOLT block
const bolt = init.slice(boltAt).filter((l) => !l.startsWith('"')).join('\n').toLowerCase();
const printed = [...new Set(fs.readFileSync(path.join(root, 'vernasofttechie-zcust_rcp_form/zcust_rcp_form.xml'), 'utf8')
  .match(/&amp;[a-z0-9_-]+&amp;/gi).map((f) => f.slice(5, -5).toLowerCase()))];
const missing = printed.filter((f) => !new RegExp(`(^|[^a-z0-9_-])${f.replace('-', '\\-')}([^a-z0-9_-]|$)`).test(bolt));
if (missing.length) fail(`printed fields not prepared: ${missing.join(', ')}`);
else pass(`all ${printed.length} printed fields of the raw export are prepared: ${printed.join(', ')}`);

// 3. GV_ targets declared and listed as outputs
const gv = [...new Set([...bolt.matchAll(/^(gv_[a-z0-9_]+)\s*=/gm)].map((m) => m[1].toUpperCase()))];
const globals = [...xml.matchAll(/<SFPGDATA><NAME>([^<]+)<\/NAME>/g)].map((m) => m[1]);
const outs = [...(xml.match(/<OUTPUT_PARAMETERS>([\s\S]*?)<\/OUTPUT_PARAMETERS>/)[1]).matchAll(/<FPPARAMETER>([^<]+)</g)].map((m) => m[1]);
const ins = [...(xml.match(/<INPUT_PARAMETERS>([\s\S]*?)<\/INPUT_PARAMETERS>/)[1]).matchAll(/<FPPARAMETER>([^<]+)</g)].map((m) => m[1]);
const bad = gv.filter((g) => !globals.includes(g) || !outs.includes(g));
if (bad.length) fail(`GV_ values not declared or not output parameters: ${bad.join(', ')}`);
else pass(`${gv.length} GV_ values declared as globals and listed as output parameters`);
const read = ['DOCNO', 'LV_USER', 'KUNNR', 'WAERS', 'LV_AMOUNT', 'ACCNT', 'BANKD', 'POSTER'];
const notIn = read.filter((p) => !ins.includes(p));
if (notIn.length) fail(`parameters read by the BOLT block but not input parameters: ${notIn.join(', ')}`);
else pass('every parameter the BOLT block reads is an input parameter');

// 4. structure guards
const types = (xml.match(/<TYPES[\s/>]/g) || []).length;
if (types !== 1) fail(`${types} TYPES elements (F89: exactly one)`); else pass('exactly one TYPES element (F89)');
const ind = init.filter((l) => /^\s+\*/.test(l));
if (ind.length) fail(`indented '*' comments: ${ind.length}`); else pass("every '*' comment in column 1");
console.log(fails ? `RESULT: ${fails} fail` : 'RESULT: no failures');
process.exit(fails ? 1 : 0);
