# Window start gate — read this to the end BEFORE you claim a ticket or touch a file

Every window (every AI model, every session) that works on a Smart Form → Adobe Form ticket starts here. The user's instruction (2026-10-12): *"whenever
the parallel windows start the work, before that it should be asked to follow every point that we have already worked out; not a single window should miss
these basic instructions."* `queue.mjs claim` refuses a claim without the acknowledgement at the end of this file.

## 1. Read, in this order (do not skim)

1. `CLAUDE.md` and `docs/00_START_HERE.md` (the reading order and the reference implementations).
2. **`docs/rulebook/ADOBE_FORM_BUILD_RULEBOOK.md` (v2.1) — all of it.** It overrides older notes (section 12 lists what it replaced).
3. `docs/01_scope.md` and `docs/03_ticket_process.md` (deliverables incl. the driver change, the ticket steps, the hand-off texts, the closing criteria).
4. `docs/strategy/README.md`, then **S09, S10, S12 and S13** in full (S01-S08, S11 as the form needs them). Where S06-S08 give numbers, S10 says they are form-specific.
5. `docs/BUILD_ISSUES_LOG.md`: skim every F-number whose construct you will use; read F50-F77 and **F87-F103** completely.
6. The latest status entries and the tools of the closest completed ticket (YCREDITNOTEFORM, YFI_BANKTRANSFER without a wizard form; ZMMCG_PO_SF with one): `git show origin/<branch>:docs/legacy_grab/<form>_status.md`.
7. The company ABAP standards (memory `feedback_abap_coding_standards`: DIL naming, 7.4+, no INSERT / INTO CORRESPONDING, sorted tables).
8. The form's own evidence: legacy-grab `.md`, the raw export XML, **the wizard form of the same Smart Form and the legacy printouts if the client supplied them**.

## 2. Commitments you make by claiming (each is checked later)

- [ ] I will ask the client, in my first status entry, for the intake evidence (rulebook section 2), each question with its legacy default, and I will not invent geometry, wording or conditions. If the client cannot answer, I deliver version 1 exactly as the legacy design and list post-implementation steps (rulebook section 2a).
- [ ] Numbers come from the same form's wizard form and printouts, never from a sibling form or from font metrics.
- [ ] I will generate the layout and the interface additions from the export with a script that a rerun reproduces exactly.
- [ ] Business logic and variable text are prepared in the Initialization; the layout stays simple, default visible, readable in the Design View.
- [ ] ABAP I write follows DIL naming and 7.4+ syntax; legacy code stays verbatim; generated ABAP is interpreted and linted before it is pushed.
- [ ] Before every commit and every hand-off I run the ten re-check passes (rulebook section 8) and fix every failure.
- [ ] I state what only a render in the client's SAP can prove and I never write "done" before the client's result is in the status file.
- [ ] I respect the status-file gate: `WAITING_ON: operator` = stop; one manual step per hand-off; never force-push.
- [ ] Every lesson goes to `main` the same day (strategy, build-issues log with the next free F number, rulebook if a rule changes).
- [ ] One ticket per window, private clone outside OneDrive, I do not touch other windows' branches or the shared tools.
- [ ] I deliver the driver change for every live print program (S13): I check each candidate first, keep legacy lines verbatim, mark our lines `"BOLT`, and keep the Smart Form behind TVARVC `ZAB_ADOBE_SF_FALLBACK`.
- [ ] Every hand-off lists each object changed since the client's last confirmed activation (interface first) and says: switch the abapGit branch, untick deletions.
- [ ] I watch my branch and act on each client entry as soon as it arrives; I close the ticket only on the closing criteria (rulebook 9a), and I answer concerns after closing.

## 3. How to claim

```
node <BoltConsole>/tools/queue.mjs claim <your clone> <branch> "<your window name>" --ack <TOKEN>
```

`<TOKEN>` is the value of the last line of this file. Reading only the claim error message does not give it to you.

---
ACK-TOKEN: GATE-V2-20261012-RULEBOOK-S10-RECHECK10
