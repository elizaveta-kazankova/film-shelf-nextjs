# RTK Query + the local entity-api factory — creators, models, cache, tags

Reference for the data-access layer. Open it when the resource shape is unclear, a cache
utility / tag / optimistic update is needed, or a domain does something the compressed
context (`logic-context.md`) does not cover.

The factory code in `src/shared/api` is **local to this repo**, inspired by
`RonasIT/rtkq-entity-api` and `RonasIT/axios-api-client` — those packages are NOT
dependencies. Take ideas (or code, adapted) from them; keep the local surface minimal.
Transport is RTK Query's built-in `fetchBaseQuery` — no axios unless a concrete need
appears (say so if it does).

## §1 Resource shapes — which creator

The shape follows from the **contract's routes**, never from the class an endpoint returns.

| Shape | Route evidence | Creator |
| --- | --- | --- |
| `list-resource` | list **and** single-by-id endpoints (exposed Data API table, `GET /{plural}` + `/{id}`) | `createEntityApi` (§3) |
| `singleton-resource` | one object on a fixed path, no id, no list (session, own profile) | `createAppApi` (§4) |
| `custom-only` | only action routes under a prefix (TMDB search proxy, auth actions) | `createAppApi` (§4) |
| `models-only` | no route of its own AND no feature calls it | no `api.ts`, `model/` only |

Decision checks: 1. search the contract for the entity's routes; no list + no single →
not a list-resource. 2. Would §3 need `omitEndpoints` on nearly all verbs + a hand-written
inject for every real route? → singleton/custom-only, §4. 3. A reused entity class does
not make a list-resource. 4. `models-only` needs both negatives proven.

## §2 Models and class-transformer

```
src/entities/<entity>/
  model/            <entity>.ts, <value-object>.ts, <action>-params.ts, tag.ts, status.ts
  api/              api.ts (RTKQ), fetch-<thing>.ts (server-side plain fetch)
  ui/               entity-level components (from /ui-feature)
  index.ts          public barrel
```

- `BaseEntity<TId>` (local, `src/shared/api`) gives `id` + the identity plumbing the
  factory relies on. A plain class for a nested value object.
- Every persisted field needs `@Expose` — mapping runs with `excludeExtraneousValues:
  true`, so an undecorated field silently disappears in both directions.
- `@Type(() => Number)` for numeric strings, `@Type(() => Other)` for a nested model
  (imported from the owner entity), `@Exclude()` for a derived getter.
- `reflect-metadata` is imported once, at the client entry (providers) — and in any server
  entry that maps models.

Direction helpers:

| Direction | Call |
| --- | --- |
| response → model | `plainToInstance(Model, response, { excludeExtraneousValues: true })` |
| model → body | `instanceToPlain(model)` (or a local `prepareRequestParams(params, Model)`) |

The factory applies both automatically for generated endpoints; a hand-written endpoint
must call them itself.

## §3 `createEntityApi` — list-resource (local factory)

```ts
export const reviewApi = createEntityApi({
  entityName: 'review',            // tag type; an enum member when the entity declares one
  entityConstructor: Review,
  baseEndpoint: '/reviews',
  omitEndpoints: ['delete'],       // only what the contract really lacks
});
```

Generated endpoints/hooks: `get`/`useGetQuery`, `search`/`useSearchQuery`,
`searchInfinite`/`useSearchInfiniteQuery`, `create`/`useCreateMutation`,
`update`/`useUpdateMutation`, `delete`/`useDeleteMutation`.

- `create`/`update` take the **entity itself**; the body is `instanceToPlain` of that
  model; `update` is distinguished only by `id`. No `{Entity}CreateRequest` DTOs.
- `search` takes a `PaginationRequest` (extend per entity for extra filters, decorated
  with `@Expose({ name: '…' })`); the wire syntax for filters/pagination follows the
  contract (PostgREST operators vs plain params) — the factory's query builder is the one
  place that encodes it.
- Extend behaviour with `.enhanceEndpoints`; add routes with `.injectEndpoints` — both are
  stock RTK Query, the factory adds nothing proprietary on top.
- Tags: `providesTags` on get/search (`{ type, id }` per record + `{ type, id: LIST }` on
  lists); `invalidatesTags` on writes (LIST + the touched id). Cross-api invalidation from
  `onQueryStarted` via the other api's `util.invalidateTags`.

## §4 `createAppApi` — singleton / custom-only

Local wrapper: `createApi({ baseQuery, reducerPath, tagTypes, endpoints })` with the shared
`fetchBaseQuery` pre-bound. Each api declares only its own `reducerPath` (unique,
`{domain}Api`), optional `tagTypes`, and endpoints. Every endpoint spells out `query`,
`transformResponse`, and (for writes) the body mapping itself — canonical shape in
`logic-context.md` §4B.

- A singleton write usually ends with `upsertQueryData` on its own `get`, or
  `invalidateTags` when the response shape differs from the cached one.
- Repeated per-id reads declare one tag type and `providesTags: (r, e, id) => [{ type, id }]`
  so a mutation in another api can invalidate exactly that id.

## §5 The fetch client

`src/shared/api/base-api.ts` owns the transport:

- `fetchBaseQuery({ baseUrl, prepareHeaders })` — `baseUrl` from `src/shared/config`
  (Neon Data API URL, or the app's own proxy routes for Function/TMDB endpoints).
- `prepareHeaders` attaches the Neon Auth session token **client-side only**
  (`typeof window === 'undefined'` → no token). The token source is the Neon Auth client
  (see the `neon-auth` skill); never hardcode or log it.
- Consequences: RSC / route handlers must not call the api hooks or the client baseQuery.
  They use `fetch-<thing>.ts` helpers taking parameters (and a token, when private)
  explicitly. Clients are created lazily — CI builds without Neon env must pass.

## §6 Cache utilities (stock RTK Query first)

| Need | Use |
| --- | --- |
| write an updated entity into cached queries | `api.util.updateQueryData(endpoint, arg, draft => …)` |
| remove an entity from cached queries | `updateQueryData` filtering it out, or `invalidateTags` |
| seed/replace a cached query (singleton PUT, server-fetched props) | `api.util.upsertQueryData(endpoint, arg, value)` |
| force a refetch in another api | `otherApi.util.invalidateTags([...])` from `onQueryStarted` |

Optimistic updates only for changes that cannot fail server-side; otherwise wait for
`queryFulfilled` before touching the cache. A `handleEntityUpdate`-style helper is written
locally only when the same patch repeats across 2+ domains — not pre-built.

## §7 Store + provider

`src/shared/api/store.ts` registers every api in **both** the `rootReducer` map and the
`middlewares` array, plus each slice's reducer and listener middleware. The Redux
`<Provider>` wraps the client tree (next to `MantineProvider`); the store is never imported
into a server component. Public RSC data reaches the client as props; seed the cache with
`upsertQueryData` only when the client actually needs reactive refetching.

## §8 Do nots

- No api / slice / listener / model under `app/` or inside a feature that belongs to an
  entity — entity data lives in `src/entities/<entity>`, cross-screen feature state in
  `src/features/<feature>/model`.
- No raw JSON in the store or a component: everything through `plainToInstance` /
  `instanceToPlain`.
- No duplicate of a shared model per parent; no nested relation inlined as a local class.
- No `createEntityApi` on a singleton/custom-only resource.
- No `try/catch` around a hook call (read `isError`/`error`); `.unwrap()` in `try/catch`
  only in an async handler.
- No guessed route: if the contract does not have it, ask.
- No TMDB (or any secret-bearing) call from the client — proxy it server-side.
- No Ronas packages in `package.json` — the factory is local code.
