# Nurse RPG

A fork of the OSCE gym for one uncomplicated birth. The player picks a role. The doctor conducts on the delivery bench (`src/game/delivery/`). The midwife conducts on her bench (`src/game/midwife/`). The A&E nurse assists on her bench (`src/game/nurse/`). The two nurse choices are decisions in the scene, not a scored viva. Do not put the other stations back. Do not add complications, traps, or a viva.

Role wording is `src/game/delivery/roles.ts`, applied from `?role=` on the play route. The jazz bed is original and lives in `src/game/sfx.ts`.

## Commands

- `npm run typecheck` and `npm test` before every commit.
- `npm run dev` serves on port 8080.

Legacy packs under `content/packs/` stay so the engine tests have fixtures. The player catalog offers only `og-delivery`.
