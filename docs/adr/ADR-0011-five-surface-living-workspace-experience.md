---
id: ADR-0011
title: Five-Surface Living Workspace Experience with Command Shell, Adaptive Rail, and Context Dock
status: Proposed
date: 2026-12-18
owners: ["Product Design & Frontend Architecture Board", "Design Systems Engineering"]
planRefs: ["PLAN-2026-010"]
corpusAnchors: ["QUR-042-038", "QUR-016-090", "QUR-002-282", "QUR-067-003", "TAU-EXO-18-21"]
ontologyNodes: ["ONT-SHURA", "ONT-IHSAN", "ONT-KITABAH", "ONT-ITQAN", "ONT-MUHASABAH"]
extends: ["ADR-0003", "ADR-0004"]
---

# ADR-0011: Five-Surface Living Workspace Experience

- **Status**: Proposed
- **Date**: 2026-12-18
- **Plan Reference**: `PLAN-2026-010`
- **Extends**: `ADR-0003`, `ADR-0004`

## Context

The CRAFT Operations Console works, but its source-level audit found that it still behaves like a conventional administration dashboard. `activeWorkspaceId` is stored and highlighted without affecting any API request or record query (`apps/ops/src/App.tsx` lines 74 and 664-665, `apps/ops/src/components/LeftSidebar.tsx` line 234). There is no router or URL state, so no view is shareable or restorable, even though `server.ts` already serves the SPA for deep links. Navigation is duplicated across the sidebar, top bar, profile menu, command palette, Command Center, and view back buttons, and two competing home views exist. The right rail is permanently open, the Command Center leads with a hero instead of priorities, and there is no keyboard interaction model, no virtualized list, and no single source of color truth (631 raw hex values and 585 arbitrary Tailwind color utilities in feature code).

The business engine underneath - the addon kernel, ORM engine, SDK, metadata renderer, and design tokens - is sound and must remain compatible. CRAFT needs an experience architecture that makes the platform feel like a Living Workspace OS rather than a dashboard, without replacing React, Next.js-style SSR, the addon contracts, or `MetadataModelView`.

## Decision

Adopt a five-surface experience model inside one shared shell:

1. **Command Deck** - organization awareness, ranked priorities, missions, agent fleet state, resources, and recent activity.
2. **Workbench** - metadata-driven business operations (CRM, projects, finance, inventory, resources, people, documents, billing) preserving all six existing view modes.
3. **Canvas** - visual orchestration of workflows, agent relationships, ontology, architecture, and connected business processes.
4. **Observatory** - evidence and monitoring: usage metering, ledger, audit trail, service health, event streams, resource utilization, analytics.
5. **Studio** - creative and construction surfaces (UI builder, plugin builder, AI builder, composition, assets), feature-gated and declarative-only.

Support this with:

- **Command Shell + Adaptive Rail + Context Dock** as the single layout architecture. The rail holds surface modules and saved views; the stage holds content; the dock is a selection-driven inspector, closed by default.
- **One destination registry.** Each module has exactly one primary entry; cross-surface links are contextual, never duplicated navigation.
- **URL as source of truth** for surface, module, record, view mode, workspace, and dock target, using a small history-based router rather than a new routing framework.
- **Functional workspace semantics.** A workspace is a saved context scope inside the company tenant boundary; selecting it changes SDK query parameters, filters, pinned records, and dock defaults.
- **`DISCOVER -> SELECT -> INSPECT -> ACT -> VERIFY`** as the interaction philosophy for every surface.
- **Additive UI engine inside `@craft/ui`**: foundation, primitives, composition, layout, surfaces, metadata, inspector, interaction, character, and vfx modules, keeping `packages/ui` as the public entry point rather than creating many premature packages.
- **Technology stack**: React Aria Components for headless accessibility, Motion for animation, TanStack Virtual for large lists, a lazy-loaded `@xyflow/react` for Canvas, the existing Tailwind 4 tokens for styling, and Rive/PixiJS deferred until their triggers are met.

## Consequences

- **Positive**: Every view becomes shareable, restorable, and testable through its URL, resolving the workspace and navigation incoherence at the root.
- **Positive**: The five surfaces give distinct jobs-to-be-done one coherent product instead of five unrelated applications, while the shared shell, identity, and design system keep them unified.
- **Positive**: Preserving `MetadataModelView`, the addon contracts, the ORM engine, and the SDK means the experience layer evolves without destabilizing the business engine.
- **Positive**: Headless primitives and CRAFT-owned wrappers make the interface accessible and replaceable without a second design system.
- **Trade-off**: The Context Dock and adaptive rail add interaction complexity; they must be backed by focus management, minimum-width tests, and keyboard scripts to avoid harming usability.
- **Trade-off**: URL-driven state requires disciplined state ownership and migration of existing in-memory selection; every new view must declare its URL representation.
- **Trade-off**: Canvas and Studio are heavy; they are lazy-loaded, gated, and deferred behind milestones so the Workbench stays fast.
- **Risk**: Workspace scoping depends on the API composing workspace domains correctly; if `WorkspaceSchema` cannot store scope, a new workspace-context entity is required.

## References

- [Metadata-Driven UI Engine](0003-metadata-driven-ui-engine.md)
- [Centralized Design Tokens and Shared UI Library](0004-design-tokens-and-centralized-ui.md)
- [CRAFT Living Workspace Experience Architecture](../ui/CRAFT_EXPERIENCE_ARCHITECTURE.md)
- [CRAFT Living Workspace Visual DNA](../ui/CRAFT_VISUAL_DNA.md)
- [CRAFT Living Workspace UI Technology Decision](../ui/CRAFT_UI_TECHNOLOGY_DECISION.md)
- [CRAFT Living Workspace Implementation Roadmap](../ui/CRAFT_IMPLEMENTATION_ROADMAP.md)
- [CRAFT Living Workspace UI/UX Source-Level Audit](../ui/CRAFT_UI_UX_AUDIT.md)
