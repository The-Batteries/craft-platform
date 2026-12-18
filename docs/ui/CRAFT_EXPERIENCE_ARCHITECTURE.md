---
id: DOC-UI-EXPERIENCE-ARCHITECTURE
title: CRAFT Living Workspace Experience Architecture
category: architecture
status: Active
owner: Product Design & Frontend Architecture Board
updatedAt: 2026-12-18T07:05:00Z
planRefs: ["PLAN-2026-010"]
adrRefs: ["ADR-0011"]
corpusAnchors: ["QUR-042-038", "QUR-016-090", "QUR-002-282", "TAU-EXO-18-21"]
ontologyNodes: ["ONT-SHURA", "ONT-IHSAN", "ONT-KITABAH", "ONT-ITQAN"]
---

# CRAFT Living Workspace Experience Architecture

This document defines how CRAFT becomes a Living Workspace OS: one coherent product with five distinct surfaces, a single navigation model, explicit context, and an interaction philosophy that scales from a two-second invoice check to a multi-hour agent orchestration session. It is a specification for the next implementation phase; it does not claim that any proposed surface already exists.

## 1. Decision Summary

1. **One product, five surfaces**: Command Deck, Workbench, Canvas, Observatory, Studio. They share one shell, one destination registry, one inspector, and one visual language.
2. **The primary layout is the Command Shell with Adaptive Rail and Context Dock.** A narrow surface rail, an adaptive context rail, a main stage, and an on-demand inspector dock replace the current permanent right rail.
3. **The URL is the source of truth.** Surface, module, record, view mode, workspace, and inspector target are all addressable.
4. **Workspace is context, not decoration.** A workspace stores scope (model filters, pinned records, layout, agent set) and is applied to queries; the company remains the tenant boundary.
5. **Records stay first-class.** Tables, forms, invoices, CRM records, and business operations are never forced into a canvas.
6. **Addons extend through a typed registry**, not by editing the host app and not by injecting arbitrary DOM.
7. **Characters are a separate, optional layer** that never blocks data, reading, or input.

## 2. Evidence Base and What Changes

The [UI/UX audit](CRAFT_UI_UX_AUDIT.md) establishes the starting point. The architecture responds directly to its findings:

| Finding | Architectural response |
| :--- | :--- |
| F-01 Workspace is cosmetic | Workspace context contract applied by the Workbench and persisted in the URL |
| F-02 No addressable location | URL grammar and a surface registry (Section 9) |
| F-03 Duplicated navigation | One destination registry consumed by rail, palette, breadcrumbs, and inspectors |
| F-04 Two home experiences | A single Command Deck with role-aware emphasis |
| F-05 Decorative hero | Priority-first Command Deck layout |
| F-06 Persistent right rail | Selection-driven Context Dock |
| F-07 Token drift | Design Foundation owns every color; no raw hex in feature code |
| F-08 Accessibility gaps | Headless accessible primitives and a keyboard interaction contract |
| F-09 Desktop-first layout | Three layout modes with explicit breakpoints |
| F-10 Inconsistent surfaces | One surface hierarchy and accent discipline |
| F-11 Unstable terminology | A term catalog enforced by the registry |
| F-12 Tenant scoping gaps | All surface queries carry an explicit scope object |
| F-13 Unsafe command mutations | Navigation and mutation commands are separate command kinds |
| F-14 List scaling | Virtualized lists and server-side pagination |
| F-15 Asset/motion posture | A lazy character layer with budgets and reduced-motion parity |

## 3. Design Principles

1. **Record first, theatre second.** The business record, its state, and its next action are always more prominent than decoration.
2. **One destination, one place.** Every entity, screen, and action has exactly one canonical id and one canonical home; other appearances are views of it, not copies.
3. **Context is explicit.** The active company, workspace, record, and agent are always visible and always encoded in the URL.
4. **Progressive disclosure.** The first screen answers "what needs me now?"; depth appears on selection, not by default.
5. **Keyboard parity.** Every pointer interaction has a keyboard equivalent, and every composite widget follows WAI-ARIA patterns.
6. **Calm by default, loud by exception.** Color, motion, and character reactions are reserved for state changes that deserve attention.
7. **Fast on ordinary hardware.** Interactions respond within 100ms locally; heavy visual layers load lazily.
8. **Extensible without bypass.** Addons contribute through typed slots and metadata; the design system cannot be circumvented.
9. **Governed by evidence.** Every action that mutates business state is verifiable through an audit receipt (Kitabah), and consequential actions are consultative (Shura).
10. **Human-readable, agent-operable.** The same UI model is understandable to people and safely generatable by agents through a validated DSL.

## 4. The Five Surfaces

Each surface has one job, one default layout, and explicit boundaries. They are modes of one product: the same record can appear in the Workbench, be inspected in the Observatory, and be reasoned about in the Canvas without duplication.

### 01 - Command Deck

**Job**: orient the operator and route attention. It is the operational entry point, not a marketing hero.

**Answers in order**: What is at risk? What is in flight? Who is working? What can I do next?

**Primary objects**: Priority, Mission, Agent, Signal, Approval, Workspace summary.

**Home layout (top to bottom)**:

1. **Priority strip** - at most five ranked items requiring the current user (approvals, blocked workflows, failing gates, overdue finance, agent escalations) with a direct action each.
2. **Mission board** - active missions grouped by state (Running, Needs review, Blocked, Planned), each with owner, agent fleet, progress, and last event.
3. **Fleet status** - agents with state (idle, working, waiting for approval, paused, error), current objective, and a link to the inspector.
4. **Resource and health pulse** - treasury, receivables, utilization, subsystem health, rendered as compact instruments rather than a wall of KPI cards.
5. **Activity timeline** - recent business, agent, and system events, filterable, with a link into the Observatory.
6. **Quick actions** - context-aware commands (new record, run workflow, deploy agent, open gate) derived from permissions and current workspace.

**Must not be**: a static architecture diagram, a company brochure, or a duplicate of the Executive Overview.

**Role emphasis**: an executive sees financial and governance priorities; an operator sees queues and blocked work; both use the same components with different ranking.

**Exit paths**: any priority opens the relevant record or approval; any mission opens in the Workbench; any agent opens the inspector.

### 02 - Workbench

**Job**: do the operational business work across CRM, projects, finance, inventory, resources, people, documents, and billing.

**Core**: the existing metadata-driven record engine (`MetadataModelView`, `MetadataFormView`, `MetadataFormModal`, pivot/graph, chatter) preserved as the rendering core, wrapped in a workspace-aware frame.

**Layout**: context rail (workspace + module tree) | record stage (list, kanban, form, pivot, graph, schema) | Context Dock (record detail, chatter, relations) on selection.

**Domain mapping**:

| Business domain | Addon / model | Default view | Surface behavior |
| :--- | :--- | :--- | :--- |
| CRM | `addon-operations` (`relationships.account`) | List + Kanban | Pipeline stages, account 360 in the dock |
| Projects | `addon-workflow` (`workflow.pipeline`, `workflow.pipeline.step`) | Kanban + List | Mission linkage, step timeline |
| Finance | `addon-finance` (`finance.invoice`, lines) | List + Pivot | Approval queue, ledger drill-down |
| Inventory/resources | `addon-operations` (`resources.asset`) | List + Graph | Utilization, capacity |
| People | `addon-organization` (`organization.unit`) | List + Schema | Org tree, headcount |
| Documents | `ir.attachment` + file fields | List + Form | Preview in the dock |
| Communication | `addon-operations` (`communication.thread`) | List + Thread | Thread in the dock |
| Billing / subscriptions | `addon-finance` (extended) | Pivot + List | Revenue recognition |
| Agents | `addon-intelligence` (`intelligence.agent`) | List + Kanban | Fleet management |

**Rules**:

- The Workbench is the only surface allowed to be a dense CRUD environment.
- Every list keeps its view mode in the URL.
- Selection opens the dock; the dock never displaces the list on wide screens.
- Bulk actions state their scope ("3 selected") and their consequence.
- Row actions that mutate data require confirmation for destructive or financial operations.

### 03 - Canvas

**Job**: think and orchestrate visually: workflows, agent relationships, ontology, system architecture, planning, and connected business processes.

**Use it when** relationships or sequence matter more than fields.

**Substrates**:

1. **Workflow canvas** - pipeline steps as nodes with state, owners, and gates; editing a step opens the Workbench record in the dock.
2. **Agent orchestration canvas** - agents, tools, and approval checkpoints as a graph; edges carry permissions and budgets.
3. **Ontology canvas** - the 8-node Divine ↔ Enterprise ontology with enforceable controls as detail.
4. **Architecture canvas** - addon dependency graph and system topology, read-only in the first release.
5. **Planning canvas** - mission decomposition into tasks, with dependencies.

**Interaction**: pan, zoom, box-select, drag to connect where editing is permitted; a minimap; a node inspector in the dock; a breadcrumb back to the owning record.

**Rules**:

- Canvas is never the only way to do something. Every canvas object has a list/form equivalent.
- Editing is optimistic but verified: mutations flow through the same SDK and audit path as the Workbench.
- Large graphs are virtualized and rendered on demand.
- Read-only canvases are the default for architecture and ontology; editing is an explicit permission.

### 04 - Observatory

**Job**: establish and inspect evidence: usage metering, ledger, audit trail, service health, event streams, resource utilization, and analytics.

**Sub-surfaces**:

| Tab | Content | Source today |
| :--- | :--- | :--- |
| Ledger | Financial entries, recognized revenue, treasury movement | `finance.invoice`, `liveKpis` |
| Audit | Corpus-gated decisions and field change log with export | `AuditTrailView`, `craft_decision_audit`, `ir.audit.log` |
| Health | Subsystem status, latency, uptime, incidents | `observability.health` |
| Events | Live SSE stream with filters and pause | `/api/v1/events/stream` |
| Resources | Utilization, capacity, cost | `resources.asset` |
| Analytics | Pivot and trend views over records | `read_group`, `MetadataPivotGraphView` |

**Rules**:

- Observatory is read-mostly; the only mutations are incident resolution and exports.
- Every number shows its source and timestamp.
- Time ranges are explicit and preserved in the URL.
- Exports are reproducible and labeled with filters.

### 05 - Studio

**Job**: build and experiment: UI Builder, plugin builder, AI builder, visual composition, assets, and component experimentation.

**Sub-surfaces**:

1. **UI Builder** - compose screens from registered components and metadata; preview with real data; export a declarative screen definition.
2. **Plugin Builder** - scaffold an addon: manifest, models, navigation, commands, and UI slots, validated against the same contracts as hand-written addons.
3. **AI Builder** - define agent roles, tools, guardrails, budgets, and evaluation prompts; test against the corpus gate.
4. **Composition Lab** - isolate a component or token combination, compare variants, and record a decision.
5. **Asset Library** - governed icons, illustrations, character states, and sound cues with usage rules.

**Rules**:

- Studio output is a validated artifact (JSON DSL, addon scaffold, agent definition), never arbitrary code executed in the host.
- Every Studio artifact is reviewable as a diff before it is applied.
- Experiments are isolated from production data by default.
- Studio is permission-gated; the first release may ship it read-only or behind a feature flag.

## 5. Cross-Surface Object Model

One object model prevents five applications from appearing:

| Object | Definition | Appears in |
| :--- | :--- | :--- |
| Entity | A business record (model + id), e.g. an invoice | Workbench, Deck, Observatory, Canvas |
| Mission | A user-meaningful unit of work spanning tasks, agents, and records | Deck, Workbench, Canvas |
| Agent | An autonomous actor with role, tools, budget, and state | Deck, Workbench, Canvas, Studio |
| Artifact | A document, attachment, screen definition, or generated plan | Workbench, Studio, Observatory |
| Signal | An event, alert, metric, or audit entry | Deck, Observatory |
| Workspace | A saved context scope (filters, pins, layout, agents) | All surfaces |
| View | A named configuration of a surface (table, kanban, graph, timeline) | All surfaces |

Every object has a stable id, a canonical URL, a title, an owner (human or agent), and an audit trail. Surfaces render the same object differently; they never fork it.

## 6. Information Architecture and Navigation

### 6.1 Primary navigation

Five surfaces are the only top-level destinations:

`Deck` · `Workbench` · `Canvas` · `Observatory` · `Studio`

Everything else is a module, view, record, or inspector inside a surface. The current `NavSectionId` list becomes a **module registry** (business modules such as Finance, CRM, Workflow, Intelligence, Engineering, Communication, Integrations, Organization, Resources) mapped into surfaces rather than duplicated as top-level tabs.

### 6.2 Module-to-surface mapping

| Module (`NavSectionId` today) | Surface | Notes |
| :--- | :--- | :--- |
| `command-center` | Deck | Becomes the Deck home |
| `organization`, `resources`, `relationships`, `finance`, `communication`, `integrations`, `intelligence`, `engineering`, `workflow` | Workbench | Each is a module in the Workbench rail |
| `observability` | Observatory | Health tab |
| `governance` | Observatory | Governance tab (gates, plans, docs) |
| `audit` | Observatory | Audit tab |
| `corpus` | Canvas + Observatory | Ontology in Canvas; matrix/evaluator in Observatory |
| `admin` | Studio | System configuration and builders |

No module appears in two surfaces as a primary entry. Cross-links (for example a record opening the ontology node that governs it) are contextual, not navigation duplicates.

### 6.3 Navigation affordances

1. **Surface rail** - five icons with labels, always visible on wide screens.
2. **Context rail** - modules and saved views for the active surface, grouped by domain.
3. **Omnibox / command palette** - one search across destinations, records, agents, workflows, commands, and documents, ranked by context.
4. **Breadcrumb** - `Surface / Module / Record / Tab`, each segment addressable.
5. **Context Dock** - opened by selection; not a navigation mechanism.
6. **Back/forward** - browser-native, because the URL is authoritative.

### 6.4 Command taxonomy

Commands declare their kind so the UI can treat them correctly:

| Kind | Behavior | Example |
| :--- | :--- | :--- |
| `navigate` | Changes location only | "Open Finance" |
| `inspect` | Opens the dock | "Inspect agent Finance Agent" |
| `create` | Opens a create form | "New invoice" |
| `mutate` | Requires confirmation and shows consequence | "Advance release workflow" |
| `run` | Starts an agent or job with a visible budget | "Run treasury brief" |
| `configure` | Opens Studio or settings | "Edit agent guardrails" |

The current palette conflates these; the new contract separates them.

## 7. Workspace Semantics (Resolving F-01)

Two concepts must never be conflated again:

- **Company (tenant)**: the security and data boundary. It selects `x-craft-company-id`, RBAC, and row rules. It is chosen from the organization switcher and is part of the session context.
- **Workspace (context)**: a saved way of working inside a company. It stores:
  - `id`, `name`, `icon`, `companyId`
  - `defaultSurface` and `defaultModule`
  - `modelScopes`: per-model domain filters (for example `finance.invoice` where `status != Paid`)
  - `pinnedRecordIds`
  - `layoutPrefs` (density, dock width, list columns)
  - `agentIds` and `workflowIds` in focus

**Contract**:

```text
GET  /api/v1/workspaces
POST /api/v1/workspaces
PATCH /api/v1/workspaces/:id
GET  /api/v1/workspaces/:id/context
```

The Workbench sends `workspaceId` with list requests; the API composes the workspace domain with the user's domain and the security rules. The URL carries `?ws=<id>` so a workspace is shareable and restorable. Selecting a workspace changes the module tree, applied filters, pinned records, and dock defaults - visibly and immediately.

**Fallback rule**: until the backend implements workspace context, the workspace selector must be presented as a saved view of navigation and filters that genuinely applies client-side, or hidden. It must not display a highlight that implies data scoping it does not perform.

## 8. Layout Architecture

### 8.1 Recommendation: Command Shell with Adaptive Rail and Context Dock

```text
+--------------------------------------------------------------------------------+
| Top strip: org / omnibox / presence / notifications / profile                   |
+------+----------------------+--------------------------------+--------------------+
|      |                      |                                |                    |
| S    |  Context rail        |  Main stage                    |  Context Dock      |
| u    |  (modules, views,    |  (surface content:            |  (record detail,   |
| r    |   workspace tree)    |   table, canvas, timeline)     |   chatter, agent,  |
| f    |                      |                                |   inspector)       |
| a    |  200-240px           |  flexible                      |  320-420px         |
| c    |  collapsible         |                                |  on demand         |
| e    |                      |                                |                    |
| 64px |                      |                                |                    |
+------+----------------------+--------------------------------+--------------------+
| Status strip: sync state / active scope / gate status / keyboard hint              |
+--------------------------------------------------------------------------------+
```

**Why this layout**:

- It preserves the fast, familiar master-detail workflow that business records need.
- It makes the inspector a consequence of selection rather than permanent chrome.
- It scales from a 1280px laptop to a 4K wall display and collapses gracefully to tablet and phone.
- It gives Canvas and Observatory the full stage when the dock is closed.
- It is implementable incrementally on the existing shell without a rewrite.

**Trade-offs**:

- More regions than the current shell, so each region must have a strict purpose or it becomes noise.
- The dock needs careful focus management to avoid stealing focus from the stage.
- A surface rail plus context rail costs ~264px on narrow laptops; below 1280px the context rail collapses into the omnibox and breadcrumb.

### 8.2 Rejected layout alternatives

| Alternative | Why rejected |
| :--- | :--- |
| Keep `Topbar + Sidebar + Main + Right rail` | The permanent rail is the main space and attention competitor; it does not scale to five surfaces |
| Pure command-driven, no rails | Great for experts, poor discoverability for new users and for touch; retained as a mode, not the only model |
| Fully spatial infinite canvas as the home | Business operations (tables, forms, invoices) are slower on a canvas; Canvas is one surface, not the product |
| Tabs-only / browser-like | Does not express context, workspace, or the record-inspector relationship; scales poorly beyond a dozen destinations |
| Separate app per surface | Duplicates navigation, identity, design system, and data context - the exact incoherence this phase must prevent |

### 8.3 Responsive modes

| Mode | Width | Behavior |
| :--- | :--- | :--- |
| Wide | >= 1440px | Surface rail + context rail + stage + dock (docked) |
| Standard | 1024-1439px | Surface rail + stage + dock (overlay); context rail in a sheet |
| Compact | 640-1023px | Bottom or top surface switcher; stage full width; dock as a full-height sheet; tables switch to prioritized columns |
| Mini | < 640px | Single-column stage; dock and context as sheets; list rows become summary cards with a detail action |

The layout mode is derived from width and user density preference, not from device sniffing.

### 8.4 Density

Three densities (`comfortable`, `compact`, `dense`) are tokens, persisted per workspace. Business tables default to compact; Deck and Canvas default to comfortable.

## 9. URL Grammar and State

The router is intentionally small and declarative:

```text
/:surface/:module?/:recordId?/:tab?  ?ws=<workspaceId>&view=<mode>&q=<search>&filter=<...>&dock=<inspector>

Examples
/deck
/workbench/finance/fin-invoice-0027?view=form&dock=chatter
/workbench/relationships?view=kanban&ws=growth
/canvas/workflow/wf-release-080
/observatory/audit?range=7d&source=agent
/studio/ui-builder/screens/sales-desk
```

Rules:

- Unknown segments fall back to the surface home with a non-blocking notice.
- Filters are serialized deterministically so links are stable.
- The dock target is addressable but never required.
- Auth state is not encoded in the URL.

## 10. Interaction Philosophy: DISCOVER -> SELECT -> INSPECT -> ACT -> VERIFY

| Stage | Intent | UI contract | Keyboard |
| :--- | :--- | :--- | :--- |
| Discover | Find the object or command | Omnibox, context rail, Deck priorities | `Ctrl/Cmd+K`, `/` |
| Select | Choose without committing | List row, kanban card, canvas node, priority item | Arrows, `Enter` |
| Inspect | Understand before acting | Context Dock with detail, relations, chatter, audit | `Enter` opens dock, `Esc` returns |
| Act | Perform one explicit action | Inline primary action, form, approval | `Ctrl/Cmd+Enter` submits |
| Verify | See the consequence | Toast with receipt, audit entry, updated state | `Ctrl/Cmd+Z` where reversible |

**Invariants**:

1. Selection never mutates data.
2. Mutating actions always name the object and the consequence.
3. Every mutation returns a receipt (record id and audit reference) rendered in the UI.
4. Destructive actions are confirmable, reversible where possible, and never bound to a single unmodified key.
5. Loading, empty, error, and partial states are designed for every stage.

## 11. AI Agent Interaction Model

Agents are collaborators with visible state, not a chat sidebar:

1. **Agent identity** - name, role, department, provider, status, and a character expression (optional layer).
2. **Objective** - what the agent is working on, in one sentence, linked to a mission.
3. **Plan** - proposed steps before execution, expandable.
4. **Proposed actions** - each with model, operation, record, corpus score, verdict, and an explicit approve/apply control (existing `AgentInspectorDrawer` behavior, promoted to a first-class inspector).
5. **Evidence** - corpus citations, ontology nodes, risk notes, and the audit receipt.
6. **Budget and guardrails** - tokens, time, allowed tools, and escalation policy.
7. **Human checkpoint** - approval is a deliberate action with the proposal diff visible; never auto-applied.

Placement:

- Deck: fleet state and escalations.
- Workbench: agent column on records, agent actions in the dock.
- Canvas: orchestration graph and approval nodes.
- Observatory: execution history and audit.
- Studio: agent definitions and evaluation.

## 12. Character and Experience Layer Placement

Characters are a parallel layer with strict boundaries:

| Allowed | Prohibited |
| :--- | :--- |
| Agent status expression in the fleet list | Blocking dialogs or required steps |
| Optional onboarding coach marks | Covering data, forms, or tables |
| Small celebration after a verified completion | Animation during data entry or approval |
| Mascot in empty states and help | Character noise in audit, finance, or governance detail |
| Pixel/VFX accents in Deck and Studio | VFX on the Workbench record stage |

The layer is disableable per user, respects `prefers-reduced-motion`, and never owns focus.

## 13. Accessibility Contract

Target: WCAG 2.2 AA for all five surfaces.

1. All interactive elements are reachable by keyboard in a logical order.
2. Composite widgets implement WAI-ARIA patterns: dialog (focus trap, `Esc`, restore focus), combobox (active descendant), tabs (arrow keys, `aria-controls`), menu, listbox, grid.
3. Color is never the only carrier of status; icons or text accompany it.
4. Text and essential UI meet 4.5:1 / 3:1 contrast; tokens encode accessible pairs.
5. Target size meets the WCAG 2.2 minimum (24x24 CSS px) with a preferred 32px for primary controls.
6. Motion respects `prefers-reduced-motion`; no auto-playing motion exceeds 5 seconds without a stop control.
7. Live regions announce async results (agent completion, save receipt, error).
8. Zoom to 200% and reflow at 320px width remain usable.
9. Every icon-only control has an accessible name.
10. Accessibility regressions are caught by automated checks plus a documented manual keyboard script.

## 14. Performance Budgets

Measured on the CI reference machine and a mid-range laptop:

| Metric | Budget |
| :--- | :--- |
| Initial route JS (Deck) | <= 250 KB gzipped |
| Workbench route JS | <= 350 KB gzipped |
| Canvas/Studio lazy chunks | Loaded on entry, <= 600 KB gzipped each |
| Time to interactive on the Deck (local API) | <= 2.5s |
| Interaction response (filter, select, open dock) | <= 100ms |
| List scroll | 60fps with 200 rows; virtualization required beyond |
| Character layer | <= 150 KB initial, lazy, pauseable |
| SSE event ingestion | No main-thread block > 16ms per event |

## 15. Acceptance Criteria

The architecture is accepted when:

1. Five surfaces exist as routes with one shared shell and no duplicated primary navigation.
2. The URL restores surface, module, record, view, workspace, and dock after reload.
3. Selecting a workspace demonstrably changes the record domain, module tree, and pinned context (verified by a multi-workspace integration test).
4. The Deck answers "what needs me now" with at most five ranked priorities and a mission board, with no architecture hero above them.
5. Every Workbench list retains the six existing view modes and opens the dock on selection.
6. The Context Dock is closed by default and never reduces the stage below its minimum usable width.
7. Command palette entries are keyboard-navigable and mutating commands require confirmation.
8. All composite widgets pass the documented keyboard script and automated accessibility checks.
9. Raw hex colors and arbitrary color utilities in feature code are zero (enforced by a check).
10. Addons can register a module, a command, an inspector tab, and a canvas node type without modifying `apps/ops`.
11. Canvas editing flows through the same SDK and audit path as the Workbench.
12. Character layer can be disabled and respects reduced motion.
13. The five-surface shell builds and runs within the performance budgets above.
14. Existing metadata, addon, ORM, and SDK tests continue to pass unchanged.

## 16. Open Questions and Assumptions

1. **Workspace persistence**: assumes `WorkspaceSchema` can be extended with scope JSON and layout preferences; if not, a new `craft_workspace_context` entity is required.
2. **Addon UI slots**: assumes `AddonModule` can add an optional `ui` contribution without breaking existing addon contracts; the migration must be additive.
3. **Routing**: assumes a small internal router over `history.pushState` is sufficient; a framework router is not required.
4. **Canvas storage**: assumes canvas graphs can be persisted as JSON in an addon model rather than a new database.
5. **Studio scope**: assumes Studio is feature-gated in the first release and does not block the Deck/Workbench milestone.
6. **Mobile**: assumes mobile is for monitoring and approvals first, not full data entry.

## References

- [UI/UX Audit](CRAFT_UI_UX_AUDIT.md)
- [Visual DNA](CRAFT_VISUAL_DNA.md)
- [UI Technology Decision](CRAFT_UI_TECHNOLOGY_DECISION.md)
- [Implementation Roadmap](CRAFT_IMPLEMENTATION_ROADMAP.md)
- [ADR-0011: Five-Surface Living Workspace Experience Architecture](../adr/ADR-0011-five-surface-living-workspace-experience.md)
- [Metadata-Driven UI DSL](../metadata-ui-dsl.md)
- [Monorepo Architecture](../architecture.md)
- [Divine Corpus and Scoring Matrix](../divine-corpus-ontology.md)
