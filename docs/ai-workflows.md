# AI development workflows

How work moves through this repository. Every workflow below ends in the same
place: `npm run check` passes **and** the matching `features.json` scenario has
been walked end to end. Green checks alone do not prove that a scenario works.

## The common loop

1. Read `AGENTS.md` for policy, `GLOSSARY.md` for names, `features.json` for
   scope.
2. Before writing Next.js code, read the relevant guide in
   `node_modules/next/dist/docs/`.
3. Make the smallest change that fully meets the current requirement.
4. Run `npm run check`.
5. Walk the scenario steps against a running app.
6. Change `passes` in `features.json` — only after step 5.
7. Commit in English, scoped to one change.

## New feature

**Trigger:** a scenario with `passes: false` whose `dependsOn` entries all have
`passes: true`.

- Treat the scenario's `steps` as the acceptance criteria; do not invent extra
  scope.
- Check the terms against `GLOSSARY.md` before naming modules, types, fields,
  routes or test titles.
- Find the external dependencies first — env variables, branch settings, CI
  secrets — and agree on them before writing code.
- Implement the narrowest vertical slice that makes the scenario pass.
- Run the gate, walk every step, then set `passes: true` in the same commit as
  the code.

**Stop when:** the work needs credentials or shared settings, or the platform
behaves differently from what the scenario says. A scenario that no longer
matches reality is a requirements decision, proposed separately.

## Testing and verification

**Trigger:** after any behaviour change, or on an explicit "check this" request.

- Automated layer: `npm run check` is the only gate, and CI runs the same
  command. If a test runner is ever added, it belongs inside that gate.
- Manual layer: the scenario `steps`, run against a real environment.
- Collect evidence — response codes, rendered output, stored rows — and report
  what passed, what failed and what could not be exercised.
- Never rewrite a scenario's `steps` to match what the code already does.
- A failed re-check sets `passes` back to `false`.

**Stop when:** a step needs a service, secret or inbox that is not available.
Say so; do not imitate a successful run.

## Small change or bug fix

**Trigger:** a localised defect or a small adjustment.

- Reproduce it, or state the reproduction you are relying on.
- Fix the cause, not the symptom.
- Keep the diff minimal and focused on the reported task.
- Run the gate; if behaviour changed, walk the affected scenario.
- Commit with `fix:` separately from feature work.

**Stop when:** the cause sits in the architecture or demands a different
library. That is a decision, not a fix.

## Refactoring

**Trigger:** structure changes while behaviour stays the same.

- Gate green before, change, gate green after.
- Leave `steps` and `passes` untouched; refactoring does not rewrite the spec.
- Commit with `refactor:` and do not mix in behaviour changes.
- Do not preserve backward compatibility; choose the simplest implementation
  that fully meets current requirements.
- Suggest best practices even when they mean further refactoring, but as a
  separate step.

## Requirements and scenarios

**Trigger:** `description`, `steps`, `dependsOn` or the scenario set itself must
change.

- This is a requirements decision: propose it on its own, with the consequences
  for dependent scenarios.
- In an implementation commit, only `passes` changes.

## Research and explanation

**Trigger:** "how does this work", "why does it fail", "which approach".

- Read only: code, bundled docs, git history.
- Answer with file references and quoted evidence.
- Make no speculative edits on the way.

**Stop when:** the answer needs a run or access you do not have. State that
instead of guessing.

## Agent-facing documentation

**Trigger:** policy, glossary, README or workflow docs.

- Write agent-facing docs (`AGENTS.md`, `features.json`, `GLOSSARY.md`, this
  file) and commit messages in English.
- Do not weaken the gate: no relaxed lint rules, blanket ignores, or
  `eslint-disable` lines.
- New domain terms go through agreement and then into `GLOSSARY.md`.

## Commits and pull requests

- Start with `git status`, `git diff HEAD` and `git log` to separate your work
  from pre-existing changes and to match the message style.
- Stage only the paths that belong to the change.
- Write the message about why the change exists, not only what it does.
- Confirm `git status` after the commit.
- Push only when asked.

## When to stop and ask

- A request uses a term that conflicts with `GLOSSARY.md`.
- The task needs a shared or external setting changed: a Neon branch, CI
  secrets, permissions, deployed configuration.
- The action is hard to reverse.
- The requirements leave a real gap.
- The implementation would change behaviour by default.

## Lessons this repository has already produced

- **CI has no secrets.** The production build must succeed without Neon env, so
  a page that reads the request keeps that read out of prerendering (for
  example behind `connection()` or `<Suspense>`), and external clients are
  created lazily rather than at module scope. Otherwise the gate is green
  locally and red in CI.
- **A scenario can disagree with the platform.** Sign-up required "the account
  exists only after the correct code", while the auth branch issued a session
  immediately. The right move was to stop and raise it as a configuration or
  requirements decision, not to bend the steps.
- **Direct requests beat code reading.** A single `POST` to the endpoint
  revealed the real behaviour faster than any amount of reading.