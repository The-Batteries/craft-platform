---
id: DOC-UI-VISUAL-DNA
title: CRAFT Living Workspace Visual DNA
category: specification
status: Active
owner: Design Systems Engineering
updatedAt: 2026-12-18T07:10:00Z
planRefs: ["PLAN-2026-010"]
adrRefs: ["ADR-0011", "ADR-0004"]
corpusAnchors: ["QUR-067-003", "QUR-016-090", "QUR-083-001", "ZAB-PSA-072-02"]
ontologyNodes: ["ONT-ITQAN", "ONT-IHSAN", "ONT-MIZAN", "ONT-AMANAH"]
---

# CRAFT Living Workspace Visual DNA

The visual language is **Industrial Editorial x Experimental Computing x Anime/Cartoon Character Presence**: precise, technical, slightly playful, and unmistakably CRAFT. It must never read as a generic SaaS dashboard, a shadcn demo, or an anime landing page.

## 1. Design Stance

Three ideas govern every visual decision:

1. **Industrial editorial**: information is laid out like a technical publication - strong hierarchy, rules, captions, indices, and deliberate negative space - not like a card catalogue.
2. **Experimental computing**: interfaces may expose their own machinery (coordinates, ids, states, timings) as long as it aids comprehension; grids, registration marks, and monospace metadata are part of the identity.
3. **Character presence**: the CRAFT mascot and agent identities add warmth and state expression at the edges of the experience, never in the middle of the data.

## 2. Typography System

| Role | Family | Weight | Size / line | Use |
| :--- | :--- | :--- | :--- | :--- |
| Display | Chakra Petch | 600-700 | 28/32, 22/28, 18/24 | Surface titles, mission names, hero numerals |
| UI text | Plus Jakarta Sans | 400-600 | 13/18 default, 12/16 compact, 14/20 comfortable | Labels, body, table cells |
| Data / mono | JetBrains Mono | 400-600, tabular numerals | 11/16, 12/18 | IDs, timestamps, money, metrics, code, technical metadata |
| Micro label | JetBrains Mono | 500 | 10/12, uppercase, 0.08em tracking | Section eyebrows, field keys, status codes |

**Rules**

- One display element per view region; headings are not decoration repeated on every card.
- Numbers align on tabular figures; currency uses the mono family.
- Prose stays at 60-75 characters per line in the dock and document views.
- No more than three sizes in one panel; hierarchy comes from weight, color, and spacing before size.
- Fonts are loaded from the local design foundation in production; the current Google Fonts link (`index.html`) is a privacy and offline-reliability risk and should be self-hosted.

## 3. Color Semantics

Color is semantic, not decorative. Every token has one meaning.

### 3.1 Foundations (from existing tokens, refined)

| Token group | Example | Meaning |
| :--- | :--- | :--- |
| `surface.void` | `#07090E` | App background behind everything |
| `surface.base` | `#0B0D14` | Shell, rail |
| `surface.panel` | `#0D1019` | Primary content panels |
| `surface.raised` | `#121624` | Hover, dock, popovers |
| `surface.inverse` | `#F1F5F9` | High-contrast inverted areas |
| `border.hairline` | `#1E293B` | Default separators |
| `border.strong` | `#334155` | Focused/selected boundaries |
| `text.primary` | `#F1F5F9` | Main text |
| `text.secondary` | `#CBD5E1` | Supporting text |
| `text.muted` | `#94A3B8` | Captions, metadata |
| `text.subtle` | `#64748B` | Disabled, de-emphasized |

### 3.2 Accents (each has exactly one job)

| Accent | Token | Job | Allowed | Prohibited |
| :--- | :--- | :--- | :--- | :--- |
| Signal lime | `accent.lime` `#D4FF00` | Primary action, active destination, verified success | Primary buttons, active nav, focus ring on dark | Large background fills, body text |
| Electric cyan | `accent.cyan` `#00E5FF` | Informational / system / links | Links, system status, canvas edges | Competing with lime for primary action |
| Controlled magenta | `accent.magenta` `#FF1F8E` | Attention / agent intelligence / brand flourish | Agent accents, alerts that need a look, character frame | Error (use rose), finance state |
| Amber | `accent.amber` `#F59E0B` | Warning / pending / record layer | Warnings, pending approvals | Success |
| Emerald | `accent.emerald` `#34D399` | Healthy / settled / approved | Health, settled ledger, approved | Primary action |
| Rose | `accent.rose` (new) | Error / destructive / blocked | Errors, destructive confirmation, failed gates | Decoration |

**Discipline rules**

1. One dominant accent per region; secondary accents only for status.
2. Lime is scarce: if everything is lime, nothing is.
3. Never rely on color alone; pair with icon, label, or shape.
4. All pairs are checked for contrast (4.5:1 text, 3:1 non-text) by a token test.
5. Raw hex is forbidden in feature code; only semantic tokens are allowed.

## 4. Grid, Spacing, and Density

- **Base unit**: 4px. Scale: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64.
- **Page grid**: 12 columns on wide, 8 on standard, 4 on compact, with 16-24px gutters.
- **Vertical rhythm**: panels are separated by 12px, sections by 24px, surfaces by 32px.
- **Density scale**:

| Density | Row height | Cell padding | Font | Default for |
| :--- | ---: | ---: | :--- | :--- |
| Comfortable | 44px | 12px | 13px | Deck, Canvas, Studio |
| Compact | 34px | 8px | 12px | Workbench tables, lists |
| Dense | 28px | 6px | 11px | Audit, ledger, event streams |

## 5. Geometry and Corner Language

The existing chamfer is the signature and should be systematized, not mixed randomly.

| Element | Shape | Rationale |
| :--- | :--- | :--- |
| Primary panels / surfaces | Chamfer 12 (`chamfer-panel`) | Industrial plate identity |
| Cards / dock / inspector | Chamfer 10 (`chamfer-card`) | Secondary hierarchy |
| Buttons / tabs / chips | Chamfer 7 (`chamfer-sm`) | Fast, crisp controls |
| Inputs | 2px radius with 1px border | Legibility, native feel |
| Pills / avatars / status dots | Full radius | Organic counterpoint |
| Data tables | Square edges inside a chamfered panel | Editorial precision |

Hazard stripes are reserved for state: a blocked gate, a destructive zone, an offline subsystem. They are never generic decoration.

## 6. Surface Hierarchy and Lighting

Four levels, distinguished by value, border, and shadow - not by blur:

| Level | Token | Border | Shadow | Use |
| :--- | :--- | :--- | :--- | :--- |
| 0 Base | `surface.void` | none | none | App background |
| 1 Shell | `surface.base` | hairline | none | Rails, top strip |
| 2 Panel | `surface.panel` | hairline | `0 1px 0 rgba(255,255,255,0.02)` inset | Content regions |
| 3 Raised | `surface.raised` | strong | `0 8px 24px rgba(0,0,0,0.45)` | Dock, popover, modal |

Lighting model: a single top-left key light. Borders are lighter on top and left; shadows fall bottom-right. Glow is a state signal (active, live, attention), capped at one glowing element per region.

**Prohibited**: generic glassmorphism (`backdrop-blur` on every card), multi-stop rainbow gradients, neon glow on static text, rounded card stacks with no hierarchy.

## 7. Motion Principles

Motion communicates state change, not personality noise.

1. **Fast and settling**: 120ms for hover/press, 180ms for expansion, 240ms for surface change; easing `cubic-bezier(0.16, 1, 0.3, 1)` (`--craft-ease-settle`).
2. **Directional**: elements enter from where they came from (dock from right, palette from top, record from list).
3. **Continuity**: layout transitions preserve object identity (a row expands into a form).
4. **Interruptible**: every animation can be cancelled by the next input.
5. **Respectful**: `prefers-reduced-motion` removes transforms and keeps opacity cross-fades.
6. **Budgeted**: no animation may block input; character animation is pauseable and off the critical path.

Motion vocabulary: `settle` (appear), `slide` (context change), `expand` (detail), `pulse` (live state, one element), `celebrate` (verified completion, once, <= 800ms).

## 8. Iconography

- **Set**: Lucide (already a dependency) for interface icons; custom CRAFT emblem for brand.
- **Rules**: 16px default, 20px in toolbars, 24px in the Deck; stroke 1.5-2; never filled and outlined in the same context; icon-only controls always have an accessible label.
- **Domain icons**: one icon per module, defined once in the destination registry, reused everywhere.
- **Status marks**: a distinct shape per state (check, triangle, dot-ring, cross) so status survives grayscale.

## 9. Illustration and Imagery

1. **Technical diagrams** (architecture, ontology, workflow) are vector, token-colored, and legible at 100% zoom.
2. **Atmospheric imagery** (hero backdrops) is allowed only on entry/empty states, never behind working data; current hero photographs should be compressed and lazy-loaded or replaced with vector compositions.
3. **Character art** follows the manga/cartoon style of the RockSoul DX cassette and CRAFT mascot: confident line work, limited palette, high contrast.
4. **No stock photography** of generic offices or people.
5. **No generated decorative art** as a substitute for information design.

## 10. Character System

Characters are a distinct layer with a formal state model:

| Layer | Element | Where |
| :--- | :--- | :--- |
| Identity | Agent name, role, department, provider, face | Fleet, inspector, canvas nodes |
| State | idle, thinking, working, waiting-for-approval, blocked, error, celebrating | Status chips, small expressions |
| Voice | Short, in-character system messages | Empty states, help, onboarding |

**CRAFT mascot**: the helper bot. It appears in onboarding, empty states, help, and celebrations. It never covers data.

**Agent identities**: each agent has a stable visual identity (shape + accent + expression set) derived from its role, not random art. The same agent looks the same in every surface.

**Expression states** (minimum viable set): `idle`, `listening`, `working`, `waiting`, `blocked`, `done`. Each maps to a semantic status, so the character is an accessible redundant signal, never the only one.

**Runtime posture**: the first release uses static SVG states plus CSS transitions. An animation runtime (Rive) is only adopted if a later milestone proves a need; see the [technology decision](CRAFT_UI_TECHNOLOGY_DECISION.md).

**Prohibited**: characters inside tables, forms, approval dialogs, financial figures, audit logs, or any area where they could be mistaken for data; character animation on every interaction; unskippable character sequences.

## 11. Pixel and VFX Rules

Pixel art and VFX are a garnish for Deck and Studio:

- Pixel glyphs may be used for decorative section indices, loading sprites, and celebratory moments.
- No pixel font for body text or data.
- VFX (scan lines, grain, chromatic edge) only on non-interactive background layers, opacity <= 8%, and disabled under reduced motion.
- Effects never sit above text or controls.

## 12. Empty, Loading, Error, and Offline States

| State | Pattern |
| :--- | :--- |
| Loading | Shape-matched skeleton with a mono status line ("booting addon kernel..."); no spinners for the whole screen |
| Empty | One-sentence explanation, one primary action, optional mascot; no large dead illustration |
| Error | What failed, why (if known), what to do, and a retry; include the request id |
| Partial | Show available data with an explicit "partial" badge and the missing source |
| Offline / stale | Amber status strip with last-sync timestamp; queue writes visibly |
| Permission denied | Explain the required role and who can grant it; no dead end |
| Success | Inline receipt (record id, audit link), not a celebratory modal |

## 13. Responsive Visual Behavior

- Typography steps down one level below 1024px; display sizes are capped.
- Tables hide low-priority columns and expose them in the dock; they never horizontally scroll the primary key out of view.
- The Dock becomes a sheet; the context rail becomes a drawer.
- Images and character layers are the first things removed under 640px.
- Touch targets grow to 44px in compact and mini modes.

## 14. What Is Explicitly Rejected

1. Generic glassmorphism and blurred card stacks.
2. Endless rounded-corner cards with identical weight.
3. Multi-color gradient hero sections.
4. Anime characters in the data path or as required steps.
5. Default shadcn composition without CRAFT geometry, type, or color.
6. Neon everywhere; glow must signify state.
7. A second design system for a new surface.
8. Raw hex values in feature code.

## 15. Measurable Acceptance Criteria

1. Zero arbitrary color utilities in feature code (checked by a lint rule).
2. Every semantic token has a contrast-tested pair and a documented meaning.
3. One display heading per region; no more than three type sizes per panel.
4. All panels use the shared surface primitives; no ad-hoc card styles.
5. Motion durations and easings come from tokens; reduced-motion parity is verified.
6. Character assets are lazy, <= 150KB initial, and can be disabled.
7. Workbench tables remain readable at 1024px with prioritized columns.
8. A visual regression suite covers Deck, Workbench list/form, dock, and Canvas at three widths.

## References

- [Experience Architecture](CRAFT_EXPERIENCE_ARCHITECTURE.md)
- [UI/UX Audit](CRAFT_UI_UX_AUDIT.md)
- [UI Technology Decision](CRAFT_UI_TECHNOLOGY_DECISION.md)
- [ADR-0004: Centralized Design Tokens and Shared UI Library](../adr/0004-design-tokens-and-centralized-ui.md)
- [ADR-0011: Five-Surface Living Workspace Experience Architecture](../adr/ADR-0011-five-surface-living-workspace-experience.md)
