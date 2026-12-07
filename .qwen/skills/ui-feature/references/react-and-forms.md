# React, state/effects & forms — UI-only cheat-sheets

Apply these directly. Visual surface only: mocked props, no RTK Query / slice / listener /
store; a form's submit handler stays a `console.log(values)` — real wiring is
`/feature-logic`.

## React components

- **Declaration:** `export function Name({...}: NameProps): ReactElement {}` — function
  declaration, named export. Default export only in `app/**/page.tsx` / `layout.tsx`.
- **Body order:** context hooks (`useRouter`, `useParams`, `useTranslations`) → queries/selectors → refs +
  `useState` → derived values (flat consts, not `useMemo`) → handlers → effects (if any) → JSX.
- **Handlers:** `const handleX = (...): void => {...}` for logic; inline arrow for trivial
  one-liners. Do not wrap in `useCallback` without a measured reason.
- **File shape:** one component = one `<name>.tsx` holding only orchestration (hooks,
  state, handlers, JSX). Sub-components → their own folder; helpers → the slice's `lib/`.
- **Icons:** `Icon` from `@/src/shared/ui`, `name` from the sprite union.
- **Memoization:** `useMemo` / `useCallback` / `React.memo` NOT by default — only when the
  profiler showed real re-renders.

### Decomposition thresholds (apply as you write, not at 500 lines)

- A sub-component gets its **own folder** only for a real reason: it **owns a hook / state /
  effect**, it is **rendered inside a `.map`** (list / row / card item), or it is **reused in
  more than one place**. **Size alone is not a trigger.**
- A **single-use, hook-less presentational block stays in the parent — even a sizeable one**
  (inline JSX in `return`, or a local `const element = (...)`). Pulling out _markup_ needs a
  trigger above; pulling out _logic_ is always right (helpers → `lib/`).
- **No pass-through wrappers — prefer the larger component.** Never create a component
  whose body is just one other component and adds no markup/state/logic. One screen region
  = ONE component named for the region. Length is a **last-resort** trigger, about the
  **parent**: only when the file itself grows hard to read (well past ~150 lines) lift out
  its one or two largest self-contained blocks — not a swarm of small ones.
- Every standalone function longer than ~7–10 lines (parser, formatter, mapper, pure
  derivation) and every static grid/column/label config array → the slice's `lib/<name>.ts`.
  Group related helpers in one file (`parse-dates.ts` = `toDisplayDate` + `toWireDate`).
- **Exception — a plain derived property of a single entity model belongs on the model,
  not in `lib/`.** A value computed purely from fields already on an entity class (a
  concatenated label, a computed flag) is a `get` on that model in
  `src/entities/<entity>/model/`. Locale/format-specific display logic stays a `lib/`
  function; reach for `lib/` only when the derivation spans several entities or needs
  external input.
- Shared local types (form-value types, prop unions reused by sub-components) — one type
  per file in the slice's `model/`, re-exported from its barrel.
- Don't create `model/` or `lib/` folders "for the future" — add one when the first real
  type/helper appears.

## State & effects

- **`useState`** — only for **local** state that changes on user interaction (toggle,
  input, dialog open). Do NOT use for: derived values (compute on render); server data
  (RTK Query — data wiring, out of scope); form fields (React Hook Form); cross-component
  (Redux slice); mirror of a selector. `useState + useEffect(() => setX(deriveFrom(props)))`
  — delete both, compute in render.
- **`useEffect`** — only for synchronizing with an **external system**: subscribe to a
  non-React event source (timer, deep link); imperative DOM (focus, scroll, keyboard);
  cleanup of such a subscription. Do NOT use for: "reset state when X changes" (reset in
  the handler, or `key={x}`); "fetch on mount" (RTK Query); "run after dispatch" (listener
  middleware); "compute derived" (on render); "validate form" (Yup schema).
- **Cleanup is mandatory** if the effect subscribes. Do not disable
  `react-hooks/exhaustive-deps` without an explicit commented reason.
- **`useRef`** — for values that change between renders without a re-render. Do not read a
  ref in render for UI.

## Avoid prop drilling — encapsulate, or lift to store

A prop threaded through 2+ components that never read it is prop drilling — a sign the
component boundary is wrong. Before adding another such prop:

- **Push the state down** into the leaf that actually needs it (its own `useState` /
  `useController`).
- **Pass composed children (slots), not data,** through a wrapper that only places content.
- **Cross-component state several distant siblings need → React Context scoped to the
  slice**, not a prop threaded through every level. This skill does not wire a real Redux
  slice, but "no store yet" is not a license to drill: a small slice-local context keeps
  the same components working once the value moves to a slice later. Flag in the final
  note when state looks like it will need a slice once data is wired.
- **A component with 4+ props it only forwards** is the concrete smell: fold it back per
  the decomposition thresholds, or move the prop to context/store.

## Mantine wrapping & SCSS conventions

Tokens and placement are in `references/architecture.md`. Component shapes:

- **Shape A — thin `App*` wrapper:** wrap a Mantine primitive + app concerns (loading flag,
  disabled gating); visual defaults come from `theme.tsx`.
- **Shape B — Styles API at call site:** compound widgets pass an SCSS module into Mantine
  `classNames`: `<Modal classNames={{ content: clsx(styles.modal, classNames?.content) }} />`.
- **Shape C — `Form*` (RHF + themed input):** see the forms section below.
- **Shape D — slice layout skin:** raw Mantine layout/typography + `App*` atoms, skinned
  via a co-located `<name>.module.scss`.
- **SCSS module conventions:** file is `<name>.module.scss` next to `<name>.tsx`, imported
  as `styles`; BEM-ish nesting with `_` (`.hero { &_title {…} }` → `styles.hero_title`);
  `@use '@/src/shared/ui/styles/variables' as variables;` for breakpoints; `var(--token)`
  for every value; `clsx` for class merges.
- **Root class = the component's own name — always.** The single top-level selector in a
  module is the component's kebab-case name (`ShelfGrid` → `.shelf_grid`), every element
  nested `&_child` under it — never a flat set of unrelated top-level classes. A
  sub-component gets its own root named after **itself**. The one exception is Mantine's
  Styles API **keys** (`classNames={{ root, label, content }}` / `theme.extend`) — those are
  Mantine's contract; the **values** are still your module's own classes and follow the rule.
- **Reuse ladder:** shared/ui exports → raw `@mantine/core` → `theme.extend` for
  look-and-feel (in `theme.tsx`, not copy-pasted per slice) → new shared/ui folder only for
  app-level behavior or a reusable compound.
- **Next.js wiring:** every component using hooks, state, or interactive Mantine primitives
  starts with `'use client'`. Only `app/**/page.tsx` / a pure server layout stays a Server
  Component. Never use Mantine as an RSC leaf without provider context.

## Forms (RHF + Yup) — schema + fields + layout; submit stays mocked

Three pieces: `{Entity}FormSchema` class in the slice's `model/<entity>-form.ts`; `Form*`
wrappers from `src/shared/ui`; and — only when reused — a `use{Entity}Form` hook. Default
is single-use: everything inline in the component. Strings go through next-intl
(`references/architecture.md`), including validation messages.

- **Schema class** owns defaults via its constructor, exposes `formValues` (a `get`
  returning every public field), and a **static** `validationSchema(t)` that **takes the
  translator as a parameter**:
  `public static validationSchema(t: (key: string) => string): Yup.ObjectSchema<…>`,
  called from the component as `{Entity}FormSchema.validationSchema(tShared)` where
  `tShared = useTranslations('Shared')`. Validators call `t('VALIDATION.TEXT_EMAIL_REQUIRED')`
  against the `Shared` namespace. The class lives outside React's render cycle — never a
  translation hook inside it. A schema with no user-visible messages may use a no-arg
  `static get validationSchema()` — rare; prefer the method shape.
- **Field wrappers** — `Form*` components from `src/shared/ui`, one per field kind
  (`FormTextInput`, `FormSelect`, `FormTextarea`, `FormCheckbox`…). A wrapper runs `name` +
  `control` through `useController` and feeds `field` / `fieldState` into the Mantine input.
  Never bind `<input>` / `form.watch` + `setValue` / `{...form.register()}` inline. If a
  needed `Form*` twin is missing, **create it first** in `src/shared/ui/form-<kind>/`.
- **Single-use form (default):** `useForm` + resolver + submit handler inline in the
  component. `defaultValues: new {Entity}FormSchema().formValues` (instance + getter —
  never spread the class). `resolver: yupResolver({Entity}FormSchema.validationSchema(tShared))`
  (method shape — pass the translator). Submit = `console.log(values)`.
- **Delayed defaults** (values arrive after a query, or editing a different record):
  `form.reset(new {Entity}FormSchema(initial).formValues)` in an effect — never pass
  dynamic `defaultValues` to `useForm` (RHF reads them once on mount).
- Promote to a `use-<entity>-form.ts` hook (owning `useForm`, the mutation, error reporting)
  **only** when a second consumer appears — don't pre-extract.

Single-use skeleton:

```tsx
'use client';

export function AddReview(): ReactElement {
  const t = useTranslations('AddReview');
  const tShared = useTranslations('Shared');
  const formSchema = new ReviewFormSchema();
  const { control, handleSubmit } = useForm({
    defaultValues: formSchema.formValues,
    resolver: yupResolver(ReviewFormSchema.validationSchema(tShared)),
  });

  const submit = handleSubmit((values) => {
    console.log(values); // mocked. Real mutation + error mapping is /feature-logic.
  });

  return (
    <form onSubmit={submit}>
      <FormTextInput name='rating' control={control} label={t('TEXT_LABEL_RATING')} />
      <AppButton type='submit'>{t('BUTTON_SAVE')}</AppButton>
    </form>
  );
}
```
