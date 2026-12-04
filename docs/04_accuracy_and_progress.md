# Accuracy and progress — what still costs us, and what we change

Written **2026-12-03** after a review of every scope and process document and of the build-issues log (F1-F103).
Goal: **100 % first-time accuracy** (the client's preview matches the legacy output on the first hand-off) and **100 forms per day**.

## 1. Where the rework came from (F50-F103)

| Defect class | Examples | Root cause | Caught today by |
|---|---|---|---|
| Activation errors in the client system | F87 (SY- field as parameter), F89 (two TYPES elements), F100 (form activated before the interface) | our XML is checked against our model, not against SAP | the client's activation, one round trip each |
| Wrong reading of the legacy | F88 (REFFIELDS currency), F91 (`*` paragraph), F95 (window conditions), F96 (node style) | the shared extract (`legacy_xml_to_snapshot.mjs`) does not read these; each ticket patched its own copy | the ticket's own verifier, after the fact |
| Geometry without evidence | F92, F97 | no wizard form, no printout | a scratch render + the client's preview |
| Assets | F93, F99 | logo read at run time needs a construct proven only in client forms | the client's preview |
| Repository / hand-off | F98 (shared package deletions), F100 | one abapGit repository, many branches | hand-off wording |
| Driver programs | F101-F103 | candidates from a source scan were taken as drivers | the client's activation |

**Pattern:** most remaining errors are found **in the client's system**, one round trip at a time. Each round trip costs about half a
day. The biggest gains come from moving those checks to before the hand-off, into Bolt (it runs inside SAP) and into shared tools.

## 2. Improvements, in priority order

| # | Improvement | Removes | Where | Effort | Status |
|---|---|---|---|---|---|
| 1 | **Pre-activation check in Bolt.** A Bolt action syntax-checks our Initialization code and each driver change file in the client system before the client activates (`SYNTAX-CHECK FOR itab` on a generated wrapper; include → main program from `D010INC`). The result is written to the status file as a client entry (*Code check passed / failed*) | F87, F89-class code errors, F102, F103 | Bolt with Fiori | M | **built** — v2.4.0 (2026-12-04, Bolt_with_Fiori 134b179); waiting on activation in the client system |
| 2 | **Automatic output comparison.** For a document number per variant, Bolt prints through the driver twice (TVARVC fallback on / off) and stores both PDFs on the branch. The window compares them with `pdf_probe.mjs` (text, position at 0.15 mm, lines, boxes) | geometry and wording gaps before the client looks (F92, F97, F99) | Bolt + `tools/pdf_probe.mjs` | L | proposal; spool-to-PDF path to confirm in the system |
| 3 | **Mandatory evidence at Commit.** Bolt asks for one document number per variant (this enables #2) and offers to attach the legacy printout and the wizard form | assumptions in geometry and variants | Bolt *1 Smart Forms* tab | S | proposal |
| 4 | **Shared QA toolkit `tools/qa/`.** Promote the ticket tools (`gen_form`, `verify`, `recheck`, `abap_lint`, `check_init`, `gen_driver`) to one parameterised set on `main`. Fixes such as F94 / F95 then reach every ticket at once | copies drifting apart; each window re-deriving a checker | `main` `tools/qa/` | M | backlog (rulebook 11.4) |
| 5 | **Fix the shared extract at the source.** `legacy_xml_to_snapshot.mjs` reads REFFIELDS, the effective style per node, `*` → TDFIRSTPAR, include texts, window node ids | F88, F91, F95, F96 and the include-text trap | `main` `tools/` | S | backlog |
| 6 | **Wizard form for every ticket.** Ask the client to run SFP "Create by Migration" at Commit (a few minutes in SFP); or Bolt runs it, if a released API exists (to confirm, never assume) | the no-wizard geometry model (unproven numbers) | Bolt / client | S (manual) / ? (API) | proposal |
| 7 | **Hand-off text generator.** One script writes the hand-off entry from the branch diff: changed objects since the last confirmed activation, activation order, visible checks, branch-switch and untick-deletion steps | F98, F100 and wording slips | `main` `tools/` | S | backlog |
| 8 | **Driver change in the same hand-off as the form for class A**, so the client tests through the real program on the first preview | one round trip per simple ticket | process (`03_ticket_process.md` step 7) | — | adopted 2026-12-03 |
| 9 | **Proven-construct registry.** A construct becomes a strategy only after it is proven; the run-time logo pair (F99), TVARVC switch (S13) and effective style (F96) are now proven | repeating unproven experiments | `strategy/` | — | ongoing |

S = under a day, M = 1-3 days, L = about a week.

## 3. Progress: what limits the throughput

| Limit | Today | Change |
|---|---|---|
| Client round trips per ticket | 3-6 (interface, empty form, preview, rework, driver, UT) | #1 and #2 move checks before the hand-off; #8 merges the driver step for class A. Target: 3 |
| Waiting for the client to notice an update | e-mail via GitHub Actions | Bolt e-mail (v2.2.0) to the initiator and concern raisers; Vernasoft gets client answers with attachments |
| Waiting for the window to notice a client entry | user asked the window | branch watcher in every window; acts on each client entry immediately |
| Build time per form | generator copied and adapted per ticket | #4 shared toolkit; reference implementations listed in `00_START_HERE.md` |
| Parallel windows | queue + gate + private clones | unchanged; one ticket per window, the gate token checked at claim |

**Measure it.** Bolt's history table (`ZABT_BOLT_HIST`) records every event with time and user. Cycle time per stage (queued →
interface → empty form → preview → driver → completed) and the number of rework entries per ticket show whether a change worked.
Report them on Bolt's KPI strip per serial.

## 4. Already-processed migrations in Bolt

Tickets processed before Bolt with Fiori existed (or before a client system had Bolt) live only on GitHub. Bolt can take them over:
1. List the `vernasofttechie-*` branches.
2. Read each status file (the same parser as the sync job).
3. Create the missing `ZABT_BOLT_MIG` rows (serial, branch, form, status, dates) and one `ZABT_BOLT_HIST` row per status-file entry.

After that, the job keeps them in sync like any other migration. See the Bolt with Fiori repository for the import report, once it is built.
