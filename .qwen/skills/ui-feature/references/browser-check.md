# Rendered check (final phase — quick, no pixel-matching loop)

A quick, cheap sanity pass on the rendered result: confirm the screen mounts and renders
at the reference width, then confirm it adapts sensibly down to 375px. Token discipline,
structure and the gates are already enforced statically in the SKILL's verification step —
this pass catches what static checks can't (a broken layout, an overlap, a squeeze).

**Host reality:** this project runs under Qwen Code on Windows. There is no guaranteed
browser-automation tool. Use whatever the host actually has, in this order:

1. **Browser automation available** (a connected browser MCP / IDE browser) → drive it:
   navigate, resize, screenshot, sweep widths yourself.
2. **No browser tool** (the default) → do the server-side smoke check below yourself, and
   hand the visual + responsive sweep to the user with explicit instructions. **Never
   silently drop the visual pass, never pretend it ran** — report it as *pending user
   review*.

## 1. Mount + serve

1. The screen has a real URL — its `app/` route. Do not invent a showcase route.
2. Ensure the dev server is up: `npm run dev` (background; reuse a running one — never
   restart it). Default `http://localhost:3000`.
3. Smoke-check the route with `curl.exe` (not PowerShell's Invoke-WebRequest alias):
   `curl.exe -s http://localhost:3000/<route>` — expect HTTP 200 and the screen's markup:
   every `render-here` region's identifying text present, no Next.js error overlay /
   digest, no hydration-breaking error in the dev server output. A region missing from the
   HTML is a static-check escape — fix it before any visual pass.
4. If the scenario from `features.json` is in scope, its `steps` are the acceptance
   script — walk what can be walked without a browser (curl, direct requests) and list
   the rest for the user.

## 2. Reference-width check (always first)

At the design reference width (the brief's width, default ~1440): no overflow, no dead
space, regions top→bottom in the brief's order, colors/fonts in the design-system family.
Visual sanity check, not a pixel-by-pixel diff. With browser automation: screenshot and
glance-compare. Without: ask the user to open the URL at that width and confirm.

## 3. Adaptive sweep — down to 375px (mandatory, every run)

A handful of stops between the reference width and **375px** (e.g. reference, ~1024, ~768,
375). At each stop the layout must look adequate and well-composed: no overflow/overlap/
dead space, sensible reflow, right elements shown/hidden. 375 is mandatory on every run —
it verifies the always-on fluid rules, not a second design. Fix anything clearly broken;
don't chase sub-pixel precision.

Without browser automation, give the user the exact stops to check (DevTools device
toolbar) and what to look for; mark the sweep **pending** in the report until they answer.

## 4. Done

Report: URL checked, smoke-check result (HTTP status, regions found), widths swept or
handed to the user, anything fixed, anything left open. One pass is the point — no
iteration budget, no computed-style sampling.
