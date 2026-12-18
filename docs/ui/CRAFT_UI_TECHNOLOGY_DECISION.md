---
id: DOC-UI-TECHNOLOGY-DECISION
title: CRAFT Living Workspace UI Technology Decision
category: specification
status: Active
owner: Frontend Architecture & Design Systems Engineering
updatedAt: 2026-12-18T07:12:00Z
planRefs: ["PLAN-2026-010"]
adrRefs: ["ADR-0011", "ADR-0004"]
corpusAnchors: ["QUR-002-282", "QUR-016-090", "QUR-067-003", "INJ-MAT-07-12"]
ontologyNodes: ["ONT-ITQAN", "ONT-MIZAN", "ONT-AMANAH", "ONT-TABAYYUN"]
---

# CRAFT Living Workspace UI Technology Decision

This document evaluates UI technology candidates against the actual CRAFT stack and selects one recommended stack for the Living Workspace initiative. No dependency is installed in this phase; installation belongs to the implementation plan referenced below.

## 1. Evaluation Baseline

The repository currently runs React `^19.0.1`, React DOM `^19.0.1`, Vite `^8.3.0`, Tailwind CSS `^4.3.3` with `@tailwindcss/vite`, TypeScript `^7.0.2`, `lucide-react` for icons, and Zod 4. The Operations Console (`apps/ops`) consumes `@craft/ui`, `@craft/design-tokens`, `@craft/contract`, and the client SDK. There is no router library, no animation library, no headless component library, and no virtualization library in the manifests.

Registration facts were queried from the npm registry on 2026-12-18 with `npm view` and are reproducible with the same command. Package versions, licenses, and modification dates move; treat the table in Section 4 as a snapshot and re-verify before installation.

Live web research was executed on 2026-12-18 for all six pillars of the strategic protocol; sources, findings, and resulting decisions are recorded in Section 8. Registry metadata remains the only evidence for package versions and licenses. Vendor and survey claims are attributed as reported, and interpretations are marked as hypotheses. Search-result snippets are the evidence; every source should be re-read before a decision that depends on an exact figure.

## 2. Category Discipline

Each candidate is exactly one kind of thing. Comparing a component library to an animation runtime produces meaningless scores, so the decision matrix is applied within categories and the final stack is assembled from distinct roles.

| Role | What it provides | Candidates found |
| :--- | :--- | :--- |
| Headless primitives | Accessible, unstyled behavior and ARIA state machines | React Aria Components, Base UI, Radix UI |
| Component library | Pre-styled, opinionated widgets and theming | Carbon, MUI, Ant Design, Polaris |
| Animation runtime | Declarative transitions and gesture-driven motion | Motion |
| 2D rendering engine | Canvas/WebGL scene graph for spatial surfaces | PixiJS with `@pixi/react` |
| Graph editor | Node/edge interaction model for workflow canvases | `@xyflow/react` |
| Character animation runtime | Interactive vector character playback | Rive React Canvas |
| VFX library | Pixel/visual effect helpers | `pixelfx` (not found), PixelArtUI (reference) |
| Design reference | Visual inspiration, not a dependency | Animata, PixelArtUI, Mekai UI |

## 3. Scoring Method

Twelve criteria are scored 0-5 per the task brief: React 19 compatibility, Vite compatibility, Tailwind 4 compatibility, license, maintenance activity, dependency and bundle impact, rendering performance, accessibility, SSR/client assumptions, integration complexity, architectural fit, and the resulting decision. For readability the matrix reports a weighted total over 100 using equal weights across the ten technical criteria, with license and maintenance folded into the total. Scores are judgments grounded in the registry facts and the repository's constraints; they are not benchmark measurements. The decision column is the authoritative output: **Adopt**, **Adapt**, **Research**, or **Reject**.

## 4. Verified Registry Snapshot

| Package | Version | License | Last modified | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `react-aria-components` | 1.23.0 | Apache-2.0 | 2026-12-02 | React 19 peer range; ~7.4 MB unpacked |
| `motion` | 15.0.3 | MIT | 2026-12-15 | React 19 peer range; ~1.1 MB unpacked |
| `@tanstack/react-virtual` | 3.15.3 | MIT | 2026-12-17 | React 19 peer range; ~67 KB unpacked |
| `@xyflow/react` | 13.1.0 | MIT | 2026-12-10 | React >=18 peer range; ~1.3 MB unpacked |
| `@rive-app/react-canvas` | 4.45.0 | MIT | 2026-12-18 | React 19 peer range; ~51 KB wrapper |
| `@pixi/react` | 9.0.0 | MIT | 2026-11-25 | Requires React >=19 and `pixi.js` ^8.2.6; ~10.7 MB unpacked |
| `pixi.js` | 8.23.0 | MIT | 2026-12-17 | ~80 MB unpacked including all builds and source maps |
| `pixelartui-react` | 0.4.46 | MIT | 2026-05-03 | Pixel-style component collection; design reference |
| `animata` | 1.1.0 | MIT | 2022-04-11 | Stale; last published four years ago |
| `@base-ui/react` | 1.9.0 | MIT | 2026-10-09 | Alternative headless primitive source |
| `@radix-ui/react-dialog` | 1.3.6 | MIT | 2026-12-17 | Per-component primitives |
| `@carbon/react` | 1.123.0 | Apache-2.0 | 2026-12-17 | Enterprise design system |
| `@mui/material` | 9.6.0 | MIT | 2026-11-23 | Enterprise design system |
| `antd` | 6.7.4 | MIT | 2026-12-14 | Enterprise design system |
| `@shopify/polaris` | 13.9.5 | SEE LICENSE IN LICENSE.md | 2026-11-18 | React 18-only peer range; custom license file |
| `pixelfx` | not found | - | - | No package with this name is registered |
| `@mekai/ui` | not found | - | - | No scoped package is registered; component-level review impossible from the registry |

## 5. Scored Decision Matrix

### 5.1 Headless primitives

| Candidate | React 19 | Vite | Tailwind 4 | License | Maintenance | Bundle | Performance | A11y | SSR | Integration | Fit | Total | Decision |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| React Aria Components | 5 | 5 | 5 | 5 | 5 | 3 | 4 | 5 | 4 | 4 | 5 | 92 | **Adopt** |
| Base UI | 5 | 5 | 5 | 5 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 88 | Research |
| Radix UI (per component) | 5 | 5 | 5 | 5 | 5 | 4 | 4 | 4 | 4 | 3 | 3 | 86 | Adapt |

React Aria Components wins because it ships complete accessible patterns (combobox, grid, table, dialog, tabs, tree, menu) with React 19 support and no styling opinions, which lets CRAFT keep its own visual DNA. Radix remains acceptable for isolated primitives but fragments the accessibility contract across many packages. Base UI is viable and should be re-evaluated if React Aria's composition model proves awkward for the Context Dock.

### 5.2 Animation runtime

| Candidate | React 19 | Vite | Tailwind 4 | License | Maintenance | Bundle | Performance | A11y | SSR | Integration | Fit | Total | Decision |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| Motion | 5 | 5 | 5 | 5 | 5 | 4 | 5 | 4 | 4 | 5 | 5 | 94 | **Adopt** |
| Animata | 4 | 5 | 5 | 5 | 1 | 5 | 3 | 2 | 4 | 3 | 3 | 64 | Reference only |

Motion is adopted for layout transitions, dock sliding, list reordering, and presence. Animata is a copy-paste inspiration source, not a maintained dependency; its 2022 publication date makes it unsafe to adopt.

### 5.3 Virtualization

| Candidate | React 19 | Vite | Tailwind 4 | License | Maintenance | Bundle | Performance | A11y | SSR | Integration | Fit | Total | Decision |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| TanStack Virtual | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 3 | 4 | 5 | 5 | 94 | **Adopt** |

The metadata list view currently caps results at 200 rows with no virtualization. TanStack Virtual is headless, tiny, and composes with the existing table markup. Accessibility is scored 3 because virtualization must keep row counts and focus order correct; the implementation must use `aria-rowcount`/`aria-rowindex` and preserve keyboard focus on scroll.

### 5.4 Graph and workflow editing

| Candidate | React 19 | Vite | Tailwind 4 | License | Maintenance | Bundle | Performance | A11y | SSR | Integration | Fit | Total | Decision |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| `@xyflow/react` | 4 | 5 | 5 | 5 | 5 | 4 | 4 | 2 | 2 | 5 | 5 | 80 | **Adopt (Canvas only)** |

React Flow is the right engine for the Canvas surface: node/edge model, pan/zoom, connection handles, and custom node renderers. Its accessibility is weak, so Canvas must offer a companion list/tree view of the same graph for keyboard and screen-reader users. It is lazy-loaded so the Workbench bundle never pays for it.

### 5.5 2D rendering

| Candidate | React 19 | Vite | Tailwind 4 | License | Maintenance | Bundle | Performance | A11y | SSR | Integration | Fit | Total | Decision |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| PixiJS + `@pixi/react` | 5 | 5 | 5 | 5 | 5 | 1 | 5 | 1 | 1 | 3 | 2 | 62 | Defer |

PixiJS is excellent at what it does, but it adds roughly 80 MB of unpacked package weight, has no accessibility story, and duplicates what DOM plus SVG plus React Flow already cover for the first milestones. It stays a researched option for a future high-density Canvas mode, not a phase-one dependency.

### 5.6 Character animation

| Candidate | React 19 | Vite | Tailwind 4 | License | Maintenance | Bundle | Performance | A11y | SSR | Integration | Fit | Total | Decision |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| Rive React Canvas | 5 | 5 | 5 | 5 | 5 | 4 | 5 | 2 | 2 | 3 | 4 | 82 | Research |

Rive is the strongest interactive-character runtime, but CRAFT has no authored `.riv` assets yet and characters must never interfere with data operations. Phase one implements agent identity and status with inline SVG and CSS states; Rive is adopted only when a character designer delivers production assets and the accessibility fallback (static alt text, reduced motion) is specified.

### 5.7 Styled component libraries

| Candidate | React 19 | Vite | Tailwind 4 | License | Maintenance | Bundle | Performance | A11y | SSR | Integration | Fit | Total | Decision |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| Carbon | 5 | 5 | 2 | 5 | 5 | 2 | 3 | 5 | 4 | 2 | 1 | 70 | Reject |
| MUI | 5 | 5 | 2 | 5 | 5 | 2 | 3 | 4 | 4 | 2 | 1 | 68 | Reject |
| Ant Design | 5 | 5 | 2 | 5 | 5 | 2 | 3 | 4 | 4 | 2 | 1 | 68 | Reject |
| Polaris | 2 | 5 | 2 | 2 | 5 | 3 | 3 | 4 | 4 | 2 | 1 | 58 | Reject |

Every styled library brings its own design language, theming runtime, and CSS layer that would fight Tailwind 4 and the CRAFT tokens. Polaris additionally supports only React 18 and carries a custom license. They are rejected as dependencies; they remain useful benchmark references for enterprise data-table behavior.

### 5.8 Design references and VFX

| Candidate | What it is | Decision |
| :--- | :--- | :--- |
| PixelArtUI | Pixel-style component reference (MIT, active) | Reference only; do not add a second component system |
| Animata | Motion effect snippets (MIT, stale) | Reference only |
| Mekai UI | Game-inspired component library | Reject as a dependency: no registry package exists to audit component-by-component licenses, so no component can be assumed MIT |
| pixelfx | Pixel VFX library | Reject: not found on npm; nothing to evaluate |

## 6. Recommended Stack

One stack, chosen for the first two milestones:

1. **Headless primitives**: React Aria Components (Apache-2.0), wrapped inside `@craft/ui` so addons never import it directly.
2. **Animation**: Motion (MIT), confined to `@craft/ui` interaction and character modules.
3. **Virtualization**: TanStack Virtual (MIT), used by the metadata list and Observatory event stream.
4. **Graph editing**: `@xyflow/react` (MIT), lazy-loaded by the Canvas surface only.
5. **Routing**: the platform's own history-based URL state layer (no new router dependency), because the URL grammar in the experience architecture is a small, testable mapping from path to surface/module/record/view/workspace/dock.
6. **Icons**: existing `lucide-react`.
7. **Styling**: existing Tailwind 4 plus `@craft/design-tokens`; no second design system.

Deferred with explicit triggers: Rive (when production character assets exist), PixiJS (when Canvas needs more than React Flow can render at target frame rates).

## 7. Integration Constraints

- All adopted libraries are style-agnostic, so Tailwind 4 compatibility is preserved by construction.
- React 19 is supported by every adopted package's peer range; `@xyflow/react` declares `>=18`, which includes 19.
- Libraries are imported only inside `@craft/ui` or `apps/ops` surface code, never in `packages/contract`, which must remain framework-free.
- Each library is wrapped by a CRAFT-owned component API so it can be replaced without touching feature code.
- Licenses are all MIT or Apache-2.0 for adopted packages; no copyleft or commercial restriction applies. This is a license snapshot, not legal advice; the implementation plan re-checks licenses at install time.
- Bundle budgets from the experience architecture apply: React Flow and any future PixiJS chunk load only on the Canvas route.

## 8. Six-Source Strategic Research

Research was executed on 2026-12-18 with live web search, scoped to the UI and product-experience initiative. Each entry records the source, the finding, the resulting CRAFT decision, and whether the statement is a fact (directly reported by the source) or a hypothesis (CRAFT's interpretation). Where a source gave no publication date, none is claimed. Star counts, survey figures, and vendor claims are as reported; none were independently re-measured.

### 8.1 Pillar 1 - GitHub Trending and Open-Source Patterns

- **React Aria Components ecosystem** ([Untitled UI comparison](https://www.untitledui.com/blog/untitled-ui-vs-react-aria), undated, searched 2026-12-18): React Aria is Apache-2.0, has over 50 documented components, supports React 16.8 through 19, and reports roughly 8 million weekly npm downloads for the components package. A second comparison ([Untitled UI Base UI vs React Aria](https://www.untitledui.com/blog/base-ui-vs-react-aria)) describes Base UI as the unstyled library from the creators of Radix, Material UI, and Floating UI, developed by MUI. *CRAFT decision*: React Aria remains the primary headless source; Base UI stays the documented fallback. `Fact` as reported (download figures unverified); `Hypothesis` that ecosystem size predicts long-term support.
- **GitHub trending, December 2026** ([Notion Tech weekly recap, 2026-12-16](https://notiontech.com.au/trending-github-repos-this-week-december-2026/)): the week's trending projects include agent fleets (Orca, +19,879 stars), memory and context tooling (Hindsight, Context Mode), local AI runtimes, and interfaces (HyperFrames +9,046, Archify +4,680, OpenUI +2,584), alongside a real-time intelligence dashboard ([GitHub trending archive 2026-12-13](https://github.com/jastfan/github-trending/blob/main/archives/2026-12/2026-12-13.md), worldmonitor at 93,630 stars). *CRAFT decision*: the frontier is agent orchestration plus memory, which validates the Observatory and Canvas surfaces and the context-driven Dock. `Fact` for the listed projects and counts as reported; `Hypothesis` for the strategic reading.
- **OpenUI** ([openui.com/docs](https://www.openui.com/docs), undated, searched 2026-12-18): an open standard for generative UI in which models write OpenUI Lang, a compact streaming-first language, and the client maps it to its own trusted components; the project reports support for React, Vue, Svelte, Angular, React Native, SwiftUI, and Jetpack Compose, and lists its license as MIT. *CRAFT decision*: Studio emits a validated declarative schema rendered by `@craft/ui` primitives, never model-authored DOM or script; OpenUI is prior art to study, not a dependency. `Fact` for the project's claims; `Hypothesis` for CRAFT fit.

### 8.2 Pillar 2 - Al-Qur'an Ethical and Governance Principles

These IDs are bound by the repository's own corpus and ontology (`packages/divine-corpus`), and every mapping below is validated by `npm run govern:check`.

- **QUR-042-038** is bound to `ONT-SHURA` (consultation) by the governance rule set. *CRAFT decision*: workspace and surface context are explicit and user-controlled, and the destination registry is a shared artifact rather than hidden state. `Fact` that the corpus ID and ontology node exist; `Hypothesis` that the UI mapping expresses the principle.
- **QUR-016-090** is bound to justice and excellence (`ONT-IHSAN`, `ONT-MIZAN`). *CRAFT decision*: target WCAG 2.2 AA and performance budgets on ordinary hardware so the interface does not exclude users by disability or device. `Fact` for the ID; `Hypothesis` for the mapping.
- **QUR-002-282** is bound to `ONT-KITABAH` (recording obligations). *CRAFT decision*: URL-addressable state, audit trails, and Plan/Task records with gate evidence. `Fact` for the ID; `Hypothesis` for the mapping.
- **QUR-049-006** is bound to `ONT-TABAYYUN` (verification). *CRAFT decision*: agent output is verified against observable evidence before it may be marked complete, which directly reinforces the research finding in Section 8.4. `Fact` for the ID; `Hypothesis` for the mapping.
- **QUR-067-003** is bound to `ONT-ITQAN` (excellence). *CRAFT decision*: measurable acceptance criteria and a single source of color truth rather than subjective visual claims. `Fact` for the ID; `Hypothesis` for the mapping.

No regulatory source was treated as CRAFT's legal authority in this pillar; the corpus mappings are design rationale, not legal analysis.

### 8.3 Pillar 3 - Worldwide News and Regulations

- **EN 301 549 v4.1.1** ([AccessibleEU news, 2026-09-07](https://accessible-eu-centre.ec.europa.eu/content-corner/news/european-accessibility-standard-en-301-549-has-been-updated-2026-09-07_en); [ETSI specification, 2026-09](https://www.etsi.org/deliver/etsi_en/301500_301599/301549/04.01.01_60/en_301549v040101p.pdf)): the new version adopts WCAG 2.2 as the benchmark for websites, software, and documents, adds six WCAG 2.2 requirements, removes the obsolete 4.1.1 Parsing criterion, and requires respect for users' accessibility preferences. AccessibleEU notes it is not yet the legal reference for the European Accessibility Act; EN 301 549 v3.2.1 (WCAG 2.1 AA) remains the reference until the Commission cites the new version. *CRAFT decision*: keep WCAG 2.2 AA as the internal target (already the contract in the experience architecture), respect `prefers-reduced-motion` and other user preferences, and treat the legal transition as a compliance-tracking item. `Fact` as reported; `Hypothesis` that CRAFT's customers will require 2.2 readiness.
- **EU AI Act** ([European Commission AI Act FAQ](https://digital-strategy.ec.europa.eu/en/faqs/navigating-ai-act), updated 2026-12; [TechRadar, 2026-12-15](https://www.techradar.com/pro/the-deadline-for-the-eu-ai-act-has-been-extended-thats-no-excuse-to-pause-compliance)): the Digital Omnibus on AI entered into force on 27 July 2026 and extended high-risk deadlines; the Commission FAQ states the Act applies from 2 August 2026 with full main milestones foreseen by 2 August 2028. High-risk obligations center on transparency, explainability, human oversight, and auditability. *CRAFT decision*: agent actions are attributable, reviewable, and never mutating without confirmation; Observatory exposes authority and evidence; Studio stays declarative-only. `Fact` for the timeline as reported; `Hypothesis` for CRAFT's eventual classification.
- **EU Cyber Resilience Act** ([European Commission CRA summary](https://digital-strategy.ec.europa.eu/en/policies/cra-summary); [ITPro, 2026-12-14](https://www.itpro.com/business/policy-legislation/organizations-across-europe-are-woefully-unprepared-for-the-cyber-resilience-act)): the CRA is Regulation (EU) 2024/2847; reporting obligations under Article 14 apply from 11 September 2026 and the main obligations from 11 December 2027. ITPro reports widespread industry unpreparedness. *CRAFT decision*: dependency inventory, license snapshots, vulnerability response, and security updates are product requirements; no dependency enters without review, and the SDK remains the single network gate. `Fact` as reported; `Hypothesis` on how the CRA applies to CRAFT's distribution model.

### 8.4 Pillar 4 - Research Papers

- **VLAA-GUI** ([arXiv 2604.21375](https://arxiv.org/abs/2604.21375), 2026-04-23): autonomous GUI agents face early stopping (declaring success without verifiable evidence) and repetitive loops; the framework adds a mandatory Completeness Verifier that enforces UI-observable success criteria at every finish step, a Loop Breaker, and an on-demand Search Agent, reporting 77.5% on OSWorld and 61.0% on WindowsAgentArena. *CRAFT decision*: the VERIFY step of `DISCOVER -> SELECT -> INSPECT -> ACT -> VERIFY` is mandatory, and agent tasks record evidence before completion, mirroring `gateEvidence` in the task schema. `Fact` for the paper's claims; `Hypothesis` for the UI implication.
- **Quantifying Visual Complexity in Generative AI-Designed UIs** ([MDPI Electronics 15(15):3458](https://www.mdpi.com/2079-9292/15/15/3458), 2026): evaluates twelve interfaces with 62 participants using information-theoretic metrics against perceived cognitive load, visual complexity, task ease, and task accuracy. *CRAFT decision*: density must be structured through grouping and hierarchy rather than minimized for its own sake, and the Visual DNA density scale must be validated with users instead of assumed. `Fact` for the study's design; `Hypothesis` that its metrics transfer to CRAFT's surfaces.
- **Accessible Visualization at Scale** ([International Journal of AI & ML, 2026-09-28](https://www.svedbergopen.com/index.php/ijaiml/article/view/2481)): proposes an HCI framework for accessible data experiences including semantic chart structures, keyboard and screen-reader exploration, non-color encoding, adjustable information density, plain-language summaries, and multimodal interaction. *CRAFT decision*: Observatory charts must expose semantic structure, keyboard exploration, and adjustable density, not color alone. `Fact` for the framework; `Hypothesis` for its effect in CRAFT.
- **Information-Hierarchy Interface Design and Cognitive Load** ([KCI journal, 2026 vol. 12 no. 2](https://kci.go.kr/kciportal/mobile/ci/sereArticleSearch/ciSereArtiView.kci?sereArticleSearchBean.artiId=ART003307688)): an experiment with 486 valid data points found that high-hierarchy interfaces significantly reduce cognitive load and improve task efficiency, with navigation structure and visual hierarchy showing the most notable effects. *CRAFT decision*: the adaptive rail plus Context Dock must express hierarchy explicitly rather than piling everything on one plane. `Fact` for the study; `Hypothesis` for CRAFT's layout.
- **Cognitive load in spatial interfaces** ([Springer, Journal of Geovisualization and Spatial Analysis, published 2026-10-07](https://link.springer.com/article/10.1007/s41651-026-00289-w)): combines task performance, questionnaires, eye-tracking, and physiological measures to study how spatial complexity and target distribution affect cognitive load. *CRAFT decision*: the Canvas must offer progressive disclosure and a low-complexity default view instead of showing the entire graph at once. `Fact` for the study; `Hypothesis` for the Canvas defaults.

### 8.5 Pillar 5 - Competitor Landscape

- **Odoo 19 and 19.3** ([Odoo 19 keyboard shortcuts](https://www.odoo.com/documentation/19.0/applications/essentials/keyboard_shortcuts.html); [Odoo 19 release notes](https://www.odoo.com/odoo-19-release-notes); [Odoo 19.3 release notes](https://www.odoo.com/odoo-19-3-release-notes), May 2026): Odoo 19 provides broad keyboard shortcuts (search, create, save, discard, next/previous record, breadcrumb navigation) and a `Ctrl+K` command palette; 19.3 adds a mobile command palette, offline create/edit/archive actions for previously opened records, and in-context translation mode. *CRAFT decision*: the parity bar includes a fully keyboard-navigable palette (current gap F-08) and real workspace scoping (F-01). `Fact` as documented.
- **Palantir AIP** ([AIP overview](https://www.palantir.com/docs/foundry/aip/overview); [Agent Stack](https://www.palantir.com/docs/foundry/aip/agent-stack); [release notes 2026-12-15](https://www.palantir.com/docs/foundry/announcements/release-notes)): builder tools (AIP Logic, Chatbot Studio, Evals) create agents on top of the Ontology; Agent SDK and Agent Manager became generally available on 2026-12-15, letting teams build agents in TypeScript, publish them as versioned resources, embed them in workflows, and monitor sessions across applications. *CRAFT decision*: Observatory includes agent session monitoring and evidence, and Canvas binds nodes to the CRAFT ontology rather than a parallel model. `Fact` for the vendor's documentation; `Hypothesis` for CRAFT's differentiation.
- **Agent governance surveys** ([ITPro, 2026-12-16](https://www.itpro.com/artificial-intelligence/agentic-ai/enterprises-are-rolling-out-agents-quicker-than-they-can-handle); [ITPro, 2026-12-15](https://www.itpro.com/artificial-intelligence/agentic-ai/when-machines-decide-together-the-risks-of-coordinated-ai)): 93% of leaders are confident they can recover from unintended AI behavior while only 38% have incident-response procedures in place; KPMG's Q3 2026 AI Quarterly Pulse reports 25% of surveyed executives developing or implementing multi-agent systems (up from 6% in each of the preceding two quarters); Deloitte's 2026 research found only 21% of surveyed organizations had mature governance arrangements for agentic AI. *CRAFT decision*: Observatory leads with cost, usage, value, incident readiness, and agent authority; human approval is the default for mutations. `Fact` as reported (survey methodology not independently verified).
- **Agent-native operations platforms** ([GitHub trending archive 2026-12-13](https://github.com/jastfan/github-trending/blob/main/archives/2026-12/2026-12-13.md); [Tom's Hardware, 2026-12-12](https://www.tomshardware.com/tech-industry/artificial-intelligence/developers-build-an-open-source-os-that-runs-ai-agents-inside-an-nvidia-gpu-gcpu-ditches-cpu-round-trips-to-run-bash-git-and-python-in-vram-claims-sandboxes-130x-faster-than-on-a-cpu)): the trending frontier includes agent fleets, sandboxed agent execution, and data/AI context platforms. *CRAFT decision*: Canvas and Observatory are the right surfaces for agent orchestration and evidence, and the Studio sandbox must remain declarative. `Hypothesis` (trend reading), grounded in the listed projects.

### 8.6 Pillar 6 - New Opportunities and Blue-Ocean Discovery

- **Agent observability and governance gap** (`Hypothesis`, grounded in 8.5): with only 21% of surveyed organizations reporting mature agentic governance and 38% reporting incident-response procedures, an Observatory unifying metering, ledger, audit, health, and authority is a differentiated capability rather than a commodity admin page.
- **Constrained generative UI** (`Hypothesis`, grounded in 8.1): as generative-UI standards such as OpenUI emerge, a Studio that emits only validated declarative schemas through existing primitives is safer and more defensible than free-form UI generation, and fits CRAFT's no-arbitrary-code boundary.
- **Ontology-grounded workspace wedge** (`Hypothesis`): CRAFT can occupy the space between Odoo-style operations and Palantir-style ontology by making agent authority ambient in the workspace instead of a separate control tower.
- **Character as trust affordance** (`Hypothesis`, grounded in 8.4): agent identity and status expressions make agent state glanceable when they are semantic and optional; pixel effects remain decorative and never block data.
- **Addon-ecosystem moat** (`Hypothesis`): a stable inspector, node, and command registry lets independent addons extend CRAFT without bypassing the design system, turning the UI engine into a distribution channel.
- **Addon marketplace** (`Hypothesis`): the addon architecture already supports self-contained modules; a governed UI contribution model could let third parties ship domain apps that install into any CRAFT tenant, a distribution channel no competitor surveyed here offers in the same open form.

### 8.7 Deep Insight Synthesis

1. **Governance is the product gap, not a compliance chore.** Organizations are adopting agents faster than they govern them (21% mature governance; 38% incident-response readiness per the surveys in 8.5). Vendors respond with dedicated agent-management products; CRAFT can make governance ambient in the workspace - approvals in the Dock, authority on Canvas, evidence in Observatory - which is the clearest defensible wedge.
2. **Agent work is a verification problem, not a chat problem.** VLAA-GUI shows that premature success claims are a primary failure mode. The five surfaces make verification structural: Workbench and Dock decide, Observatory evidences, and completion is bound to evidence.
3. **Hierarchy and accessibility are load-bearing.** The HCI studies associate explicit hierarchy with lower cognitive load and require semantic, non-color-only, keyboard-explorable data experiences. This justifies the adaptive rail, the Dock opening only on selection, and the WCAG 2.2 AA contract.
4. **Regulation makes accessibility and dependency hygiene non-negotiable.** EN 301 549 v4.1.1 adopting WCAG 2.2 and the Cyber Resilience Act's 2027 obligations move React Aria adoption, target-size enforcement, and a reviewed dependency inventory from "nice to have" to "required".
5. **What is not proven.** No claim is made that these trends predict CRAFT's adoption or revenue; no CRAFT benchmark was run to justify deferring PixiJS beyond package weight; and survey figures come from vendor or third-party summaries whose methodology was not independently verified. Each hypothesis needs a measurement in the roadmap's first slice.

## 9. Decision Record

Adopt React Aria Components, Motion, TanStack Virtual, and a lazy-loaded React Flow for Canvas; implement URL state in-house; keep Rive and PixiJS under research with named triggers; reject styled design systems, Mekai UI, and pixelfx as dependencies. This decision is recorded in `ADR-0011` and executed by the tasks under `PLAN-2026-010`.

## References

- [CRAFT Living Workspace Experience Architecture](CRAFT_EXPERIENCE_ARCHITECTURE.md)
- [CRAFT Living Workspace Visual DNA](CRAFT_VISUAL_DNA.md)
- [CRAFT Living Workspace UI/UX Source-Level Audit](CRAFT_UI_UX_AUDIT.md)
- [Five-Surface Living Workspace Experience](../adr/ADR-0011-five-surface-living-workspace-experience.md)
- [Centralized Design Tokens and Shared UI Library](../adr/0004-design-tokens-and-centralized-ui.md)
