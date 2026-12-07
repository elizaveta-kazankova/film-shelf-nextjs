<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Commands

- `npm run check` — typecheck, lint and production build. This is the only gate,
  and CI runs the same command.
- `npm run dev` — start the dev server.

A change is done when `npm run check` passes **and** the scenario from
`features.json` has been walked through end to end. Green checks alone do not
prove that a scenario works.

## Scenarios

`features.json` holds the deliverable scenarios. Each one has `steps` (how to
verify it) and `passes`.

- Change only `passes`, and only after running the steps end to end.
- Editing `description` or `steps` is a requirements decision: propose it
  separately, never as part of an implementation change.
- A failed re-check sets `passes` back to `false`.
- Work on one scenario at a time, and pick one whose `dependsOn` entries have
  `passes: true`.

## Domain language

Read `GLOSSARY.md` before naming modules, types, fields, routes or test titles.
If a request uses a term that conflicts with it, stop and ask.

## Do not weaken the gate

- Do not relax lint rules, add blanket ignores or `eslint-disable` lines to get
  a green run.
- Do not rewrite a scenario's `steps` to match what the code already does.
- Report check results from the actual run; never restate an expected result.

## Architecture and code style

- Do not preserve backward compatibility.
- Choose the simplest implementation that fully meets the current requirements.
- Prefer established, well-maintained libraries over custom implementations.
  Add one only where it is actually needed, and say so when it is not.
- Fix the cause, not the symptom.
- Suggest best practices, even if they may require refactoring.
- Keep changes focused on the requested task.
- Make behavior-changing assumptions explicit.
