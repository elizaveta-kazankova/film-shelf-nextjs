# Logic-wiring context — data-access, API, forms, wiring

Compressed source of truth for a **`/feature-logic`** run: a screen is already laid out
with mocks, and you replace them with real data. Stack: **single Next.js App Router repo +
FSD + Redux Toolkit + RTK Query + a local entity-api factory (inspired by
`RonasIT/rtkq-entity-api` — no Ronas dependency) + class-transformer models +
react-hook-form/Yup + next-intl**.

**Neon is treated as an EXTERNAL API.** There is no backend repository. The database,
auth and endpoints live on Neon: the Data API (REST over the branch schema) and/or Neon
Functions (custom HTTP endpoints declared in `neon.ts`). Work with it exactly as you would
with any third-party REST backend: verify the contract, never invent a route.

## Contract source — resolve in this order, never guess

1. **The user already named it** (prompt or a prior `/feature-logic-plan` run) — trust it.
2. **In-repo contract artifacts** — schema/migrations (`schema.sql`, `db/`, `migrations/`),
   an OpenAPI file, endpoint docs under `docs/`, `neon.ts` function declarations and their
   source files. Locate them; don't assume a path.
3. **The live Neon branch** — via the Neon MCP server / `neon` CLI (schema inspection,
   Data API surface). The `neon-postgres` / `neon-auth` / `neon-functions` skills carry the
   tooling details.
4. **None reachable** — warn once, cross-check fields against the existing mocks only, and
   never invent a route (ask).

The endpoint syntax (PostgREST-style filters vs custom Function routes) comes from the
contract, not from assumption. Auth: Neon Auth issues the session token; private requests
carry it, public reads don't.

## Public vs private data (project decision)

- **Public pages** (film page, public profile/shelf): read **server-side with plain
  `fetch`** in the RSC/route layer so the data is maximally fresh; optionally combine with
  RTK Query on the client for interactivity (seed the cache from the server-fetched props
  via `api.util.upsertQueryData`, then let hooks own refetching). Server fetch helpers live
  in `src/entities/<entity>/api/fetch-<thing>.ts`, take their parameters explicitly, and
  never import the client store or the token interceptor.
- **Private data** (own shelf editing, session): **RTK Query only**, client-side, token
  attached in `prepareHeaders`.
- **Mutations**: RTK Query mutations with tag invalidation. When a mutation changes data
  that a public RSC page renders, also refresh the server payload (`router.refresh()`
  after `.unwrap()`, or a revalidating server action) — tag invalidation alone does not
  touch RSC output.
- **Third-party APIs with secrets (TMDB)**: never called from the client with a key.
  Proxy through an `app/api/…/route.ts` handler or a Neon Function; RTK Query hits the
  local proxy route. The key stays server-side.
- **CI has no secrets**: the production build must succeed without Neon env. Keep
  request-time reads out of prerendering (`connection()` / `<Suspense>`), create clients
  lazily, never at module scope.

## FSD paths

| What | Where |
| --- | --- |
| entity models | `src/entities/<entity>/model/` |
| entity api (RTKQ) + server fetch helpers | `src/entities/<entity>/api/` |
| base api creator + fetch client + entity-api factory | `src/shared/api/` |
| store registration | `src/shared/api/store.ts` |
| feature slice + listener | `src/features/<feature>/model/` |
| form schema | the owning slice's `model/<name>-form.ts` |
| component-side transforms | the owning slice's `lib/<name>.ts` |

Import direction is absolute (shared → entities → features → widgets → pages → app);
slices import each other only through barrels, never across the same layer. Entity api
belongs to its entity; a feature never owns a model another feature needs — promote it to
`entities/`. Names follow `GLOSSARY.md` (film, review, shelf, profile, author, owner…).

**Bootstrap (first logic run):** if `src/shared/api` doesn't exist, create it minimally —
`base-api.ts` (fetch client + `createAppApi`), `entity-api.ts` (`createEntityApi`),
`store.ts`, Redux provider wiring — per `references/rtk-query-entity-api.md`. Dependencies
(`@reduxjs/toolkit`, `react-redux`, `class-transformer`, `reflect-metadata`) are added with
`npm install` and named in the final note. Only what this run needs.

---

## §1 Domain tracing — which domain owns which field

Two **independent** passes per field/relation. Merging them is the most common mistake.

**Pass A — who owns the record** (sources of truth, best → worst):

1. **The schema** (in-repo migrations / live branch inspection) — a field that is an FK to
   a table with its own primary key → **a separate domain** (`review.film_id` → `film`;
   `review.author_id` → `user`). A JSON column with no table of its own → a value object
   inside the parent.
2. **The API contract** (OpenAPI / Data API surface / Function sources) — the same schema
   reused under a different endpoint, or its own route prefix → a separate resource.
3. **Naming heuristic** — a field named like another product entity → that entity.

**Pass B — does the domain have its OWN endpoint** (this, not pass A, decides the shape):

- Search the contract for the entity's route: an exposed Data API table (list + single by
  id) or a Function route `GET /{plural}` (+ `/{id}`) → a **full list-resource** with its
  own `api.ts`, even if this screen only reads it as a nested field.
- Scan the existing component for **disguised consumers**: a hard-coded array / tabs /
  select options whose values are those of a reference entity (status tabs, genre filter)
  — almost always an endpoint of that entity, not a constant. (Exception: a genuinely
  static enum the API also uses, e.g. the glossary's Status values, may stay a shared
  enum — prove it from the contract.)

**Hard tracing rules:**

- A nested field belongs to **its own** domain, imported into the parent — not a local
  class inside the parent.
- A shared model is **one** model. Several parents pointing at the same table = one
  domain. Never `ReviewFilm` / `ShelfFilm` copies of `Film`.
- A record reached through a join/pivot is its own domain, not a sub-object of the parent.
- **`models-only` is a conclusion, not a default.** Legal only when pass B is negative on
  both counts: no endpoint of its own AND no feature calls it. Nesting proves ownership
  (pass A), never shape.

Record the conclusion per field with both proofs: `A: <table/FK/schema>`,
`B: <route found | no route, not called>`.

---

## §2 Step-0 — the six questions

Answer before writing anything; a step may be skipped **only** if its answer is NO.

| # | Question | Decides |
| --- | --- | --- |
| Q1 | resources + shape | entity folders, §3/§4 |
| Q2 | endpoints per domain (reads AND writes) | §4 branch and `omitEndpoints` |
| Q3 | cross-screen state | §5 slice + listener |
| Q4 | form | §6 |
| Q5 | streaming / realtime | §7 |
| Q6 | contract source | repo artifacts / live branch / mocks-only (warn) |

Shapes (from pass B):

| Shape | Condition | Branch |
| --- | --- | --- |
| `list-resource` | list + single-by-id endpoints | §4A `createEntityApi` |
| `singleton-resource` | one object on a fixed path (session, own profile) | §4B `createAppApi` |
| `custom-only` | only action routes under a prefix (TMDB search proxy, auth actions) | §4B `createAppApi` |
| `models-only` | pass B negative on both counts | no `api.ts`, `model/` only |

**Wrong-branch test:** if §4A would need `omitEndpoints` on all (or nearly all) verbs plus
a hand-written inject for every real route — it is a singleton/custom-only, use §4B. A
reused entity class does not make a list-resource.

---

## §3 Models

One folder per entity: `src/entities/<entity>/{model/, api/, ui/, index.ts}`.

- File names carry no redundant prefix inside their own folder (`review/model/review.ts`).
- A record with a server id extends the local `BaseEntity<TId>` (`src/shared/api`); a
  value object is a plain class. Both get
  `constructor(model: Partial<T>) { Object.assign(this, model); }` (`super(model)` first
  when extending).
- Wire naming (snake_case columns) → `@Expose({ name: 'snake_case' })`; a matching name
  gets a bare `@Expose()`. **A field without `@Expose` is dropped** — mapping runs with
  `excludeExtraneousValues: true`.
- Numeric strings → `@Type(() => Number)`. Nested relation → `@Type(() => Other)` imported
  from the owner entity. Derived display values are `@Exclude()` getters on the model;
  formatting-heavy logic goes to the slice's `lib/`.
- Enums live in the entity's `model/` (`status.ts`), UPPER_SNAKE_CASE keys, singular type
  name, no `Enum` postfix. Glossary terms are the vocabulary.

**Canonical write endpoints take the entity itself.** `create`/`update` send
`instanceToPlain` of the same model — `update` differs only by carrying an `id`. Do not
invent `{Entity}CreateRequest`/`{Entity}UpdateRequest`. A separate `{Action}Params` class
exists only for a **custom** write route whose body ≠ the entity.

---

## §4 API

### §4A `createEntityApi` — list-resource (local factory, `src/shared/api/entity-api.ts`)

```ts
export const reviewApi = createEntityApi({
  entityName: 'review',
  entityConstructor: Review,
  baseEndpoint: '/reviews',
  omitEndpoints: ['delete'], // only verbs the contract genuinely lacks
});
```

Generated hooks: `useGetQuery`, `useSearchQuery`, `useSearchInfiniteQuery`,
`useCreateMutation`, `useUpdateMutation`, `useDeleteMutation`. Extra routes via
`.injectEndpoints`; cache reactions via `.enhanceEndpoints` / `onQueryStarted`
(`references/rtk-query-entity-api.md`). Filter/pagination request classes extend the local
`PaginationRequest`, filters decorated with `@Expose({ name: '…' })` — the wire syntax
(PostgREST operators vs plain query params) follows the contract.

### §4B `createAppApi` — singleton / custom-only

```ts
export const sessionApi = createAppApi({
  reducerPath: 'sessionApi',
  endpoints: (builder) => ({
    get: builder.query<Session, void>({
      query: () => ({ url: '/session', method: 'GET' }),
      transformResponse: (r) => plainToInstance(Session, r, { excludeExtraneousValues: true }),
    }),
  }),
});
```

Rules for both branches: request bodies through `instanceToPlain`/`prepareRequestParams`,
responses through `plainToInstance(Model, …, { excludeExtraneousValues: true })` — raw
JSON never reaches the store. Tag names live in the entity's `model/tag.ts` enum. A
singleton write usually ends with `upsertQueryData` on its own `get`, or `invalidateTags`.

**Server-side reads** (RSC, route handlers) cannot use the client api hooks or its token
interceptor. They use the plain `fetch` helper in `src/entities/<entity>/api/fetch-<thing>.ts`
(public data: no token; private server reads: token passed explicitly).

---

## §5 Slice + listener (only when Q3 = YES)

`src/features/<feature>/model/` — `createSlice` with a `selectors` block; export
`{name}Actions`, `{name}Reducer`, `{name}ReducerPath`, `{name}Selectors`. Side effects
(storage, cascading refetch, redirects) go into `createListenerMiddleware` —
`startListening({ actionCreator })` for own actions, `startListening({ matcher:
api.endpoints.x.matchFulfilled })` to react to a request. Never a `useEffect`-to-dispatch.

**URL state is not Redux state.** Filters that must live in the URL (the shelf-filters
scenario: shareable link, back button) stay in `searchParams` (`useSearchParams` /
`useRouter`), passed into query args for reactive refetch. A slice owns only genuinely
cross-screen client state (drafts, selection that survives navigation).

---

## §6 Form (only when Q4 = YES)

### §6a Schema

The slice's `model/<name>-form.ts`: a class with public fields initialized in the
constructor, a `formValues` getter, and a **static** `validationSchema(t)` that receives
the translator (`useTranslations('Shared')` in the component) and returns the Yup object.
Never a translation hook inside the class. Messages resolve against the `Shared`
namespace (`t('VALIDATION.TEXT_EMAIL_REQUIRED')`).

### §6b Wiring and submit

```ts
const formSchema = new ReviewFormSchema();
const { control, handleSubmit, setError } = useForm({
  defaultValues: formSchema.formValues,
  resolver: yupResolver(ReviewFormSchema.validationSchema(tShared)),
  mode: 'onChange',
});
const [save, { isLoading }] = reviewApi.useCreateMutation();

const submit = handleSubmit(async (values) => {
  try {
    await save(buildReview(values)).unwrap();
    router.refresh(); // when a public RSC page renders this data
  } catch (error) {
    if (!applyApiValidationErrors(error, setError, formFieldByApiKey)) {
      showError(getApiErrorMessage(error));
    }
  }
});
```

Inputs are the `Form*` wrappers from `src/shared/ui` (`name` + `control`, `useController`
inside); the submit button takes `isLoading`. Validation errors from the API map onto
fields via the shared `applyApiValidationErrors` helper (`src/shared/lib`) before any
toast. `buildReview` (values → entity) lives in the slice's `lib/` when >~10 lines.

---

## §7 Streaming / realtime (only when Q5 = YES)

`onCacheEntryAdded` on the query that owns the data: build the handler, `await
cacheDataLoaded`, subscribe, `await cacheEntryRemoved`, unsubscribe. Patch through
`updateCachedData` (or the owning api's utils), map payloads with `plainToInstance`.
Neon Realtime, when the contract uses it, is just the event source — the pattern is the
same. One subscription per channel; a second query patches through the owning api.

---

## §8 Wiring into the component

Replace mocks one by one against the mocked→real table:

| Before (mocked) | After (wired) |
| --- | --- |
| hard-coded array (private) | `entityApi.useSearchQuery(new PaginationRequest({ … }))` |
| hard-coded array (public page) | server `fetch` helper in the RSC; optionally seed RTKQ for interactivity |
| hard-coded single object | `entityApi.useGetQuery(id)` / server fetch |
| `console.log('delete')` | `useDeleteMutation` + confirmation |
| `onSubmit={() => {}}` | §6b submit |
| local filter/tab state | query args (reactive refetch); URL filters stay in searchParams |

- Keep `app/` route entries thin (≤30 lines); no business logic in `app/`.
- Loading/error come from the hook (`isLoading` / `isFetching` / `isError`) — never wrap a
  hook call in `try/catch`; `.unwrap()` in `try/catch` only inside an async handler.
- No business logic in `useEffect`; cross-request reactions belong in a listener.
- Component-side transforms >~7–10 lines → the slice's `lib/<name>.ts`, not inline.
  Field-level wire mapping stays in the model (`@Expose`/`@Type`).
- Layout and styles are `/ui-feature`'s job. A field missing from the UI is reported, not
  laid out. New visible strings go through next-intl (slice namespace, `TEXT_`/`BUTTON_`
  prefixes).

---

## §9 Register in the store

`src/shared/api/store.ts` — **both** places:

```ts
const rootReducer = { [reviewApi.reducerPath]: reviewApi.reducer, [nameReducerPath]: nameReducer };
const middlewares = [reviewApi.middleware, nameListenerMiddleware.middleware];
```

A missing `middleware` entry silently kills caching and invalidation. New tag types are
declared on the api that owns them. The Redux provider wraps the client tree; the store
is never imported into a server component.

---

## Escalation triggers — open more only when one fires

| Trigger | Open |
| --- | --- |
| unclear factory/shape, cache utils, tags, optimistic update | `references/rtk-query-entity-api.md` |
| >2 new domains, or slice + realtime + form in one run | `references/feature-logic-workflow.md` |
| the screen is not laid out yet, or JSX layout has to change | `/ui-feature` — stop this run |
| the contract has no route for something the screen needs | ask the user; never invent a route |
| Neon tooling (schema inspection, auth, functions) | the `neon-postgres` / `neon-auth` / `neon-functions` skills |
