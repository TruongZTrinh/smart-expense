> Current UI direction (2026-12-01): [redesign brief](design/UI_REDESIGN.md). The historical brief below explains the original implementation. Web overrides live in `apps/web/src/app/workspace-design.css`; native semantic colors live in `packages/core/src/index.ts`.

# Design brief

SmartExpense helps an individual record spending quickly and understand this month's remaining room. Primary tasks: quick entry, review a captured draft, check spending against a budget.

Considered a dense bank-style ledger and a spacious personal spending workspace. Selected the workspace: clear daily decisions with a full ledger one click away. The design research suggested glass and playful fonts; those were rejected because amounts and controls need predictable contrast and sober typography.

Identity: Manrope on web, system sans on native. Large tabular amounts, deep forest #185B46, mint #E7F3EC, slate #182D26, muted #596961, canvas #F6F8F7, border #DFE7E2. Orange marks spending; labels supplement color. Dark uses #111E19 / #1B2B23 with pale mint text. Charts have text summaries and legends.

Desktop: persistent narrow sidebar, a balance band beside monthly income/expense, wide spending chart, category budget column, recent ledger. Mobile: stacked content and five bottom tabs, Scan emphasized with its label. No decorative photography is needed for private financial records. Icons: Lucide, no external images or remote fonts.

Spacing 4/8/12/16/24/32/48; 12px controls radius, 20px panels. Controls >=44px web and 48dp mobile. Body 16px, secondary labels 14px. Breakpoints 640/900/1200. Only dialog and feedback transitions, 160–220ms; reduced motion respected. States: empty, working, validation, retry, duplicate, locked. All sample data must be explicitly labeled as demo data.
