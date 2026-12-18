---
id: DOC-UI-UX-AUDIT
title: CRAFT Living Workspace UI/UX Source-Level Audit
category: audit
status: Active
owner: Product Design & Frontend Architecture Board
updatedAt: 2026-12-18T07:00:00Z
planRefs: ["PLAN-2026-010"]
adrRefs: ["ADR-0011"]
corpusAnchors: ["QUR-016-090", "QUR-067-003", "QUR-049-006", "INJ-LUK-14-28"]
ontologyNodes: ["ONT-IHSAN", "ONT-ITQAN", "ONT-TABAYYUN", "ONT-MUHASABAH"]
---

# CRAFT Living Workspace UI/UX Source-Level Audit

This audit inspects the current `main` checkout of `craft-platform` (commit `61128ca`, working tree containing only a modified `bun.lock`) against the requirement to evolve the Operations Console into a distinctive Living Workspace OS. Every finding below is traceable to a source file. Where a conclusion is inferred rather than executed, it is labelled as an inference.

## 1. Method and Verified Baseline

Read-only commands were executed on 2026-12-18 (UTC):

| Check | Command | Result |
| :--- | :--- | :--- |
| Typecheck | `node node_modules/typescript/bin/tsc --noEmit` | Pass (exit 0, no diagnostics) |
| Unit/integration tests | `npx tsx --test` over the 10 canonical suites | Pass, 38/38 tests |
| Governance | `npm run govern:check` | Boundaries, Plan/Task schema, docs schema audit, secret scan, and corpus scoring pass; Docs Index drift check fails (29 stale hashes) |
| Docs Index | `npm run docs:index:check` | Fail: pre-existing drift; index must be regenerated |
| Vite production build | `npm run build` | Not executed in this phase (design-only boundary); reserved for the implementation phase |
| Browser/visual regression | Playwright | Not present in the repository; no visual tests exist |

The docs drift is pre-existing (the index was generated at `2026-12-18T04:27:42Z` and files changed afterwards), not caused by this audit. It is repaired at the end of this phase by regenerating the index after the new documents are added.

## 2. Workspace Inventory

Verified counts: `apps/ops/src` is 8,543 lines across 22 source files; `packages/ui/src` is 3,226 lines; `packages/contract/src` is 1,922 lines. Seven addons boot through the kernel.

| Addon | Domain models registered | Nav sections |
| :--- | :--- | :--- |
| `addon-base` | `observability.health` plus `ir.*`/`res.*` system tables | `command-center`, `observability` |
| `addon-organization` | `organization.unit` | `organization` |
| `addon-operations` | `resources.asset`, `relationships.account`, `communication.thread`, `integrations.connector` | `resources`, `relationships`, `communication`, `integrations` |
| `addon-finance` | `finance.invoice`, `finance.invoice.line` | `finance` |
| `addon-workflow` | `workflow.pipeline`, `workflow.pipeline.step` | `workflow` |
| `addon-intelligence` | `intelligence.agent` | `intelligence` |
| `addon-engineering` | `engineering.job` | `engineering` |

Synthetic dedicated views live in `apps/ops/src` rather than in addons: `corpus`, `governance`, `audit`, and `admin`.

## 3. Source-to-Feature Traceability Matrix

| Capability | Source of truth | Verified behavior |
| :--- | :--- | :--- |
| Application shell | `apps/ops/src/App.tsx` | Top bar, left sidebar, main area, conditional right rail; no router |
| Navigation state | `App.tsx` (`activeNav`), `LeftSidebar.tsx` | Single `NavSectionId` string; dedicated views render by `if/else` |
| Workspace selector | `App.tsx:74`, `LeftSidebar.tsx:234` | Selection only changes sidebar highlight (see finding F-01) |
| Command palette | `OpsModals.tsx:38`, `dashboardLogic.ts:searchOpsCommands` | Flat filtered list; no arrow-key active option |
| Metadata list/form/kanban/pivot/graph/schema | `packages/ui/src/metadata/MetadataModelView.tsx` | Six modes rendered from `ModelMetadata.view.supportedModes` |
| Metadata form modal | `MetadataFormModal.tsx` | Declarative create/edit modal for addon models |
| Pivot/graph aggregation | `MetadataPivotGraphView.tsx` | Reads `read_group` data; bar or stacked totals |
| Chatter and field audit | `ChatterAuditPanel.tsx` | Docked per-record timeline with audit diffs |
| AI agent inspector | `OpsModals.tsx` (`AgentInspectorDrawer`) | Live agent run, proposed ORM actions, corpus verdict |
| Command Center | `CommandCenterStage.tsx` | Hero architecture diagram, engineering strip, workflows, health gauge, metrics |
| Executive mode | `ExecutiveOverview.tsx` | KPI strip, agent fleet, workflows, recent decisions |
| Governance console | `GovernanceView.tsx` | Gates, Plan/Task browser, docs schema audit |
| Divine Corpus console | `CorpusView.tsx` + `components/corpus/*` | Matrix, corpus explorer, ontology graph, evaluator |
| Audit trail | `AuditTrailView.tsx` | Decision audits and field change log with CSV/JSON export |
| Administration | `AdminConsoleView.tsx` | `res.users`, groups, ACLs, rules, sequences, crons, attachments, modules |
| Design tokens | `packages/design-tokens/src/index.ts`, `tokens.css` | Palette, typography, chamfer geometry, hazard stripes, grid background |
| Shared primitives | `packages/ui/src/primitives/*` | `CraftHexLogo`, `Sparkline`, `PanelShell`, `RadialGauge`, `ModalFrame` |
| Metadata contracts | `packages/contract/src/types.ts` | `NavSectionId`, `ModelMetadata`, `FieldMetadata`, `ViewMode`, `WorkspaceDto` |
| Client gateway | `apps/ops/src/lib/apiClient.ts` -> `packages/sdk` | All network calls funnel through `craftSdk` |
| Server SPA fallback | `server.ts:29-33` | Production serves `dist` with an index fallback, so deep links are already possible |

## 4. Critical Findings (Prioritized)

Priority is P0 (blocks the experience model), P1 (major usability or architecture gap), P2 (polish/consistency), P3 (exploratory).

### F-01 (P0) Workspace selection is cosmetic, not functional

- Evidence: `activeWorkspaceId` is initialized in `App.tsx:74` and passed only to `LeftSidebar` (`App.tsx:664-665`). `LeftSidebar.tsx:234` uses it solely for highlight styling. The API client's active company header is set from `activeOrgId` (`App.tsx:151`, `handleSelectOrg`), never from the workspace. No record query, navigation, or dashboard request consumes the workspace id.
- Consequence: "Company", "Engineering", "Finance" and other workspaces do not change data context. Users reasonably expect them to scope records, agents, and metrics, which makes the control misleading.
- Recommendation: Treat workspace as a real, persisted context scope in the Workbench: server-scoped domain filter on records, saved per workspace, reflected in the URL. Until the backend supports it, the control should not pretend to switch context.

### F-02 (P0) No addressable location model

- Evidence: `App.tsx` holds `activeNav`, `viewMode`, and `activeWorkspaceId` in React state only; `viewMode` is persisted in `localStorage` (`VIEW_MODE_KEY`). There is no router dependency in `package.json` and no URL synchronization anywhere in `apps/ops/src`.
- Consequence: No deep link to a record, no shareable workspace/view, no browser back/forward for navigation, and no way to restore a working set after reload. `server.ts` already falls back to `index.html`, so the missing piece is client-side routing only.
- Recommendation: Introduce URL as the source of truth for surface, module, record, and view mode, with a small router layer (see the architecture document).

### F-03 (P1) Navigation is duplicated across four regions

- Evidence: Modules exist in the left sidebar (`LeftSidebar.tsx`), the top bar (`TopBar.tsx` buttons for Corpus Matrix, Enterprise, Addons, plus menus), the profile menu (`TopBar.tsx`), the command palette (`searchOpsCommands`), the Command Center diagram (`CommandCenterStage.tsx` module cards), and back buttons inside dedicated views (`GovernanceView.tsx:144`, `CorpusView.tsx`, `AuditTrailView.tsx`, `AdminConsoleView.tsx`).
- Consequence: The same destination appears under different names ("Enterprise" vs "Governance", "Corpus Matrix" vs "Divine Corpus"), and users must learn several navigation systems that do not share state.
- Recommendation: One canonical destination registry (ids, labels, surface, icon, permissions) consumed by every navigation affordance.

### F-04 (P1) Two competing home experiences

- Evidence: `CommandCenterStage` and `ExecutiveOverview` both render for `activeNav === 'command-center'`, switched by `viewMode` (`App.tsx:727-767`), toggled from `TopBar` and the profile menu.
- Consequence: The product has two "homes" with different information hierarchies and different interaction models (diagram vs. briefing). Neither is a mission-oriented Command Deck.
- Recommendation: Merge into one Command Deck with role-aware emphasis (operator vs. executive) instead of two separate screens.

### F-05 (P1) The Command Center is a decorative hero plus KPI dashboard

- Evidence: `CommandCenterStage.tsx:230-438` is a large hero with a background photograph (`OPS_ASSETS.heroBackdrop`), a 3-zone topology diagram, and layer highlighting; the remaining sections are the engineering strip, workflows, health gauge, and metrics.
- Consequence: The most prominent area answers "what is this product?" rather than "what needs me now?". Critical priorities, missions, and fleet state are secondary or absent.
- Recommendation: Invert the hierarchy: urgent priorities and active missions first; system topology becomes an inspector, not the home page.

### F-06 (P1) Persistent right rail competes with the primary task

- Evidence: `RightRail` renders on every non-dedicated view (`App.tsx:868-878`) with agents and activity, at 292-308px from `xl` upward.
- Consequence: On metadata work screens the rail consumes horizontal space needed by wide tables while duplicating activity available in the Observatory/Audit surface.
- Recommendation: Convert the rail into an on-demand contextual inspector (agent, record chatter, activity) that is opened by selection, not permanently displayed.

### F-07 (P1) Design tokens are not the actual source of truth

- Evidence: 631 raw hex color occurrences and 585 arbitrary Tailwind color utilities (`bg-[#...]`, `text-[#...]`, `border-[#...]`) across `apps/ops/src` and `packages/ui/src`, with 71 distinct hex values, versus a token module that defines a much smaller palette. `#D4FF00` alone appears 249 times.
- Consequence: Visual drift is already present (multiple near-identical darks such as `#0D1019`, `#0D111C`, `#0F1421`, `#101420`), and themes or accessibility adjustments cannot be applied globally.
- Recommendation: Make tokens the only permitted color source, add a governance check for arbitrary color utilities, and encode semantics (surface, accent, status) rather than raw hex.

### F-08 (P1) Accessibility gaps in composite widgets

- Evidence: No `onKeyDown`, `tabIndex`, or `aria-activedescendant` handling exists anywhere in `apps/ops/src` or `packages/ui/src` (verified by fixed-string search). Modals declare `aria-modal="true"` (`Primitives.tsx:107`, `OpsModals.tsx:63`, `OpsModals.tsx:255`) but there is no focus trap or `inert` handling. The command palette is a flat list of buttons with no active-option model. Tabs use `role="tab"`/`aria-selected` without arrow-key navigation or `aria-controls`.
- Consequence: Keyboard and screen-reader users cannot reliably operate the command palette, tabs, or modal dialogs; focus can escape modals.
- Recommendation: Adopt headless accessible primitives for dialog, combobox, tabs, menu, and listbox; add keyboard interaction tests.

### F-09 (P1) Desktop-first responsive behavior

- Evidence: The sidebar is hidden below `lg` and replaced by a drawer (`LeftSidebar.tsx`), the right rail stacks below the main column under `xl` (`RightRail.tsx:98`), and the main content has no compact/tablet-specific layout. No `@media` rules exist beyond reduced motion (`apps/ops/src/index.css:41`).
- Consequence: Mobile and tablet use is a squeezed desktop layout; data-dense tables are not designed for narrow viewports.
- Recommendation: Define width-based layout modes (wide, medium, compact) with explicit behavior per surface.

### F-10 (P2) Inconsistent interaction and surface language

- Evidence: Mixed corner languages (rounded `rounded-lg` panels, chamfered `chamfer-sm` buttons, `rounded-full` avatars), inconsistent border colors (`slate-800/95`, `slate-700/80`, token hairlines), and accent overload (lime, cyan, magenta, amber, emerald all used simultaneously on one screen). `PanelShell` exists (`Primitives.tsx`) but most cards are hand-built `div`s instead of using it.
- Consequence: The interface reads as several design systems layered together rather than one product.
- Recommendation: Enforce one surface hierarchy and one accent-per-context rule; route all panels through shared primitives.

### F-11 (P2) Terminology is unstable

- Evidence: The same concepts are labelled differently: "Command Center"/"Command"/"Dashboard"/"Home"; "Executive"/"Executive Mode"/"Executive Overview"; "Enterprise"/"Governance"; "Corpus Matrix"/"Divine Corpus"; "AI Agents"/"Agent Fleet"/"Intelligence".
- Consequence: Users cannot form a stable mental model, and the command palette cannot match intent reliably.
- Recommendation: Publish a term catalog and enforce it in the destination registry.

### F-12 (P2) Tenant scoping gaps in the dashboard snapshot

- Evidence: `AddonKernel.getDashboardSnapshot` filters invoices, operations items, workflows, activities, workspaces, notifications and audits by company, but finds `healthSubsystems`, `agentRows` and `engineeringProviders` without a company filter (`AddonKernel.ts:1926-1960`).
- Consequence: In a multi-company deployment, health, agent and provider data can leak across tenants in the dashboard response.
- Recommendation: Scope every collection consistently to `env.companyId` (or `allowedCompanyIds`) and add a multi-company test.

### F-13 (P2) Command palette cannot express or scope actions

- Evidence: `searchOpsCommands` (`dashboardLogic.ts`) builds a flat list from models, workflows, and agents; selecting a workflow immediately advances it (`App.tsx:handleCommandSelect`), a state mutation disguised as navigation.
- Consequence: A command result can mutate business data without a confirmation step, and all results are equally weighted regardless of context.
- Recommendation: Separate navigation commands from mutating commands, require explicit confirmation for mutations, rank by context, and support keyboard selection.

### F-14 (P2) Performance scaling risks in large lists and streams

- Evidence: `webSearchRead` is requested with `limit: 200` (`App.tsx:refreshActiveModelRecords`), and `MetadataModelView` filters and sorts client-side over the returned set (`MetadataModelView.tsx:303-348`). The activity stream is capped at 25 entries server-side and sliced to 7 in the rail.
- Consequence: At 200 records the cost is moderate, but there is no virtualization, so larger limits or richer row content will degrade; there is also no server-side pagination contract in the UI.
- Recommendation: Adopt virtualized list rendering and server-side pagination before raising the limit; keep filtering semantics explicit.

### F-15 (P3) Asset and motion posture

- Evidence: Four large bitmap assets in `src/assets/images` (623KB-1.17MB each) plus a 1.16MB `public` image; motion is limited to Tailwind transitions/spinners, with a global reduced-motion override (`index.css:41`).
- Consequence: Heavy imagery affects first load; motion is incidental rather than a designed interaction layer; no character animation runtime exists.
- Recommendation: Introduce a lazy character/motion layer with budgets, keep bitmaps out of critical paths, and retain the reduced-motion guarantee.

## 5. Existing UI Primitive and Extension Inventory

| Layer | Exists | Gap |
| :--- | :--- | :--- |
| Design foundation | `@craft/design-tokens` (TS + CSS) | Not enforced; incomplete semantic scale |
| Accessible primitives | None beyond native elements | No dialog/combobox/tabs/menu/listbox behavior |
| Composition | `PanelShell`, `ModalFrame`, `RadialGauge`, `Sparkline`, `CraftHexLogo` | No button, field, badge, toolbar, table, or layout primitives |
| Layout engine | Hand-coded flex/grid in `App.tsx` | No named layout modes or surface frame |
| Surface registry | `if/else` in `App.tsx` | No declarative surface registry |
| Metadata renderer | `MetadataModelView` and friends | Strong; view state is local and not URL-addressable |
| Plugin UI extension | Addons contribute navigation and model metadata only | No sanctioned slot/extension API for addon UI |
| Contextual inspector | `RightRail`, `AgentInspectorDrawer` | Persistent rail rather than selection-driven inspector |
| Interaction system | Ad-hoc native events | No shared keyboard/focus/command model |
| Character and motion | Static mascot bitmap | No runtime, state model, or identity system |
| VFX adapter | None | None |

## 6. Metadata-Driven Rendering Capability Assessment

`MetadataModelView` is the strongest existing asset. It already renders six modes from declarative metadata, including relation smart buttons, attachments, chatter, filters, and sorting. It must be preserved, not rewritten. Its gaps are experience-level rather than capability-level: view state is local, the list is not virtualized, the toolbar is dense, and there is no extension slot for addon-provided widgets. The recommended evolution wraps it inside a Workbench surface with URL-addressable state and a contextual inspector, while extending `ModelMetadata` additively for extension slots.

## 7. Addon UI Extension Capability

Addons currently extend the product through `navigation`, `models` (metadata), `seed`, and model methods; there is no way for an addon to contribute a screen, a widget, a command, a visual icon, or a character without editing `apps/ops`. This is the main architectural limit on a five-surface experience: Canvas and Studio would otherwise have to live entirely in the host app.

## 8. Technical Debt Register

| ID | Debt | Severity | Suggested owner |
| :--- | :--- | :--- | :--- |
| D-01 | `App.tsx` is a 934-line monolith owning auth, data fetching, navigation, and modal state | High | Experience Engine |
| D-02 | Duplicated raw colors instead of design tokens | High | Design Foundation |
| D-03 | No URL/state persistence model | High | Experience Engine |
| D-04 | Workspace is a non-functional control | High | API + Workbench |
| D-05 | No accessible headless primitive layer | High | UI Primitives |
| D-06 | No virtualized data views or pagination contract | Medium | Metadata Renderer |
| D-07 | Dashboard tenant filtering is inconsistent | Medium | API |
| D-08 | No visual or interaction regression tests | Medium | Quality |
| D-09 | Large unoptimized bitmap assets | Low | Studio/Assets |
| D-10 | Inconsistent terminology and duplicated navigation | Medium | Product |

## 9. What Must Be Preserved

1. `MetadataModelView`, `MetadataFormView`, `MetadataFormModal`, `MetadataPivotGraphView`, and `ChatterAuditPanel` as the business-record engine.
2. The Odoo-style addon contracts (`AddonModule`, `defineModel`, `extendModel`, `seed`) and the ORM boundary.
3. `@craft/sdk` as the single network gate.
4. The Divine Corpus, ontology, and scoring consoles as first-class governed surfaces.
5. The existing chamfer/industrial visual identity and mascot presence, refined rather than discarded.
6. The monorepo boundary rules and the Local/CI gate discipline.

## 10. What Must Change

1. Workspace selection must become a real context scope, or be removed as a control.
2. Navigation must be centralized and URL-addressable.
3. The Command Deck must replace the hero/KPI duplication with priorities, missions, and fleet state.
4. The persistent right rail must become a contextual inspector.
5. Colors must come from tokens, and interactive widgets from accessible primitives.
6. Addons need a sanctioned UI extension contract so the five surfaces stay coherent.

## References

- [CRAFT Experience Architecture](CRAFT_EXPERIENCE_ARCHITECTURE.md)
- [CRAFT Visual DNA](CRAFT_VISUAL_DNA.md)
- [CRAFT UI Technology Decision](CRAFT_UI_TECHNOLOGY_DECISION.md)
- [CRAFT Implementation Roadmap](CRAFT_IMPLEMENTATION_ROADMAP.md)
- [ADR-0011: Five-Surface Living Workspace Experience Architecture](../adr/ADR-0011-five-surface-living-workspace-experience.md)
- [Monorepo Architecture](../architecture.md)
- [Metadata-Driven UI DSL](../metadata-ui-dsl.md)
