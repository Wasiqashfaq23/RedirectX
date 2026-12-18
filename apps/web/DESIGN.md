# RedirectX workspace

The workspace is used on daylight desktops for frequent link operations, with quick checks on phones. Public pages keep their existing separate visual system.

## Direction contract

**THESIS**
RedirectX is a link operations desk organized around destinations and next actions. It refuses the default grid of boxed metric cards: users should scan links, spot what needs attention, and copy or edit without opening a stack of panels.

**OWN-WORLD**
Cool near-white canvas, deep blue-black text, cobalt for primary actions and selected navigation, and semantic green, amber, and red for status. Data is aligned by columns and separated with hairlines; surfaces stay open unless a dialog, menu, or form needs containment.

**STORY**
Show the current section, its useful controls, and real data states in that order. Make creating, copying, and inspecting a short link direct. Keep empty, loading, disabled, and failure states explicit and recoverable.

**FIRST VIEWPORT**
A compact left rail and slim context bar frame a full-width page. The heading and primary action share one line. Overview leads with a compact traffic summary and recent-link rows; Links leads with search/filter controls and a dense, readable list. Status and row actions remain visible without opening detail panels.

**FORM**
Code-led list-first workspace, chosen for fast scanning and direct operations; seed:eb365acceceb9534.

**FINISH**
unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Implementation

Use a system UI face with tabular numerals for data. Keep the default theme light while honoring explicit saved appearance preferences. Prefer typography, whitespace, and alignment over nested cards. Use restrained borders only to distinguish controls and group table rows. Keep contrast at WCAG AA, focus indicators visible, labels explicit, controls comfortable on touch screens, and reduced-motion preferences respected.
