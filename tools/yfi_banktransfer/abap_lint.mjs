#!/usr/bin/env node
// Lints the ABAP that WE wrote for YFI_BANKTRANSFER_INT (the BOLT lines of gen_interface.mjs - not the legacy program lines, which are
// re-hosted verbatim) against the company standard: DIL naming, no INSERT / INTO CORRESPONDING / CONCATENATE / MOVE / CALL METHOD /
// DESCRIBE TABLE / READ TABLE / old SELECT, no debugger statements, lines <= 255 characters. Pattern: tools/zmmcg_po_sf/abap_lint.mjs.
//   node tools/yfi_banktransfer/abap_lint.mjs [gen_interface.mjs]     exit 1 on a violation
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = fs.readFileSync(process.argv[2] || path.join(here, 'gen_interface.mjs'), 'utf8');
const block = src.match(/const INIT = \[([\s\S]*?)\n\];/);
if (!block) { console.log('FAIL  INIT block not found in gen_interface.mjs'); process.exit(1); }
// our lines = the INIT array evaluated with the legacy spreads (...indent(node(...)), ...node(...)) stubbed out: what remains is
// exactly what we wrote, however the literals are laid out in the source
// eslint-disable-next-line no-new-func
// out(): our own WRITE + condense helper of gen_interface.mjs - taken from its source, so its lines are linted as ours
const outSrc = (src.match(/^const out = .*;$/m) || ['const out = () => [];'])[0];
const ours = new Function('node', 'indent', `${outSrc}\nreturn [${block[1]}\n];`)(() => [], () => []);
const FORBID = [
  [/\bINSERT\b/i, 'INSERT (standard: MODIFY / APPEND)'], [/INTO\s+CORRESPONDING/i, 'INTO CORRESPONDING FIELDS'], [/\bCONCATENATE\b/i, 'CONCATENATE (use a string template)'],
  [/\bMOVE\b/i, 'MOVE (use =)'], [/\bCALL\s+METHOD\b/i, 'CALL METHOD (use a functional call)'], [/DESCRIBE\s+TABLE\b/i, 'DESCRIBE TABLE (use lines( ))'],
  [/\bREAD\s+TABLE\b/i, 'READ TABLE (use a table expression)'], [/\bBREAK[- ]/i, 'debugger statement'], [/\bSELECT\b[^.]*\bINTO\s+(?!TABLE\s+@)/i, 'old SELECT INTO'],
];
const bad = []; const warn = [];
ours.forEach((raw, i) => {
  if (/^\s*\*/.test(raw) || /^\s*"/.test(raw)) return; // comments
  const l = raw.replace(/"[^'|`]*$/, '').replace(/'[^']*'/g, "''").replace(/`[^`]*`/g, '``').replace(/\|[^|]*\|/g, '||');
  for (const [re, msg] of FORBID) if (re.test(l)) bad.push(`INIT literal ${i + 1}: ${msg}: ${raw.trim().slice(0, 90)}`);
  for (const m of l.matchAll(/\bDATA\(\s*([A-Za-z_]\w*)\s*\)/gi)) if (!/^(lv|ls|lt|lc|lo|lr)_/.test(m[1])) bad.push(`INIT literal ${i + 1}: inline DATA ${m[1]} breaks DIL naming`);
  for (const m of l.matchAll(/^\s*(?:DATA:?|CONSTANTS:?)\s+([a-z_]\w*)/gi)) if (!/^(lv|ls|lt|lc)_/.test(m[1])) bad.push(`INIT literal ${i + 1}: local ${m[1]} breaks DIL naming (lv_ ls_ lt_ lc_)`);
  for (const m of l.matchAll(/^\s*(gv_\w+|gt_\w+|gs_\w+)\s*=/gi)) if (!/^g[vts]_/.test(m[1])) bad.push(`INIT literal ${i + 1}: global ${m[1]}`);
  for (const m of l.matchAll(/^\s*([a-z_]\w*)\s*=\s/gi)) if (!/^(g[vts]|l[vts])_/.test(m[1]) && !/^(p_|slno|details|amount|total|not_found|internal_error|others)/i.test(m[1])) warn.push(`INIT literal ${i + 1}: assignment to ${m[1]} (legacy name)`);
  if (raw.length > 255) bad.push(`INIT literal ${i + 1}: longer than 255 characters`);
});
console.log(`ABAP lint: ${ours.length} lines written by us (gen_interface.mjs INIT literals)`);
for (const x of warn) console.log(`WARN  ${x}`);
for (const x of bad) console.log(`FAIL  ${x}`);
console.log(bad.length ? `RESULT: ${bad.length} violation(s)` : 'RESULT: OK - our ABAP follows the standards (DIL naming, no INSERT / INTO CORRESPONDING / CONCATENATE / CALL METHOD, 7.4+ constructs)');
process.exit(bad.length ? 1 : 0);
