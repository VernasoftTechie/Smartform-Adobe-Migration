#!/usr/bin/env node
// Driver change for YFI_BANKTRANSFER (report YFI_BANKTRANSFER, T-code ZBANKADVICE), Window-7, 2026-12-02.
// User decision 2026-12-02: the client applies a change file (full source + diff) in SE38 / ADT; the Smart Form stays
// available behind TVARVC selection option ZAB_ADOBE_SF_FALLBACK (type S, LOW = YFI_BANKTRANSFER).
//   node tools/yfi_banktransfer/gen_driver.mjs      -> docs/driver_change/YFI_BANKTRANSFER.abap + .diff (rerun = same bytes)
// Checks (the generator stops on any failure):
//   1. removing the BOLT lines gives the legacy source back exactly (legacy code verbatim, only insertions);
//   2. every parameter passed to the Adobe form exists in YFI_BANKTRANSFER_INT, every mandatory one is passed;
//   3. the lines we wrote follow the ABAP standards (DIL names, no forbidden statements, <= 255 characters).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const LEGACY = path.join(root, 'vernasofttechie-yfi_banktransfer/driver_YFI_BANKTRANSFER.txt');
const OUTDIR = path.join(root, 'docs/driver_change');
const legacy = fs.readFileSync(LEGACY, 'utf8').replace(/\r\n/g, '\n').split('\n');
const sfpi = fs.readFileSync(path.join(root, 'src/yfi_banktransfer_int.sfpi.xml'), 'utf8');
const B = '"BOLT'; // every line we add ends with this marker comment, so the change is visible and removable

// ---- 1. the switch at the top of FORM display_form's ELSE branch (before the unchanged Smart Form call)
const formAt = legacy.findIndex((l) => /^FORM display_form\s*\.\s*$/i.test(l));
const elseAt = legacy.findIndex((l, i) => i > formAt && /^\s*ELSE\.\s*$/.test(l));
const ssfAt = legacy.findIndex((l, i) => i > elseAt && /CALL FUNCTION 'SSF_FUNCTION_MODULE_NAME'/.test(l));
if (formAt < 0 || elseAt < 0 || ssfAt < 0 || ssfAt - elseAt > 6) throw new Error('anchor FORM display_form / ELSE / SSF call not found as expected');
const SWITCH = [
  '* BOLT (Window-7, 2026-12-02): print with the Adobe form YFI_BANKTRANSFER_ADT.',
  '* TVARVC selection option ZAB_ADOBE_SF_FALLBACK (type S) with LOW = YFI_BANKTRANSFER',
  '* switches this program back to the Smart Form below (UT comparison, rollback).',
  '    SELECT SINGLE low FROM tvarvc INTO @DATA(lv_sf_fallback)',
  "      WHERE name = 'ZAB_ADOBE_SF_FALLBACK'",
  "        AND type = 'S'",
  "        AND low  = 'YFI_BANKTRANSFER'.",
  '    IF sy-subrc <> 0.',
  '      PERFORM display_adobe_form.',
  '      RETURN.',
  '    ENDIF.',
  '* BOLT end of change - the Smart Form call below is unchanged',
];

// ---- 2. the Adobe print routine, appended after the last FORM
const PARAMS = [ // Adobe form parameter = the variable the Smart Form call passes (same names, same order)
  ['is_bnka', 'ls_bnka_sf'], ['iv_bank_name', 'lv_bank_name'], ['iv_bank_accnt', 'lv_bank_accnt'], ['iv_amnt_words', 'ls_amnt_words'],
  ['iv_transaction_amnt', 'lv_dmbtr'], ['iv_curr', 'lv_waers'], ['lv_watermark', 'lv_watermark'], ['lv_name1', 'lv_name1'],
];
const pad = (s, n) => s + ' '.repeat(Math.max(1, n - s.length));
const ADOBE = [
  '',
  '*&---------------------------------------------------------------------*',
  '*&      Form  DISPLAY_ADOBE_FORM - BOLT (Window-7, 2026-12-02)',
  '*&---------------------------------------------------------------------*',
  '* Prints the bank transfer letter with the Adobe form YFI_BANKTRANSFER_ADT, with the',
  '* same data as the Smart Form call in DISPLAY_FORM. The print dialog appears as before',
  '* (no output options are passed). LS_OUTPUTDONE-OUTPUTDONE is set when a spool request',
  '* was created, so the reprint log YFI_BANKADVICE is written as after the Smart Form.',
  '*----------------------------------------------------------------------*',
  'FORM display_adobe_form.',
  '',
  '  DATA ls_outputparams TYPE sfpoutputparams.',
  '  DATA ls_docparams    TYPE sfpdocparams.',
  '  DATA ls_job_result   TYPE sfpjoboutput.',
  '  DATA lv_fm_name      TYPE funcname.',
  '',
  '  CLEAR ls_outputdone.',
  "  CALL FUNCTION 'FP_JOB_OPEN'",
  '    CHANGING',
  '      ie_outputparams = ls_outputparams',
  '    EXCEPTIONS',
  '      cancel          = 1',
  '      usage_error     = 2',
  '      system_error    = 3',
  '      internal_error  = 4',
  '      OTHERS          = 5.',
  '  IF sy-subrc <> 0.',
  '    RETURN.   " print dialog cancelled or no output device: nothing printed, nothing logged',
  '  ENDIF.',
  '',
  '  TRY.',
  "      CALL FUNCTION 'FP_FUNCTION_MODULE_NAME'",
  '        EXPORTING',
  "          i_name     = 'YFI_BANKTRANSFER_ADT'",
  '        IMPORTING',
  '          e_funcname = lv_fm_name.',
  '    CATCH cx_fp_api_repository cx_fp_api_usage cx_fp_api_internal INTO DATA(lo_fp_error).',
  "      MESSAGE lo_fp_error->get_text( ) TYPE 'S' DISPLAY LIKE 'E'.",
  "      CALL FUNCTION 'FP_JOB_CLOSE'",
  '        EXCEPTIONS',
  '          OTHERS = 1.',
  '      RETURN.',
  '  ENDTRY.',
  '',
  '  ls_docparams-langu = sy-langu.',
  '  CALL FUNCTION lv_fm_name',
  '    EXPORTING',
  `      ${pad('/1bcdwb/docparams', 20)}= ls_docparams`,
  ...PARAMS.map(([p, v]) => `      ${pad(p, 20)}= ${v}`),
  '    TABLES',
  `      ${pad('it_xfer_details', 20)}= lt_xfer_details`,
  '    EXCEPTIONS',
  `      ${pad('usage_error', 20)}= 1`,
  `      ${pad('system_error', 20)}= 2`,
  `      ${pad('internal_error', 20)}= 3`,
  `      ${pad('OTHERS', 20)}= 4.`,
  '  IF sy-subrc <> 0.',
  "    MESSAGE |Adobe form YFI_BANKTRANSFER_ADT: output error { sy-subrc }| TYPE 'S' DISPLAY LIKE 'E'.",
  '  ENDIF.',
  '',
  "  CALL FUNCTION 'FP_JOB_CLOSE'",
  '    IMPORTING',
  '      e_result       = ls_job_result',
  '    EXCEPTIONS',
  '      usage_error    = 1',
  '      system_error   = 2',
  '      internal_error = 3',
  '      OTHERS         = 4.',
  '  IF sy-subrc = 0 AND lines( ls_job_result-spoolids ) > 0.',
  '    ls_outputdone-outputdone = abap_true.',
  '  ENDIF.',
  '',
  'ENDFORM.                    " DISPLAY_ADOBE_FORM',
];

// ---- assemble (BOLT marker on every added line that is not a '*' comment line: an end-of-line comment is legal there)
const mark = (l) => (l.trim() === '' || l.startsWith('*') ? l : `${l} ${B}`);
let lastLine = legacy.length; while (lastLine > 0 && legacy[lastLine - 1].trim() === '') lastLine--;
const outLines = [...legacy.slice(0, elseAt + 1), ...SWITCH.map(mark), ...legacy.slice(elseAt + 1, lastLine), ...ADOBE.map(mark), ...legacy.slice(lastLine)];

// ---- check 1: legacy verbatim
const added = new Set([...SWITCH, ...ADOBE].map(mark));
const back = [];
let si = 0; let ai = 0; // remove exactly the inserted block positions
outLines.forEach((l, i) => {
  const inSwitch = i > elseAt && i <= elseAt + SWITCH.length;
  const inAdobe = i >= elseAt + 1 + SWITCH.length + (lastLine - elseAt - 1) && i < elseAt + 1 + SWITCH.length + (lastLine - elseAt - 1) + ADOBE.length;
  if (inSwitch) si++; else if (inAdobe) ai++; else back.push(l);
});
if (back.join('\n') !== legacy.join('\n') || si !== SWITCH.length || ai !== ADOBE.length || !added.size) throw new Error('legacy source not reproduced verbatim after removing the BOLT lines');

// ---- check 2: parameters vs the form interface
const imports = [...sfpi.matchAll(/<SFPIOPAR><NAME>([^<]+)<\/NAME><TYPING>[^<]*<\/TYPING><TYPENAME>[^<]*<\/TYPENAME><OPTIONAL>(X?)<\/OPTIONAL>|<SFPIOPAR><NAME>([^<]+)<\/NAME><TYPING>[^<]*<\/TYPING><TYPENAME>[^<]*<\/TYPENAME><OPTIONAL\/>/g)]
  .map((m) => ({ name: m[1] || m[3], optional: m[2] === 'X' }));
const tablesAt = sfpi.indexOf('<TABLE_PARAMETERS>');
const tableNames = [...sfpi.slice(tablesAt, sfpi.indexOf('</TABLE_PARAMETERS>')).matchAll(/<SFPIOPAR><NAME>([^<]+)</g)].map((m) => m[1]);
const importNames = imports.map((p) => p.name).filter((n) => !tableNames.includes(n));
const passed = PARAMS.map(([p]) => p.toUpperCase());
const unknown = passed.filter((p) => !importNames.includes(p));
const missing = imports.filter((p) => !p.optional && !tableNames.includes(p.name) && !passed.includes(p.name)).map((p) => p.name);
if (unknown.length) throw new Error(`parameters not in YFI_BANKTRANSFER_INT: ${unknown.join(', ')}`);
if (missing.length) throw new Error(`mandatory parameters of YFI_BANKTRANSFER_INT not passed: ${missing.join(', ')}`);
if (tableNames.join() !== 'IT_XFER_DETAILS') throw new Error(`table parameters changed: ${tableNames.join(', ')}`);
// the Smart Form call passes LV_KTEXT, which the form interface does not have (the Smart Form export has no LV_KTEXT either)
const sfCall = legacy.slice(ssfAt, legacy.findIndex((l, i) => i > ssfAt && /^ENDFORM/.test(l))).join('\n');
const sfPassed = [...sfCall.matchAll(/^\s*(\w+)\s+=\s+\w+/gm)].map((m) => m[1].toUpperCase()).filter((n) => !['FORMNAME', 'FM_NAME', 'NO_FORM', 'NO_FUNCTION_MODULE', 'OTHERS', 'JOB_OUTPUT_INFO', 'IT_XFER_DETAILS'].includes(n));
const dropped = sfPassed.filter((n) => !passed.includes(n));

// ---- check 3: ABAP standards of our lines
const bad = [];
[...SWITCH, ...ADOBE].forEach((raw) => {
  if (raw.startsWith('*')) return;
  const l = raw.replace(/"[^'|]*$/, '').replace(/'[^']*'/g, "''").replace(/\|[^|]*\|/g, '||');
  for (const [re, msg] of [[/\bINSERT\b/i, 'INSERT'], [/INTO\s+CORRESPONDING/i, 'INTO CORRESPONDING'], [/\bCONCATENATE\b/i, 'CONCATENATE'], [/\bMOVE\b/i, 'MOVE'], [/\bCALL\s+METHOD\b/i, 'CALL METHOD'], [/\bREAD\s+TABLE\b/i, 'READ TABLE']]) if (re.test(l)) bad.push(`${msg}: ${raw.trim()}`);
  for (const m of l.matchAll(/\bDATA\(\s*(\w+)\s*\)/gi)) if (!/^(lv|ls|lt|lo|lr)_/.test(m[1])) bad.push(`inline DATA ${m[1]}`);
  for (const m of l.matchAll(/^\s*DATA\s+(\w+)/gi)) if (!/^(lv|ls|lt|lo|lr)_/.test(m[1])) bad.push(`DATA ${m[1]}`);
  if (`${raw} ${B}`.length > 255) bad.push(`line > 255: ${raw.slice(0, 40)}`);
});
if (bad.length) throw new Error(`ABAP standards: ${bad.join('; ')}`);

// ---- write
fs.mkdirSync(OUTDIR, { recursive: true });
const abapFile = path.join(OUTDIR, 'YFI_BANKTRANSFER.abap');
fs.writeFileSync(abapFile, outLines.join('\n'), 'utf8');
const legacyLf = path.join(OUTDIR, '.legacy_YFI_BANKTRANSFER.tmp');
fs.writeFileSync(legacyLf, legacy.join('\n'), 'utf8');
const d = spawnSync('git', ['diff', '--no-index', '--no-color', '-U3', '--', legacyLf, abapFile], { encoding: 'utf8' }).stdout
  .replace(/^diff --git .*\n/m, '').replace(/^index .*\n/m, '')
  .replace(/^--- .*$/m, '--- YFI_BANKTRANSFER (legacy, as in the system)').replace(/^\+\+\+ .*$/m, '+++ YFI_BANKTRANSFER (with the Adobe form call)');
fs.unlinkSync(legacyLf);
fs.writeFileSync(path.join(OUTDIR, 'YFI_BANKTRANSFER.diff'), d, 'utf8');
console.log(`driver change written: ${outLines.length} lines (+${SWITCH.length + ADOBE.length}); legacy verbatim; parameters OK (not passed to the Adobe form: ${dropped.join(', ') || 'none'})`);
