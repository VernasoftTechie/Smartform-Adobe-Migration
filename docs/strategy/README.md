# Adobe Conversion Strategy Catalogue

This folder is the shared catalogue of **SAP-validated successful scenarios**.
It belongs on `main`, is available to every conversion branch, and grows only
after a scenario has rendered and activated in the target S/4HANA system.

It is deliberately not an abapGit import location. Form-specific source
downloads, screenshots, blueprints, checklists, and generated SFP artifacts
stay in the relevant conversion branch.

## How branches use this catalogue

1. Read the applicable strategy before creating the form in SFP.
2. Create and activate a native SFP baseline; capture it with abapGit
   **Stage -> Commit -> Push**.
3. Apply the closest validated pattern, using only the current form's legacy
   evidence for field names, styles, labels, graphics, and business behavior.
4. Add any new failure to the central `docs/BUILD_ISSUES_LOG.md` with the
   branch and commit that resolved it.
5. Promote a scenario here only after it has a successful SFP Layout and
   activation result. A strategy must link to its supporting bug-log IDs and
   validation evidence.

## Current successful scenarios

| Strategy | Applies to | Supporting lessons |
|---|---|---|
| [S01 — SFP-generated baseline and safe abapGit capture](S01_sfp_generated_baseline.md) | Every form | F20-F23 |
| [S02 — A4 landscape fixed-window layout](S02_landscape_fixed_layout.md) | Wide forms and 29 cm tables | F24 |
| [S03 — Purchase Requisition composite layout](S03_pr_composite_layout.md) | Header, repeating lines, watermark, date, footer, signatures | `Z_MM_PR_FORM_ADT` |
| [S04 — Interface hand-authoring boundary](S04_interface_hand_authoring_boundary.md) | Every form's `.sfpi.xml` | F28-F30, F45 |
| [S05 — Diff after every native SFP/Designer save](S05_post_native_edit_diff_discipline.md) | Every form, after every native SFP/Designer edit | F41 |
| [S06 — Explicit `x`/`y` position is the default for every row](S06_explicit_position_layout_default.md) | Every form's `.sfpf.xdp`, from the first line written | F35, F41, F44 |
| [S07 — Reusable XDP patterns](S07_reusable_xdp_patterns.md) | Every form — copy-paste library for rows, tables, totals, signatures, page footers | F34-F44, pilot `Z_MM_PR_FORM_ADT` |
| [S08 — SAP-wizard reference constructs](S08_sap_wizard_reference_constructs.md) **(candidate: evidence is the client's SAP-generated form; where it conflicts with S02/S04/S06/S07 it wins once our form has rendered)** | Every form — flat Context, `$record` binds, FormCalc, `ready` hide, table layout, multi-page, conversion exits, intake asks | wizard form `ZMMET_PO_SF_ZETO_F`; `ZMMET_PO_SF_ADT` |
| [S09 — Rework after a rejected layout: generate from the export, verify mechanically, ask the client for the right evidence](S09_rework_after_rejection_and_client_requests.md) **(candidate: written from the ZMMCG_PO_SF rework; builds on S08)** | Every form, and every rework after a client rejection — what to read from the raw XML, one generator from the export, multi-page checklist, mechanical verification, **calibrating every number against the client's wizard form of the same form and the legacy printout (baseline rule 0.717 em, fixed single-line cells, AND/OR operators)**, the client requests to make at intake | `ZMMCG_PO_SF_ADT` rebuild, `tools/zmmcg_po_sf/` (branch `vernasofttechie-zmmcg_po_sf`) |
| [S10 — Calibrate the layout to the wizard form of the SAME form (and the legacy printout), numerically](S10_calibrate_layout_to_the_wizard_form_of_the_same_form.md) **(candidate: written from the ZMMCG_PO_SF rework; corrects the ZMMET numbers in S08)** | Every form with a printed legacy output, before the first layout push and after every rework: evidence hierarchy, first-baseline rule (top + inset + 0.717 em), fixed vs growing cells, header/page structure, conformance verifier, generator lessons (AND/OR operators, language variables, window flags) | `ZMMCG_PO_SF_ADT` (`conformance.mjs`, `docs/legacy_grab/wizard_reference/`, branch `vernasofttechie-zmmcg_po_sf`); F70-F76 |
| [S11 — Techniques found in the client's own reference forms](S11_techniques_from_client_reference_forms.md) **(candidate: from the nine forms in `docs/reference_examples`)** | Before designing any form: labels as data (`GS_LABELS` + label utility), Context conditions, page numbers, overflow trailer, zebra rows, runtime logo / QR, text-include nodes, nested structure binds, picture clauses, rich text with embedded fields | `ZSDAF_V3_SEA001`, `ZEZC_SD_INVOICE_IN_EMAIL`, `ZAF_INVOICE_CA`, `ZSD_IVORY_FORM`, costing forms; F81 |
| [S12 — Legacy construct → Adobe layout pattern: the decision catalogue](S12_legacy_construct_to_adobe_pattern_catalogue.md) **(candidate: from the nine reference forms + ZMMET/ZMMCG)** | At the start of every ticket and whenever a legacy node has to be given a layout: conversion-map template, decision table by aspect (pages, windows, tables, text, conditions, graphics), 26 pattern cards, selection rules, open extension points; section 6b: first application (ZMMCG_PO_SF) | all nine reference forms (anatomies in `../reference_forms/anatomy/`), ZMMET_PO_SF, ZMMCG_PO_SF; F83 |
| [S13 — Driver-program switch: call the Adobe form, keep the Smart Form as fallback](S13_driver_program_switch.md) **(proven: YFI_BANKTRANSFER, YCREDITNOTEFORM, client UT 2026-12-03)** | Every ticket: which candidates are live drivers, the TVARVC `ZAB_ADOBE_SF_FALLBACK` switch, the FP_JOB_OPEN / FP_FUNCTION_MODULE_NAME / FP_JOB_CLOSE call, post-print logic, PDF path, change file + diff, test cases | F101-F103 |
| **Adobe Form Build Rulebook v2.1** (`../rulebook/ADOBE_FORM_BUILD_RULEBOOK.md`) and **Window start gate** (`../rulebook/WINDOW_START_GATE.md`) | Every window, before it claims a ticket: operating rules, intake, complexity classes, ABAP standards, geometry model, conditions, advanced-capability catalogue, **the ten re-check passes**, conflict resolution of S01-S10 | consolidates S01-S10 and the master design rulebook; F70-F78 |

## Promotion standard

Do not place experimental layouts, guessed field mappings, copied SFPF
Context graphs, or untested scripts here. Each strategy must state:

- the Smart Form design signals that select it;
- the SFP/Adobe structure to use;
- what remains form-specific;
- the exact test cases that establish success;
- the linked bug-log and commit IDs.
