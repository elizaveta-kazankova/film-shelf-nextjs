# Mantine + SCSS + design tokens (component reference)

Stack: **Mantine + SCSS modules + CSS variables + a generated sprite `Icon`**, single
Next.js repo, FSD. This is the only UI-primitive source — do not add another one and do not
build a parallel design system. There is no Figma: the component spec is the **variant
matrix** devised by `/ui-component-plan` (or agreed in chat), constrained by the existing
design system.

---

## §0. Design tokens — mandatory pre-flight (run BEFORE the first style)

**Every** color, font-size, spacing, radius, shadow must reference a token in
`src/shared/ui/styles/_variables.scss`. **No** hex / rgb / raw px in component SCSS unless
you first add the token.

```
Q1. What property? color | background | border | text size | line-height | spacing | radius | shadow
Q2. Open _variables.scss, search :root. A --{name} matching the intent?
    YES → var(--name) in SCSS, or the matching Mantine color name in props (§0a).
    NO  → STOP. Add the token first (§0b). Never ship a hex / arbitrary literal.
Q3. Which layer?
    theme.tsx / theme.module.scss → map CSS vars → Mantine colorsTuple + Styles API classNames
    component SCSS                → var(--*) in <name>.module.scss; Mantine color props for kit atoms
```

### §0a. Token families (inspect the file — don't invent parallel names)

```
--brand-primary, --brand-primary-hover, --brand-secondary, …
--background-primary, --background-secondary, …
--text-primary, --text-secondary, --text-tertiary
--status-danger, --status-success, --status-warning
--font-size-h1 … --font-size-extra-small
--max-content-width, --screen-padding, --grid-gap, …
```

**Mantine color props** — registered in `theme.tsx` via `colorsTuple('var(--…)')`
(camelCase names): `color="brandPrimary" | "textPrimary" | …` on `Button`, `Badge`,
`Loader`, etc. Do not invent a second palette in utility classes.

**Breakpoints in SCSS** (from `_variables.scss`): `$mobile: 767px`, `$tablet: 1023px`,
`$small-desktop: 1199px`. Theme breakpoints (em) in `createTheme({ breakpoints })` — for
Mantine `visibleFrom` / `hiddenFrom` / `useMediaQuery`; prefer SCSS `@media` for layout skin.

### §0b. When a token is missing

1. Name it by intent within the existing family (`--brand-tertiary`,
   `--brand-primary-pressed`). State pairs follow the convention (`*-hover`, `*-pressed`,
   `*-disabled`).
2. Add it under `:root` in `_variables.scss`; wire into `theme.tsx` `colorsTuple` if it
   must be usable as a Mantine `color` prop.
3. Use `var(--brand-tertiary)` / `color="brandTertiary"`.
4. **Do not** ship one-off hex in a component module as a workaround. List every added
   token in the final note.

### §0c. Building the token map: enumerate EVERY cell of the devised matrix

The matrix (variant × size × color × state) is the spec — whether it came from
`/ui-component-plan` or was agreed in chat. Build the complete per-cell map **before**
writing styles:

1. List every axis and its full value set; count cells and reconcile against
   `∏(value-set sizes)` — note any intentionally absent cell.
2. For every base cell + every state delta, write down: fill / border (color+weight) /
   text / radius / padding / gap / height / icon size / focus ring — each resolved to a
   token (existing or to-be-added).
3. **Check every size and variant independently.** Do not fill one cell and assume its
   siblings match — per-size inconsistencies (a Small size using a different hover family,
   a Large size using a lighter border) are exactly what a one-cell pass misses. When the
   matrix is silent, derive the sibling values from the design system's conventions and
   mark them as judgement calls.
4. A value with no matching token → §0b (add the token), never a literal.

---

## §1. Stack layout (where things live)

| Concern | Path |
| --- | --- |
| CSS variables + SCSS breakpoint vars | `src/shared/ui/styles/_variables.scss` |
| Global base + utility classes | `src/shared/ui/styles/global.scss` |
| `createTheme` + Styles API defaults | `src/shared/ui/theme.tsx` + `theme.module.scss` |
| Primitives / Form* / Icon | `src/shared/ui/<name>/` |
| Icon sprite | `public/icons.svg` |
| App entry: layer CSS + global + ColorSchemeScript | `app/layout.tsx` |
| App entry: `MantineProvider theme={theme}` | `src/shared/ui/providers.tsx` |
| PostCSS (mantine preset) | repo-root `postcss.config.cjs` |

> **`theme.module.scss` may not exist yet.** The first time you style a Mantine primitive
> through the theme Styles API, create it next to `theme.tsx` (header
> `@use '@/src/shared/ui/styles/variables' as variables;`) and
> `import styles from './theme.module.scss';` in `theme.tsx`. Its absence is a file you
> add, never a reason to stop.

If `src/shared/ui` is empty, bootstrap per `../../ui-feature/references/architecture.md`
and `../../ui-feature/references/design-system.md` — minimally, only what this component
needs. Prior-art files once populated: `theme.tsx` + `theme.module.scss`,
`_variables.scss`, `button/button.tsx`, `form-text-input/form-text-input.tsx`, `icon/`.

---

## §2. Reuse ladder (pick the shallowest that fits)

1. **shared/ui** `App*` / `Form*` / `Icon` / themed Mantine wrappers already exported.
2. **Raw `@mantine/core`** helpers used freely when no wrapper exists: `Stack`, `Group`,
   `Flex`, `Grid`, `Box`, `Title`, `Text`, `Divider`, `Loader`, `Table`, `Badge`, …
3. **Theme extend** — look-and-feel for `Button` / `TextInput` / `Select` / `Tabs` belongs
   in `theme.tsx`: `components: { Button: Button.extend({ classNames, defaultProps }) }`,
   not copy-pasted per slice. `classNames` point at `theme.module.scss` (create if absent).
4. **New shared/ui folder** only for app-level behavior (loading flag, tooltip gate, RHF
   bind) or a reusable compound not covered by theme alone.

---

## §3. Component shapes

### Shape A — Thin `App*` wrapper (Mantine + app concerns; visuals from theme)

```tsx
// src/shared/ui/button/button.tsx
export function AppButton({ isLoading, disabled, leftSection, ...props }: AppButtonProps): ReactElement {
  return (
    <Button
      {...props}
      disabled={isLoading || disabled}
      leftSection={isLoading ? <Loader size='xs' color='currentColor' /> : leftSection}
    />
  );
}
```

### Shape B — Styles API at call site (SCSS module into Mantine `classNames`)

```tsx
import styles from './modal.module.scss';

<Modal classNames={{ content: clsx(styles.modal, classNames?.content) }} />;
```

### Shape C — `Form*` (RHF + themed input)

```tsx
export function FormTextInput<T extends FieldValues>({
  name,
  control,
  onChange,
  error,
  ...restProps
}: FormTextInputProps<T>): ReactElement {
  const { field, fieldState } = useController({ control, name });
  return (
    <TextInput
      value={field.value ?? ''}
      onChange={onChange ?? field.onChange}
      onBlur={field.onBlur}
      error={error || fieldState.error?.message}
      {...restProps}
    />
  );
}
```

### Shape D — Presentational component styled with SCSS modifiers

Typed `variant` / `size` props map to SCSS modifier classes:

```scss
@use '@/src/shared/ui/styles/variables' as variables;

.badge {
  border-radius: var(--radius-md);

  &_size_sm { padding: var(--spacing-xs); }
  &_size_md { padding: var(--spacing-sm); }
}
```

```tsx
import clsx from 'clsx';
import styles from './badge.module.scss';

<span className={clsx(styles.badge, styles[`badge_size_${size}`])} />;
```

**SCSS conventions:** file is `<name>.module.scss` next to `<name>.tsx`; BEM-ish nesting
with `_` → `styles.badge_size_sm`; import as `styles`.

**Root class naming — two cases, do not confuse them:**

- **Shape A (`theme.extend({ classNames })`)** — the keys are Mantine's own Styles-API
  contract (`root`, `label`, `section`, …). Using them as keys is correct.
- **Shape B/D (a module you own)** — the single top-level selector is the component's own
  kebab-case name (`PageHeadline` → `.page_headline`, `Badge` → `.badge`), every internal
  part/modifier nested `&_part` under it. Never a generic `.root`/`.wrapper`, never
  unrelated flat top-level classes (`.badge { … } .icon { … }`).

---

## §4. Interaction states → CSS pseudo-classes (core method for a matrix)

State rows (`Default` / `Hover` / `Pressed` / `Disabled` / `Focused`) are **never** a prop
and **never** separate elements. They map onto one element's pseudo-classes, in the
component's SCSS module or the theme module:

```scss
.button {
  background: var(--brand-primary);
  &:hover { background: var(--brand-primary-hover); }
  &:active { background: var(--brand-primary-pressed); }
  &:disabled { background: var(--brand-primary-disabled); }
  &:focus-visible { outline: 2px solid var(--focus-ring); }
}
```

| Matrix state | CSS |
| --- | --- |
| Default | base rule |
| Hover | `&:hover` |
| Pressed | `&:active` |
| Disabled | `&:disabled` (+ `[data-disabled]` / `aria-disabled` where Mantine sets it) |
| Focused | `&:focus-visible` |

### §4a. Do NOT compute per-state values in JS — the `vars`/`styles` trap

Reaching for `Component.extend({ vars: … })` or `{ styles }` to compute a state's
color/border/background in JavaScript renders as an **inline `style` attribute**, which
beats every CSS rule on that property — including pseudo-class-gated ones — regardless of
specificity or `@layer`. If a native Mantine rule also switches that property conditionally
(e.g. `TextInput`'s `&:focus { --input-bd: var(--input-bd-focus); }`), the inline value wins
permanently and the element stops reacting to the state at all.

**Fix: any property that must react to `:hover`/`:active`/`:disabled`/`:focus-visible`/
`:focus-within`/`[data-error]` goes in `classNames` + plain CSS** in `theme.module.scss` or
the component module — never in a `vars`/`styles` function. The only safe use of `vars` is
supplying the _target_ value a stock Mantine pseudo-class rule already switches on (e.g.
setting `--input-bd-focus`, not `--input-bd` itself).

---

## §5. Theme + provider wiring (Next.js App Router)

1. Import **layer CSS** for every installed `@mantine/*` package in the root layout.
2. Import `src/shared/ui/styles/global.scss`.
3. `<html {...mantineHtmlProps}>` + `<ColorSchemeScript />` in `<head>`.
4. Client `providers.tsx`: `<MantineProvider theme={theme}>` (+ `Notifications` if used).
5. Mantine components are client; mark hook-using files `'use client'`. Never use Mantine
   as an RSC leaf without provider context.

Read the relevant guide in `node_modules/next/dist/docs/` before wiring — this Next.js
version may differ from your training data.

---

## §6. Icons & assets (component-relevant)

- **UI icons** → shared `Icon` (generated sprite), `name` prop. **Never** `lucide-react` /
  `@tabler/icons-react`. Before declaring a glyph missing, read the ENTIRE `IconName`
  union and check by meaning AND appearance — a duplicate under a new name is a FAIL.
  A genuinely missing glyph is **generated into the sprite** in the established style and
  reported — full recipe: `../../ui-feature/references/icon-sprite.md`.

  ```tsx
  import { Icon } from '@/src/shared/ui';
  <Icon name='search' className={styles.icon} />; // color via CSS `color: var(--text-tertiary)`
  ```

- **Brand / illustration assets** → `src/shared/ui/assets/` (shared) or the slice's own
  `ui/assets/`, rendered via `next/image`. Never a raw `<img src='/…'>` for content images.

Decide: a UI affordance / action / status mark → `Icon`; a brand / unique illustration →
image asset.

---

## §7. What NOT to do

- No second token pipeline — tokens live in `_variables.scss`.
- No copied-in primitive files — a new primitive is a shared/ui folder built per §3.
- No variant system besides Mantine `variant` / `size` / `color` + SCSS modifiers / theme
  `classNames`.
- No hardcoded hex/px where a token exists (or should exist).
- No kit look-and-feel styled only in features when it belongs in `theme.tsx` /
  `theme.module.scss`.
