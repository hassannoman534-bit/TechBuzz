# Our Team — vertical A-shaped tree

Draft 02. Replaces the horizontal drag-to-explore rail on `/our-team` with a vertical
org tree: CEO at top, tiers fanning out downward, neon connectors drawing in on scroll.

Live prototype (plain HTML, same motion contract as this code):
https://claude.ai/artifact/Nop857iR5Zx3nScBGjMKZ7

## Files

| File | Purpose |
| --- | --- |
| `our-team/team.config.ts` | `TeamMember` type, per-tier card sizes, gaps, rail breakpoint, ease curve |
| `our-team/tree-layout.ts` | Pure layout. `layoutTree` (A-shape), `layoutRail` (narrow), `fitLayout` (picks + fits) |
| `our-team/tree-edges.tsx` | SVG connectors — one bezier per edge, hue by depth, `pathLength` draw-in |
| `our-team/team-tree.tsx` | Engine: measure, reveal, stagger, `renderCard` slot |
| `our-team/team-headline.tsx` | Particle headline wrapper: font-readiness, responsive size, `sr-only` text |
| `our-team/our-team-section.tsx` | Section shell — header, tick counter, headline, tree |
| `our-team/team-tree-card.tsx` | Fallback tile. **Delete once the real tile adapter is wired.** |
| `ui/canvas-text.tsx` | Upstream particle-text primitive, unmodified |

## Three rules that must not be broken

**1. No CSS transform on the tree wrapper.**
`fitLayout` shrinks the layout *numbers* to fit the container. Do not "simplify" this
into `transform: scale()`. A scaled ancestor breaks Framer Motion's layout projection,
and shared-layout portraits then fly in from the right when the spotlight closes. This
was the draft 01 bug.

**2. One bezier per edge. Never an orthogonal bus.**
Routing every child of a parent through a shared horizontal segment stacks N lines on
identical pixels — the flowchart look from draft 01. `fanCurve` emits a distinct curve
per child; because each tier sits on one row, curves stay inside the gap band and never
cross a card.

**3. No `filter: blur()` over a full-page layer.**
Dimming behind the spotlight is `opacity` + a hair of `scale`. A page-sized blur is a
huge raster surface, it breaks compositing, and the project bans it.

## Motion contract

| Moment | Spec |
| --- | --- |
| Node reveal | opacity + `y:18` + `scale:.96` → settled, 620ms, `cubic-bezier(.23,1,.32,1)` |
| Sibling stagger | 55ms, capped at 6 steps |
| Edge draw-in | `pathLength` 0→1, 900ms, fires after the parent is lit |
| Tile hover | 4px lift, `scale(1.022)`, cursor-tracked sheen, grayscale→colour, 240ms |
| Tile press | `scale(.975)` |
| Spotlight in | portrait `scale(.94)` → 1, 260ms |
| Spotlight out | **180ms** — exit is faster than enter |
| Reduced motion | static sampled glyphs, no drift, instant reveals |

Transform and opacity only. Hover is gated behind `@media (hover:hover) and (pointer:fine)`.

## Wiring

```tsx
<TeamTree
  members={members}
  onReveal={handleReveal}
  renderCard={({ member, index, size }) => (
    <TeamTileNode member={member} index={index} size={size} />
  )}
/>
```

`renderCard` is the only integration seam. The existing `team-tile.tsx` keeps its hover
nickname, its first-click portrait flight and its second-click role card untouched; the
adapter supplies the props the old rail used to pass (`openIndex`, `onOpen`,
`onFocusTile`, `wasDragged`, `portraitLayoutId`).

## Data

Hierarchy is `parent` ids only. Reorder a sibling group by reordering the array; move a
person by changing one `parent`. The repo's existing member data stays the source of
truth — join it with `TEAM_PARENTS` rather than duplicating names and photos here.
