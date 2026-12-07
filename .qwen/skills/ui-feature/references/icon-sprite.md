# Icon sprite — reuse existing, generate missing glyphs

The project ships **one** UI-icon sprite that the agent owns and extends. There is no
designer and no Figma export: a missing glyph is **generated** into the sprite in a
consistent style. Every glyph is served through the shared `Icon` primitive.

- **Glyph already in the sprite → reuse it.** Render `<Icon name='…' />`. Never re-add it
  under a new name, never render it as an image.
- **Glyph NOT in the sprite → generate it** (Step 2 below), in the sprite's established
  style, and report every added glyph in the final note.
- Never fall back to `lucide-react` / `@tabler/icons-react` or inline one-off SVG copies
  in components. A real picture (illustration, photo, poster, brand mark) is **not** a
  sprite glyph — it stays an image via `next/image`. "Glyph" = a small monochrome UI icon
  (arrow, chevron, eye, check, plus, search, close, star, film…).

## The files that define the sprite

| File | Role |
| --- | --- |
| `public/icons.svg` | The sprite: one `<symbol id="icon-<name>" viewBox="0 0 24 24">` per glyph |
| `src/shared/ui/icon/icon.tsx` | `IconName` union — one member per glyph (snake_case) + the `Icon` component |

How it renders: `Icon` emits `<svg width={size} height={size} aria-hidden="true"><use
href={`/icons.svg#icon-${name}`} /></svg>`. Symbol artwork uses `currentColor`
(`stroke="currentColor"` or `fill="currentColor"`), so the visible color comes from CSS
`color` on the `Icon` element — token-driven (`color: var(--text-secondary)`), never a
hardcoded fill in the sprite.

If the sprite/Icon do not exist yet (fresh repo), create them with the first glyph the
screen needs — that is the bootstrap, not a special case.

## Step 1 — is the glyph already there? (before declaring anything missing)

1. **Read the full `IconName` union — every member, not a skim.** Do not grep for one
   guessed name and conclude "not found" from a miss.
2. **Match by meaning AND by shape.** `eye`/`eye_off`, `chevron_left`/`chevron_right`,
   `arrow_up`/`arrow_down` are families; a slightly different stroke weight is still the
   same glyph. When unsure, open `public/icons.svg` and compare the symbol's artwork.
3. Only after the full union has been checked with no match does the glyph count as
   missing. Registering a duplicate under a new name is a FAIL — the exact defect this
   step prevents.

## Step 2 — generate a missing glyph

1. **Pick the snake_case name** by meaning, in the union's existing vocabulary
   (`arrow_up`, `bell`, `filter`, `star`, `film`), consistent with existing families.
2. **Draw the symbol** in the sprite's established style — inspect 2–3 existing symbols
   first and match them:
   - 24×24 viewBox, artwork on the same grid/padding as existing glyphs (typically a
     20×20 live area, 2px inset).
   - One consistent technique: stroke-based (`fill="none" stroke="currentColor"
     stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`) unless the existing
     sprite is fill-based — then match that.
   - Simple, readable geometry at 16–24px: few paths, no gradients, no filters, no
     embedded fonts, no hardcoded colors.
   - Append `<symbol id="icon-<name>" viewBox="0 0 24 24">…</symbol>` inside the sprite's
     root `<svg>`; never reorder or edit existing symbols.
3. **Register the name** in `IconName` (`src/shared/ui/icon/icon.tsx`) — append the member.
4. **Render it** in the slice: `<Icon name='bell' />`, colored via CSS `color` with a
   token. No `next/image`, no inline SVG copy.
5. **Report it.** The final note lists every generated glyph so the user can eyeball the
   artwork: "Added to sprite: `bell`, `filter` (stroke style, 24×24)."

## Verify

- Every new `IconName` member has a matching `<symbol id="icon-<name>">` in `public/icons.svg`
  (and vice versa — no orphan symbols).
- Existing symbols are byte-for-byte unchanged; only appends.
- No duplicate glyph under a new name (Step 1 was actually run).
- `npm run check` passes — a name not in `IconName` is a type error, the guard that you
  registered it.
- The rendered glyph is visually confirmed in the browser/user review pass (a malformed
  path renders as nothing — the union type alone does not catch that).
- The final message lists every added glyph.
