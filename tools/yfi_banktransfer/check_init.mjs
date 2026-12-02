#!/usr/bin/env node
// Proves for YFI_BANKTRANSFER_INT what sfp_check cannot (it fails a verbatim node followed by BOLT additions):
//   1. the legacy program lines %CODE1 (date text) are in the Initialization verbatim, in order, before the BOLT block;
//   2. SY-DATUM is not a coding parameter (F87: SY-* fields are never SFP coding parameters);
//   3. every '*' comment in column 1; exactly one TYPES element (F89).
//   node tools/yfi_banktransfer/check_init.mjs [sfpi.xml]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const extract = JSON.parse(fs.readFileSync(path.join(root, 'docs/legacy_grab/YFI_BANKTRANSFER_extract.json'), 'utf8'));
const xml = fs.readFileSync(process.argv[2] || path.join(root, 'src/yfi_banktransfer_int.sfpi.xml'), 'utf8');
const un = (s) => s.replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const init = [...xml.match(/<INITIALIZATION>([\s\S]*?)<\/INITIALIZATION>/)[1].matchAll(/<FPCLINE>([^<]*)<\/FPCLINE>|<FPCLINE\/>/g)].map((m) => un(m[1] || ''));
let fails = 0;
const fail = (m) => { fails++; console.log(`FAIL  ${m}`); };
const pass = (m) => console.log(`PASS  ${m}`);

const boltAt = init.findIndex((l) => l.startsWith('" ===== BOLT'));
if (boltAt < 0) fail('BOLT block missing');
const node = extract.codeNodes.find((c) => c.name === '%CODE1');
const legacy = (node.code || node.lines || node.source).filter((l) => l.trim());
let pos = -1; let bad = false;
for (const l of legacy) {
  const at = init.findIndex((x, i) => i > pos && x === l);
  if (at < 0 || at > boltAt) { fail(`%CODE1 line not found verbatim, in order, before the BOLT block: ${l}`); bad = true; break; }
  pos = at;
}
if (!bad) pass(`%CODE1: ${legacy.length} non-blank lines verbatim, in order, before the BOLT block`);
const ins = [...(xml.match(/<INPUT_PARAMETERS>([\s\S]*?)<\/INPUT_PARAMETERS>/)[1]).matchAll(/<FPPARAMETER>([^<]+)</g)].map((m) => m[1]);
if (ins.some((p) => /^SY-/.test(p))) fail(`SY-* field as a coding parameter (F87): ${ins.filter((p) => /^SY-/.test(p)).join(', ')}`); else pass('no SY-* coding parameter (F87)');
const ind = init.filter((l) => /^\s+\*/.test(l));
if (ind.length) fail(`indented '*' comments: ${ind.length}`); else pass("every '*' comment in column 1");
const types = (xml.match(/<TYPES[\s/>]/g) || []).length;
if (types !== 1) fail(`${types} TYPES elements (F89)`); else pass('exactly one TYPES element (F89)');
console.log(fails ? `RESULT: ${fails} fail` : 'RESULT: no failures');
process.exit(fails ? 1 : 0);
