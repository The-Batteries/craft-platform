---
id: DOC-UI-IMPLEMENTATION-ROADMAP
title: CRAFT Living Workspace Implementation Roadmap
category: strategy
status: Active
owner: Product Design & Frontend Architecture Board
updatedAt: 2026-12-18T07:18:00Z
planRefs: ["PLAN-2026-010"]
adrRefs: ["ADR-0011"]
corpusAnchors: ["QUR-002-282", "QUR-049-006", "QUR-083-001", "TAU-EXO-18-21"]
ontologyNodes: ["ONT-ITQAN", "ONT-MUHASABAH", "ONT-SHURA", "ONT-MIZAN"]
---

# CRAFT Living Workspace Implementation Roadmap

This roadmap turns the Living Workspace architecture into incremental, reversible milestones that preserve every existing metadata, addon, ORM, and SDK behavior. It is design-phase output: it defines sequencing, acceptance criteria, and rollback, but implements nothing itself.

## 1. Sequencing Principles

1. **Functional gaps before decoration.** Workspace context, URL state, and navigation coherence come before new visuals.
2. **One shell, incremental surfaces.** The existing application shell evolves route by route; no big-bang rewrite.
3. **Contracts stay stable.** `MetadataModelView`, `MetadataFormView`, `AddonModule`, the ORM engine, and the SDK are extended additively or not at all.
4. **Every milestone is shippable.** Each ends with green typecheck, tests, and governance, and can be reverted independently.
5. **Measured, not asserted.** Each exit criterion is a command, test, or counted metric.

## 2. Dependency Graph

| Milestone | Depends on | Unlocks |
| :--- | :--- | :--- |
| M0 Foundations | - | M1 |
| M1 Navigation and context | M0 | M2, M3 |
| M2 Command Deck | M1 | M4 |
| M3 Workbench and Context Dock | M1 | M4, M6 |
| M4 Observatory | M2, M3 | M7 |
| M5 Canvas | M3 | M7 |
| M6 Studio (gated) | M3 | M7 |
| M7 Consolidation and release | M4, M5, M6 | - |

## 3. Milestones

### M0 - Foundations: tokens, primitives, and quality harness

Scope: consolidate color and spacing into `@craft/design-tokens`; add the `@craft/ui` internal module structure (foundation, primitives, composition, layout, surfaces, metadata, inspector, interaction, character, vfx); wrap React Aria Components behind CRAFT-owned primitive APIs; add Motion for the shell; establish accessibility and visual-regression tests.

Deliverables:
- Token source of truth plus a check that fails on raw hex colors or arbitrary color utilities in feature code.
- Primitive wrappers for dialog, menu, combobox, tabs, table, and tooltip with keyboard tests.
- A test harness that can assert focus order and reduced-motion behavior.

Exit criteria:
- The color check reports zero violations in migrated files and the baseline count is recorded for the rest.
- Every primitive passes the documented keyboard script in automated tests.
- No existing test changes; all 38 current tests still pass.

Rollback: primitives are additive wrappers; reverting the milestone restores the previous imports without data changes.

### M1 - Navigation and context: one registry, real workspaces, URL state

Scope: build the destination registry (one entry per module, no duplicates across sidebar/topbar/profile/palette); implement history-based URL state for surface, module, record, view, workspace, and dock; make `activeWorkspaceId` functional by threading it through SDK list requests and workspace-scoped queries; remove the competing home views.

Deliverables:
- `apps/ops` route mapping from the URL grammar to surfaces.
- Workspace provider that sends `workspaceId` with list requests and updates the module tree, filters, and dock defaults on switch.
- A multi-workspace integration test proving record domains differ.

Exit criteria:
- Reloading any deep link restores the exact surface, module, record, view, workspace, and dock.
- Switching workspace changes the API query parameters and the rendered records in a test with two seeded workspaces.
- Exactly one destination exists per module in the navigation registry (asserted by a test over the registry).

Rollback: the URL layer can fall back to the previous in-memory navigation; workspace scoping is behind a single provider switch.

### M2 - Command Deck

Scope: replace the hero-first dashboard with ranked priorities (at most five), current missions, agent fleet state, resource availability, and recent activity. Add context-aware actions that deep-link into Workbench records.

Exit criteria:
- The Deck renders at most five ranked priorities from a deterministic ranking function with unit tests.
- Every Deck card links to a real Workbench destination.
- No decorative hero occupies space above the priorities on any breakpoint.

Rollback: the Deck is a route; the previous Command Center component remains reachable until the milestone is accepted.

### M3 - Workbench and Context Dock

Scope: keep all six metadata view modes; add TanStack Virtual to the list view; make selection open a right-hand Context Dock that is closed by default; add the inspector tab registry so addons can contribute tabs.

Exit criteria:
- List view handles 10,000 rows in a synthetic benchmark within the performance budget and keeps focus stable while scrolling.
- The Dock never reduces the stage below its minimum width, verified at 1280, 1024, and 768 px.
- An addon can register an inspector tab without editing `apps/ops`.

Rollback: the Dock is a progressive enhancement; disabling it returns to full-width stage.

### M4 - Observatory

Scope: consolidate usage metering, ledger, audit trail, service health, event streams, resource utilization, and analytics into one evidence environment with a shared time range and filter model. Fix the company-scoping gap in `AddonKernel.getDashboardSnapshot` before surfacing health data.

Exit criteria:
- Every Observatory query is company-scoped, verified by a cross-company test.
- The event stream is virtualized and supports pause, filter, and export.
- Audit rows link to the record and user that produced them.

Rollback: each panel is a module; individual panels can be hidden without affecting others.

### M5 - Canvas

Scope: lazy-load React Flow; implement the node-type registry so addons can contribute node renderers; persist graphs as JSON through the SDK and audit path; provide a keyboard-accessible list/tree of the same graph.

Exit criteria:
- The Canvas chunk does not load on Workbench or Deck routes (verified in the build output).
- Every graph edit produces an audit entry through the same SDK path as Workbench mutations.
- A keyboard user can list, select, and rename every node without a pointer.

Rollback: Canvas is a separate route with its own chunk; removing the route leaves all business functions intact.

### M6 - Studio (feature-gated)

Scope: UI Builder, plugin builder, AI builder, visual composition, asset management, and component experimentation, gated behind a feature flag. Output is declarative configuration only: no arbitrary code execution and no uncontrolled DOM.

Exit criteria:
- Studio output is a validated declarative schema, never raw HTML or script.
- Generated screens render through the same `@craft/ui` primitives as hand-written screens.
- The flag is off by default in production builds.

Rollback: feature flag off restores the previous release exactly.

### M7 - Consolidation and release

Scope: remove dead components and duplicate navigation, complete character layer states, run the full accessibility and performance suite, and update documentation and the docs index.

Exit criteria:
- All fourteen acceptance criteria from the experience architecture pass.
- No duplicate destination remains in the registry.
- Bundle and interaction budgets are met on a mid-range laptop profile.

## 4. First Vertical Slice (validate before scaling)

**Slice: URL-addressable Workbench with real workspace context and Context Dock.**

Flow: open `/:surface/workbench/:module/:recordId?ws=<id>&view=list&dock=record`; the workspace changes the record domain; selecting a row opens the Dock with record detail and one addon-contributed tab; every step is keyboard-operable and restorable after reload.

Why this slice:
- It fixes the two P0 findings (cosmetic workspace, no URL state) first.
- It exercises the hardest integration points: SDK scoping, metadata list, dock, addon tab registry, and accessibility.
- It validates the shell and primitive layer without committing to Canvas or Studio.

Definition of done: M1 and M3 exit criteria pass for one module (CRM) with two workspaces seeded, and the slice ships behind a flag while all other modules keep the current behavior.

## 5. Risk Register and Rollback Strategy

| Risk | Likelihood | Impact | Mitigation | Rollback |
| :--- | :--- | :--- | :--- | :--- |
| Workspace scoping changes existing record counts | Medium | High | Seed two workspaces in tests; compare counts against the current API | Provider switch returns the unscoped query |
| Dock crowds small screens | Medium | Medium | Minimum stage width test; dock overlays below 1024 px | Dock off by default restores full width |
| Virtualized table breaks keyboard focus | Medium | High | Explicit focus tests and `aria-rowindex` handling | Disable virtualization per view flag |
| Canvas bundle leaks into the main chunk | Low | Medium | Route-level lazy loading asserted in build output | Remove Canvas route |
| Addon contract extension breaks third-party addons | Low | High | Additive optional fields only; contract tests | Addon UI fields optional and ignored when absent |
| Token migration causes visual regressions | High | Low | Visual regression snapshots per surface | Tokens keep old values until the snapshot is accepted |

## 6. Acceptance Gates per Milestone

Each milestone must pass `npm run lint` (typecheck), `npm test`, `npm run govern:check`, and `npm run docs:index:check` before review, and `npm run gate:ci` before merge. Any milestone that changes Markdown re-runs `npm run docs:index`. No milestone may reduce the existing test count of 38 without an explicit, reviewed justification.

Baseline evidence for this roadmap (2026-12-18): `npm run gate:local` passed in full, and `npm run gate:ci` passed governance, typecheck, all 10 test suites, and the production Vite build; the dependency audit check could not execute because `bun` is not installed in this environment (`spawnSync bun ENOENT`) and is recorded as not executed rather than passed.

## 7. Explicit Non-Goals

- No framework migration (React stays).
- No Next.js, no SSR migration.
- No replacement of `MetadataModelView`, `MetadataFormView`, `AddonModule`, the ORM engine, or the SDK.
- No second design system.
- No business logic moved into the frontend.
- No arbitrary code execution in Studio.

## References

- [CRAFT Living Workspace Experience Architecture](CRAFT_EXPERIENCE_ARCHITECTURE.md)
- [CRAFT Living Workspace Visual DNA](CRAFT_VISUAL_DNA.md)
- [CRAFT Living Workspace UI Technology Decision](CRAFT_UI_TECHNOLOGY_DECISION.md)
- [CRAFT Living Workspace UI/UX Source-Level Audit](CRAFT_UI_UX_AUDIT.md)
- [Five-Surface Living Workspace Experience](../adr/ADR-0011-five-surface-living-workspace-experience.md)
