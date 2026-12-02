# YCREDITNOTEFORM - conversion map (S12 section 4)

Window-5. Drafted 2026-11-23 before the intake; completed 2026-12-02 for version 1, step 2 (Context and layout).

The client answered "proceed with defaults" on 2026-11-23, so version 1 is exactly the legacy design (rulebook 2a). The interface was activated in SAP, and the empty `YCREDITNOTEFORM_ADT` was pushed in `da7851d`. That form was lost in SAP after a pull on 2026-12-02; the client recreated it (`f0a6e5c`, copied to this branch as `fb467eb`), and the Context and layout are rebuilt into it.

Sources:
- `vernasofttechie-ycreditnoteform/ycreditnoteform.xml` (raw export);
- `YCREDITNOTEFORM_extract.md` / `.json`;
- the legacy grab `YCREDITNOTEFORM.md`;
- the driver candidates (read only);
- `style_ycreditstyle.xml`.

**No wizard form or printout was supplied.** Every position and font below is from the export and stays **unproven** until the client previews it.

Generators:
- `tools/ycreditnoteform/gen_interface.mjs` (interface);
- `tools/ycreditnoteform/gen_form.mjs` (Context and layout).

Verifier: `tools/ycreditnoteform/verify.mjs`. The re-check passes run through `tools/ycreditnoteform/recheck.mjs`.

## 1. Classification

**Class A (simple).** The form has:
- one page layout (`%PAGE1`, next page = itself);
- one item table;
- a static letterhead and footer;
- two variants by billing type: ZG2 credit note and ZL2 debit note.

It is English only: the F texts are identical copies of E. There are 7 code nodes and 7 single-operand conditions, no include texts (`TTYPE` absent) and no AND / OR operators.

Built with **2 scripts**: a hide of the title box, and the table hide for `V_FLAG`. The variants are prepared data.

## 2. Conversion map

Every legacy node has a row. "layout:" names the object in `src/ycreditnoteform_adt.sfpf.xdp` (the verifier checks that it exists). Status: **built** means it is in the files, still unproven in SAP.

| Legacy element (raw code) | Role | Pattern | Adobe object | Status | Evidence / proof test |
|---|---|---|---|---|---|
| `%PAGE1` (PA), DINA4, next page = itself | single page layout, repeats | P01/P03: one `pageArea` A4, occur 1..n; the secondary windows are page-area objects (every page, as the legacy) | layout: `Page1` | built | preview a note with many items (page 2 repeats the letterhead) |
| `MAIN` (WI) 0.70 / 9.33 cm, 17.10 x 12.63 cm | main window | content area = the window extents (S10 section 5) | layout: `MAIN` | built | - |
| `%GRAPHIC1` (WI + GR) `GRAPHICS / DANGOTE LOGO / BMAP` BCOL, 0.17 / 0 cm, 3.79 x 2.91 cm | logo | S11 section 5: read at run time (`cl_ssf_xsf_utilities=>get_bds_graphic_as_bmp`, the same SE78 graphic) into `GV_LOGO`; Context data node `GV_LOGO` + graphic node `GRAPHIC` (IMAGE/BMP) as the client forms ZSD_IVORY_FORM / ZSDAF_V3_SEA001 (F99), image field at the window extents bound `$.GRAPHIC`, aspect fit | layout: `LOGO` | built | **logo shown, size as the legacy** (the window is smaller than the graphic at 100 dpi - see open point 2) |
| `HEADERWINDOW` (WI) 5.87 / 0.76 cm, 14.27 x 2.13 cm = 5 lines at 6 LPI | letterhead | `%CODE6` verbatim in the Initialization; one object per printed line | layout: `LV_TITLE/LV_PLANT_DES/TIN_LINE` | built | - |
| `%CODE6` (CO) | company title, plant, currency heading | Initialization, verbatim (interface step 1) | - | built (activated) | - |
| `%TEXT1` (TI) P2 `&LV_TITLE&` / blank / P2 `&LV_PLANT_DES&` / blank / P5 `TIN &LV_TINNO&` | letterhead texts | lines 0, 2, 4; TIN line = prepared `GV_TIN_LINE` | layout: `LV_TITLE/LV_PLANT_DES/TIN_LINE` | built | P2 = THDRAFT 20 pt bold: **no Adobe equivalent, Arial 20 pt bold used** (open point 1) |
| `DATEWINDOW` (WI) 14.27 / 3.02 cm + `%CODE1` (CO) | document no. and date | `%CODE1` verbatim (`V_DATE` = SY-DATUM DD/MM/YYYY, print date); prepared `GV_DOC_NO_LINE` / `GV_DATE_LINE` | layout: `DOC_NO_LINE/DATE_LINE` | built | - |
| `%TEXT2` (ZG2) / `%TEXT21` (ZL2) `*` | `CN NO:` / `DN NO:` + `DATE :` | `*` = the style's standard paragraph P1 (Courier 12 pt bold); the condition is in the prepared text | layout: `DOC_NO_LINE/DATE_LINE` | built | - |
| `CREDETNOTE` (WI) 6.23 / 3.77 cm, 5.27 x 1.03 cm | title box | text-node borders 20 TW = 1 pt on all four sides around the 2 text lines (8.47 mm) | layout: `TITLE/TITLE_BOX` | built | **box height and the 19 pt title inside it** (open point 3) |
| `%TEXT15` (ZG2) / `%TEXT11` (ZL2) | blank + ` <C2>CREDIT NOTE` / `DEBIT NOTE` | prepared `GV_DOC_TITLE`; C2 = THDRAFT 19 pt underlined (bold from P2): Arial 19 pt bold underlined; the leading blank as a 1.96 mm inset; ready hide of the box when empty | layout: `DOC_TITLE` | built | - |
| `ADDRESSWINDOW` (WI) 0.70 / 5.30 cm + `%TEXT3` P1 | recipient | `TO:` + one bound field per line (`C_NAME1`, `C_STRAS`, `C_ORT01`, `LANDX50`, `C_PSTLZ`); an empty field leaves its line empty, as the legacy | layout: `TO_LABEL/C_NAME1/C_STRAS/C_ORT01/LANDX50/C_PSTLZ` | built | - |
| `TEXTWINDOW` (WI) 0.73 / 8.40 cm + `%TEXT19` (ZL2, P1) / `%TEXT20` (ZG2, `*` = P1) | advice sentence | prepared `GV_ADVICE_TEXT` (same format for both) | layout: `ADVICE_TEXT` | built | - |
| `%TABLE1` (SE) over `IT_VBRP`, only if `V_FLAG = 'Y'` | item table | block `TABLE1` hidden by one `ready` script when `GV_SHOW_TABLE` is not X; columns 11.7 / 98.3 / 61.0 mm | layout: `TABLE1` | built | preview with `V_FLAG = Y` (all callers) |
| `%ROW1` (header event, `%LTYPE1`, 4 edges 0.75 pt): `%CELL1` `%TEXT5` S/NO, `%CELL2` `%TEXT6` DETAILS, `%CELL4` `%TEXT7` `&LV_CURR_DES&` | column headings | P06: XFA table, heading row 2 lines (8.47 mm), P4 = Times 12 pt bold centred | layout: `HEADER/H_SLNO/H_DETAILS/LV_CURR_DES` | built | heading printed once, at the start of the table (open point 4) |
| `%ROW2` (main area, `%LTYPE2`, left / right / bottom): `%CELL5` + `%CODE2` + `%TEXT14`, `%CELL6` + `%TEXT18`, `%CELL7` + `%CODE3` + `%TEXT12` | item line | per-row program lines verbatim in the Initialization loop (step 1); `GT_ITEMS` row bound `$.DATA[*]`; description wraps in its cell | layout: `GT_ITEMS/DATA/ITEM/SLNO/DETAILS/AMOUNT` | built | amount = document net + tax on every row (legacy, kept) |
| `%CODE2`, `%CODE3`, `%CODE5`, `%CODE4` (CO) | serial no., amount, running total, amount in words | Initialization, verbatim (step 1, activated) | - | built (activated) | - |
| `%ROW3` (main area, `%LTYPE3`): `%CELL9` empty, `%CELL10` `%TEXT9` ` TOTAL`, `%CELL11` + `%CODE5` + `%TEXT13` | TOTAL line after every item | second one-row table in the same record | layout: `TOTAL/T_EMPTY/T_LABEL/TOTAL` | built | running total after each item (legacy, kept) |
| `%ROW4` (footer event, `%LTYPE4`, one cell 17.10 cm): `%CELL13` + `%CODE4` + `%TEXT10` | amount in words | prepared `GV_WORDS_LINE`, wraps in its cell | layout: `WORDS/WORDS_LINE` | built | - |
| `FOOTERWINDOW` (WI) 0.73 / 27.20 cm + `%TEXT4` | signature lines | static texts with the legacy spacing (Courier is fixed-pitch) | layout: `SIGN_LINES/SIGN_LABELS` | built | - |
| Global `INITIALIZATION` | VBRK read, TIN from `ZAB_DCP_PARAMETERS` | verbatim (step 1, activated) | - | built (activated) | - |
| Style `YCREDITSTYLE` | fonts | COURIER -> Courier New, TIMES -> Times New Roman, THDRAFT -> Arial; 6 LPI; P5 indent 1 CH = 2.54 mm | all text objects | built | fonts unproven (no wizard form) |

## 3. Layout model (no wizard form / printout: unproven, the client's preview decides)

- **Line pitch** is 25.4 / 6 LPI = 4.233 mm. The header window is exactly 5 lines high (21.3 mm), which supports this.
- **Baseline.** Every legacy line *i* of a window has its baseline at `window top + i × 4.233 + 3.535 mm`. The 3.535 mm is the 12 pt standard line with a 0.5 mm top inset, the construct SAP's migration wizard produced for window texts on ZMMET_PO_SF. A larger font moves up, so that the baseline stays the same.
- **Table rows.** One-line cells are 4.233 mm high with a 0.5 mm top inset. Wrapping cells (description, amount in words) have a minimum height of 4.233 mm and a fitted line height of 3.733 mm (S10 section 4), so wrapped lines are 3.733 mm apart instead of 4.233 mm.
- **Borders.** Window frames are not drawn (rulebook 5.1). The only lines are:
  - the title text-node box;
  - the line-type cell borders (top, right, bottom, left; 15 TW = 0.75 pt).

## 4. Driver evidence (read only, never modified)

Callers with an active `SSF_FUNCTION_MODULE_NAME` for `YCREDITNOTEFORM`: `YRLB_INVOICE`, `ZINVOICE`, `ZJ_INVOICE1`, `ZSDI_INV_EXPORT`, `ZTEST_1`, `ZTEST_INVOICE`. The last two look like test programs.

Commented out: `ZJ_INVOICE`, `ZRLB_INVOICE_NEW`.

**`ZSDSN_RLB_INVOICE` now calls `ZSDSN_CRNOTE_SF`**, with `'YCREDITNOTEFORM'` left as a comment. All active callers set `V_FLAG = 'Y'` for ZL2 / ZG2 and pass the same parameters.

## 5. Legacy behaviour reproduced and flagged (not "fixed" silently)

1. The item amount is the whole document's net plus tax. A TOTAL line follows every item with a running sum, so one-item notes print correctly.
2. The date is the date of printing, not the billing date.
3. The amount in words is in the logon language, with the currency words from `YCURRDENOM`.
4. The company title is upper case from the company code address. The plant name is suppressed for credit notes of plants in set `ZSD_COUNTRY_VALID`.

## 6. Open points (for the preview; each has its version 1 default)

1. **Fonts.** THDRAFT (title, plant, document title) has no Adobe equivalent, so Arial bold is used. Courier New and Times New Roman stand in for COURIER and TIMES.
2. **Logo size.** SE78 says 186 x 117 px at 100 dpi (47.2 x 29.7 mm), but the window is 37.9 x 29.1 mm. The logo is scaled to fit the window.
3. **Title box.** The box is the 2-line text area, 52.7 x 8.47 mm, with a 1 pt line. The 19 pt title sits in its lower half, with the underline close to the bottom line.
4. **Column heading on page 2.** The heading prints once. A credit note fills about 13 items per page (two lines each), so a second page is not expected.
5. **Serial number.** `GT_ITEMS-SLNO` is the serial number with two leading blanks (interface step 1). A two-digit number fills the 11.7 mm cell.
