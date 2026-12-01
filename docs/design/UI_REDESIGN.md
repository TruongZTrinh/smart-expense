# SmartExpense UI redesign brief

Audience: individuals recording everyday spending in Vietnam. Primary tasks: add a transaction, confirm a capture draft, understand monthly spending, manage accounts. Preserve all routes, encrypted persistence, imports, backups, localization, capture processing and native integrations.

## Direction and review before implementation
Considered (A) a bright, card-led overview and (B) a grounded ledger with a forest navigation rail and grouped financial summaries. Choose B: it distinguishes navigation from private records and makes amounts easier to scan without turning the product into a trading terminal. Retain the existing local Manrope family and forest identity; no new font or decorative dependency.

The first UI Pro Max search recommended a marketing demo, glass and handwriting. Those are inappropriate to this task; rejected. A narrower financial-dashboard product search verified dense, accessible data grouping. Adopt selective density, explicit values and text labels, rather than trading colors or a dark-only interface. Existing hash links remain appropriate for in-page application destinations.

Palette: canvas #F2F5F4, paper #FFFFFF, ink #17392E, forest #185B46, secondary #53665D, boundary #D4DFD8. Dark canvas #101D18, paper #1A2C23, ink #EDF5EF, secondary #B7C8BE. Warm spending accents remain semantic. Navigation uses forest and pale mint with separate contrast pairs.

Type: Manrope body 14–16; supporting text 12–14; headings 20/30; balance 32–40. Tabular figures. Controls 44px minimum, 48dp native. Spacing 4/8/12/16/24/32; radius 8 controls, 12 panels, 16 dialog. No repeated floating shadows.

Desktop: labelled forest rail | heading + add action | period | grouped balance/income/expense | spending + budget | ledger + category breakdown. Phone: header, heading/action, stacked balance, paired income/expense, chart and budget, ledger, five labelled tabs. Tablet retains visible navigation labels. All content left aligned except chart summaries and ring.

One characteristic element: a restrained forest rail with an inset active navigation row. Financial content stays quiet. No imagery required; Lucide and original code-based brand only. No new external asset requests.

Interaction improvements: month context instead of duplicate navigation tabs; month-specific pending-review shortcut; keyboard-visible focus, focused main region after navigation, readable controls, scrollable contained dialogs, chart table alternative. Demo stays explicitly labelled. Native adopts matching surface/radius/type hierarchy without changing adapters.

QA: capture baseline then actual 360/768/1440 browser screenshots, both themes, all destinations, transaction dialog, empty filters, Vietnamese and keyboard/reduced-motion checks. Run existing core/browser tests, typecheck and both builds. Native rendered QA requires a connected device and is reported separately. Self-review is used; no independent agent was requested.


## Composition sketches

A: bright card-led workspace (rejected: weak grouping)
```
[ light navigation ] [heading                     +add]
                    [balance] [income] [expenses]
                    [chart            ] [budget ]
```
B: forest rail and grouped ledger (implemented)
```
[brand / forest] | heading                    +add
[labelled nav  ] | month context            picker
[              ] | [balance | income | expenses]
[privacy       ] | [spending + data] [budget    ]
[vault         ] | [recent ledger ] [categories]
```
The strongest color belongs to orientation, while a single border groups related figures. On phones the summary wraps before amounts shrink, and navigation stays labelled.
