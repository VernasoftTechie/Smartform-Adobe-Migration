# YFI_BANKTRANSFER - conversion map (S12 section 4)

Window-7. Drafted 2026-11-25; completed 2026-12-02 for version 1, step 2 (Context and layout).

Version 1 is exactly the legacy design (rulebook 2a). The interface was activated in SAP, and the empty `YFI_BANKTRANSFER_ADT` was pushed in `ed11b83`.

Sources:
- `vernasofttechie-yfi_banktransfer/yfi_banktransfer.xml` (raw export);
- `YFI_BANKTRANSFER_extract.md` / `.json`;
- the legacy grab;
- the driver `YFI_BANKTRANSFER` (read only);
- `style_yfi_banktransfer1.xml` (form style);
- `style_yfi_banktransfer.xml` (style of the table lines and the watermark).

**No wizard form or printout was supplied.** Every position and font is from the export and stays **unproven** until the client previews it.

Generators:
- `tools/yfi_banktransfer/gen_interface.mjs` (interface);
- `tools/yfi_banktransfer/gen_form.mjs` (Context and layout).

Verifier: `tools/yfi_banktransfer/verify.mjs`; the passes run through `tools/yfi_banktransfer/recheck.mjs`.

## 1. Classification

**Class A.** A one-page letter (`%PAGE1`):
- the bank address with the date;
- the salutation and the letter body;
- one transfer table with a heading;
- the closing lines with two signatories;
- a "Re-Printed" watermark on reprints.

It has one code node (the date text) and two data conditions: the watermark flag, and the beneficiary by document type (`BLART = BT`). Two branches are switched off (`1 = 2`). It is English only, with no include texts, no graphics and no AND / OR. Built with **no scripts**: every variant is prepared data.

## 2. Conversion map

| Legacy element (raw code) | Role | Pattern | Adobe object | Status | Evidence / proof test |
|---|---|---|---|---|---|
| `%PAGE1` (PA), DINA4, form style YFI_BANKTRANSFER1 | single page letter | P01/P03: one `pageArea` A4, occur 1..n; the secondary windows are page-area objects | layout: `Page1` | built | - |
| `MAIN` (WI) 0.77 / 12.58 cm, 19.95 x 16.45 cm | main window | content area = the window extents | layout: `MAIN` | built | - |
| `WATERMARK` (WI) 0.90 / 12.05 cm, 19.60 x 3.70 cm + `%TEXT17` P8, only if `LV_WATERMARK = 'X'` | "Re-Printed" on reprints | prepared `GV_WATERMARK_TXT` (empty if not a reprint: nothing prints, no script); P8 = Courier 70 pt bold, grey 212, centred; at the window with a 0.5 mm top inset (the wizard construct - see section 3) | layout: `WATERMARK` | built | **preview a reprint** |
| `BANK_ADDRESS` (WI) 0.63 / 3.62 cm + `%CODE1` (CO) | date text | `%CODE1` verbatim in the Initialization (month name, day, year; print date) -> prepared `GV_DATE_TXT` (`&lv_date2(C)&` condensed) | layout: `DATE_TXT` | built (interface activated) | - |
| `BANK_ADDRESS` (TI) P5 + C2: blank / date / blank / The Managing Director / `IS_BNKA` BANKA, BRNCH, STRAS, ORT01, PROVZ | paying bank address | one object per line; the bank fields as flat Context nodes `IS_BNKA_*` (FIELD `IS_BNKA-*`) | layout: `DATE_TXT/MD_LINE/IS_BNKA_BANKA/IS_BNKA_BRNCH/IS_BNKA_STRAS/IS_BNKA_ORT01/IS_BNKA_PROVZ` | built | C2 = Helvetica 11 -> Arial 11; P5 indent 3 mm |
| `LETTER_SALUTATION` (WI) 0.73 / 8.15 cm + `%TEXT21` | "Attention: Branch Manager" / blank / "Dear Sir" | line 0 has three formats (C4 underlined bold, a blank in P5, C3 bold): one rich-text draw (spans, `xfa-spacerun`, as the client's ZAF_INVOICE_CA); line 2 `*` = standard paragraph P1 + C2 | layout: `ATTENTION/DEAR_SIR` | built | - |
| `LETTER_SALUATION` (TI), only if `1 = 2` | alternative salutation | switched off in the legacy | not built | - | the verifier checks it is absent |
| `LETER_BODY` (WI) 0.70 / 9.92 cm, 19.15 x 2.32 cm + `LETTER_BODY` (TI) | "Fund Transfer" / blank / the authority sentence | line 0 C2+C3 (Arial 11 bold); lines 2-4 = one P1 paragraph (two continuation lines joined by a blank) -> prepared `GV_BODY_TXT`, wraps at the window width with the 6 LPI pitch, clipped at the window bottom | layout: `FUND_TRANSFER/BODY_TXT` | built | long bank names / amounts in words: wrapping unproven |
| `%TABLE1` (SE) over `IT_XFER_DETAILS`, LEFTMARGIN 0.03 cm, width 18.97 cm, counter CNT -> `LV_SERIAL` | transfer table | P06 XFA table `XFER` from prepared `GT_XFER_ROWS` (row number = the counter); columns of `%LTYPE1` | layout: `TABLE1/XFER` | built | several beneficiaries: serial numbers 1, 2, 3 ... |
| `%ROW1` (header event, `%LTYPE1`, 4 edges 0.75 pt), style YFI_BANKTRANSFER P3 (Times 11 bold, centred): `%CELL3` `%TEXT1` S.NO, `%CELL1` `%TEXT15` REF, `%CELL8` `%TEXT2`, `%CELL15` `%TEXT3`, `%CELL4` `%TEXT4`, `%CELL5` `%TEXT5`, `%CELL6` `%TEXT6`, `%CELL7` `%TEXT7` Amount / [&iv_curr&] | headings | heading row (TH) 2 lines high, repeated on a new page (`OTABHEADER = A`, as the ZMMET wizard form built it); the amount heading = caption "Amount" over the prepared `GV_CURR_TXT` | layout: `HeaderRow/H_SLNO/H_REF/H_BENEF/H_BANK/H_BRANCH/H_SORT/H_ACCOUNT/H_AMOUNT` | built | heading on page 2 of a long transfer |
| `%ROW2` (main area, `%LTYPE1`), P4 (Times 12, centred): `%CELL10` `%TEXT14`, `%CELL2` `%TEXT16`, `%CELL9` `%TEXT8` (BLART = BT) / `%TEXT20` (BLART <> BT), `%CELL16` `%TEXT9`, `%CELL11` `%TEXT10`, `%CELL12` `%TEXT11`, `%CELL13` `%TEXT12`, `%CELL14` `%TEXT13` | one row per transfer | row bound `$.DATA[*]`; the beneficiary condition is prepared (`DANGOTE CEMENT PLC` for BT); cells grow when a name wraps; the amount (no `(C)` in the legacy) right-aligned | layout: `DATA/SLNO/REF/BENEFICIARY/BANKA/BRNCH/BANKL/BANKN/WRBTR` | built | **amount alignment** (open point 3) |
| `%ROW3` (footer event, `%LTYPE2`, no borders): `%CELL17` `%TEXT18`, `%CELL18` `%TEXT19` | closing: VERY URGENT, Yours faithfully, company name, two AUTHORISED SIGNATORY | one block after the table, 11 lines, kept on one page (a table line is never split); `&lv_name1(C)&` -> prepared `GV_NAME1_TXT` | layout: `CLOSING/URGENT/YOURS/NAME1_TXT/SIGNATORY_1/SIGNATORY_2` | built | - |
| `SIGNATUREWINDOW` (WI), only if `1 = 2` | signature window | switched off in the legacy | not built | - | the verifier checks it is absent |
| Styles YFI_BANKTRANSFER1 / YFI_BANKTRANSFER | fonts | effective style per node (P3 / P4 differ between the two styles); TIMES -> Times New Roman, HELVE -> Arial, COURIER -> Courier New; 6 LPI; indents in mm | all text objects | built | fonts unproven |

## 3. Layout model (no wizard form / printout: unproven, the client's preview decides)

- **Line pitch.** 25.4 / 6 LPI = 4.233 mm.
- **Baseline.** Every line *i* of a window has its baseline at `window top + i × 4.233 + 3.283 mm`. That is 0.5 mm plus 0.717 em of the standard paragraph P1 (Times 11 pt) (build-issues F92).
- **Table cells.** The same baseline (top inset 0.25 mm for 12 pt, 0.5 mm for 11 pt). Cells grow with a line height of 4.233 mm minus the inset.
- **Watermark (exception).** It is one 70 pt line in a window sized for it (3.70 cm), so it is placed as SAP's migration wizard places window texts: at the window, with a 0.5 mm top inset. On the 6 LPI grid it would sit above its own window, over the letter body.
- **Borders.** No window frames. The only lines are the `%LTYPE1` cell borders (0.75 pt, top, right, bottom, left).

## 4. Legacy behaviour reproduced and flagged

1. The date is the date of printing, with the month name from `ZABF_ISP_GET_MONTH_NAME` in the logon language.
2. When `BLART = BT`, the beneficiary is the fixed text DANGOTE CEMENT PLC instead of the vendor name.
3. "Re-Printed" prints only when the driver passes `LV_WATERMARK = X`.

## 5. Open points (for the preview; each has its version 1 default)

1. **Fonts.** Times New Roman, Arial and Courier New stand in for the SAP printer fonts TIMES, HELVE and COURIER.
2. **Watermark position.** It is at the top of its window (12.05 cm), over the table heading. Please confirm on a reprint.
3. **Amount alignment.** SAPscript prints the amount without `(C)` in its full output length, so it is right-aligned in its cell.
4. **Heading on page 2.** The heading repeats on every page of a long transfer.
5. **Large amounts.** An amount of 10 million or more (13+ characters, about 26.5 mm in Times 12 pt) is wider than the 24.9 mm amount column, in the legacy as well. The preview shows how Adobe wraps it; compare with the old letter.
