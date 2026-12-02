#!/usr/bin/env node
// The eleven re-check passes of rulebook section 8 for YCREDITNOTEFORM (pattern: tools/zmmcg_po_sf/recheck.mjs).
// Passes that need evidence the client has not supplied (wizard form, legacy printout) are reported as NOT RUN, never as passed.
//   node tools/ycreditnoteform/recheck.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const HERE = path.join(root, 'tools/ycreditnoteform');
const BOLT = process.env.BOLT_TOOLS || 'C:/Users/veere/Downloads/bolt-console-updated/bolt-console-updated/tools';
const sh = (args) => spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8' });
const tail = (r) => (r.stdout + r.stderr).trim().split('\n').filter((l) => /RESULT|FAIL/.test(l)).slice(-2).join(' | ');
const res = [];
const pass = (n, name, state, detail) => { res.push(state); console.log(`${state.padEnd(7)} ${String(n).padStart(2)}  ${name} - ${detail}`); };

const v = spawnSync(process.execPath, [path.join(HERE, 'verify.mjs')], { cwd: root, encoding: 'utf8', env: { ...process.env, V: '1' } });
const vOk = /RESULT: OK/.test(v.stdout);
const vLine = (re) => (v.stdout.split('\n').find((x) => re.test(x)) || 'missing');
const vPass = (re) => vOk && /^PASS/.test(vLine(re));
pass(1, 'structure: strict XML, baseline untouched, Context graph, binds, data description, geometry, borders, scripts', vOk ? 'PASS' : 'FAIL', tail(v));
const extra = 'GT_ITEMS,GV_SHOW_TABLE,GV_DOC_TITLE,GV_ADVICE_TEXT,GV_DOC_NO_LINE,GV_DATE_LINE,GV_TIN_LINE,GV_WORDS_LINE,GV_LOGO';
const a = sh([`${BOLT}/sfp_check.mjs`, 'interface', 'src/ycreditnoteform_int.sfpi.xml', 'docs/legacy_grab/YCREDITNOTEFORM_extract.json', '--grab', 'vernasofttechie-ycreditnoteform/YCREDITNOTEFORM.md', '--allow-extra', extra]);
const ci = sh([path.join(HERE, 'check_init.mjs')]);
pass(2, 'interface parity (sfp_check) + legacy program lines verbatim and in order (check_init)', /0 fail/.test(a.stdout) && ci.status === 0 ? 'PASS' : 'FAIL', `${tail(a)} | ${tail(ci)}`);
pass(3, 'wizard-form conformance', 'NOT RUN', `no wizard form of YCREDITNOTEFORM supplied (rulebook 2a); printed-field + static-text coverage ${vOk ? 'passed' : 'FAILED'} in pass 1`);
pass(4, 'printout simulation', 'NOT RUN', 'no legacy printout supplied; positions are the export model, marked unproven');
pass(5, 'conditions: prepared texts and the table hide vs the raw export (V1_FKART x V_FLAG)', vPass(/conditions: \d+ environment checks/) ? 'PASS' : 'FAIL', vLine(/conditions: \d+ environment checks/).slice(6));
pass(6, 'generated ABAP semantics', vOk ? 'PASS' : 'FAIL', 'our ABAP is assignments of the legacy texts per condition (checked in pass 5) and WRITE / string templates; the SE78 call is the client\'s own ZSD_IVORY_FORM pattern; activation unproven until the client pulls');
const l = sh([path.join(HERE, 'abap_lint.mjs')]);
pass(7, 'ABAP standards of the lines we wrote', l.status === 0 ? 'PASS' : 'FAIL', tail(l));
pass(8, 'condition reader vs the raw export (AND / OR, items per node)', vPass(/condition reader:/) ? 'PASS' : 'FAIL', vLine(/condition reader:/).slice(6));
{
  const files = ['src/ycreditnoteform_int.sfpi.xml', 'src/ycreditnoteform_adt.sfpf.xml', 'src/ycreditnoteform_adt.sfpf.xdp', 'docs/legacy_grab/ycreditnoteform_layout_plan.json'];
  const h = () => files.map((f) => crypto.createHash('sha1').update(fs.readFileSync(path.join(root, f))).digest('hex').slice(0, 10));
  const before = h();
  const g1 = sh([path.join(HERE, 'gen_interface.mjs')]); const g2 = sh([path.join(HERE, 'gen_form.mjs')]);
  const after = h();
  const same = before.join() === after.join();
  pass(9, 'reproducibility: both generators reproduce the files byte for byte (Context ids are deterministic)', g1.status === 0 && g2.status === 0 && same ? 'PASS' : 'FAIL', same ? 'identical' : `changed: ${files.filter((f, i) => before[i] !== after[i]).join(', ')} ${g1.stderr}${g2.stderr}`);
}
const c = sh([`${BOLT}/sfp_check.mjs`, 'context', 'src/ycreditnoteform_adt.sfpf.xml', '--interface', 'src/ycreditnoteform_int.sfpi.xml']);
pass(10, 'Context graph and bound fields in the interface (sfp_check context)', /0 fail/.test(c.stdout) ? 'PASS' : 'FAIL', tail(c));
pass(11, 'S12 conversion map: every legacy node has a row, every named layout object exists', vPass(/conversion map: \d+ legacy nodes mapped/) ? 'PASS' : 'FAIL', vLine(/conversion map: \d+ legacy nodes mapped/).slice(6));
const failed = res.filter((s) => s === 'FAIL').length; const notRun = res.filter((s) => s === 'NOT RUN').length;
console.log(failed ? `\nRESULT: ${failed} pass(es) FAILED - do not commit or hand off` : `\nRESULT: all runnable passes OK (${res.length - notRun} passed, ${notRun} not run: evidence not supplied)`);
process.exit(failed ? 1 : 0);
