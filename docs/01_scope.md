# Scope — Smart Form to Adobe Form Migration

Revised **2026-12-03**. Replaces the 2026-09-12 scope, which excluded driver programs. The user changed that on 2026-12-02 (F101).

## 1. Requirement

The original requirement (2026-09) was to convert the client's Smart Forms to Adobe Forms, reading the legacy design, styles,
logos and driver programs carefully, with each form risk-assessed before it is built. Since then the owner has raised the
accuracy target from "80-85 %" to **100 %** (2026-10-09) and set a production goal of **100 forms per day** across parallel
windows.

**Business outcome:** for every Smart Form in scope:
- the business prints the same document through the Adobe form, from the same print programs and output types;
- the Smart Form can be switched back on at any time until the client retires it.

## 2. Deliverables per ticket

| # | Deliverable | Where | Who activates |
|---|---|---|---|
| 1 | Interface `<FORM>_INT`: legacy parameters, globals, types and Initialization code, unchanged in shape | ticket branch `src/` | client (abapGit pull) |
| 2 | Form `<FORM>_ADT`: Context and complete layout, version 1 = the legacy design | ticket branch `src/` | client (abapGit pull) |
| 3 | Driver change: every live print program that calls the Smart Form, as full source + diff | ticket branch `docs/driver_change/` | client (SE38 / ADT, own transport) |
| 4 | Status-file entries: what was built, what is proven, what only the preview can prove, test cases, open points | ticket branch status file | — |
| 5 | Lessons for every later ticket | `main` (log, strategies, rulebook) | — |

**Never in scope:**
- changing the business logic of a driver beyond the output call;
- NACE / output-type configuration changes;
- deleting the Smart Form;
- transports.

All of these are the client's.

## 3. System context

| Item | Value |
|---|---|
| SAP | S/4HANA on-premise; ADS live |
| Form package | **ZAB_ADOBE**, shared by every ticket branch (abapGit: one repository, the client switches branches) |
| Console | Bolt with Fiori, package ZSFTAD_BOLT, job ZABR_BOLT_SYNC every 15 min, e-mail notifications (v2.2.0, SCOT + SU01 addresses) |
| Naming | `<legacy name>_INT` / `<legacy name>_ADT`; never the branch name |
| Fallback switch | TVARVC selection option `ZAB_ADOBE_SF_FALLBACK` (type S; LOW = Smart Form name). An entry = that form prints the Smart Form |
| ABAP standards | DIL naming, 7.4+, no INSERT / INTO CORRESPONDING, sorted tables; legacy code verbatim |

## 4. Inputs (never invented)

| Need | Source |
|---|---|
| Smart Form design, texts, conditions, windows, styles | the legacy grab (`<form>.md`), the raw export (`.xml`), the SmartStyle exports — all written by Bolt to the branch |
| Driver programs | the legacy grab's driver index and source-scan **candidates**. Each one is checked before it is changed: it must be a real program, not a pasted method body, and an include must have a live main program (F102, F103) |
| Geometry evidence | the wizard form of the same Smart Form ("Create by Migration") and a legacy printout per variant. Without them, the export with rulebook 5.1 (no-wizard model), marked unproven |
| Graphics | SE78 name from the export, read at run time (F99); never a similar-looking image |
| Business decisions | the client, in the status file; with no answer, the legacy default (rulebook 2a) |

## 5. Risk / complexity classes

The early complexity signal in the queued entry (windows, tables, conditions, languages, code nodes, parameters) gives a first
class; the window confirms it in its first entry.

| Class | Signals | Extra gates |
|---|---|---|
| A simple | static header, one table, ≤ 2 pages, ≤ 10 scripts | one preview |
| B medium | variants by type / language, conditional blocks, totals, multi-page | printout per variant, condition sweep |
| C complex | nested tables, many variants, several languages, barcodes, > 40 scripts | staged hand-offs, wizard form required or every number unproven |

Legal / financial forms (invoice, credit note, payment documents) keep the Smart Form fallback until the client has run both
in parallel. A named client sign-off is required for them.

## 6. Definition of done (ticket closes as `completed`)

- [ ] Interface and form active in the client system (client's entry).
- [ ] Preview matches the legacy output for the client's test documents, or the remaining differences are accepted in writing.
- [ ] Driver change applied and unit-tested through the real print program / output type (client's entry), with the TVARVC fallback tested.
- [ ] Every open point is listed as a post-implementation step in the closing entry.
- [ ] Lessons of the ticket are on `main` (log, strategy, rulebook).

A completed ticket can be reopened by a client concern at any time. The engineer answers it on the same branch.

## 7. Driver programs (formerly "read-only")

Until 2026-12-02 driver programs were read-only inputs. They are now part of every ticket because the client cannot unit-test a
form without them. The method is fixed in S13:
- change only the output call;
- keep the Smart Form behind the TVARVC switch;
- keep legacy lines verbatim and mark our lines `"BOLT`;
- keep post-print logic working (spool ids, `outputdone`).

A form called by several programs gets one change file per live program. Every candidate the legacy grab lists is either
changed or recorded as "not a driver" with the reason.

## 8. Out of scope / parked

| Item | Status |
|---|---|
| Beautification, new features (Page X of Y, QR, translation catalogue) | phase 2 proposals after parity sign-off (rulebook section 7) |
| Digital signatures, PDF/A, PDF/UA | candidate; ADS configuration by the client's Basis |
| Bulk wizard migration run by Bolt (to get a wizard form for every ticket automatically) | proposal, see `04_accuracy_and_progress.md` |
| Forms with no recent usage | client decides: convert or retire |
