# Plan — Rey conejo asesino (005)

## Enfoque por capas

1. **Pura (`front/src/game/`):** extender `bosses.js` (catálogo/sorteo/daño/vida) y el
   bloqueo `sed_zanahorias` en `cardEffects.js`/`combat.js` (lista cerrada RF05, exención
   `life_steal` RF06, corte de `progresive_heal` RF10). Azar solo vía `events`, sin
   `Math.random` nuevo. Primero funciones + tests unitarios.
2. **Adaptador fino:** `MatchProvider.jsx` — sorteo en ronda múltiplo de 10 vía evento,
   aplicación del bloqueo durante el encuentro, otorgar `victoria_rey_conejo` al vencer
   (RF02/RF05–RF07/RF10). Sin reescritura completa; tocar solo el hook/símbolo indicado.
3. **Vista tonta:** `GamePage.jsx` / `BossZone.jsx` — mostrar boss/sprite `ReyConejo.webp`
   (RF09 pendiente usuario) y textos solo vía `t()` es/en. Sin lógica de reglas en JSX.
4. **Back (contenido aprobado):** seeder `Bosses` con `updateOrCreate` por `codigo` estable +
   traducciones es/en (`Carrot Craze` / `Mad Rabbit King`) + logro `victoria_rey_conejo`
   (RF07/RF08). Solo `auth:sanctum` + `admin`. Balance (daño 10 / vida 65) ya aprobado.

## Archivos afectados y orden

1. `front/src/game/bosses.js` + `front/src/game/__tests__/bosses.*.test.js` (RF02/RF03/RF04).
2. `front/src/game/cardEffects.js` y/o `combat.js` + tests (RF05/RF06/RF10).
3. `front/src/context/MatchProvider.jsx` (símbolo: hook de resolución de ronda/boss) (RF02/RF05–RF07/RF10).
4. `front/src/pages/GamePage.jsx` y `front/src/components/BossZone.jsx` (o equivalente existente) (RF09 + textos `t()`).
5. Back: seeder `Bosses`, ficheros de traducciones, logro (RF07/RF08).
6. `docs/spec/09-bosses.md` — SOLO usuario (RF01). `ReyConejo.webp` — SOLO usuario (RF09).
7. Verificación final: `pnpm test` + `node scripts/check-rules.mjs --base=<ref>`.

## Riesgos / notas

- No tocar `calculateWeaponPrice` / `calculateHealPrice` ni rebalancear otros bosses.
- Regla admin vigente (Boss invocado sin victoria) y muerte simultánea/recarga: según spec vigente, fuera de alcance.
