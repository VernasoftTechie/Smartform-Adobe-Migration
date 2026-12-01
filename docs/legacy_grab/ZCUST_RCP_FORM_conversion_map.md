# ZCUST_RCP_FORM - conversion map (S12 section 4), version 1 = exactly the legacy design (rulebook 2a)

Window-9, 2026-12-01. Sources:
- the raw export `vernasofttechie-zcust_rcp_form/zcust_rcp_form.xml`;
- `ZCUST_RCP_FORM_extract.md`;
- the legacy grab `ZCUST_RCP_FORM.md`;
- the driver `ZCUST_PAYMENT_RCPT`, read only;
- the style `style_yfi_cheque_req_form_style.xml`.

No wizard form or printout has been supplied yet. Geometry will therefore come from the export (window positions and sizes, paragraph formats, 6 LPI) and stays **unproven** until the client previews it.

## 1. Classification

**Class A (simple).** The form is:
- one A4 page (`%PAGE1`, DINA4);
- four secondary windows plus an empty main window, with no tables, loops, conditions or alternatives;
- one global initialization (customer name and address, amount in words, two dates spelled out);
- one logo;
- English only, with no include texts (no `TTYPE = I`) and no `/*` comment lines.

Layout scripts planned: none. Every value is prepared in the Initialization (P16 / P19 style), and the layout binds and positions.

## 2. Conversion map

| Legacy element | Role | Signal | Pattern | Status | Note / proof test |
|---|---|---|---|---|---|
| `%PAGE1` DINA4 | single page | - | one `pageArea`, content area from the windows (P03, P04) | proposal | - |
| `%GRAPHIC1` DANGOTELOGO (BMAP, BCOL, 200 dpi) at 1.42 / 0.76 cm, 3.72 × 2.03 cm | logo | none | P14: embedded image, the same SE78 graphic the other Dangote forms embed | proposal | logo size and position on the preview |
| `DOCTITLE` 8.00 / 0.96 cm, 5.10 × 3.42 cm: `%TEXT1` "PAYMENT RECEIPT" (P2), `%TEXT2` four address lines (P6) | title and head-office address | none | P01: static texts, centred | proposal | the address is hard-coded in the legacy and kept |
| `VOUCHER` 13.18 / 4.70 cm, 6.72 × 0.78 cm: `%TEXT4` "Voucher Receipt No: &docno&" | receipt number | none | static label + `GV_DOCNO` (WRITE: ALPHA output) | proposal | `DOCNO` = BSID-BELNR (the same as `RCPT_NO`) |
| `DATE` 1.42 / 4.68 cm, 16.80 × 17.62 cm: `%TEXT3`, 43 lines, format PH, `<BO>` customer block | the receipt body | none | one positioned block, one line per legacy paragraph (6 LPI = 4.233 mm), blank lines kept as pitch | proposal | first baseline and line pitch unproven (no printout) |
| - "Date: &date_string&" | issue date spelled out | `LANG` month names | `GV_DATE` (legacy code: month name, day + comma, year) | built (interface) | - |
| - "Issued By: &lv_user&" | issuer | - | `GV_USER` | built | - |
| - "To:" + `<BO>` &kunnr& / &kname& / &kaddr& | customer, bold 12 pt | - | `GV_KUNNR` (WRITE: ALPHA), `GV_KNAME`, `GV_KADDR` | built | indent: TDLINE starts with 4 spaces under "To:" |
| - "Kindly be informed ... sum of: &waers& &lv_amount&" | amount | no REFFIELDS for `LV_AMOUNT` | `GV_WAERS`, `GV_AMOUNT` (plain WRITE, F88) | built | amount format = the user's number format, 2 decimals |
| - "Amount Received in words: &spell-word& &zhigher& AND &spell-decword&" + continuation " &zlower&" | amount in words | paragraph format blank = continuous text | `GV_WORDS` = one string, as the joined paragraph | built | wrapping of a long text: unproven |
| - "Received on: &received_str&", "Account Number : &accnt&", "Bank Name : &bankd&" | payment details | - | `GV_RECEIVED`, `GV_ACCNT`, `GV_BANKD` | built | - |
| - "Payment Reference: Prepayment for Export" | static | the `REF` parameter (BKPF-XBLNR) exists but is **not printed** | static text, as the legacy | proposal | question to the client (default: static) |
| - "Posted By: &poster&", "Signed", line, &lv_user&, "For: Export Team.", "Note: Amount is exclusive ..." | signature and note | - | static texts + `GV_POSTER`, `GV_USER` | proposal | - |
| `MAIN` 1.44 / 23.64 cm, 18.20 × 4.06 cm | main window, **empty** | - | not drawn (no content) | not built | nothing prints there |
| Global initialization (46 active lines) | name, address, words, `ZCURRSUB`, month names | - | Initialization, **verbatim** (incl. `WITH HEADER LINE`, `CONCATENATE`), then the BOLT block | built | the legacy code is kept as is; the BOLT block uses 7.4 syntax and DIL names |
| Style `YFI_CHEQUE_REQ_FORM_STYLE` | fonts | PH: HELV_I7 11 pt, left, indent 3 mm; P2: 14 pt centred; P6: 12 pt centred; BO: 12 pt bold; 6 LPI | Helvetica-type font (Arial) at these sizes | proposal | font face unproven (HELV_I7 is a printer font) |

## 3. Driver evidence (read only)

`ZCUST_PAYMENT_RCPT`, a source-scan candidate in the legacy grab (NACE shows no row). It calls the form once per selected customer document (BSID / BSAD) with:
- `LV_DATUM = SY-DATUM`, `RCPT_NO = DOCNO = BSID-BELNR`;
- `LV_USER` = the first and last name of the user who prints (SY-UNAME), `POSTER` = the same for the document's entering user (BKPF-USNAM);
- `ACCNT` = T012K-BANKN, `BANKD` = T012T-TEXT1, `REF` = BKPF-XBLNR, `RECEIVED` = BSEG-VALUT;
- `LANG` = the selection-screen language.

**Language:** for `LANG = 'F'` the driver calls a **different Smart Form, `ZCUST_RCP_FORM_FR`**; for any other language it calls this form with `LANG = 'E'`. This ticket migrates the English form only. The French form is a separate migration if it is wanted.

## 4. Interface decisions (`src/zcust_rcp_form_int.sfpi.xml`, generator `tools/zcust_rcp_form/gen_interface.mjs`)

- **Parameters:** the 13 own import parameters, exactly as the legacy form, including the `LIKE` typings (`LANG LIKE SY-LANGU`, global `SPELL LIKE SPELL`). LIKE activates in this SAP: `ZMMCG_PO_SF_INT` and `ZCGSD_INVOICE_INT` have it. The SSF standard parameters are not carried.
- **Globals:** the 7 legacy globals, plus 13 `GV_*` strings, one per printed value.
- **TYPES:** exactly one, empty `TYPES` element (F89). This form needs no own types, the same as `ZCGSD_INVOICE_INT`, which activated.
- **Initialization:**
  - the legacy code verbatim (`check_init.mjs` pass 1);
  - then the BOLT block, which prepares every printed field (`check_init.mjs` pass 2: all 16 `&field&` tokens of the raw export);
  - `WRITE ... TO` for the conversion exit of `DOCNO` / `KUNNR` and the number format of `LV_AMOUNT`;
  - no currency reference, because the form declares no REFFIELDS (F88).
- **Coding parameters:** inputs are the legacy six plus `DOCNO`, `LV_USER`, `ACCNT`, `BANKD`, `POSTER`; outputs are the legacy seven plus the 13 `GV_*`.

## 5. Checks run (2026-12-01)

| Pass | Result |
|---|---|
| `sfp_check interface` (with `--grab`, `--allow-extra GV_*`) | 0 fail. 2 deliberate warnings: the added GV_ globals, and the Initialization being longer than the legacy because of the BOLT block |
| `tools/zcust_rcp_form/check_init.mjs` | no failures. Mutation-tested: one changed legacy line and one dropped field both FAIL |
| Strict XML parse; element structure vs the activated `ZMMCG_PO_SF_INT` | parses; identical structure (differences: no TYPES lines and no TABLES parameters, by content) |
| Reproducibility (rerun of the generator) | byte for byte |
| Context, layout, wizard conformance, printout simulation | not run: the Context and layout are the next step; wizard form and printout not supplied |

**Not yet proven:** activation in the client's SAP, and every position and font until the preview.

## 6. Open points for the client (each with its version 1 default)

1. **Wizard form / legacy printout.** Optional. Default: geometry from the export, marked unproven.
2. **"Payment Reference: Prepayment for Export"** is fixed text. The reference field (BKPF-XBLNR) is passed to the form but not printed. Default: keep the fixed text.
3. **"Issued By" and the name under "Signed"** both print the user who prints the receipt, "Posted By" prints the document's entering user, and "For: Export Team." is fixed. Default: as today.
4. **French receipts** come from the separate Smart Form `ZCUST_RCP_FORM_FR`. Default: only the English form in this ticket.
5. **The amount** prints in the user's number format, without a currency reference. The words line joins "<words> <ZHIGHER> AND <decimals in words> <ZLOWER>" from `ZCURRSUB`. Default: as today.
