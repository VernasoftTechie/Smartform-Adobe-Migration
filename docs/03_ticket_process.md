# Ticket process — from "Commit" in Bolt to "Migration Completed"

Written **2026-12-03** from the tickets completed so far (YCREDITNOTEFORM, YFI_BANKTRANSFER). Each step below names:
- who acts;
- what is written into the status file;
- what has to be true before the next step.

Build rules are in `rulebook/ADOBE_FORM_BUILD_RULEBOOK.md`; this file is about the sequence and the communication.

## 0. Channels

| Channel | Direction | Rule |
|---|---|---|
| Status file `docs/legacy_grab/<form>_status.md` on the ticket branch | both | the only channel that releases work. Header: `STATUS`, `UPDATED`, `WAITING_ON`, `NOTE`, `STOP`, `CLAIMED_BY` |
| Bolt e-mail (v2.2.0) | Bolt → client | each Vernasoft update goes to the initiator (`CREATED_BY`) and everyone who answered on the ticket |
| Bolt e-mail (v2.2.0) | Bolt → Vernasoft | each client answer goes to the addresses on the Setup page (*Vernasoft e-mail addresses*), with the attachments (10 MB cap) |
| Branch watcher (`git ls-remote`, engineer side) | GitHub → window | the window acts on a client entry at once, without waiting for the user to ask. A client entry is authored *Vernasoft*; our commits are authored *VernasoftTechie* |

E-mail informs people. It never releases work: only the client's entry in the status file does. The GitHub Actions
e-mail workflow (`status-alert.yml`) was retired on 2026-12-03 and disabled for the repository. Older branches still carry the file,
but it does not run.

## 1. Queued (client)

1. The client selects the Smart Form on Bolt's *1 Smart Forms* tab and chooses **Commit**.
2. Bolt creates `vernasofttechie-<form>` and writes the status file (`STATUS: queued`, serial number, early complexity signal).
3. Bolt also writes the legacy grab `<form>.md`, the raw export `<form>.xml`, the SmartStyle exports and the reference files.

A failed send stays a draft in Bolt, and the job resends it.

## 2. Claim and intake (window)

1. Read the gate and the rulebook. Run `queue.mjs list`, then `claim ... --ack <token>`.
2. Use a private clone outside OneDrive, one ticket per window, and a distinct window name.
3. Read the export, the legacy grab and the driver candidates. Fill the S12 conversion map. Classify the form (A / B / C).
4. First status entry:
   - what the form contains, in the client's words;
   - the class;
   - **each intake question with its legacy default** (rulebook 2), so that "proceed" is a full answer;
   - the evidence wanted: the wizard form of the same form, a printout per variant, SE78 graphics.
5. Build the interface at the same time when it needs no answer. Interface first, always.

## 3. Hand-off 1 — interface (window → client)

Entry contents:
- what was built (interface only);
- what was checked (parity, lint);
- what is unproven (activation);
- the client's steps:
  1. optional, recommended (Bolt v2.4.0): on the migration page, **Check code** - Bolt syntax-checks the interface on the branch in the client system before anything is pulled;
  2. switch the abapGit repository to this branch, pull (package ZAB_ADOBE), and **untick any offered deletion**;
  3. activate `<FORM>_INT`;
  4. in SFP, create the empty `<FORM>_ADT` on that interface, activate it, then Stage / Commit / Push it to this branch;
  5. **I've done this — confirm**.

Header: `STATUS: waiting_manual`, `WAITING_ON: operator`.

**Code check entries (Bolt v2.4.0).** *Check code* writes a client entry to the status file:
- `Code check failed` — header becomes `STATUS: open_for_concerns`, `WAITING_ON: engineer`, NOTE cleared. The entry lists each object with ERROR / WARNING / OK, the line (interface: section and line, e.g. *Initialization line 2*) and SAP's message. The window treats it like a concern: fix on the branch, then ask the client to run the check again. The check stops at the first error per object, so expect a second round.
- `Code check passed` — header unchanged; information only. It does **not** release a WAITING_ON hand-off: only *I've done this — confirm* does.

## 4. Context and layout (window)

Released by the client's confirmation entry. Use the client's pushed empty form as the baseline: never edit it by hand, and never
pull an older file over it. Then:
1. Generate the Context and layout from the export (one generator; reproducible).
2. Run the re-check passes.
3. Render the layout once (scratch HTML at mm coordinates).
4. Self-score the build: 90 or more, or the hand-off waits.

## 5. Hand-off 2 — form (window → client)

- **List each object changed since the client's last confirmed activation, interface first** (F100).
- Each object comes with a check the client can see, for example "GV_LOGO in Global Data".
- Give the test cases (document numbers, variants, reprint) and say what only the preview proves.
- Client steps: switch branch, pull, untick deletions, activate (interface, then form), preview the listed documents, confirm or report.

## 6. Rework (both)

A report, question or change request releases the window:
1. Answer in the client's words: the cause, the fix, what is now proven.
2. Re-run the passes.
3. Hand off again with the object list (S09).

Repeat until the preview matches the legacy output.

## 7. Hand-off 3 — driver change (window → client)

Released by the client confirming the form preview. The driver change can also go with hand-off 2 when the form is class A.

1. **Check every candidate** (F102, F103):
   - it must be a real program, not a pasted method body;
   - an include must have a live main program.
   Record each one that is not a driver in the entry.
2. Change each live driver (S13). Store `docs/driver_change/<PROGRAM>.abap` (full source) and `<PROGRAM>.diff`.
3. Entry contents:
   - the programs, and which transaction / output type uses each;
   - the steps: *Check code* in Bolt first (v2.4.0: the new source is checked inside its main programs; a warning means the program in the system is not the one the change was made from), then open in SE38 / ADT, replace the source, check, activate, transport;
   - the TVARVC entry: create `ZAB_ADOBE_SF_FALLBACK` (type S) **without** a value for Adobe. LOW = Smart Form name switches back;
   - the unit-test steps: only when the client asks for them, or when the program is not obvious.

## 8. Close (window)

Released by the client's confirmation that the print program runs with the Adobe form.

- Final entry:
  - what is live;
  - the post-implementation steps (open points, unproven items, how to switch back);
  - "raise a concern any time".
- Header: `STATUS: completed`, `WAITING_ON:` (empty).
- Same day: lessons to `main`; the memory / ticket note updated.

## 9. After closing

The client can raise a concern on a completed ticket at any time. The watcher picks it up, and the window answers on the same
branch with the same rules. The status may go back to `open_for_concerns` / `in_progress` until it is solved.

## 10. Stop and re-process

- **Stop** (client, with a reason) pauses all work; no window acts until the client chooses **Resume**.
- **Re-process** (client selects the form again) creates a new serial and the branch `<prefix>-<form>-r<n>`. The old run is closed.

## Status values (Bolt labels)

| `STATUS` | Bolt shows | Typical `WAITING_ON` |
|---|---|---|
| `queued` | Queued | — |
| `in_progress` | In Progress | — |
| `interface_completed` | Interface Completed | operator |
| `waiting_manual` | Waiting – Manual Activity | operator |
| `layout_in_progress` | Form Design In Progress | — |
| `open_for_concerns` | Open – Awaiting Review | operator |
| `completed` | Migration Completed | — |
