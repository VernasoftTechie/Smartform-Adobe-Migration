# Migration Status — YCREDITNOTEFORM

STATUS: completed
UPDATED: 2026-12-02T14:57:50.000Z
WAITING_ON: 
NOTE: Closed: form, interface and the print programs YRLB_INVOICE + ZJ_INVOICE1 are active. Next activations: YFI_CHEQUEVOUCHER, YMMSLGRNNOTE, ZCUST_RCP_FORM (see their tickets). Raise a concern any time.
STOP: none
CLAIMED_BY: Window-5

---
## 2026-11-23T16:04:53.205Z — Queued
Migration submitted with 13 reference file(s).

Sent by Bolt with Fiori from SAP system DCD client 400 by user C.SSP (serial no. 1).
Early complexity signal: HIGH - 8 window(s), 3 table/loop section(s), 7 condition(s), 2 language(s), 6 embedded code node(s), 28 interface parameter(s). (structural read of the layout only - not the full risk score).

## 2026-11-23T16:10:31.204Z — Picked up
Window-5 picked this migration up.

## 2026-11-23T16:14:12.786Z — Picked up - evidence and decisions needed before building
Window-5 has started on YCREDITNOTEFORM. Thank you for the complete upload (legacy grab, form XML, style YCREDITSTYLE, ten driver programs).

**What I found in the form** (details: `docs/legacy_grab/YCREDITNOTEFORM_conversion_map.md` on this branch)
- A simple form (class A): one A4 page that repeats when the items run over, logo, company title / plant / TIN, address, a CREDIT NOTE (billing type ZG2) or DEBIT NOTE (ZL2) title, CN / DN number and date, one item table with a TOTAL line and the amount in words, signature lines at the bottom.
- The French texts are identical to the English ones, so the form prints English only.
- I will build it with prepared data instead of scripts: the title, the advice sentence and the CN / DN label are decided in the Initialization by the billing type, and every piece of legacy code (title, plant, TIN, totals, amount in words) is carried over unchanged.

**Please send (attach the files on this migration page in Bolt, or push them to this branch)**
1. **The wizard form of this Smart Form**: in SFP use *Create Adobe Form by Migration* on YCREDITNOTEFORM (any name, local package is fine) and send its form XML and layout (XDP). It shows how your SAP renders the same form and settles positions and fonts.
2. **Two printouts (PDF) made with the current Smart Form**: one credit note (ZG2) and one debit note (ZL2), with their document numbers. If you have one with several items, please add it.

**Please decide**
1. **Is this form still used, and by which program?** The main invoice program ZSDSN_RLB_INVOICE now prints credit notes with **ZSDSN_CRNOTE_SF** (YCREDITNOTEFORM is commented out there), and no output type in NACE points to YCREDITNOTEFORM. It is still called by YRLB_INVOICE, ZINVOICE, ZJ_INVOICE1 and ZSDI_INV_EXPORT (and the test programs ZTEST_1 / ZTEST_INVOICE). If it is no longer printed, should I migrate ZSDSN_CRNOTE_SF instead?
2. **Amount per item**: every item line prints the whole document amount (net + tax), and the TOTAL line adds it up again for each item. With one item the note is correct; with two items the total doubles. Keep exactly as today, or show each item's own amount?
3. **TOTAL line after every item**: today a TOTAL line follows every item line (running total). Keep, or one TOTAL line after the last item?
4. **Date**: the date printed is the day of printing, not the billing date. Keep?
5. **Box around the title**: the CREDIT NOTE / DEBIT NOTE text has a frame in the form definition. Is it printed inside a box on paper? (The printouts will answer this too.)

**What happens next**: with the evidence and answers I build the interface first and ask you to pull it (one step at a time). Nothing is changed in your system before that, and the driver programs are never touched.

## 2026-11-23T16:19:30.551Z — Complete list of questions (please answer in one reply)
This list replaces the requests of my previous entry and adds the remaining points, so you can answer everything at once. Nothing is built before your answers.

**How to reply:** open this migration in Bolt, type the answers in the box (just the numbers, e.g. "Q1 yes, Q2 keep ..."), attach the files and choose **I've done this - confirm**.

**Files to attach**
- **E1** The wizard form of this Smart Form: SFP > *Create Adobe Form by Migration* on YCREDITNOTEFORM (any name, local package), then its form XML and layout (XDP).
- **E2** One printed **credit note (ZG2)** and one printed **debit note (ZL2)** as PDF, made with the current Smart Form, with their document numbers. One with several items if you have it.
- **E3** If a note ever runs onto a second page: that printout as well.

**Questions**
- **Q1 Still in use?** ZSDSN_RLB_INVOICE now prints credit notes with **ZSDSN_CRNOTE_SF**, and no NACE output type points to YCREDITNOTEFORM. Which program and output type print YCREDITNOTEFORM today (YRLB_INVOICE, ZINVOICE, ZJ_INVOICE1, ZSDI_INV_EXPORT)? If it is no longer printed, should ZSDSN_CRNOTE_SF be migrated instead?
- **Q2 Amount per item:** every item line prints the whole document amount (net + tax) and TOTAL adds it again per item, so two items double the total. Keep as today, or print each item's own amount?
- **Q3 TOTAL line:** a TOTAL line follows every item (running total). Keep, or one TOTAL after the last item?
- **Q4 Date:** the date printed is the day of printing, not the billing date. Keep?
- **Q5 Title box:** is CREDIT NOTE / DEBIT NOTE printed inside a box?
- **Q6 Number format:** amounts as 1,234,567.89 (as today, I assume) - correct?
- **Q7 Language:** English only (the French texts in the form are identical to the English ones) - correct? The amount in words follows the user's logon language today; keep?
- **Q8 Plant name:** for credit notes of plants whose country is in set ZSD_COUNTRY_VALID the plant name is left out (legacy rule). Still wanted?
- **Q9 Logo:** the form uses graphic DANGOTE LOGO (SE78). Still the right logo?
- **Q10 Object names and package:** the new objects will be **YCREDITNOTEFORM_INT** (interface) and **YCREDITNOTEFORM_ADT** (form). Which package and transport should they go into?
- **Q11 Test documents:** one credit note and one debit note number we may use to preview the new form (can be the ones of E2).

The driver programs are only read, never changed. Which program will later call the new Adobe form is a separate decision for you; it is not part of this migration.

## 2026-11-23T16:48:19.118Z — No answers yet? Reply "proceed with defaults"
You do not need to know every answer. If you reply **proceed with defaults** (on this migration page in Bolt: type it in the box and choose **I've done this - confirm**), I build **version 1 exactly as your current Smart Form prints today**, using these defaults:

| | Default (= the legacy form today) |
|---|---|
| E1 / E2 / E3 files | not needed for version 1 - positions and fonts come from the form definition and its style YCREDITSTYLE; you compare the preview with a printed note afterwards |
| Q1 Still in use | migrate YCREDITNOTEFORM as loaded |
| Q2 Amount per item | as today: the document amount (net + tax) on every item line |
| Q3 TOTAL line | as today: after every item |
| Q4 Date | as today: date of printing |
| Q5 Title box | as the form defines it: CREDIT NOTE / DEBIT NOTE inside a box |
| Q6 Number format | as today: the user's number format |
| Q7 Language | English; amount in words in the logon language |
| Q8 Plant name | rule kept |
| Q9 Logo | DANGOTE LOGO |
| Q10 Names and package | YCREDITNOTEFORM_INT / YCREDITNOTEFORM_ADT, package ZAB_ADOBE (tell me if you use another) |
| Q11 Test documents | any credit note and debit note you choose |

After version 1 you get a short list of **post-implementation checks** (preview against a printed note, the points above). Anything you want different then comes as version 2. You can still answer any question individually - your answer replaces its default.

## 2026-11-23T16:49:24.741Z — Manual activity confirmed
Client confirmed the manual step is done: proceed with defaults

## 2026-11-23T16:55:43.172Z — Version 1, step 1 of 2: the interface is ready - action needed from you (SAP)
Thank you - proceeding with the defaults: version 1 prints exactly what YCREDITNOTEFORM prints today.

**What I built** (`src/ycreditnoteform_int.sfpi.xml`, generated by `tools/ycreditnoteform/gen_interface.mjs`)
- The same 11 import parameters and table IT_VBRP as the Smart Form (the standard SSF parameters are created by SAP itself), the 14 global fields.
- The Initialization runs the form's own code, unchanged: the VBRK read and the TIN, the title / plant / currency heading (%CODE6), the date (%CODE1), then for every item the serial number, amount and running total (%CODE2, %CODE3, %CODE5) and after the last item the amount in words (%CODE4). The code of the item lines now runs in one loop before printing, because an Adobe form cannot run code inside a table - the result is the same lines the Smart Form printed.
- The texts that depend on the billing type are prepared there as well (CREDIT NOTE / DEBIT NOTE, the advice sentence, CN NO / DN NO, the date line), so the layout needs no scripts. Every addition is marked `BOLT:` in the code.
- Checked: same parameters, globals and legacy code as the Smart Form (all program lines verbatim and in their order), valid XML, the generator reproduces the file exactly. Not checked yet: the activation in your system - only your SAP can show that.

**Please do (one step, in this order)**
1. **SFP**: create the interface **YCREDITNOTEFORM_INT** and the form **YCREDITNOTEFORM_ADT** (interface YCREDITNOTEFORM_INT), package **ZAB_ADOBE**, your transport. Leave both empty (one static text in the form is enough) and save.
2. **abapGit**: pull this branch (vernasofttechie-ycreditnoteform) - the interface receives its parameters, global fields and Initialization. **Activate YCREDITNOTEFORM_INT.** If SAP reports an error, send the exact message and line number (Report a problem) - I fix it right away.
3. **abapGit**: Stage, Commit and **Push** both objects (YCREDITNOTEFORM_INT and YCREDITNOTEFORM_ADT) back to this branch. This gives me your system's own form file, into which I build the Context and the layout (step 2).
4. Choose **I've done this - confirm** here.

**Next (step 2)**: Context and layout exactly as the legacy form (logo, header, address, CREDIT / DEBIT NOTE box, number and date, item table with TOTAL lines, amount in words, signature lines), then you preview a credit note and a debit note - with a short list of post-implementation checks.

## 2026-11-23T16:58:17.942Z — Simpler: only two steps for you (replaces the list above)
The interface is ready for you; the Context and the layout are built by us. You only need to:

1. **Pull the interface** - abapGit: pull this branch (vernasofttechie-ycreditnoteform), package **ZAB_ADOBE**. It creates **YCREDITNOTEFORM_INT** with its parameters, global fields and code. **Activate YCREDITNOTEFORM_INT.** If SAP reports an error, send the exact message and line (Report a problem).
2. **Create the form** - SFP: create the form **YCREDITNOTEFORM_ADT** on the interface YCREDITNOTEFORM_INT, package ZAB_ADOBE, leave it empty, **activate**. Then abapGit: **Stage, Commit and Push** it to this branch.

Then choose **I've done this - confirm**. We build the Context and the complete layout into your form and send it back for one pull and a preview.

(Only if the pull in step 1 does not create the interface: create YCREDITNOTEFORM_INT empty in SFP and pull again.)

## 2026-11-25T18:42:20.648Z — Interface corrected before your pull - your two steps are unchanged
One detail corrected in the interface before your pull: its own table types are now declared one per TYPES statement - the form exactly as SAP's form interface reads them (another form showed 'type unknown' on activation otherwise). Nothing else changed.
If you have already pulled, simply pull again and activate. Your two steps in the previous entry stay the same.

## 2026-11-25T18:47:01.715Z — Interface corrected before your pull - your two steps are unchanged
The interface was corrected once more before your pull: the file now contains exactly one types section (it had a second, empty one - SAP would have reported a type as unknown on activation; this happened on another form). Nothing else changed.
If you have already pulled, simply pull again and activate. Your two steps in the previous entry stay the same.

## 2026-12-02T07:45:51.773Z — Manual activity confirmed
Client confirmed the manual step is done: Done with the manual steps, Kindly proceed.

## 2026-12-02T08:06:17.000Z — Version 1 complete: Context and layout built - one step for you (pull, activate, preview)
Thank you for activating the interface and pushing the empty form. The Context and the layout are now built into your form file, exactly as YCREDITNOTEFORM prints today (version 1, with the defaults you accepted).

**What the form contains** (`src/ycreditnoteform_adt.sfpf.xml` + `.xdp`, generated by `tools/ycreditnoteform/gen_form.mjs` from the Smart Form export, its style YCREDITSTYLE and your pushed form)
- **On every page, at the Smart Form's window positions**:
  - the Dangote logo;
  - the company title, plant and TIN line;
  - CN NO / DN NO and the date;
  - the CREDIT NOTE / DEBIT NOTE title in its box;
  - the TO: address;
  - the "Be advised..." sentence;
  - the Prepared By / Checked By / Approved By lines.
- **In the main area**:
  - the table with the S/NO, DETAILS and TOTAL(currency) headings;
  - for each item, the item line followed by its TOTAL line;
  - the AMOUNT IN WORDS line after the last item.

  The table prints only when V_FLAG = Y, as before.
- **Logo**: read at print time from SE78 (GRAPHICS / DANGOTE LOGO / BMAP, colour), the same graphic the Smart Form prints. This is how your own form ZSD_IVORY_FORM does it.
- **One small interface addition** for the logo: the global field GV_LOGO and the call that fills it, at the end of the Initialization. Nothing else in the interface changed.
- **Fonts and lines as in YCREDITSTYLE**: Courier New 12 pt bold for the body, Times New Roman 12 pt bold for the headings, a 1 pt box around the title, and 0.75 pt table lines on the same edges as the Smart Form's line types.
- **Two small scripts only**: hide the table when V_FLAG is not Y, and hide the title box when there is no title.

**Checked before sending** (11 re-check passes, `tools/ycreditnoteform/recheck.mjs`):
- the XML is valid;
- outside the layout, your form file is unchanged;
- every printed field and every fixed text of the Smart Form is on the form;
- the conditions match the Smart Form for credit note, debit note and other types, with and without V_FLAG;
- the table lines match the line types;
- the code we added follows the ABAP standards;
- a rerun reproduces the files exactly.

Two checks could not run, because there is no wizard form and no printout of this form: the comparison with them. **The activation and the look can only be proven by your preview.**

**Please do (one step)**
1. **abapGit**: pull this branch (vernasofttechie-ycreditnoteform), package ZAB_ADOBE. **Activate YCREDITNOTEFORM_INT first, then YCREDITNOTEFORM_ADT.** If SAP reports an error, send the exact message (Report a problem).
2. **Preview** (print preview from your usual credit note print program): one **ZG2 credit note** and one **ZL2 debit note**, ideally one with 2 or more items.
3. **Confirm here if it looks like the Smart Form**, or tell us what differs (a screenshot helps).

**Please look closely at these points.** They come from the Smart Form definition, not from a printout, so only your preview can confirm them:
1. **Logo.** Is it shown, and at the right size? It is scaled into the Smart Form's logo window (3.79 x 2.91 cm).
2. **Fonts.** The title, plant name and CREDIT NOTE / DEBIT NOTE used the printer font THDRAFT, which has no Adobe equivalent, so Arial bold is used (20 pt, title 19 pt underlined).
3. **The CREDIT NOTE box.** The title should sit inside the box, with its underline close to the bottom line.
4. **Line positions.** Each text line is placed at the Smart Form's 6 lines-per-inch grid. If a line is higher or lower than on the old printout, tell us which one.
5. **Several items.** Every row shows the document total, and a TOTAL line follows each item with a running sum, exactly as the Smart Form does today. The column headings print once, at the top of the table.

If anything differs, a printout (PDF) of the same document from the old Smart Form lets us match it exactly in the next version.

## 2026-12-02T08:59:58.193Z — Manual activity confirmed
Client confirmed the manual step is done: I have faced an issue like after pulled the changes in GUI, The Form has not been found, please make it as usable and do the process.

## 2026-12-02T09:05:49.000Z — Form rebuilt into your recreated form - please pull from THIS branch and untick deletions
Thank you for the report and for recreating the form.

**What happened.** Your new empty YCREDITNOTEFORM_ADT was pushed to the **bank transfer branch** (vernasofttechie-yfi_banktransfer), not to this one. We copied it here unchanged and rebuilt the complete Context and layout into it. It is the same version 1 as before, and all checks pass again.

**Why the form most likely disappeared.** All the migration branches use the same SAP package, **ZAB_ADOBE**. When abapGit pulls a branch, it treats every object of the package that is not on that branch as "deleted" and offers to delete it in SAP. Pulling the bank transfer branch (which has no credit note form) therefore offered to delete YCREDITNOTEFORM_ADT, and the deletion went through. If the form disappeared in a different way (for example abapGit showed an error during the credit note pull), please send the exact abapGit message.

**Please do (one step, in this order)**
1. **abapGit**: open the repository of package ZAB_ADOBE and check the branch shown at the top. If it is not **vernasofttechie-ycreditnoteform**, switch to it first (Branch > Switch).
2. **Pull.** If abapGit lists objects to **delete** (for example YFI_BANKTRANSFER_*, YFI_CHEQUEVOUCHER_*, YMMSLGRNNOTE_*, ZCUST_RCP_FORM_*), **untick them all** - nothing should be deleted. Only YCREDITNOTEFORM_INT and YCREDITNOTEFORM_ADT should be updated.
3. **Activate YCREDITNOTEFORM_INT first, then YCREDITNOTEFORM_ADT.** If SAP or abapGit reports an error, send the exact message (Report a problem).
4. **Preview** one ZG2 credit note and one ZL2 debit note, then confirm here, or tell us what differs (a screenshot helps).

Please do not push from this repository while it is on another ticket's branch. Each ticket's objects belong only on its own branch.

The points to look at in the preview are unchanged (previous entry): logo, fonts, the title box, line positions, several items.

## 2026-12-02T09:17:58.519Z — Manual activity confirmed
Client confirmed the manual step is done: The GV_logo has not been presented, please check the related field and give me the updated one.

## 2026-12-02T09:37:33.000Z — Logo fixed - please pull, activate and preview again
Thank you. Your push shows that the form **imported and activated** in your system. Your report is that the logo (GV_LOGO) does not show.

**Cause.** The logo is read at print time from SE78 (DANGOTE LOGO, colour) into GV_LOGO. In the form, a graphic node passes GV_LOGO to the logo image. Your own forms that print a logo this way (ZSD_IVORY_FORM, ZSDAF_V3_SEA001) also list the logo field itself (LOGO / G_LOGO) as a field in the Context, right before the graphic node. We had left that field out, so the graphic node had nothing to pass on.

**Fix** (the form only, the interface is unchanged):
- **GV_LOGO** is now in the Context, right before the graphic node.
- The logo image is bound as in ZSDAF_V3_SEA001.

Everything else is unchanged, and all checks pass again.

**Please do (one step)**
1. **abapGit**: make sure the ZAB_ADOBE repository is on branch **vernasofttechie-ycreditnoteform** (switch first if not), then **Pull**. **Untick every deletion** abapGit proposes.
2. **Activate YCREDITNOTEFORM_ADT.**
3. **Preview** one ZG2 credit note and one ZL2 debit note.
4. Confirm here, or tell us what differs (a screenshot helps), in particular:
   - **The logo.** Does it print now? If it prints but in the wrong place or size, tell us where it should be (the Smart Form puts it top left, 3.79 x 2.91 cm).
   - **If there is still no logo,** please check in SE78 that GRAPHICS / DANGOTE LOGO / BMAP exists as a **colour** graphic in this client. If you can debug, also check that GV_LOGO is filled after the Initialization.
   - **The rest of the form:** title box, address, table, amount in words, signature lines. Does it match the Smart Form?

## 2026-12-02T09:48:29.854Z — Manual activity confirmed
Client confirmed the manual step is done: In that YCREDITNOTEFORM_ADT form has been getting an error GV_logo and graphics node also not found, please try to fix it in the form and give as expected way business.
here I attached the error in image format,

Attached: Screenshot 2026-12-02 151131.png (pushed to `vernasofttechie-ycreditnoteform/concerns/1796204905226/`)

## 2026-12-02T09:55:32.000Z — Cause of "Field GV_LOGO does not exist": the interface update is not yet in your system - one step
Thank you for the screenshot. It shows exactly what is missing. The form refers to the global field **GV_LOGO**, and SAP says this field does not exist in **YCREDITNOTEFORM_INT**. So your system still has an **older version of the interface**, from before the logo was added.

GV_LOGO has been in the interface on this branch since the layout delivery (it holds the logo read from SE78), and nothing in the form or the interface needs to change. Our previous entry said "the interface is unchanged". That was true for that delivery, but your system never received the interface version with GV_LOGO. We should have said so. Sorry for the extra round.

**Please do (in this order)**
1. **abapGit**: the ZAB_ADOBE repository on branch **vernasofttechie-ycreditnoteform** (switch first if needed). **Pull**, and make sure **YCREDITNOTEFORM_INT is selected** in the list (it should show as changed). Untick every deletion abapGit proposes.
2. **SFP**: open **YCREDITNOTEFORM_INT** and check under **Global Definitions → Global Data** that **GV_LOGO (TYPE XSTRING)** is listed. Then **activate YCREDITNOTEFORM_INT**. If activation reports an error, send the exact message.
3. **Activate YCREDITNOTEFORM_ADT.** The two "GV_LOGO does not exist" errors disappear once the interface is active.
4. **Preview** one ZG2 credit note and one ZL2 debit note. Confirm here, or tell us what differs. Is the logo shown, and in the right place?

If GV_LOGO is still not in the interface after the pull, please send a screenshot of the abapGit pull list (which objects it shows). Then we know whether abapGit sees the interface change.

## 2026-12-02T10:08:49.785Z — Manual activity confirmed
Client confirmed the manual step is done: I have pulled the interface and adobe form. now working as expected way in GUI, please close the object.

## 2026-12-02T10:09:23.000Z — Completed
Thank you for confirming that YCREDITNOTEFORM_INT and YCREDITNOTEFORM_ADT now work as expected in your system, including the logo. The migration of YCREDITNOTEFORM is closed.

**What you have:** version 1, exactly the legacy design:
- **the letterhead:** the Dangote logo read from SE78 at print time, the company title, plant and TIN;
- **the document details:** CN NO / DN NO with the date, the CREDIT NOTE / DEBIT NOTE box, the address and the advice sentence;
- **the item table:** each item line followed by its TOTAL line, then the amount in words;
- **the footer:** the signature lines.

**If you notice anything later** (fonts, positions, several items, the French variant), raise it here and we will do a follow-up version.

## 2026-12-02T10:22:07.923Z — Concern raised
hey i need to know the smart form of YCREDITNOTEFORM driver program, Please give the related details.

## 2026-12-02T10:22:32.000Z — Next: change the print program to call the Adobe form - which program do you print credit notes from?
The Adobe form is complete. Your print programs still call the Smart Form YCREDITNOTEFORM, so printing from SAP still produces the old form. We will now change the print program, so that it calls **YCREDITNOTEFORM_ADT**. The Smart Form stays available behind a switch for comparison and rollback.

**Which program do you use?** In your system six active programs call YCREDITNOTEFORM, and there is no output-type (NACE) entry for it:

| Program | Description |
|---|---|
| **YRLB_INVOICE** | DCP Invoice print |
| **ZINVOICE** | Invoice print (uses the include ZSDI_INV_EXPORT) |
| **ZJ_INVOICE1** | Invoice print |
| **ZSDI_INV_EXPORT** | include (export invoices) |
| ZTEST_1, ZTEST_INVOICE | look like test programs - not changed unless you ask |

Note: ZSDSN_RLB_INVOICE now calls ZSDSN_CRNOTE_SF, not YCREDITNOTEFORM.

**Please reply here** with the program or T-code you use to print credit / debit notes. **If you are not sure, reply "all"**: we then change YRLB_INVOICE, ZINVOICE, ZJ_INVOICE1 and ZSDI_INV_EXPORT, each the same way.

**What you will receive** (as for the bank transfer):
- for each program, the complete changed source and a diff, to apply in SE38 / ADT;
- the Smart Form call stays; the STVARV selection option **ZAB_ADOBE_SF_FALLBACK** with value **YCREDITNOTEFORM** switches back to the Smart Form.


## 2026-12-02T10:23:14.000Z — Answer to your concern: the driver (print) programs of YCREDITNOTEFORM
You asked for the driver programs of the Smart Form YCREDITNOTEFORM. Here are the details, taken from the programs in your system.

**Programs that call YCREDITNOTEFORM**

| Program | How it is started | When it prints YCREDITNOTEFORM |
|---|---|---|
| **YRLB_INVOICE** (DCP Invoice) | output processing: FORM **ENTRY** is called by the billing output (VF02 / VF03 → Output, or VF31) | billing type **ZG2** (credit note) or **ZL2** (debit note), V_FLAG = 'Y' |
| **ZINVOICE** | output processing: FORM ENTRY, also reads the S/4 output-management entry data (`read_entry_data`) | same: ZG2 / ZL2 |
| **ZSDI_INV_EXPORT** (include) | used inside the invoice print (export invoices), FORM ENTRY | same: ZG2 / ZL2 |
| **ZJ_INVOICE1** | **standalone report**: selection-screen parameter **P_BILL** (billing document number) | same: ZG2 / ZL2 |
| ZTEST_1, ZTEST_INVOICE | test copies | same |

All of them:
- read the billing document (VBRK / VBRP);
- for billing type ZF2 / ZF8 print the invoice form;
- for **ZG2 / ZL2** call YCREDITNOTEFORM, with the customer address, the billing number and type, the currency, the item table (IT_VBRP) and V_FLAG = 'Y'.

ZSDSN_RLB_INVOICE no longer calls YCREDITNOTEFORM: it calls ZSDSN_CRNOTE_SF.

**How to see which program your users run.** In VF03, open a credit note (ZG2), then Goto → Header → Output, and look at the output type. In NACE (application V3), that output type shows its program and form. Or run ZJ_INVOICE1 directly with a ZG2 billing number.

**Next step (see the previous entry).** These programs still call the Smart Form. We prepare the change that makes them call YCREDITNOTEFORM_ADT, with the Smart Form kept behind a switch. Please tell us which program you use, or reply "all" (YRLB_INVOICE, ZINVOICE, ZJ_INVOICE1, ZSDI_INV_EXPORT).

## 2026-12-02T10:28:16.923Z — Manual activity confirmed
Client confirmed the manual step is done: Consider ALL by putting the swap condition with TVARVC mode.

## 2026-12-02T10:30:35.000Z — Driver changes for ALL four programs, with the TVARVC switch - one step for you
As you asked ("Consider ALL by putting the swap condition with TVARVC mode"), the four programs that print YCREDITNOTEFORM now call **YCREDITNOTEFORM_ADT**. The Smart Form stays available through the switch.

**Files on this branch** (folder `docs/driver_change/`), for each program the complete changed source (.abap) and only the changed lines (.diff):

| Program | What changes |
|---|---|
| **YRLB_INVOICE** | the **print** path (GV_FLAG initial) prints with the Adobe form; the print dialog appears as before |
| **ZINVOICE** | the e-mail PDF is produced by the Adobe form (no dialog, no print, as the Smart Form call) and replaces the CONVERT_OTF result; the e-mail code is unchanged |
| **ZJ_INVOICE1** | prints with the Adobe form (print dialog as before) |
| **ZSDI_INV_EXPORT** (include) | as ZINVOICE: the e-mail PDF comes from the Adobe form |

**The switch.** In transaction **STVARV**, create the selection option **ZAB_ADOBE_SF_FALLBACK** with the value **YCREDITNOTEFORM**: all four programs then print the old Smart Form again. Without that entry, the Adobe form is used. The same switch with value YFI_BANKTRANSFER works for the bank transfer program.

**Every added line is marked `"BOLT`.** The original code is unchanged: the Smart Form call sits in the ELSE branch of the switch. The parameters passed are exactly the form's parameters (checked).

**Please do**
1. **SE38 / ADT**: replace each program's source with its .abap file (or apply the .diff), check, **activate**, and record all four in a transport. ZSDI_INV_EXPORT is an include, so also activate the program(s) that include it.
2. Confirm here that all four activated, or send the exact error message (with the program name).

**Please note**
- **YRLB_INVOICE e-mail path (GV_FLAG set) still uses the Smart Form.** That path collects the OTF of several documents (invoices and credit notes) and converts them into **one** PDF. An Adobe form produces a PDF, not OTF, so it cannot be added to that collection. Options for the next version: (a) merge the PDFs, or (b) a separate PDF attachment for the credit notes. Tell us which you prefer; until then the e-mail stays exactly as today.
- **Batch printing (e.g. VF31 in background).** The print paths open the Adobe print dialog the same way the Smart Form call did. Please include one background run in your test.
- This is the first activation of these changes in your system. The test of the output itself is yours (UT). If you want the test steps, ask here and we send them.


## 2026-12-02T10:49:04.000Z — Where to find the print program changes (they are not in abapGit)
**These programs are not in abapGit - that is expected.** abapGit shows only the objects of package **ZAB_ADOBE** (the interface and the form). The print programs belong to other packages (ZFI, ZSD), so they are delivered as **source files** on this branch, and you apply them in SE38 (or ADT).

**How to apply a program change**
1. Open the file's link below in a browser. The "raw" link shows the plain source, ready to copy.
2. **SE38**: enter the program name, choose Change, and **select all and replace** the source with the copied text. Alternatively, apply only the lines in the .diff file: lines starting with "+" are added, nothing is removed.
3. **Check (Ctrl+F2), Activate (Ctrl+F3)**, and save in a transport.
4. Confirm here, or send the exact error message with the program name.

Every added line ends with `"BOLT`, so the change is easy to see in SE38.

**Files**

| Program | Complete source (raw, to copy) | Only the changes |
|---|---|---|
| YRLB_INVOICE | https://raw.githubusercontent.com/VernasoftTechie/Smartform-Adobe-Migration/vernasofttechie-ycreditnoteform/docs/driver_change/YRLB_INVOICE.abap | https://github.com/VernasoftTechie/Smartform-Adobe-Migration/blob/vernasofttechie-ycreditnoteform/docs/driver_change/YRLB_INVOICE.diff |
| ZINVOICE | https://raw.githubusercontent.com/VernasoftTechie/Smartform-Adobe-Migration/vernasofttechie-ycreditnoteform/docs/driver_change/ZINVOICE.abap | https://github.com/VernasoftTechie/Smartform-Adobe-Migration/blob/vernasofttechie-ycreditnoteform/docs/driver_change/ZINVOICE.diff |
| ZJ_INVOICE1 | https://raw.githubusercontent.com/VernasoftTechie/Smartform-Adobe-Migration/vernasofttechie-ycreditnoteform/docs/driver_change/ZJ_INVOICE1.abap | https://github.com/VernasoftTechie/Smartform-Adobe-Migration/blob/vernasofttechie-ycreditnoteform/docs/driver_change/ZJ_INVOICE1.diff |
| ZSDI_INV_EXPORT | https://raw.githubusercontent.com/VernasoftTechie/Smartform-Adobe-Migration/vernasofttechie-ycreditnoteform/docs/driver_change/ZSDI_INV_EXPORT.abap | https://github.com/VernasoftTechie/Smartform-Adobe-Migration/blob/vernasofttechie-ycreditnoteform/docs/driver_change/ZSDI_INV_EXPORT.diff |

ZSDI_INV_EXPORT is an include: after activating it, also activate the program(s) that include it.

## 2026-12-02T11:33:59.153Z — Manual activity confirmed
Client confirmed the manual step is done: Now I'm Facing an Issues Er_entity has not been found in the report level, please find and give me the updated code, please prefer the attached image.

Attached: Screenshot 2026-12-02 164013.png (pushed to `vernasofttechie-ycreditnoteform/concerns/1796211233696/`)

## 2026-12-02T11:38:01.000Z — The ER_ENTITY error: ZINVOICE is not a real print program - please undo it; the other three stay
Thank you for the screenshot. The error *Field "ER_ENTITY" is unknown* is in **line 22 of ZINVOICE**:

    DATA: ls_entity LIKE er_entity.

That line is in ZINVOICE's **original** code. Our change did not add or touch it.

**Why the error appears.** ZINVOICE is a **copy of an OData method pasted into a report**:
- Line 8 of the original is the commented-out `*  METHOD invoiceset_create_entity.`
- The code uses the method's own parameters, **ER_ENTITY** and **IO_DATA_PROVIDER**, which exist only inside that method.

So ZINVOICE could never be activated: the same error appears with the original source. It is a scratch copy, not a program anyone prints from. We should not have included it; we are sorry for the extra step.

**Please do**
1. **ZINVOICE:** do not activate our version. In SE38, open ZINVOICE and use **Utilities → Versions → Version Management** to go back to the previous version, or simply delete the inactive version. We have removed ZINVOICE from the branch.
2. **Apply and activate the other three** (unchanged, links in the previous entry): **YRLB_INVOICE**, **ZJ_INVOICE1**, **ZSDI_INV_EXPORT**. ZSDI_INV_EXPORT is an include, so also activate the program(s) that include it.
3. Confirm here, or send the exact error with the program name.

**The real e-mail process behind ZINVOICE** is the OData method **INVOICESET_CREATE_ENTITY**. YRLB_INVOICE's comments name its class: **ZCL_ZRLB_INVOICE_PROJE_DPC_EXT** (it exchanges data with YRLB_INVOICE through memory ID ZDMS_INV). If that method also e-mails credit notes with YCREDITNOTEFORM, it needs the same change.
- **Please send us the source of that method**, or of the whole class: SE24 → the class → method INVOICESET_CREATE_ENTITY → copy the source into a text file and attach it here.
- Or reply "not used" if credit notes are not sent through it.

## 2026-12-02T12:09:54.860Z — Manual activity confirmed
Client confirmed the manual step is done: https://raw.githubusercontent.com/VernasoftTechie/Smartform-Adobe-Migration/vernasofttechie-ycreditnoteform/docs/driver_change/ZINVOICE.abap
I'm not getting any Code for zinvoice report in web level 404 and I'll share the INVOICESET_CREATE_ENTITY method code in note pad 
please correct and give the correct code..

Attached: METHOD invoiceset_create_entity..txt (pushed to `vernasofttechie-ycreditnoteform/concerns/1796213390168/`)

## 2026-12-02T12:14:05.000Z — Answer: ZINVOICE and INVOICESET_CREATE_ENTITY need no change - only the three programs
Thank you for the method source. It answers the open question.

**1. The ZINVOICE link gives 404: that is intended.** We removed the file in our previous entry, because ZINVOICE is a copy of this method pasted into a report and cannot be activated. There is **no corrected ZINVOICE**: please do not use it, and undo the inactive version in SE38 (Utilities → Versions → Version Management, or delete the inactive version).

**2. INVOICESET_CREATE_ENTITY does not need a change.** The method you sent calls no form. It:
- reads the request;
- puts the billing documents of the sales order into memory (ID ZDMS_INV);
- runs **SUBMIT yrlb_invoice AND RETURN**, which prints and e-mails them.

So the e-mail is done by **YRLB_INVOICE** (its e-mail part).

**3. That e-mail never contains a credit or debit note.** The method selects only follow-on documents of type **'M' (invoice)**:

    SELECT ... FROM vbfa ... WHERE vbelv = ... AND vbtyp_n = 'M'

Credit and debit notes (ZG2 / ZL2) have their own document types, so YCREDITNOTEFORM is never called in that e-mail. The point "YRLB_INVOICE e-mail path keeps the Smart Form" from our earlier entry therefore does not affect credit notes, and nothing more is needed there. If ZG2 / ZL2 are invoice-type ('M') in your configuration, tell us and we will look again.

**Please do**
1. Apply and **activate the three changed programs** (links in the entries above): **YRLB_INVOICE**, **ZJ_INVOICE1**, **ZSDI_INV_EXPORT**. ZSDI_INV_EXPORT is an include, so also activate the program(s) that include it.
2. Confirm here, or send the exact error with the program name.

## 2026-12-02T12:28:57.621Z — Manual activity confirmed
Client confirmed the manual step is done: I have faced an issue in that ZSDI_INV_EXPORT include report, the report has been activated bus when I'm checking the check getting an error.
Please find image and give correct code or no needed, give the reason and the solutions.

Attached: Screenshot 2026-12-02 175246.png (pushed to `vernasofttechie-ycreditnoteform/concerns/1796214528320/`)

## 2026-12-02T12:47:58.000Z — ZSDI_INV_EXPORT: no change needed - it is not used by any program
Thank you for the screenshot. The first message is the answer:

    No main program for include ZSDI_INV_EXPORT found

**Reason.** ZSDI_INV_EXPORT is an **include**, and **no program includes it**. In every program that mentions it, the line is commented out:
- ZINVOICE: `*      include zsdi_inv_export.`
- ZJ_INVOICE: `**      include zsdi_inv_export.`
- ZRLB_INVOICE_NEW: `*include zsdi_inv_export.`

An include checked on its own does not know its main program's declarations and settings. That causes the other eight errors: the "fixed point arithmetic" messages and "PA_VBELN is unknown". Seven of them are on **original lines**: 146, 186, 207, 219, 294, 301 and 310, and **the same errors appear with the original source**. Line 566 is our added switch, which gets the same "fixed point arithmetic" message as the original SQL lines. That is the same effect of checking without a main program, not a fault of the change. Because nothing includes ZSDI_INV_EXPORT, it never runs, and the credit note never prints from it.

**Solution: no change for ZSDI_INV_EXPORT.**
1. Restore the original version: SE38 → ZSDI_INV_EXPORT → **Utilities → Versions → Version Management**, retrieve the previous version, then activate it. Alternatively, if you have not transported it, simply delete the change from the transport. We removed ZSDI_INV_EXPORT from this branch.
2. **Only two programs remain changed:**
   - **YRLB_INVOICE**: credit / debit notes printed from billing output;
   - **ZJ_INVOICE1**: the report with the billing number on its selection screen.

   Please activate both (links in the entries above) and confirm, or send the exact error with the program name.

**Summary of the credit note print programs**

| Program | Change |
|---|---|
| YRLB_INVOICE | changed (print path) |
| ZJ_INVOICE1 | changed |
| ZINVOICE | not changed: a pasted copy of an OData method, never compiled |
| INVOICESET_CREATE_ENTITY | not changed: no form; it e-mails invoices only, through YRLB_INVOICE |
| ZSDI_INV_EXPORT | not changed: an include that no program uses |

## 2026-12-02T14:12:45.909Z — Manual activity confirmed
Client confirmed the manual step is done: Overall Changes has been completed and activated, please do the next activation.

## 2026-12-02T14:57:50.000Z — Completed: form and print programs active - your next activations
Thank you for confirming that everything is activated. The credit note migration is complete:

| Object | State |
|---|---|
| YCREDITNOTEFORM_INT / YCREDITNOTEFORM_ADT | active, preview confirmed (incl. logo) |
| YRLB_INVOICE (print path) | active: prints the Adobe form |
| ZJ_INVOICE1 | active: prints the Adobe form |
| ZINVOICE, ZSDI_INV_EXPORT, INVOICESET_CREATE_ENTITY | no change needed (not used for credit notes) |

**Switching back** to the old Smart Form at any time: in STVARV, add the selection option **ZAB_ADOBE_SF_FALLBACK** with the value **YCREDITNOTEFORM**. Remove the entry to use the Adobe form again.

If you want **test steps** (which program, which documents, what to compare), ask here and we send them.

**Your next activations** are on three forms. Each has its interface ready on its own branch and waits for the same two steps from you:

| Form | Branch | Your two steps |
|---|---|---|
| **YFI_CHEQUEVOUCHER** | vernasofttechie-yfi_chequevoucher | 1. switch abapGit to the branch, pull, **activate YFI_CHEQUEVOUCHER_INT** (untick any deletions); 2. in SFP create the empty **YFI_CHEQUEVOUCHER_ADT**, activate, **push** it, confirm on that ticket |
| **YMMSLGRNNOTE** (GRN) | vernasofttechie-ymmslgrnnote | the same for **YMMSLGRNNOTE_INT** / **YMMSLGRNNOTE_ADT** |
| **ZCUST_RCP_FORM** (payment receipt) | vernasofttechie-zcust_rcp_form | the same for **ZCUST_RCP_FORM_INT** / **ZCUST_RCP_FORM_ADT** |

As soon as you confirm on a ticket, we build its Context, layout and print program change.
