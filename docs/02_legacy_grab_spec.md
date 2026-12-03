# Legacy Grab — what's captured automatically vs. manually, and why

`ZSF2AF_R_LEGACY_GRAB` produces one markdown snapshot per Smart Form
(`docs/legacy_grab/<form>.md`). This is the source of truth Bolt reads before
designing any Adobe Form conversion mapping — never a description of the
form, the actual extracted facts. Driver programs listed here are **candidates**: each is checked before
the ticket's driver change is written (`docs/01_scope.md` §7, `docs/strategy/S13_driver_program_switch.md`).

## Update 2026-10-01 — increment C: real Context node shape per parameter

Built after `S04`'s blanket "never hand-author `CL_FP_CONTEXT`" was
overturned the same day — three disposable-branch rounds
(`vernasofttechie-ctxtest`, commits `8d71383`/`f930564`/`daa7f1e`) each
hand-authored a different Context node shape (flat scalar, table via
`CL_FP_LOOP`, structure via `CL_FP_STRUCTURE`) and each pulled clean,
zero errors. See `docs/strategy/S04_interface_hand_authoring_boundary.md`
for the full evidence and the proven build procedure.

Section 2d already gives the exact parameter order to drag/splice; the one
thing it didn't give was each parameter's real **shape** and, for a
structure or table, its real **field list**. Section **2e** closes that:

- For every parameter section 2d lists, resolves real RTTI on the real
  `TYPENAME` (extracted the same proven way as section 2c — never a direct
  `SELECT TYPENAME`, the column name is never hard-coded) via
  `CL_ABAP_TYPEDESCR=>DESCRIBE_BY_NAME`.
- Elementary → `CL_FP_DATA` (scalar), nothing further needed.
- Structure → `CL_FP_STRUCTURE`, every real field via `GET_DDIC_FIELD_LIST`
  (same call section 2c already uses for reference-field resolution).
- Table → `CL_FP_LOOP`/`CL_FP_LOOP_DATA`, row type resolved via
  `GET_TABLE_LINE_TYPE` then the same `GET_DDIC_FIELD_LIST` call.

**Deliberately does not trust FUPARAREF's own `PARAMTYPE` (I/E/T/C/X) to
answer this** — it's a calling-convention flag, not a DDIC kind. Confirmed
on the disposable test: `LT_PARAM` (`TYPE ZABTT_DCP_PARAM`, a real table
type) sat under `IMPORT_PARAMETERS` in the real pushed interface, same
`PARAMTYPE='I'` as a plain scalar — not under the classic
`TABLE_PARAMETERS` section at all. Only real RTTI on the real type name
tells you the truth.

## Update 2026-10-01 — increment B: resolve currency/quantity reference fields up front

Built after `ZCGSD_INVOICE_INT` needed three rounds to get its `SFPREF`
entries right (`BUILD_ISSUES_LOG.md` F50 — `KAWRT` was misclassified from
the client's own wrong reference, not from the field's real type). Section
**2c** of every snapshot now resolves this at legacy-grab time, before any
interface is built:

- Every `CURR`/`QUAN` field across the interface's custom table/structure
  types, found the same way section 2b already does (`get_ddic_field_list`
  on each type named in the interface).
- Its real DDIC reference field (`REFTABLE`/`REFFIELD` — the same `DFIES`
  columns ALV and table controls use for this exact purpose), read directly
  off the DDIC, never inferred from a client error or a similar field name.
- Whether a top-level interface scalar already covers it — by exact name
  match first, then by **domain match** (any existing scalar whose own DDIC
  datatype is `CUKY`/`UNIT`, even under an unrelated name — this is the
  mechanism that would have correctly resolved `ZCGSD_INVOICE`'s `LV_WAERK`
  automatically, since nothing in the interface is literally named `WAERS`).
- A clear `GAP` line, naming the DDIC type needed, when nothing covers it —
  so a missing global is discovered here, not after a client reports an
  abapGit error.

One part is **unconfirmed against a real system**: the domain-match step
depends on `CL_ABAP_ELEMDESCR->GET_DDIC_FIELD`, which this project hasn't
exercised before. It degrades to no result on failure rather than guessing —
if every field in a run reports `GAP` even for one you know has a reference,
that call likely failed silently; fall back to checking by eye until this is
confirmed on a real run, same discipline as `probe_form_storage`.

Reading this section is now mandatory before writing any `REFERENCE_FIELDS`
entry — never classify a field's `CURR`/`QUAN` kind from anything else (a
client's rejected reference, a similar-sounding sibling field, a hunch).

## Update 2026-09-25 — what was added (increment A + the XML reader)

Gaps found in the first real runs, and what now covers each:

| Gap | Now |
|---|---|
| Interface showed parameter **names** only | Section 2 prints every attribute FUPARAREF carries per parameter (`SELECT *` + reflection, no column name guessed). Section 2b expands every custom (Z/Y) type the interface names from its DDIC definition (fields, data element, type, length, decimals). |
| The driver NACE names was not extracted unless the text scan also found it (the ZSD_ATC failure) | `TNAPR-PGNAM` is always extracted (source, custom includes one level deep, dependency scan), and the custom function modules it calls get their interfaces read. Standard SAP programs are reported, not extracted. |
| No volume evidence | Section 4b counts `NAST` rows per application/output type: total, last 365 and 30 days, processed OK, first and last date. Untick `P_VOL` to skip on a very large NAST. |
| TNAPR matched by "form name appears in any column" (substring false positives) | Exact match on `SFORM` when the row has one; the old test only for rows without it. |
| Only `Z*` objects covered (a `Y*` form's style and drivers were invisible) | `P_PREF` and `P_PREF2` (default `Z` and `Y`) apply to form discovery, driver scan, include following and the SmartStyle sweep. |
| One failing form could end a 500-form run; sections 6 and 7 repeated the same probe | Per-form error isolation with a completed/failed count; the probe prints once. |
| Layout (windows, nodes, styles, graphics, conditions, embedded code, texts, languages) was fully manual | `tools/legacy_xml_to_snapshot.mjs` reads the SMARTFORMS "Utilities → Download" XML and writes `<FORM>_extract.md` and `.json` (below). |

### `tools/legacy_xml_to_snapshot.mjs` — the layout, read from the XML

```
node tools/legacy_xml_to_snapshot.mjs docs/legacy_grab/<form>.xml --out docs/legacy_grab --global docs/global_data
node tools/legacy_xml_to_snapshot.test.mjs      # self-test against ymmgrnnote.xml
```

No dependencies. Every fact is read from the XML, never inferred; unknown node kinds are printed with their raw code. It writes: header facts and SHA-256; the exact interface contract (standard parameters marked); global types, data and initialization coding; windows with geometry and borders; the full node tree (tables with per-line-type column widths and the bound internal table, templates, texts with paragraph format and every language, graphics, program lines) with each node's condition in readable form; distinct conditions (branches containing the constant `1 = 2` are flagged as possibly disabled); styles and graphics used, cross-checked against `docs/global_data`; every `&FIELD&` printed; and each block of embedded code with the database tables it reads, function modules and classes it calls, memory IDs, PERFORM lines and BREAK-POINT count, numbered `DEP-nn`.

What it cannot know (section 10 of its output says so): the driver/NACE/volume (from this report), SmartStyle definitions (a separate SMARTSTYLES download), graphic binaries, live documents.

Found while validating against `ymmgrnnote.xml`: window coordinates **are** present in the download (the hand-written snapshot said they were blank), and two header-window branches (`NA`, `EXCP_1100_TZ_1021`) contain `1 = 2` and can never print.

**Not yet automated:** the export itself. The download is still a manual GUI action per form. Increment B (a discovery mode to find the function module or class behind that menu entry) precedes automating it — no API name is guessed.

## Why some sections are automated and others aren't

Every past Vernasoft project that invented an SAP field, table, or API
signature paid for it in dead activation rounds (Bolt Playbook Appendix A10/A11).
Smart Forms carries the same risk one level up: a wrong table field is a
runtime miss, but a wrong **function module signature** hard-coded into a
report can be a **compile-time failure that blocks the whole object from
activating**, or — as happened with `SSF_FUNCTION_MODULE_NAME` in v0.4 — a
runtime type-conflict dump even when the parameter *name* is right (see
`docs/BUILD_ISSUES_LOG.md` F1). So this report only automates a read once the
underlying API is either extremely well-established, or — better — a pattern
**already verified and logged** by another Vernasoft project. Anything else
stays a clearly labelled manual section rather than a guess.

## Automated (Tier 1)

| Captured | How | Confidence |
|---|---|---|
| Form → generated function module | `CALL FUNCTION 'SSF_FUNCTION_MODULE_NAME'` (`FORMNAME` in, `FM_NAME` out) — converted to a fixed `CHAR30` local first (F1 fix) | high — the textbook Smart Form driver pattern, now dump-safe |
| Form list (optional auto-discovery) | `TADIR` where `PGMID = 'R3TR'`, `OBJECT = 'SSFO'` | best-effort — verify hit count against SE71 the first time |
| **Form interface** (import/export/tables/exceptions) | `SELECT parameter, paramtype FROM fupararef WHERE funcname = @fm AND r3state = 'A'` | **verified** — this exact pattern is already proven in `Utility-Class-and-Method/docs/00_engineering_log.md` A18, built precisely to avoid guessing a `FUNCTION_IMPORT_INTERFACE`-style signature |
| Driver-program candidates, **full source + one level of includes + dependencies** | Single pass over every Z*/Y* program's source (`READ REPORT`), checked against every form name at once (see performance note below). A match requires the form name within a bounded ±20-line window of an actual `SSF_FUNCTION_MODULE_NAME` call site (tightened 2026-09-25, see below — not just "form name anywhere in the file"). For every match: the program's **full source is downloaded to its own file** (`driver_<progname>.txt`); its `INCLUDE Z.../Y...` statements are followed **one level deep** (`extract_includes`) and those programs' sources extracted too; a plain substring scan (`scan_dependencies`, no regex) on the driver **and** its includes flags lines that reference another custom object — `CALL FUNCTION 'Z.../Y...'`, `CALL METHOD ZCL_.../YCL_...`, `NEW`/`TYPE ZCL_.../YCL_...`, `INCLUDE Z.../Y...`, external `PERFORM (Z.../Y...)` | **candidate only, cross-checked against NACE/TNAPR's PGNAM — see the correction below.** A window hit is plain ABAP text evidence, not proof of which variable value a call site actually passes at runtime. Dependency lines are raw evidence (the matching source line), not a parsed object name — deliberately, to avoid mis-extracting one. Include-following is bounded to one level so a chain can't run away |
| **Full prerequisite checklist** (section 11) | Static, always emitted — enumerates every category a Smart Form can depend on (SmartStyle, formats, graphics, SO10 texts, barcodes/fonts, languages, signatures, plus everything already automated above) with exact navigation per item | not automation — a completeness net so nothing gets missed in the manual pass |
| **Output determination (NACE)** | `SELECT * FROM tnapr` (no field-name guess in the `WHERE` — there isn't one) + a generic reflection-based dump (`dump_any`, via `cl_abap_typedescr`) that scans every column of every row for the form name; `PGNAM` is additionally extracted as the driver's authoritative identity (added 2026-09-25) | high — `SELECT *` needs no field names; RTTI reflection needs no assumed column names either; `PGNAM` is a standard TNAPR field |
| Snapshot delivery | `GUI_DOWNLOAD` to the local frontend | high — standard, ubiquitous |

## Still manual (Tier 2)

| Left manual | Why | How to capture it now |
|---|---|---|
| SmartStyle(s) used | Style/format lists live inside Smart Form's internal storage — no table-based or generically-reflectable read confirmed yet (unlike TNAPR, there's no simple flat table to `SELECT *` from) | SE71 → Form Attributes → Output Options, then SMARTSTYLES |
| Logos/graphics | MIME Repository object names live inside the form definition, not a simple table read | SE71 window tree → Graphic node, export via SE80 MIME Repository |
| Form outline (pages/windows/node types) | Same reason | Walk the SE71 navigation tree |

These live in section 6-8 of every snapshot. See the next section for exactly
what's needed to unlock automating them.

## Driver-identity correction (2026-09-25) — `ZSD_ATC`'s false positive

The original driver-candidate scan (`build_driver_index`) matched a program
as a form's driver if its source contained `SSF_FUNCTION_MODULE_NAME`
*anywhere* and the form's name *anywhere else in the file* — two
independent, whole-file substring checks. On `ZSD_ATC` this surfaced two
unrelated programs (each matched by coincidence) while completely missing
the real driver (`ZSD_DRIVER_ATC`, per NACE's own `TNAPR-PGNAM`), which
calls a wrapper routine rather than `SSF_FUNCTION_MODULE_NAME` directly —
logged in `docs/BUILD_ISSUES_LOG.md`'s ZSD_ATC section and F49.

**Fixed in `ZSF2AF_R_LEGACY_GRAB`** (not yet live-activation-tested — treat
as correct in design, unconfirmed in practice until run against a real
system, per this project's own S01 discipline):

1. `build_driver_index` now requires the form name within a bounded
   (±20-line) window of an actual `SSF_FUNCTION_MODULE_NAME` call site,
   instead of anywhere in the whole file. This alone rules out both of
   `ZSD_ATC`'s false positives. It still cannot prove the form name is the
   literal `FORMNAME` argument value — real call sites almost always pass a
   variable (see this report's own `RESOLVE_FM_NAME`) — so a window hit
   remains a **candidate**, never a confirmed driver.
2. `capture_output_determination` now also extracts `TNAPR-PGNAM` — NACE's
   own record of the driver, independent of and more authoritative than the
   source-text scan — and every snapshot's section 3 opens with a computed
   **MATCH / MISMATCH** line comparing the two, including a live `TADIR`
   existence check on the PGNAM value when it doesn't match any candidate
   the scan found. **This is what would have caught `ZSD_ATC`'s mismatch
   automatically, at generation time, instead of a human noticing days
   later.**

Read the MATCH/MISMATCH line first; the candidate list under it is
secondary evidence, not the answer.

## SSF_READ_FORM's interface — probed automatically, every run

`SSF_READ_FORM` (confirmed by the user as the likely form-read API) has its
interface probed **automatically as part of every normal run** — no separate
manual step. `capture_interface( 'SSF_READ_FORM' )` runs once at the top of
`run()` (not once per form) and the result is included as **section 5** of
every form's snapshot: parameter names + IMPORTING/EXPORTING/TABLES/CHANGING/
EXCEPTIONS kind, via the same `FUPARAREF` technique as section 2.

**Correction (2026-09-12, first real snapshot back — `Z_MM_PR_FORM`):**
`SSF_READ_FORM`'s real, probed interface is `I_FORMNAME`/`I_LANGUAGE`/
`I_ACTIVE` in; `O_CAPTION`/`O_VARTEXT`/`O_FMNUMB`/`O_FMNUMB_TEST`/`O_ACTIVE`/
`O_ADMDATA` out; **no `TABLES` parameter at all**. Every export field name
reads as header/admin metadata (description/caption, internal form number,
a test-variant number, an active-version flag, an "admin data" block) — not
a page/window/node/style/graphic layout tree. **This was not the API that
unlocks sections 6-8** the way earlier notes here assumed — it looks like
the equivalent of SE71's Form Attributes → General tab, not the Layout tab.
Smart Form layout has no confirmed **programmatic** read API the way
`TNAPR`/`FUPARAREF` do (those are flat config tables; a form's compiled
layout evidently isn't). Kept in every snapshot anyway (harmless,
occasionally useful for the description/version).

**Confirmed 2026-09-13 — there IS a real, non-programmatic path**:
**SE71/SMARTFORMS → Utilities → Download** (and the equivalent in
SMARTSTYLES for styles) exports the complete definition as XML
(`xmlns:sf="urn:sap-com:SmartForms:2000:..."`). Verified against
`Z_MM_PR_FORM`'s real export: root `<sf:SMARTFORM>`, one `<sf:WINDOW>` per
window with `<sf:NODE>` children (text/graphic/code/condition nodes),
`<sf:GRAPHIC><GKEYBDS><NAME>DANGOTE LOGO</NAME>...` for the logo (which
matched directly against the `STXBITMAPS` global sweep — the two mechanisms
tie together), and `<STYLE_NAME>ZSTYLE_PR_FORM</STYLE_NAME>` on every text
node (matching the SmartStyle's own `Utilities → Download` export). This is
a GUI action `ZSF2AF_R_LEGACY_GRAB` can't trigger — but its *output* is
real, complete, parseable data Bolt reads directly, same as everything else
in this project. Drop both exports (`<formname>.xml`,
`sfstyle-<stylename>.xml`) into `docs/legacy_grab/` alongside the `.md`
snapshot; sections 6-8 of the snapshot get filled from reading them, not
from a fresh SE71 walk-through.

**Worth investigating**: whether the function module behind "Utilities →
Download" can be called directly — would let `ZSF2AF_R_LEGACY_GRAB`
automate this export for all 500+ forms in one run, the way `P_GLOB`
already automates the style/logo sweep. Not yet found; the safe way to look
is the same `P_PROBE` pattern once a candidate name surfaces, not a guess
baked into static code.

See `docs/rulebook/ADOBE_FORM_BUILD_RULEBOOK.md` and `docs/03_ticket_process.md` for how the design
gets produced: Bolt reads the real XML to write a design spec; SFP's
**"Create Adobe Form by Migration"** wizard is still the *build* mechanism
(SAP's sanctioned tool, not a workaround) — but its output now gets
reviewed against real extracted data, not blind.

`P_PROBE` still exists as a general-purpose version of the same tool, for
any *other* unfamiliar FM this project needs to call later — fill it with a
function module name and the report introspects that FM's interface the same
way, writes it to `probe_<fmname>.txt`, and stops without running the legacy
grab.

## Per-form style/logo auto-match attempt (`probe_form_storage`)

At 500+-form scale, a per-form manual SE71 lookup for every form is exactly
the repeated-effort problem the Global Style Catalogue is meant to avoid —
so sections 6-7 also attempt an **automatic match**, not just a manual
fallback. `probe_form_storage` safely tries a short list of *unverified*
candidate DB tables (`STXFOBJECT`, `STXFATTR`, `STXFHEADER`, `SSFOBJ` — none
confirmed to exist) via `cl_abap_typedescr=>describe_by_name` **at runtime**,
inside a `TRY...CATCH cx_root`: a wrong guess is a caught exception and gets
skipped, **not an activation risk** — unlike a static `SELECT` against a
guessed table name (the `STXBITMAPS` risk below), which would fail the whole
program's activation if wrong. Any table that *does* resolve is read
generically (dynamic `SELECT *` + `dump_any`, so no column names are guessed
either) and scanned for the current form's name.

If none of the four candidates land, the snapshot says so and gives the
**one action that solves this for all 500+ forms at once**, not one at a
time: an ABAP debugger breakpoint set in SE71 at the point the SmartStyle
name loads (or a Basis/ABAP colleague doing the same) reveals the real
table/field definitively — a single 5-minute session, after which the real
table name replaces the guesses here and every remaining form gets matched
automatically, not manually.

## Global sweep (`P_GLOB`) — grab all styles/logos once, not per form

SmartStyles and SE78 graphics don't need per-form re-discovery the way a
form's own internal definition does — they're each independently enumerable
system-wide:
- **SmartStyles**: `TADIR` where `OBJECT = 'SSST'` (mirrors `SSFO` for
  forms) — best-effort, but zero risk: a wrong object-type guess just
  returns zero rows, it can't error.
- **SE78 graphics**: `SELECT * FROM stxbitmaps` — same safe `SELECT *` +
  `dump_any` reflection pattern already proven for `TNAPR`, so no column
  name is guessed. The table *name* itself is a best-effort guess (unlike
  `TNAPR`, not previously used in this project) — if wrong, the `SELECT`
  fails to activate, a clean fixable error, not a silent wrong answer.

Tick `P_GLOB` (instead of filling the per-form fields) and the report writes
`global_smartstyles.txt` and `global_logos.txt` to `P_PATH` in one pass,
then stops — does not run the legacy grab. Do this **once, up front**; see
`docs/global_data/README.md` for where the inventory is kept. Each
form's own section 6/7 then only needs one name looked up in SE71 and
matched against this inventory — not fresh research every time.

## OTF is not a design source — don't try to "redesign from OTF"

OTF is the **rendered print stream** for one specific document instance (real
data already merged in) — it does not contain the form's layout definition,
loops, conditions, or interface, so it cannot be used to reconstruct or
redesign a form. Its correct role is **validation, in Phase 2**: after the
pilot Adobe Form exists, run the *same* real document through the old Smart
Form with the SSF control parameter `GETOTF = 'X'` (captures
`JOB_OUTPUT_INFO-OTFDATA`), convert it to PDF via `CONVERT_OTF`, and diff it
visually against the new Adobe Form's PDF output for that same document. This
needs a real business document key per form, so it isn't something Phase 1a's
generic legacy-grab can supply — each snapshot's section 10 documents the
mechanism so it's ready to use once a pilot form is picked.

## Performance: the real bottleneck, and what was and wasn't done about it

The original build rescanned **every** Z*/Y* program's source **once per
form** — O(forms × programs) in redundant `TADIR` reads and `READ REPORT`
calls. That was the actual slow part, not a lack of parallel work processes.
Fixed in v0.5: `build_driver_index` does a **single pass** over every program
(checked against every form name in memory, which is cheap), so the cost is
now O(programs) once, not O(programs) per form.

**True multi-work-process parallel dispatch was investigated and deliberately
deferred**, not skipped:
- `GUI_DOWNLOAD` (and `cl_gui_frontend_services` generally) requires an active
  SAP GUI session and **cannot run inside a parallel/background work
  process** — only the data-gathering half of the work could be parallelized,
  the file-write to the frontend would still have to happen back on the main
  dialog process afterward.
- The existing shared framework for this (`ZCL_AB_V1_UT_BULK~run_parallel`,
  package `ZABAP_UTIL`) is the right tool for the data-gathering half — but
  inspecting its real implementation
  (`Utility-Class-and-Method/src/zcl_ab_v1_ut_bulk.clas.locals_imp.abap`)
  found that its documented `iv_context` parameter (meant to hand shared setup
  data, like a pre-built driver index, to every parallel work-process
  instance) is **never actually delivered** to the handler object — `do( )`
  stores it on the dispatcher but never passes it into
  `CREATE OBJECT lo_handler TYPE (mv_handler_class)`. Building a handler class
  around receiving that context would silently not work.
- Stacking a new global handler class + app-server staging + a fix to another
  project's shared framework onto the *same* round as several other unverified
  reads would break the Bolt Playbook's own increment-sizing rule (§4.3 —
  never batch several risky, unverified objects into one round). It's staged
  as the next increment instead, once Tier 1 automation here is confirmed
  working end to end.

## Workflow

1. Run `ZSF2AF_R_LEGACY_GRAB` (package `ZABAP_UTIL`) — Tier 1 sections fill
   themselves in; fill the Tier 2 sections of each downloaded `.md` while the
   form is open in SE71/NACE.
2. Drop the completed files into `docs/legacy_grab/` in this repo, commit, push.
3. Bolt reads the snapshots directly and produces the risk score and the
   Adobe Form design from them — never from a description; driver changes follow
   `docs/strategy/S13_driver_program_switch.md`.
