// Generates the driver change for ZMMET_PO_SF (strategy S13) from the legacy source stored by the legacy grab:
//   docs/driver_change/ZMMET_PO_DRIVER_RP_FRMS.abap  full changed include (CRLF, as the legacy source)
//   docs/driver_change/ZMMET_PO_DRIVER_RP_FRMS.diff  unified diff against the legacy source
// Run from the repository root:  node tools/zmmet_po_sf/gen_driver.mjs
// Legacy lines stay verbatim; every added code line ends with "BOLT. Rerunning reproduces both files.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const SRC = 'vernasofttechie-zmmet_po_sf/driver_ZMMET_PO_DRIVER_RP_FRMS.txt';
const OUT = 'docs/driver_change';
const NAME = 'ZMMET_PO_DRIVER_RP_FRMS';
const SF = 'ZMMET_PO_SF';
const ADT = 'ZMMET_PO_SF_ADT';
const TAG = 'BOLT (Window-4, 2026-12-04)';

const raw = fs.readFileSync(SRC, 'utf8');
const legacy = raw.replace(/\r\n/g, '\n').split('\n');
if (legacy[legacy.length - 1] === '') legacy.pop();

// ---- the Smart Form call: actual parameters of CALL FUNCTION lv_fname (read, never typed by hand) ----
const callAt = legacy.findIndex((l) => /^\s*CALL FUNCTION lv_fname\s*$/i.test(l));
const sfName = legacy.findIndex((l) => new RegExp(`formname\\s*=\\s*'${SF}'`, 'i').test(l));
if (callAt < 0 || sfName < 0 || sfName > callAt) throw new Error('Smart Form call not found');
const exports = [], tables = [];
let mode = '';
for (let i = callAt + 1; i < legacy.length; i++) {
  const l = legacy[i];
  if (/^\s*EXPORTING\s*$/i.test(l)) { mode = 'E'; continue; }
  if (/^\s*TABLES\s*$/i.test(l)) { mode = 'T'; continue; }
  if (/^\s*EXCEPTIONS\s*$/i.test(l)) break;
  if (/^\s*\*/.test(l)) continue;                       // comment lines (SOC/EOC markers)
  const m = /^\s*(\w+)\s*=\s*(\w+)\s*$/.exec(l);
  if (!m) throw new Error(`unexpected line in the call: ${l}`);
  // SSF envelope parameters are not part of the Adobe interface (S13 section 3)
  if (/^(output_options|control_parameters|user_settings|archive_index|archive_parameters|mail_appl_obj|mail_recipient|mail_sender)$/i.test(m[1])) continue;
  (mode === 'T' ? tables : exports).push([m[1].toLowerCase(), m[2].toLowerCase()]);
}
// 54 = the 60 interface imports minus the 6 optional ones the legacy call never passed (checked against the .sfpi.xml)
if (exports.length !== 54 || tables.length !== 3) throw new Error(`expected 54 exports + 3 tables, got ${exports.length} + ${tables.length}`);

// ---- 1. the switch at the start of PRINT_FORM, after its DATA statement ----
const dataEnd = legacy.findIndex((l, i) => i > legacy.findIndex((x) => /^FORM print_form\b/i.test(x)) && /ls_output_options1\s+TYPE ssfcompop\./i.test(l));
if (dataEnd < 0) throw new Error('end of the PRINT_FORM DATA statement not found');
const sw = [
  `* ${TAG}: print with the Adobe form ${ADT}.`,
  `* TVARVC selection option ZAB_ADOBE_SF_FALLBACK (type S) with LOW = ${SF}`,
  `* switches this program back to the Smart Form below (UT comparison, rollback).`,
  `  SELECT SINGLE low FROM tvarvc INTO @DATA(lv_sf_fallback) "BOLT`,
  `    WHERE name = 'ZAB_ADOBE_SF_FALLBACK' "BOLT`,
  `      AND type = 'S' "BOLT`,
  `      AND low  = '${SF}'. "BOLT`,
  `  IF sy-subrc <> 0. "BOLT`,
  `    DATA(lv_adobe_subrc) = 4. "BOLT`,
  `    PERFORM display_adobe_form CHANGING lv_adobe_subrc. "BOLT`,
  `*   ENTRY_NEU reads SY-SUBRC after PRINT_FORM: 0 = form output, as after the Smart Form call.`,
  `    sy-subrc = lv_adobe_subrc. "BOLT`,
  `    RETURN. "BOLT`,
  `  ENDIF. "BOLT`,
  `* BOLT end of change - the Smart Form call below is unchanged`,
];

// ---- 2. the new routine at the end of the include ----
const w = Math.max(...[...exports, ...tables].map(([f]) => f.length), '/1bcdwb/docparams'.length);
const par = ([f, a]) => `      ${f.padEnd(w)} = ${a} "BOLT`;
const routine = [
  '',
  '*&---------------------------------------------------------------------*',
  `*&      Form  DISPLAY_ADOBE_FORM - ${TAG}`,
  '*&---------------------------------------------------------------------*',
  `* Prints the purchase order with the Adobe form ${ADT}, with the same data`,
  '* as the Smart Form call in PRINT_FORM. The print dialog appears as before (no',
  '* output options are passed). CV_SUBRC = 0 when the form was output, as the Smart',
  '* Form call returned SY-SUBRC = 0, so ENTRY_NEU clears RETURN_CODE as before;',
  '* cancelled dialog or an output error: CV_SUBRC <> 0, nothing is reported as done.',
  '*----------------------------------------------------------------------*',
  'FORM display_adobe_form CHANGING cv_subrc TYPE sy-subrc. "BOLT',
  '',
  '  DATA ls_outputparams TYPE sfpoutputparams. "BOLT',
  '  DATA ls_docparams    TYPE sfpdocparams. "BOLT',
  '  DATA lv_fm_name      TYPE funcname. "BOLT',
  '  DATA lv_form_subrc   TYPE sy-subrc. "BOLT',
  '',
  '  cv_subrc = 4. "BOLT',
  "  CALL FUNCTION 'FP_JOB_OPEN' \"BOLT",
  '    CHANGING "BOLT',
  '      ie_outputparams = ls_outputparams "BOLT',
  '    EXCEPTIONS "BOLT',
  '      cancel          = 1 "BOLT',
  '      usage_error     = 2 "BOLT',
  '      system_error    = 3 "BOLT',
  '      internal_error  = 4 "BOLT',
  '      OTHERS          = 5. "BOLT',
  '  IF sy-subrc <> 0. "BOLT',
  '    RETURN.   " print dialog cancelled or no output device: nothing printed "BOLT',
  '  ENDIF. "BOLT',
  '',
  '  TRY. "BOLT',
  "      CALL FUNCTION 'FP_FUNCTION_MODULE_NAME' \"BOLT",
  '        EXPORTING "BOLT',
  `          i_name     = '${ADT}' "BOLT`,
  '        IMPORTING "BOLT',
  '          e_funcname = lv_fm_name. "BOLT',
  '    CATCH cx_fp_api_repository cx_fp_api_usage cx_fp_api_internal INTO DATA(lo_fp_error). "BOLT',
  "      MESSAGE lo_fp_error->get_text( ) TYPE 'S' DISPLAY LIKE 'E'. \"BOLT",
  "      CALL FUNCTION 'FP_JOB_CLOSE' \"BOLT",
  '        EXCEPTIONS "BOLT',
  '          OTHERS = 1. "BOLT',
  '      RETURN. "BOLT',
  '  ENDTRY. "BOLT',
  '',
  '  ls_docparams-langu = sy-langu. "BOLT',
  '  CALL FUNCTION lv_fm_name "BOLT',
  '    EXPORTING "BOLT',
  par(['/1bcdwb/docparams', 'ls_docparams']),
  ...exports.map(par),
  '    TABLES "BOLT',
  ...tables.map(par),
  '    EXCEPTIONS "BOLT',
  `      ${'usage_error'.padEnd(w)} = 1 "BOLT`,
  `      ${'system_error'.padEnd(w)} = 2 "BOLT`,
  `      ${'internal_error'.padEnd(w)} = 3 "BOLT`,
  `      ${'OTHERS'.padEnd(w)} = 4. "BOLT`,
  '  lv_form_subrc = sy-subrc. "BOLT',
  '  IF lv_form_subrc <> 0. "BOLT',
  `    MESSAGE |Adobe form ${ADT}: output error { lv_form_subrc }| TYPE 'S' DISPLAY LIKE 'E'. "BOLT`,
  '  ENDIF. "BOLT',
  '',
  "  CALL FUNCTION 'FP_JOB_CLOSE' \"BOLT",
  '    EXCEPTIONS "BOLT',
  '      usage_error    = 1 "BOLT',
  '      system_error   = 2 "BOLT',
  '      internal_error = 3 "BOLT',
  '      OTHERS         = 4. "BOLT',
  '  IF sy-subrc = 0 AND lv_form_subrc = 0. "BOLT',
  '    cv_subrc = 0. "BOLT',
  '  ENDIF. "BOLT',
  '',
  'ENDFORM.                    " DISPLAY_ADOBE_FORM "BOLT',
];

const changed = [...legacy.slice(0, dataEnd + 1), ...sw, ...legacy.slice(dataEnd + 1), ...routine];

// ---- checks: legacy lines verbatim and in order; every added code line marked ----
let j = 0;
for (const l of changed) if (j < legacy.length && l === legacy[j]) j++;
if (j !== legacy.length) throw new Error('a legacy line was changed or lost');
const added = changed.length - legacy.length;
const unmarked = [...sw, ...routine].filter((l) => l.trim() && !l.trim().startsWith('*') && !l.endsWith('"BOLT'));
if (unmarked.length) throw new Error(`added code lines without "BOLT: ${unmarked.join(' | ')}`);
if (changed.some((l) => l.length > 255)) throw new Error('line longer than 255 characters');

fs.mkdirSync(OUT, { recursive: true });
const abap = path.join(OUT, `${NAME}.abap`);
fs.writeFileSync(abap, changed.join('\r\n') + '\r\n');

// unified diff on LF copies (the line endings are not part of the change)
const tmp = fs.mkdtempSync(path.join(process.env.TEMP || '/tmp', 'gen_driver_'));
fs.writeFileSync(path.join(tmp, 'a'), legacy.join('\n') + '\n');
fs.writeFileSync(path.join(tmp, 'b'), changed.join('\n') + '\n');
let diff = '';
try {
  execFileSync('diff', ['-u', '-p', '--label', `${NAME} (legacy, as in the system)`, '--label', `${NAME} (with the Adobe form call)`,
    path.join(tmp, 'a'), path.join(tmp, 'b')], { encoding: 'utf8' });
} catch (e) {
  if (e.status !== 1) throw e;
  diff = e.stdout;
}
fs.rmSync(tmp, { recursive: true, force: true });
fs.writeFileSync(path.join(OUT, `${NAME}.diff`), diff);
console.log(`${abap}: ${legacy.length} legacy + ${added} added lines; ${exports.length} parameters + ${tables.length} tables passed; diff written`);
