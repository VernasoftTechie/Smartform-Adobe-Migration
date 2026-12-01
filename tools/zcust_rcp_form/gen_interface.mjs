#!/usr/bin/env node
// ZCUST_RCP_FORM_INT generator (Window-9, version 1 = exactly the legacy design, rulebook 2a).
// Rerun reproduces src/zcust_rcp_form_int.sfpi.xml byte for byte:
//   node tools/zcust_rcp_form/gen_interface.mjs
// 1. base from the shared builder (13 parameters, 7 globals, the global initialization verbatim);
// 2. typings exactly as the legacy form (LIKE SPELL, LIKE SY-LANGU: LIKE activates in this SAP, ZMMCG_PO_SF_INT);
// 3. BOLT additions: every printed value prepared as text the way the Smart Form printed it (WRITE for the
//    conversion exits of DOCNO / KUNNR and the amount format; the words line joined as the continuous paragraph).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TOOLS = 'C:/Users/veere/Downloads/bolt-console-updated/bolt-console-updated/tools';
const EXTRACT = path.join(root, 'docs/legacy_grab/ZCUST_RCP_FORM_extract.json');
const GRAB = path.join(root, 'vernasofttechie-zcust_rcp_form/ZCUST_RCP_FORM.md');
const OUT = path.join(root, 'src/zcust_rcp_form_int.sfpi.xml');

const run = spawnSync(process.execPath, [`${TOOLS}/sfp_interface.mjs`, '--extract', EXTRACT, '--out', OUT,
  '--grab', GRAB, '--force'], { encoding: 'utf8' });
if (run.status !== 0) { process.stderr.write(run.stdout + run.stderr); throw new Error('sfp_interface failed'); }

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/'/g, '&apos;');
const fpc = (l) => (l === '' ? '      <FPCLINE/>' : `      <FPCLINE>${esc(l)}</FPCLINE>`);
// The Smart Form printed every &field& through WRITE (conversion exit, user number format).
const out = (target, src) => [`WRITE ${src} TO lv_bolt_out.`, `${target} = condense( lv_bolt_out ).`];

// Printed field (extract section 8) -> prepared global. check_init.mjs proves every printed field is covered.
const STRINGS = ['GV_DOCNO', 'GV_DATE', 'GV_USER', 'GV_KUNNR', 'GV_KNAME', 'GV_KADDR', 'GV_WAERS', 'GV_AMOUNT', 'GV_WORDS',
  'GV_RECEIVED', 'GV_ACCNT', 'GV_BANKD', 'GV_POSTER'];
const ADD_IN = ['DOCNO', 'LV_USER', 'ACCNT', 'BANKD', 'POSTER'];
const ADD_OUT = STRINGS;

const INIT = [
  '',
  '" ===== BOLT (Window-9): the printed values, as the Smart Form printed them ====================',
  '" An Adobe form prints the raw data: conversion exits and number formats are applied here once.',
  'DATA lv_bolt_out TYPE c LENGTH 255.',
  '" VOUCHER %TEXT4: Voucher Receipt No: &docno& (BELNR_D, ALPHA output)',
  ...out('gv_docno', 'docno'),
  '" DATE %TEXT3',
  'gv_date     = date_string.',
  'gv_user     = lv_user.',
  ...out('gv_kunnr', 'kunnr'),
  'gv_kname    = kname.',
  'gv_kaddr    = kaddr.',
  'gv_waers    = waers.',
  '" &lv_amount&: the form declares no currency reference field (no REFFIELDS) - plain WRITE (F88)',
  ...out('gv_amount', 'lv_amount'),
  '" "&spell-word& &zhigher& AND &spell-decword&" + continuation line "&zlower&" (paragraph format blank =',
  '" continuous text, joined with one space)',
  'gv_words    = |{ spell-word } { zhigher } AND { spell-decword } { zlower }|.',
  'gv_received = received_str.',
  'gv_accnt    = accnt.',
  'gv_bankd    = bankd.',
  'gv_poster   = poster.',
];

let s = fs.readFileSync(OUT, 'utf8');
const once = (a, b) => { if (s.split(a).length !== 2) throw new Error(`anchor not unique: ${a}`); s = s.replace(a, () => b); };
const gdata = (n, t) => `      <SFPGDATA><NAME>${n}</NAME><TYPING>TYPE</TYPING><TYPENAME>${t}</TYPENAME><DEFAULTVAL/><CONSTANT/></SFPGDATA>`;
once('     </GLOBAL_DATA>\n', `${STRINGS.map((n) => gdata(n, 'STRING')).join('\n')}\n     </GLOBAL_DATA>\n`);
// No own types: the builder's single empty <TYPES/> stays the only TYPES element (F89).
if ((s.match(/<TYPES[\s/>]/g) || []).length !== 1) throw new Error('the interface must have exactly one TYPES element (F89)');
const params = (tag, add) => {
  const m = s.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`));
  if (!m) throw new Error(`${tag} missing`);
  const have = [...m[1].matchAll(/<FPPARAMETER>([^<]+)<\/FPPARAMETER>/g)].map((x) => x[1]);
  const extra = add.filter((n) => !have.includes(n));
  once(m[0], `<${tag}>${m[1]}${extra.map((n) => ` <FPPARAMETER>${n}</FPPARAMETER>\n     `).join('')}</${tag}>`);
};
params('INPUT_PARAMETERS', ADD_IN);
params('OUTPUT_PARAMETERS', ADD_OUT);
once('     </INITIALIZATION>', `${INIT.map(fpc).join('\n')}\n     </INITIALIZATION>`);
fs.writeFileSync(OUT, s);
console.log(`written ${path.relative(root, OUT)}: +${STRINGS.length} globals, Initialization +${INIT.length} lines`);
