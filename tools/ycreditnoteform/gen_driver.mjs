#!/usr/bin/env node
// Driver changes for YCREDITNOTEFORM -> YCREDITNOTEFORM_ADT in the four non-test callers (client 2026-12-02: "Consider ALL by
// putting the swap condition with TVARVC mode"). Window-5. Pattern: tools/yfi_banktransfer/gen_driver.mjs (F101).
//   node tools/ycreditnoteform/gen_driver.mjs  -> docs/driver_change/<PROGRAM>.abap + .diff for each program (rerun = same bytes)
// Every change: TVARVC selection option ZAB_ADOBE_SF_FALLBACK (type S) with LOW = YCREDITNOTEFORM keeps the Smart Form;
// otherwise the Adobe form runs. The legacy lines stay verbatim (the Smart Form call moves into the ELSE branch unchanged).
//   kind 'print' : the Smart Form was called without output options (print dialog)  -> Adobe print with the dialog
//   kind 'pdf'   : the Smart Form returned OTF that CONVERT_OTF turned into the e-mail PDF (lv_otf) -> the Adobe form returns the PDF
// YRLB_INVOICE e-mail path (OTF of several documents merged into one PDF) keeps the Smart Form - stated in the status entry.
// Checks (stop on failure): legacy verbatim after removing BOLT lines; parameters exist in YCREDITNOTEFORM_INT and every
// mandatory one is passed; our lines follow the ABAP standards.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SRC = path.join(root, 'vernasofttechie-ycreditnoteform');
const OUTDIR = path.join(root, 'docs/driver_change');
const sfpi = fs.readFileSync(path.join(root, 'src/ycreditnoteform_int.sfpi.xml'), 'utf8');
const B = '"BOLT';
const FORM_SF = 'YCREDITNOTEFORM'; const FORM_ADT = 'YCREDITNOTEFORM_ADT';

// interface parameters of the Adobe form
const ioPars = [...sfpi.matchAll(/<SFPIOPAR><NAME>([^<]+)<\/NAME><TYPING>[^<]*<\/TYPING><TYPENAME>[^<]*<\/TYPENAME>(?:<OPTIONAL>(X)<\/OPTIONAL>|<OPTIONAL\/>)/g)].map((m) => ({ name: m[1], optional: m[2] === 'X' }));
const tableSec = sfpi.slice(sfpi.indexOf('<TABLE_PARAMETERS>'), sfpi.indexOf('</TABLE_PARAMETERS>'));
const TABLES = [...tableSec.matchAll(/<SFPIOPAR><NAME>([^<]+)</g)].map((m) => m[1]);
const IMPORTS = ioPars.filter((p) => !TABLES.includes(p.name));

const PROGRAMS = [
  { prog: 'YRLB_INVOICE', file: 'driver_YRLB_INVOICE.txt', kind: 'print', from: 'gv_flag_initial' },
  // ZINVOICE removed 2026-12-02 (F102): it is not a working program - the body of the OData method INVOICESET_CREATE_ENTITY
  // pasted into a report (METHOD line commented out, uses ER_ENTITY / IO_DATA_PROVIDER), so it never compiles ("Field ER_ENTITY
  // is unknown", line 22, legacy code). The real code is the method of the OData class (ZCL_ZRLB_INVOICE_PROJE_DPC_EXT, named in
  // YRLB_INVOICE); its change needs that class's source from the client.
  { prog: 'ZJ_INVOICE1', file: 'driver_ZJ_INVOICE1.txt', kind: 'print' },
  // ZSDI_INV_EXPORT removed 2026-12-02 (F103): an include that no program includes - every 'include zsdi_inv_export' in the
  // callers is commented out (ZINVOICE, ZJ_INVOICE, ZRLB_INVOICE_NEW); SAP check: "No main program for include ZSDI_INV_EXPORT
  // found". It never runs, so it needs no change.
];

const pad = (s, n) => s + ' '.repeat(Math.max(1, n - s.length));
const mark = (l) => (l.trim() === '' || l.trimStart().startsWith('*') ? l : `${l} ${B}`);
// a '*' comment must start in column 1: comments we add are written without indentation
const cmt = (s) => `* ${s}`;

function lint(lines, prog) {
  const bad = [];
  lines.forEach((raw) => {
    if (raw.trimStart().startsWith('*')) { if (!raw.startsWith('*')) bad.push(`indented '*' comment: ${raw.trim()}`); return; }
    const l = raw.replace(/"[^'|`]*$/, '').replace(/'[^']*'/g, "''").replace(/\|[^|]*\|/g, '||');
    for (const [re, msg] of [[/\bINSERT\b/i, 'INSERT'], [/INTO\s+CORRESPONDING/i, 'INTO CORRESPONDING'], [/\bCONCATENATE\b/i, 'CONCATENATE'], [/\bMOVE\b/i, 'MOVE'], [/\bCALL\s+METHOD\b/i, 'CALL METHOD'], [/\bREAD\s+TABLE\b/i, 'READ TABLE']]) if (re.test(l)) bad.push(`${msg}: ${raw.trim()}`);
    for (const m of l.matchAll(/\bDATA\(\s*(\w+)\s*\)/gi)) if (!/^(lv|ls|lt|lo|lr)_/.test(m[1])) bad.push(`inline DATA ${m[1]}`);
    for (const m of l.matchAll(/^\s*DATA\s+(\w+)/gi)) if (!/^(lv|ls|lt|lo|lr)_/.test(m[1])) bad.push(`DATA ${m[1]}`);
    if (`${raw} ${B}`.length > 255) bad.push(`line > 255: ${raw.slice(0, 40)}`);
  });
  if (bad.length) throw new Error(`${prog}: ABAP standards: ${bad.join('; ')}`);
}

// the arguments of a Smart Form call: EXPORTING name = value lines (comments skipped), TABLES it_vbrp = <x>
function callArgs(lines) {
  const ex = []; let tbl = null; let sect = '';
  for (const l of lines) {
    const t = l.trim();
    if (/^(EXPORTING|IMPORTING|TABLES|EXCEPTIONS)\b/i.test(t)) { sect = t.split(/\s/)[0].toUpperCase(); continue; }
    if (t.startsWith('*') || !t) continue;
    const m = t.match(/^(\w+)\s*=\s*([\w-]+)/);
    if (!m) continue;
    if (sect === 'EXPORTING' && !['CONTROL_PARAMETERS', 'OUTPUT_OPTIONS'].includes(m[1].toUpperCase())) ex.push([m[1].toLowerCase(), m[2]]);
    if (sect === 'TABLES') tbl = [m[1].toLowerCase(), m[2]];
  }
  return { ex, tbl };
}

function adobeBlock(kind, ind, args, prog) {
  const i = ' '.repeat(ind); const j = ' '.repeat(ind + 2); const k = ' '.repeat(ind + 4); const k2 = ' '.repeat(ind + 6);
  const callLines = [
    `${j}CALL FUNCTION lv_bolt_fm_name`,
    `${k}EXPORTING`,
    `${k2}${pad('/1bcdwb/docparams', 20)}= ls_bolt_docparams`,
    ...args.ex.map(([p, v]) => `${k2}${pad(p, 20)}= ${v}`),
    ...(kind === 'pdf' ? [`${k}IMPORTING`, `${k2}${pad('/1bcdwb/formoutput', 20)}= ls_bolt_formoutput`] : []),
    `${k}TABLES`,
    `${k2}${pad(args.tbl[0], 20)}= ${args.tbl[1]}`,
    `${k}EXCEPTIONS`,
    `${k2}${pad('usage_error', 20)}= 1`,
    `${k2}${pad('system_error', 20)}= 2`,
    `${k2}${pad('internal_error', 20)}= 3`,
    `${k2}${pad('OTHERS', 20)}= 4.`,
  ];
  return [
    cmt(`BOLT (Window-5, 2026-12-02): ${FORM_ADT} instead of the Smart Form ${FORM_SF}.`),
    cmt(`TVARVC selection option ZAB_ADOBE_SF_FALLBACK (type S) with LOW = ${FORM_SF}`),
    cmt('keeps the Smart Form call (ELSE branch, unchanged): UT comparison and rollback.'),
    `${i}SELECT SINGLE low FROM tvarvc INTO @DATA(lv_bolt_sf_fallback)`,
    `${i}  WHERE name = 'ZAB_ADOBE_SF_FALLBACK'`,
    `${i}    AND type = 'S'`,
    `${i}    AND low  = '${FORM_SF}'.`,
    `${i}IF sy-subrc <> 0.`,
    `${j}DATA ls_bolt_outparams TYPE sfpoutputparams.`,
    `${j}DATA ls_bolt_docparams TYPE sfpdocparams.`,
    ...(kind === 'pdf' ? [`${j}DATA ls_bolt_formoutput TYPE fpformoutput.`] : []),
    `${j}DATA lv_bolt_fm_name   TYPE funcname.`,
    ...(kind === 'pdf' ? [
      cmt('as the Smart Form call (GETOTF, NO_DIALOG, no print / preview): the PDF only, for the e-mail below'),
      `${j}ls_bolt_outparams-nodialog = abap_true.`,
      `${j}ls_bolt_outparams-getpdf   = abap_true.`,
    ] : [cmt('as the Smart Form call without output options: the print dialog appears')]),
    `${j}CALL FUNCTION 'FP_JOB_OPEN'`,
    `${k}CHANGING`,
    `${k2}ie_outputparams = ls_bolt_outparams`,
    `${k}EXCEPTIONS`,
    `${k2}cancel          = 1`,
    `${k2}usage_error     = 2`,
    `${k2}system_error    = 3`,
    `${k2}internal_error  = 4`,
    `${k2}OTHERS          = 5.`,
    `${j}IF sy-subrc = 0.`,
    `${k}TRY.`,
    `${k2}CALL FUNCTION 'FP_FUNCTION_MODULE_NAME'`,
    `${k2}  EXPORTING`,
    `${k2}    i_name     = '${FORM_ADT}'`,
    `${k2}  IMPORTING`,
    `${k2}    e_funcname = lv_bolt_fm_name.`,
    `${k2}ls_bolt_docparams-langu = sy-langu.`,
    ...callLines.map((l) => `    ${l}`),
    `${k2}IF sy-subrc <> 0.`,
    `${k2}  MESSAGE |${FORM_ADT}: output error { sy-subrc }| TYPE 'S' DISPLAY LIKE 'E'.`,
    `${k2}ENDIF.`,
    `${k}  CATCH cx_fp_api_repository cx_fp_api_usage cx_fp_api_internal INTO DATA(lo_bolt_fp_error).`,
    `${k2}MESSAGE lo_bolt_fp_error->get_text( ) TYPE 'S' DISPLAY LIKE 'E'.`,
    `${k}ENDTRY.`,
    `${k}CALL FUNCTION 'FP_JOB_CLOSE'`,
    `${k}  EXCEPTIONS`,
    `${k}    OTHERS = 1.`,
    ...(kind === 'pdf' ? [
      cmt('the PDF takes the place of the CONVERT_OTF result: the e-mail code below is unchanged'),
      `${k}lv_otf = ls_bolt_formoutput-pdf.`,
      `${k}lv_bin_filesize = xstrlen( lv_otf ).`,
    ] : []),
    `${j}ENDIF.`,
    `${i}ELSE.`,
  ];
}

const results = [];
for (const P of PROGRAMS) {
  const legacy = fs.readFileSync(path.join(SRC, P.file), 'utf8').replace(/\r\n/g, '\n').split('\n');
  // F102: a "driver" that is a method body pasted into a report never compiles - refuse it (commented METHOD line near the
  // top, or method parameters of an OData / class method used without a declaration)
  const head = legacy.slice(0, 30).join('\n');
  if (/^\*+\s*METHOD\s+\w+/im.test(head) || /\b(er_entity|er_entityset|io_data_provider|it_key_tab|io_tech_request_context)\b/i.test(legacy.join('\n'))) {
    throw new Error(`${P.prog}: looks like a method body pasted into a report (F102) - not a print program, find the real class / method`);
  }
  const formAt = legacy.findIndex((l) => l.includes(`'${FORM_SF}'`));
  const ssfAt = legacy.slice(0, formAt).map((l, i) => [l, i]).filter(([l]) => /CALL FUNCTION 'SSF_FUNCTION_MODULE_NAME'/.test(l)).pop()?.[1];
  if (formAt < 0 || ssfAt == null || formAt - ssfAt > 3) throw new Error(`${P.prog}: SSF_FUNCTION_MODULE_NAME for ${FORM_SF} not found`);
  // the Smart Form call that follows
  const callAt = legacy.findIndex((l, i) => i > formAt && /CALL FUNCTION lv_fname\b/i.test(l));
  let start; let end;
  if (P.kind === 'print' && P.from === 'gv_flag_initial') {
    const gv = legacy.findIndex((l, i) => i > formAt && /^\s*IF gv_flag IS INITIAL\./i.test(l));
    if (gv < 0 || gv > callAt) throw new Error(`${P.prog}: IF gv_flag IS INITIAL not before the print call`);
    start = callAt; end = legacy.findIndex((l, i) => i > callAt && /^\s*it_vbrp\s*=\s*it_vbrp\.\s*$/i.test(l));
  } else if (P.kind === 'print') {
    start = ssfAt; end = legacy.findIndex((l, i) => i > callAt && /^\s*it_vbrp\s*=\s*it_vbrp\.\s*$/i.test(l));
  } else {
    start = ssfAt; end = legacy.findIndex((l, i) => i > callAt && /CALL FUNCTION 'SCMS_XSTRING_TO_BINARY'/.test(l)) - 1;
    if (!/CONVERT_OTF/.test(legacy.slice(callAt, end + 1).join('\n'))) throw new Error(`${P.prog}: CONVERT_OTF not between the call and SCMS_XSTRING_TO_BINARY`);
  }
  if (start < 0 || end < start) throw new Error(`${P.prog}: block boundaries not found`);
  const ind = legacy[start].match(/^\s*/)[0].length;
  const args = callArgs(legacy.slice(callAt, legacy.findIndex((l, i) => i > callAt && /\.\s*("|$)/.test(l.replace(/"[^']*$/, '')) && !/^\s*\*/.test(l)) + 1));
  if (!args.tbl) throw new Error(`${P.prog}: TABLES argument not found`);
  // parameters vs the interface
  const passed = args.ex.map(([p]) => p.toUpperCase());
  const unknown = passed.filter((p) => !IMPORTS.some((x) => x.name === p));
  const missing = IMPORTS.filter((x) => !x.optional && !passed.includes(x.name)).map((x) => x.name);
  if (unknown.length) throw new Error(`${P.prog}: not parameters of ${FORM_ADT}: ${unknown.join(', ')}`);
  if (missing.length) throw new Error(`${P.prog}: mandatory parameters not passed: ${missing.join(', ')}`);
  if (!TABLES.includes(args.tbl[0].toUpperCase())) throw new Error(`${P.prog}: table ${args.tbl[0]} not in the interface`);
  if (P.kind === 'pdf' && !legacy.some((l) => /\blv_otf\s+TYPE\s+xstring/i.test(l))) throw new Error(`${P.prog}: lv_otf TYPE xstring not declared`);

  const pre = adobeBlock(P.kind, ind, args, P.prog);
  const post = [`${' '.repeat(ind)}ENDIF.`, cmt('BOLT end of change')];
  lint([...pre, ...post], P.prog);
  const out = [...legacy.slice(0, start), ...pre.map(mark), ...legacy.slice(start, end + 1), ...post.map(mark), ...legacy.slice(end + 1)];
  // legacy verbatim: removing exactly the inserted lines gives the legacy source back
  const back = [...out.slice(0, start), ...out.slice(start + pre.length, start + pre.length + (end - start + 1)), ...out.slice(start + pre.length + (end - start + 1) + post.length)];
  if (back.join('\n') !== legacy.join('\n')) throw new Error(`${P.prog}: legacy not verbatim`);

  fs.mkdirSync(OUTDIR, { recursive: true });
  const abap = path.join(OUTDIR, `${P.prog}.abap`);
  fs.writeFileSync(abap, out.join('\n'), 'utf8');
  const tmp = path.join(OUTDIR, `.legacy_${P.prog}.tmp`);
  fs.writeFileSync(tmp, legacy.join('\n'), 'utf8');
  const d = spawnSync('git', ['diff', '--no-index', '--no-color', '-U3', '--', tmp, abap], { encoding: 'utf8' }).stdout
    .replace(/^diff --git .*\n/m, '').replace(/^index .*\n/m, '')
    .replace(/^--- .*$/m, `--- ${P.prog} (legacy, as in the system)`).replace(/^\+\+\+ .*$/m, `+++ ${P.prog} (with the Adobe form call)`);
  fs.unlinkSync(tmp);
  fs.writeFileSync(path.join(OUTDIR, `${P.prog}.diff`), d, 'utf8');
  results.push(`${P.prog}: ${P.kind}, lines ${start + 1}-${end + 1} wrapped, +${pre.length + post.length}, passes ${passed.join(' ')} + TABLES ${args.tbl[0]} = ${args.tbl[1]}`);
}
console.log(results.join('\n'));
