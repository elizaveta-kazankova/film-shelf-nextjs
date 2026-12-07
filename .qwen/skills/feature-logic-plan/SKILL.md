---
name: feature-logic-plan
description: >-
  Turn a free-form logic-wiring description into a ready prompt for /feature-logic: domain tracing against the Neon contract (schema + endpoints), resource shapes, Step-0 table, wire map. Does not write code. Use when the user runs /feature-logic-plan.
disable-model-invocation: true
---

# /feature-logic-plan

Takes a free-form description of a logic-wiring task (the component is **already laid
out**, you need to wire data/API/form) and returns a filled-in prompt for `/feature-logic`.
Separates **fact-gathering and domain tracing** from **writing the logic**, so the user can
see and correct the domain map before the work starts.

This command **writes nothing to code**. Only text in the chat.

Analogous to `/ui-feature-plan`, but for logic wiring. Neon is the external API — there is
no backend repo; the contract is the schema + endpoint surface (in-repo artifacts or the
live branch).

## When to use

- "connect data to screen X", "wire the feature to the API", "make the form actually
  submit", "add logic to `<feature>`"
- the component already exists (mocks, `console.log` handlers, hard-coded arrays)
- the user is unsure which entities/models to create and where to put what

## When NOT to use

- purely visual work → `/ui-feature-plan` / `/ui-feature`
- a filled-in Step-0 + domain map already given → straight to `/feature-logic`
- a single trivial change (swap one hook) → just answer

## Flow

### 1. Preflight (fast, mandatory)

If an item fails — pause with a single question.

- [ ] **The component already exists.** A path to the screen's composition/component (or
      easy to find by name under `src/pages`, `src/features`, `src/widgets`). Read it — it
      is the source of "what is mocked". Without a laid-out component there is nothing to
      wire — suggest `/ui-feature` first.
- [ ] **Contract source.** In-repo artifacts (schema/migrations, OpenAPI, `neon.ts`
      Function sources, endpoint docs) or the live Neon branch via MCP/CLI — see
      `../feature-logic/references/logic-context.md` "Contract source". If neither — warn:
      domains/fields will be cross-checked against the existing mocks only, and ask the
      user to confirm endpoint names.
- [ ] **Scenario.** If a `features.json` scenario covers this wiring, note its id — its
      `steps` constrain what must actually work (e.g. filters in the URL, private-note
      secrecy).

Preflight is cheap: one read of the component, one ls over `src/entities` + the contract.

### 2. Read the component and capture "what is mocked"

- **Mock data** — hard-coded arrays/objects and their field names (a draft model), as-is.
- **Inert handlers** — `console.log('edit')`, `onClick={() => {}}`, `onSubmit={() => {}}` —
  each becomes a real mutation/navigation.
- **Local state** — filters, tabs, modal open state. Decide: stays `useState` (UI), lives
  in the URL (searchParams — shareable filters), or is cross-screen (Redux slice).
- **Form?** — `useForm` / inputs / submit present → Step 6 active.
- **Related features** — a modal/sheet of another slice that also needs logic. Note it,
  don't pull it into the same prompt without an explicit request.

### 3. Domain and relation tracing (THE MAIN PART)

Open `../feature-logic/references/logic-context.md` §1 and
`../feature-logic/references/rtk-query-entity-api.md` §1. Two **independent** passes per
field/relation — merging them is the main mistake.

**Pass A — who owns the record** (best → worst):

1. **The schema** (in-repo migrations / live branch) — an FK to a table with its own PK →
   **a separate entity** (`review.film_id` → `film`). A JSON column with no table → a value
   object inside the parent.
2. **The API contract** (OpenAPI / Data API surface / Function sources) — the same schema
   under a different endpoint or its own prefix → a separate resource.
3. **Naming heuristic** — a field named like another product entity → that entity.

**Pass B — does the entity have ITS OWN endpoint** (decides the resource shape). For
**each** entity from pass A, including nested relations:

- Search the contract for its route: an exposed Data API table (list + single) or a
  Function route `GET /{plural}` (+ `/{id}`) → a **full list-resource** with its own
  `api.ts`, even if the screen reads it only as a nested field.
- Scan the component for disguised consumers: hard-coded tabs/select options whose values
  are a reference entity's values — almost always that entity's endpoint, not a constant
  (a genuinely static enum proven from the contract may stay shared).

**Hard tracing rules:**

- A nested field belongs to the resource's entity, imported into the parent — not a local
  class inside the parent.
- A shared model is ONE model — several FKs to the same table = one entity, never
  `ReviewFilm`/`ShelfFilm` copies.
- A record through a join/pivot is its own entity.
- **`models-only` is a conclusion, not a default.** Only when pass B is negative on both
  counts (no route AND no caller). Nesting proves ownership, never shape.

Write the conclusion per field with **both proofs**: A (table/FK/schema) and B (route
found / not; does a feature call it).

### 4. Resource classification (Step-0 draft)

Classify **each** entity from the domain map, including nested relations:

| Shape | Condition (proof from the contract) | Branch |
| --- | --- | --- |
| `list-resource` | list + single-by-id | 4A `createEntityApi` |
| `singleton-resource` | one object on a fixed path (session, own profile) | 4B `createAppApi` |
| `custom-only` | only action routes (TMDB search proxy, auth actions) | 4B `createAppApi` |
| `models-only` | pass B negative on both counts | no `api.ts`, `model/` only |

**Wrong-branch test:** if 4A would need `omitEndpoints` on all (or almost all) verbs + a
manual inject for every real route → singleton/custom-only (4B). A reused entity class
does not make a list-resource.

Two mandatory lookups per entity: the contract route search (a **contract fact** — without
it do not set `models-only`), and `ls src/entities/<entity>/` → EXISTS (extend) or NEW.

**Canonical write endpoints take the entity itself** — no `{Entity}CreateRequest` DTOs;
`{Action}Params` only for a custom write route whose body ≠ the entity.

Also decide per read: **public** (server fetch in the RSC, optionally seeding RTKQ) vs
**private** (RTKQ only) — and note mutations that must also `router.refresh()` public RSC
data.

### 5. Prompt generation

Output the final prompt as **one code block**, ready to copy:

```
/feature-logic

Component: <path to the laid-out screen composition>   (already laid out)
Entities root: src/entities/
Contract: <in-repo artifacts path | live Neon branch | none (cross-check with mocks)>
Scenario: <features.json id, or "none">
Prior art: <matching entity of the same shape, or "none — first domain">

Step-0:
  Q1 resources: <"/reviews" → review (EXISTS|NEW, shape) ; …>
  Q2 endpoints: <per entity: reads GET … ; writes POST/PATCH/DELETE ; custom: … ; public/private per read>
  Q3 global state: YES (<feature> slice owns <what>) | NO   (URL filters → searchParams, not Redux)
  Q4 form: YES (<Entity>FormSchema → <mutation>) | NO
  Q5 streaming: YES (<endpoint> ← <event>) | NO
  Q6 contract: artifacts | live branch | none

Domain map (src/entities):
  - <entity> → NEW|EXTEND → shape: list|singleton|custom → endpoints: <…>
      canonical model: <Entity> | reused from <other> | none
      models to add: <entity>.ts, <action>-params.ts, tag.ts, …
  - <shared-entity> → NEW models-only | EXISTS → imported by: <entity>.<field>, …

Relation → domain trace (per nested field: pass A owner + pass B route):
  - <field> on <Entity> → entity `<owner>` [shape]  (A: <FK/table/schema> ; B: <route | no route, not called>)
  - <ref-field> (status/genre…) → entity `<owner>` [list-resource]  (A: … ; B: own route — consumer: hard-coded tabs in component)

Form (if Q4=YES):
  - schema: model/<entity>-form.ts → <Entity>FormSchema, static validationSchema(tShared)
  - submit: <entity>Api.useCreateMutation / useUpdateMutation (distinguish by id), inline
  - request DTO: none — canonical create/update accept <Entity> itself; <Action>Params ONLY
    for a custom write route whose body ≠ <Entity>

Slice (if Q3=YES): feature `<feature>` owns <drafts/selection/…>; listener reacts to <actions>

Wire map (mocked → real):
  - <mockArray> (private) → <entity>Api.useSearchQuery(…)
  - <mockArray> (public page) → server fetch helper in the RSC (+ optional RTKQ seed)
  - console.log('edit') → useUpdateMutation (+ router.refresh() if public RSC data changed)
  - console.log('delete') → <entity>Api.useDeleteMutation
  - <local filter state> → query args / searchParams (reactive refetch)

Utils (slice lib/ transforms, NOT inline):
  - <name>.ts — e.g. build-review.ts (form values → Review)

Store: register <entity>Api.reducer + middleware (+ <feature>Reducer/listener if slice)
```

### 6. Batch question (optional, max 1 round)

Acceptable doubts: a field that traces to no source; an ambiguous shape (list vs
singleton); slice vs local vs URL state; a related modal wired now or separately; a
missing contract route (mock it / skip / ask).

### 7. Final message

> Copy the block above and send it as a new message to launch `/feature-logic`. Check
> first the **domain map** and **relation→domain trace** — they determine which entity
> folders get created and where shared models settle.

Optionally offer to launch `/feature-logic` with this prompt right away.

## Output style

- 1–3 lines of reasoning at the top: what is mocked, the slice, the contract source.
- Preflight problems first, then stop.
- A code block with the prompt. One batch question, if needed. A final parting note.

## Hard "do nots"

- Do NOT write code. Only the prompt in the chat. Do NOT launch agents.
- Do NOT declare an entity EXISTS without an `ls` of its folder.
- Do NOT create per-parent copies of a shared model; do NOT inline a nested relation as a
  local class of the parent.
- Do NOT create `{Entity}CreateRequest`/`{Entity}UpdateRequest` for canonical create/update.
- Do NOT set `models-only` without the contract route search (pass B).
- Do NOT set `list-resource` on a singleton/custom-only just because it returns an
  existing class.
- Do NOT plan URL filter state as a Redux slice.
- Do NOT plan a client-side call to a secret-bearing API (TMDB) — proxy it.
- Do NOT guess a route that is not in the contract — ask.
- Do NOT use names that conflict with `GLOSSARY.md`.
- Do NOT ask more than one round of questions.

## Cost

~6–12k tokens: read of the component, ls/grep over entities + contract artifacts (or a
targeted live-branch inspection). No agents.
