# Smart Form to Adobe Form Migration

Migration of SAP Smart Forms to Adobe Forms for S/4HANA on-premise (ADS live). Each form is one ticket,
driven from the client's **Bolt Console** (Bolt with Fiori, inside SAP). Every ticket delivers:

1. the **interface** (`<FORM>_INT`), with the same parameters, globals and Initialization code as the Smart Form;
2. the **form** (`<FORM>_ADT`), whose Context and layout print what the Smart Form prints today;
3. the **driver-program change**: each print program that calls the Smart Form calls the Adobe form
   instead. The Smart Form stays available as a fallback that can be switched on (TVARVC `ZAB_ADOBE_SF_FALLBACK`).

**Start here:** [docs/00_START_HERE.md](docs/00_START_HERE.md). It gives the reading order, the ticket
process and where each rule lives.

| Repository part | Content |
|---|---|
| `main` | rules, strategies and lessons (`docs/`), shared tools (`tools/`); no form objects |
| `vernasofttechie-<form>` branches | one ticket each: status file, legacy grab, interface, form, generator, checks, driver change |
| `src/` on `main` | the original legacy-grab report `ZSF2AF_R_LEGACY_GRAB` (pilot tool; Bolt's own legacy grab replaced it) |

Governance follows the Vernasoft Bolt Playbook (canonical copy in `VernasoftTechie/Employee-360`).
