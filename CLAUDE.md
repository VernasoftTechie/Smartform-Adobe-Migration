# CLAUDE.md — Smart Form to Adobe Form Migration

## ALWAYS do this first

**Every window, every AI model, every session:** read `docs/rulebook/WINDOW_START_GATE.md` to its end, then
`docs/rulebook/ADOBE_FORM_BUILD_RULEBOOK.md` (v2.1), **before** claiming a ticket or touching a file. `queue.mjs claim`
needs the acknowledgement printed at the end of the gate. The full reading order is in `docs/00_START_HERE.md`.

Nothing is "done" before the client's SAP result is in the status file. Nothing is committed or handed off before the
re-check passes (rulebook section 8) are green.

## Project facts

- Target: **S/4HANA on-premise, ADS live**. Client: Dangote. Each client has its own migration repository; this one is Dangote's.
- Client-side console: **Bolt with Fiori** (repo `VernasoftTechie/Bolt_with_Fiori`, package `ZSFTAD_BOLT`). It:
  - creates the ticket branch;
  - writes the client's entries into the status file;
  - e-mails both sides on every update (v2.2.0).
- Form objects: `<legacy Smart Form name>_INT` (interface) and `_ADT` (form), package **ZAB_ADOBE**, on the ticket branch only.
- Driver changes: delivered as files in `docs/driver_change/` on the ticket branch (full source + diff). The client applies
  them in SE38 / ADT, because the drivers live in the client's own packages.
- Nothing about a form (interface, style, logo, driver) is invented. It comes from the legacy grab, the raw export or the
  client's evidence, or is confirmed live in the system.

## Working rules (details in the rulebook and `docs/03_ticket_process.md`)

- **Status-file gate:** `WAITING_ON: operator` = stop. Only the client's entry in the status file releases work, never a chat message.
- **Version 1 = the legacy design.** When the client cannot answer an intake question, the legacy behaviour is the default.
- **Interface and ABAP:**
  - the interface is preserved exactly (legacy typing, `LIKE` included);
  - legacy code stays verbatim;
  - our lines follow the DIL ABAP standards (7.4+, no INSERT / INTO CORRESPONDING, sorted tables).
- **Every ticket includes the driver change** (`docs/strategy/S13_driver_program_switch.md`):
  - legacy lines verbatim, added lines marked `"BOLT`;
  - Smart Form fallback through TVARVC `ZAB_ADOBE_SF_FALLBACK`;
  - check that a source-scan candidate is a real, live program before changing it (F102, F103).
- **Every hand-off:**
  - lists each object changed since the client's last confirmed activation, interface first (F100);
  - reminds the client to switch the abapGit branch and untick deletions, because all branches share package ZAB_ADOBE (F98).
- **The client hand-off is minimal:** the client pulls our interface and creates / activates / pushes the empty form. Context and
  layout are always ours.
- **Lessons go to `main` the same day:**
  - `docs/BUILD_ISSUES_LOG.md` with the next free F number (fetch first);
  - the strategy concerned;
  - the rulebook if a rule changes.
- **Commits:**
  - docs-only commits go to `main` through a temporary worktree;
  - never change another window's branch.
- No force pushes. Never read or use credential files.

## Commit trailer

```
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```
