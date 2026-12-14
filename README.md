# Modern Names

Roll tables and macros for random 1920s-appropriate NPC names (American, Egyptian, French, German, Hispanic, Kenyan, Chinese, South Asian, Russian, Italian, Japanese, Australian, Arab). Does not require Call of Cthulhu.

Chinese names use the Wade-Giles transcription system and are drawn surname-first (e.g. "Wang Wei-kuo"); every other culture is drawn given-name-first.

Requires Foundry **v14+**.

Been working on these roll tables for a while, I'm sure there are oddities I have missed: if a name isn't 'quite right' I tend to just roll for another name.
These are a huge crutch for my keeper style, as I cannot invent names on the fly.

I made these macros because I want to put names directly on tokens. It keeps the chat from getting cluttered up and saves me from needing to copy-paste.

Also it helps reduce player bloodthirstyness when it looks like they are killing people with names.

https://github.com/user-attachments/assets/8ca4f94c-9d2e-4f4d-98bc-4bb39ec908a7

### Token status effects

When the module is active, these show up in every token's **Assign Status Effects** menu: Drinking, Inebriated, High, Caffeinated, Hungover, Disguised, Smoking, Joint, Downers, Medicated, Cigar and Aroused. They work in any system, including Call of Cthulhu.

Icons are from [game-icons.net](https://game-icons.net/), licensed [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/):

| Effect | Icon | Artist |
| --- | --- | --- |
| Drinking | [drinking](https://game-icons.net/1x1/delapouite/drinking.html) | Delapouite |
| Inebriated | [knockout](https://game-icons.net/1x1/skoll/knockout.html) | Skoll |
| High | [powder](https://game-icons.net/1x1/lorc/powder.html) | Lorc |
| Caffeinated | [coffee-cup](https://game-icons.net/1x1/delapouite/coffee-cup.html) | Delapouite |
| Hungover | [vomiting](https://game-icons.net/1x1/lorc/vomiting.html) | Lorc |
| Disguised | [prank-glasses](https://game-icons.net/1x1/caro-asercion/prank-glasses.html) | Caro Asercion |
| Smoking | [cigarette](https://game-icons.net/1x1/delapouite/cigarette.html) | Delapouite |
| Joint | edited from [cigarette](https://game-icons.net/1x1/delapouite/cigarette.html) | Delapouite |
| Downers | [square-bottle](https://game-icons.net/1x1/lorc/square-bottle.html) | Lorc |
| Medicated | [pill](https://game-icons.net/1x1/lorc/pill.html) | Lorc |
| Cigar | [cigar](https://game-icons.net/1x1/delapouite/cigar.html) | Delapouite |
| Aroused | [smitten](https://game-icons.net/1x1/lorc/smitten.html) | Lorc |

The module itself is tiny: roll tables, macros, one init hook. The repo around it exists for **GitHub CI** and **local DevX** so we can answer:

> Is it safe to upgrade to v14?

Docker + Quench + Cypress run the same checks locally and on every push. I run paid games on Start Playing; I need modules I use to stay reliable and current.

## Installation

In Foundry → **Install Module** → paste manifest URL:

```
https://github.com/Achoobert/FoundryVTT-modern-names/releases/latest/download/module.json
```

Use **`latest/download`**, not `download/latest`. Tags include a **`v`** prefix (e.g. `v0.1.0`, not `0.1.0`):

```
https://github.com/Achoobert/FoundryVTT-modern-names/releases/download/v0.1.0/module.json
```

## Sidewalk Bystanders (region behavior)

Fake foot traffic for city scenes.

1. Make a civilian actor. In its prototype token, turn on **Randomize Wildcard Images** and point the image at a wildcard path (e.g. `tokens/civilians/*.webp`).
2. Draw a long, thin rectangle region along the sidewalk.
3. Add a **Sidewalk Bystanders** behavior and drop in one or more actors. Each actor has a weight; weights are relative, so civilian `99` + police officer `1` makes about 1% of walkers police.

While the game is unpaused, the GM's client spawns a token at one short edge, walks it to the other short edge, then deletes it. Each one gets a random modern name.

Spawn interval, max walkers, and speed are min/max ranges. Each spawn rolls a new wait, each walker rolls its own speed, and the walker cap is re-rolled every spawn, so the crowd thins and thickens instead of ticking like a clock.

## Random NPC

One click, one new NPC. The **Random NPC** macro picks a random culture and gender, rolls a name, rolls all the trait tables (personality, look, style, goal, method) into the actor's description, and makes a new actor from a basic stat block for your system.

Look and style come from a **rich** or a **poor** set (200 entries each), picked at random per NPC. To pick the set yourself, select tokens and use **Random Traits (Rich)** or **Random Traits (Poor)** from the Traits folder. Plain **Random Traits** picks rich or poor at random for each token.

- The actor goes in the **Random Basic NPC** actor folder (made if missing).
- Its token is linked, and one is dropped in the middle of your current view.
- The **Actor Namer** macros do the same with their own culture and gender when no token is selected. With tokens selected they rename them, like before.

Supported systems: Call of Cthulhu 7e (`CoC7`), Mothership (`mosh`), Delta Green (`deltagreen`), Blades 68 (`blades68`). Stat blocks live in `scripts/npc-templates/`.

## Development

1. Copy [`fvtt.config.example.js`](fvtt.config.example.js) → `fvtt.config.js`. Set `userDataPath` to your Foundry user data folder.
2. `npm install`
3. `npm run build:all` — `compendiums-build` (YAML → `packs/`, generated, not in git), then module + Quench test module into `Data/modules/…`

Day to day:

- `npm run watch` / `npm run watch:tests` — rebuild on change
- `npm run compendiums-build` — after editing compendium YAML or macro manifest

`packs/` is build output from [`compendiums/`](compendiums/). CI and release always run `compendiums-build` first.

### Adding or changing name macros

- Edit [`compendiums/macro-manifest.yaml`](compendiums/macro-manifest.yaml) and [`compendiums/template.yaml`](compendiums/template.yaml)
- Edit roll table IDs in [`scripts/table-ids.js`](scripts/table-ids.js) when tables change
- Logic lives in [`scripts/namer.js`](scripts/namer.js)
- Run `npm run macros-generate` (or `compendiums-build`) — do not hand-edit `compendiums/en-macros.yaml`

## Tests (Quench + Cypress)

1. Set `testWorldName` and `testSystemManifestUrl` in `fvtt.config.js` (see example).
2. `npm run build:all` on the host.
3. `npm run startDevEnv` — syncs `.env`, installs Quench + test system + world, starts Foundry 14 in Docker → http://localhost:30000 (`npm run stopDevEnv` to tear down).
4. In-world: Quench → batches `modern-names.api`, `modern-names.compendiums`, `modern-names.rolls`, `modern-names.bystanders`, `modern-names.npc`.
5. `npm run test` (interactive Cypress) or `npm run test:ci` (headless). Both expect a running Foundry: run `npm run startDevEnv` first (CI boots it in the workflow).

Missing Cypress binary: `npm run cypress:install`.

Refresh Quench/world without full boot: `node ci_scripts/install-quench.js`.

### Docker notes

- `cp .env.example .env` — `startDevEnv` runs `sync-env-from-fvtt-config.js` so **absolute** `FOUNDRY_USERDATA_HOST` matches `userDataPath` (relative paths break with `--project-directory docker`).
- Auth: `FOUNDRY_USERNAME`, `FOUNDRY_PASSWORD`, `FOUNDRY_ADMIN_KEY` in `.env`.
- Felddy runs as uid **1000**; on Linux before Docker: `sudo chown -R 1000:1000 foundrydata docker/secret docker/container_cache`.

**Empty Game Worlds / 0 systems:** wrong userdata mount. `startDevEnv` uses `docker compose … up -d --force-recreate`. Check mount: `docker inspect foundry-modern-names-test --format '{{range .Mounts}}{{if eq .Destination \"/data\"}}{{.Source}}{{end}}{{end}}'` — must equal `userDataPath`.

Harness: [`ci_scripts/install-quench.js`](ci_scripts/install-quench.js), [`wait-for-foundry.js`](ci_scripts/wait-for-foundry.js), [`write-ci-config.js`](ci_scripts/write-ci-config.js) (not in release zip; zip ships [`scripts/`](scripts/) + built `packs/`).

### Foundry download cache (CI + local)

| Layer | Source | Cached |
|-------|--------|--------|
| Felddy image | Docker Hub | Runner layer cache |
| Foundry app zip (`14.364`) | foundryvtt.com | `docker/container_cache` + `foundrydata/resources` (GHA cache key `foundry-dist-*`) |

Bump **`FOUNDRY_CACHE_VERSION`** in [`.github/workflows/ci.yml`](.github/workflows/ci.yml) and **`FOUNDRY_VERSION`** in [`docker/docker-compose.yml`](docker/docker-compose.yml) together for a new patch.

Quench + Delta Green: separate `e2e-deps` cache in CI.

| Batch ID | Topic |
|----------|--------|
| `modern-names.api` | Module API surface |
| `modern-names.compendiums` | Roll table and macro packs |
| `modern-names.rolls` | Draw from name tables |
| `modern-names.status-effects` | Token status effects and icons |

## License

GPL-3.0

Status effect icons in [`assets/icons/`](assets/icons/) are from [game-icons.net](https://game-icons.net/) under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
