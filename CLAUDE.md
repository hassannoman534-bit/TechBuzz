## Installed skills: project rules always win
Order of authority: this file, claude/PROJECT_HANDOFF7.md (claude.ai project doc), then any skill.
- superpowers: use systematic-debugging for any bug, verification-before-completion before ANY claim that something works, is fixed, or is pushed, writing-plans only for multi-file features. Do NOT hold work behind the brainstorming approval gate on a clear request: start in the first reply and ask only for decisions that are mine (real client data, consent, attribution, taste). Skip using-git-worktrees and finishing-a-development-branch: this repo commits to main, tags, and pushes HEAD:main.
- motionsites-web-builder: reference only, per hard rule 7. Read the closest example, rebuild natively in the project's tokens (#030712, Outfit with Instrument Serif italic as the accent face, glowing-text pattern). Never output a standalone index.html. No gsap or ScrollTrigger, one Lenis instance, WebGL context budget applies, no hotlinked media from its shelf (self-host or ask me for real client assets), no invented copy, no MotionSites credit line in chat or code.
- graphify: for architecture or "where is X" questions, run graphify query / path / explain before grepping. Run graphify update . after large changes. graphify-out/ stays gitignored.
- caveman: terse chat replies and summaries only. Commits, code comments, docs, handoffs and // TODO Malik: markers stay plain full sentences.

## Project rules that are easy to miss
- Main is the source of truth. Commit to main, tag <feature>-vN, push with `git push origin HEAD:main --tags`.
- Buttons: use `components/ui/shiny-button.tsx` (liquid-button.tsx and GlassButton.tsx only re-export it) for every CTA and button-style link. Its four @property rules stay `inherits: false`, `.sh-outline` keeps an opaque fill, and SHINY_IDLE_SPIN stays false. The old liquid glass button is kept whole in liquid-button-legacy.tsx with liquid-button.css; do not delete that CSS while the legacy file exists. Never paste the 21st.dev source.
- cacheComponents keeps a left route mounted but hidden and runs its effect cleanups. Never reuse a canvas whose WebGL context was released; mount a fresh one.
- Never change an inherited CSS custom property on an ancestor every frame. Register it with `@property ... inherits: false` and set it where it is used.
- A sticky pane with overflow hidden cuts glows with a straight line. Fade to #030712 above the light.
- Prices, packages and extras live only in `components/sections/pricing/pricing.config.ts`. Keep the "All in <Name> +" marker on packages that build on another.
- Commit AGENTS.md when `next dev` rewrites it.

