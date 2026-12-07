# Full logic-wiring workflow — escalation

The long form of the `/feature-logic` run. Open it **only** when an escalation trigger
fires: more than two new domains in one run, a slice plus realtime plus form together, a
resource whose shape resists classification, or a migration/refactor of an existing
data-access layer. A standard task is served by `logic-context.md` alone.

Each step ends with an explicit `Output:` line in the report, so a reviewer can see what
the step produced without re-reading the diff.

## Step 0 — frame the task

Fill the six questions (`logic-context.md` §2) as a table before any file is touched. A
step may be skipped later **only** if its Step-0 answer was NO; note the skip in the final
report.

Also fix, in one line each: the screen path, the entity folders, the contract source
(in-repo artifacts / live Neon branch / mocks-only), and the prior-art domain — **one**
existing domain of the same _shape_, not of the same entity class. If a `features.json`
scenario is in scope, name its id — its `steps` are the acceptance script.

`Output:` the Step-0 table + the paths + scenario id.

## Step 1 — read the existing surface

Read the screen's components. Extract:

- mock arrays/objects and their field names (the draft model),
- inert handlers (`console.log`, `() => {}`) — each becomes a mutation or a navigation,
- local state: which parts stay `useState` (pure UI), which are URL state (searchParams),
  which are cross-screen (slice),
- whether a form exists (`useForm`, inputs, submit),
- hard-coded option lists that are really a reference entity (§1 pass B),
- related features the screen opens (a modal from another slice) — note them, do not pull
  them into this run without an explicit request.

`Output:` the mocked→real table, one row per mock.

## Step 2 — verify the contract

For every endpoint the screen needs, confirm path, method and field names against the
contract source (`logic-context.md`): in-repo schema/OpenAPI/Function sources, or the live
Neon branch via MCP/CLI. snake_case on the wire becomes `@Expose({ name: '…' })`. No
matching route → stop and ask. No contract reachable → check fields against the existing
mocks and say so explicitly in the final report. Decide public (server fetch) vs private
(RTKQ) per read.

`Output:` per domain — the endpoint list with methods, the shape verdict, public/private.

## Step 3 — models

Create or extend `src/entities/<entity>/model/` per `logic-context.md` §3. When several
domains are new, do all the models first: nested `@Type(() => Other)` links surface a
missing domain earlier than the api files do.

Checks before moving on: every field decorated; numeric strings typed; shared models
imported, not copied; enums extracted; barrels updated.

`Output:` file list per domain, with NEW/EXTEND per file.

## Step 4 — api per domain

Pick the branch per domain (§4A / §4B) — the shape decides, not the entity class. Write
domains in dependency order: a domain another imports from goes first. Bootstrap
`src/shared/api` if this is the first logic run (`rtk-query-entity-api.md`).

For a large run, write the endpoints first and the cache reactions (`onQueryStarted`,
`invalidateTags`) second, once all the apis exist — cross-api invalidation needs both
sides.

`Output:` per domain — creator, endpoints, omitted verbs, custom routes, tags.

## Step 5 — slice + listener (Q3 = YES)

`src/features/<feature>/model/` — `slice.ts` + `listener.ts` per `logic-context.md` §5.
Decide deliberately what the slice owns: cross-screen selection, drafts. URL filters stay
in searchParams; a filter used by exactly one screen stays in component state or the URL.

`Output:` state shape, actions, selectors, and each listener with its trigger.

## Step 6 — form (Q4 = YES)

Schema class in the slice's `model/`, wiring and submit per `logic-context.md` §6
(`validationSchema(tShared)` — next-intl `Shared` namespace). For a large form, put the
values→entity mapping in `lib/build-<entity>.ts` from the start; a mapper written inline
"for now" is the usual source of a 400-line component.

`Output:` schema fields, validation rules, the mutation the submit calls, the lib file.

## Step 7 — streaming (Q5 = YES)

`onCacheEntryAdded` per `logic-context.md` §7. Subscribe after `cacheDataLoaded`,
unsubscribe after `cacheEntryRemoved`, map every payload through `plainToInstance`. One
handler per channel; a second query patches through the owning api's utils.

`Output:` channel, events, and which cache each event patches.

## Step 8 — wire the component

Walk the Step-1 table row by row (`logic-context.md` §8). Nothing in the JSX layout
changes: this step swaps values and handlers only. A field the API returns but the UI has
no place for is reported, not laid out; a field the UI shows but the API lacks is reported
as a contract gap. New visible strings go through next-intl.

`Output:` the mocked→real table with each row marked done, plus any gap found.

## Step 9 — store

Register reducers and middleware (`logic-context.md` §9). Then re-read `store.ts` once: a
domain present in `rootReducer` but missing from `middlewares` is the classic silent bug.

`Output:` the store diff.

## Step 10 — verify

Run **`npm run check`** — the project's only gate (typecheck + lint + build). Fix the
code, not the report; never weaken lint. Then re-check the FSD boundaries: no upward or
same-layer imports, nothing under `app/` holding business logic, no client store/token
code reachable from a server component. Walk the scenario steps as far as the environment
allows (direct requests beat code reading); report what passed, what failed, what could
not be exercised. `passes` in `features.json` changes only after a full end-to-end walk —
and that belongs to the `/feature` run or an explicit verification request, not to a
partial wiring task.

`Output:` command run + result, scenario steps exercised vs pending.

## Final report

- domains created / extended,
- store diff,
- mocked→real table,
- what was deliberately skipped and why (Step-0 answer NO),
- what needs checking against the contract (fields verified against mocks only, gaps),
- follow-ups deferred out of scope (a related modal, a second screen using the domain).
