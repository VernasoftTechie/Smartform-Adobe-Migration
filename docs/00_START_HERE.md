# Start here — Smart Form to Adobe Form Migration

Last reorganised **2026-12-03**. The pilot-era documents (old `03`–`09`, the pilot legacy-grab files on `main`) were retired;
git history keeps them. This page is the index; everything it names exists on `main`.

## 1. Reading order

### Every window, before claiming a ticket

| # | Document | What it gives you |
|---|---|---|
| 1 | `CLAUDE.md` | project facts and the standing working rules |
| 2 | `docs/rulebook/WINDOW_START_GATE.md` | the commitments you make, and the claim acknowledgement |
| 3 | `docs/rulebook/ADOBE_FORM_BUILD_RULEBOOK.md` (v2.1, binding) | how a form is built so the client accepts it the first time |
| 4 | `docs/01_scope.md` | what the project delivers, for whom, the risk classes, the definition of done |
| 5 | `docs/03_ticket_process.md` | the ticket lifecycle step by step: who does what, which hand-off text, when it closes |
| 6 | `docs/strategy/README.md`, then S12, S10, S11, S13 in full (others as the form needs them) | proven constructs and methods |
| 7 | `docs/BUILD_ISSUES_LOG.md` | every defect we paid for once; read F50-F77 and F87-F103 completely |
| 8 | `docs/04_accuracy_and_progress.md` | what still limits accuracy and speed, and the improvement backlog |

### When the form needs it

| Document | When |
|---|---|
| `docs/02_legacy_grab_spec.md` | reading a legacy-grab snapshot; what is automatic and what is manual |
| `docs/reference_forms/README.md` | looking for a construct in the client's own forms (`tools/ref_form_probe.mjs`) |
| `docs/reference_examples*/` | real SAP serializations that activate in the client system (interfaces, forms) |
| `docs/global_data/README.md` | SmartStyles, logos, naming policies exported once from SAP |
| `docs/rulebook/BOLT_MIGRATION_RULEBOOK.md` | the older operations rulebook: XDP pattern library (section 8), status-file gate details (section 16), shared checkers (section 17); the v2.1 rulebook wins where they differ |
| `docs/archive/` | superseded generic design guidance, for phase-2 proposals only |

## 2. The process in one picture

```
Client (Bolt Console in SAP)                 Vernasoft window (this repo)
------------------------------------------   ---------------------------------------------------------
Select Smart Form -> Commit                  branch vernasofttechie-<form> + status file + legacy grab
                                             claim (queue.mjs, gate ack) -> intake questions with legacy defaults
                                             interface <FORM>_INT  ------------------------------- hand-off 1
Pull interface, activate; create empty
<FORM>_ADT, activate, push; confirm   -----> Context + layout (generator, re-check passes)  ------- hand-off 2
Pull, activate, preview; report / confirm -> rework (S09) until the preview matches the legacy
                                             driver change files (S13)  -------------------------- hand-off 3
Apply driver change, TVARVC, unit test;
confirm  ----------------------------------> close the ticket (completed); concerns stay possible
```

Bolt e-mails the client on every Vernasoft update and e-mails Vernasoft on every client answer, with attachments.
The GitHub e-mail workflow was retired on 2026-12-03. Engineer windows also watch the branches (`git ls-remote`) and act on
client entries without waiting to be asked.

## 3. Where each rule lives (one home per rule)

| Topic | Home |
|---|---|
| Scope, deliverables, closing criteria, risk classes | `01_scope.md` |
| Ticket steps, hand-off texts, gates, notifications | `03_ticket_process.md` |
| Build rules (intake, interface, Context, layout, re-checks, scoring) | `rulebook/ADOBE_FORM_BUILD_RULEBOOK.md` |
| Driver-program change | `strategy/S13_driver_program_switch.md` |
| Legacy construct → Adobe pattern | `strategy/S12_...` |
| Geometry calibration | `strategy/S10_...` + rulebook 5.1 |
| Defects and their fixes | `BUILD_ISSUES_LOG.md` |
| Accuracy limits and improvement backlog | `04_accuracy_and_progress.md` |

## 4. Reference implementations (completed tickets, read their `tools/<form>/`)

| Ticket | Branch | Shows |
|---|---|---|
| YCREDITNOTEFORM | `vernasofttechie-ycreditnoteform` | no wizard form: geometry from the export (F92), run-time logo pair (F99), two driver programs (`gen_driver.mjs`, F101-F103) |
| YFI_BANKTRANSFER | `vernasofttechie-yfi_banktransfer` | effective style per node (F96), huge single-line window (F97), window conditions (F95), driver change with post-print logic |
| ZMMCG_PO_SF | `vernasofttechie-zmmcg_po_sf` | complex form with a wizard form: conformance, printout simulation, FormCalc sweep, labels as data |

## 5. Escalation (not the window's job)

- ADS / Basis configuration, SCOT mail set-up, transports: the client's Basis team.
- Business decisions: which variants, languages or behaviour to change after version 1. The client answers in the status file.
- Retiring the Smart Form for good (deleting the TVARVC fallback): the client, after parallel running.
