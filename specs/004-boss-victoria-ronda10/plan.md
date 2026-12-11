# Plan 004 — Boss victoria ronda 10

## Enfoque por capas

1. **Puro (`front/src/game/`)**: predicados y transiciones sin React/DOM/azar/`t()`: `isBossDefeatedSinVictoria` (boss a 0 → oro + flag derrotado, sin fin), `isVictoryPorBarajaRonda10` (baraja completa + ronda 10 → victoria), calibrado de vida parametrizado con `E`/`ALFA`/`MARGEN`/`RATIO_ORO` inertes (sin valores efectivos). JSDoc en front, idioma por principio 6.
2. **Adaptador fino**: ejecuta `events` (oro, guardado `POST /partidas`, animaciones/timers vía `useScheduledTimeouts`); inserciones mínimas, sin reescrituras de golpe de `GamePage.jsx` ni `MatchProvider.jsx`.
3. **Vista tonta**: `BossZone.jsx` y pantallas de fin solo renderizan snapshot (`bossHp`/`bossMaxHp`, flag derrotado, victoria); JSX sin texto hardcodeado, todo por `t()` con paridad es/en.

## Fases y orden

### Fase A — Spec `docs/spec/` (requiere aprobación, principio 2)

- Reescribir §09-bosses/Victoria (Boss a 0 = solo `oroBoss`, continúa la ronda) y precisar §09-bosses/Vida (calibrado implica Boss muerto, sin valores) + §10-salida-derrotas (victoria = completar baraja ronda 10 → ronda 11).
- Archivos: `docs/spec/09-bosses.md`, `docs/spec/10-salida-derrotas.md`. No tocar código en esta fase.

### Fase B — Implementación front capas 1–2

- B1 (capa 1): quitar el predicado boss→victoria; añadir `oroBoss` una sola vez + flag `bossDerrotado` que corta contraataques/efectos pero no el encuentro (RF-1/RF-2/RF-5).
- B2 (capa 1): nuevo trigger victoria por baraja completa en ronda 10 (RF-3); 11+ postgame sin efecto.
- B3 (capa 1): calibrado de vida parametrizado inerte (RF-4; ningún número efectivo).
- B4 (capa 2): adaptador ejecuta events (oro sin victoria, continuar ronda, guardado de victoria solo por baraja).
- Archivos afectados: `front/src/game/bosses.js` (o módulo equivalente), `front/src/game/` adyacente de fin de ronda si existe, inserciones en `GamePage.jsx`/hook de encuentro (sin reescritura), `BossZone.jsx` solo si el snapshot cambia.

### Fase C — Tests

- Vitest por RF en `__tests__/` (boss a 0 no victoria, oro una vez + continúa, victoria solo baraja ronda 10, admin temprano sin victoria, calibrado inerte sin valores), más claves i18n si la vista añade alguna; cierre con `pnpm test` en verde.

## Archivos afectados (resumen)

- `docs/spec/09-bosses.md`, `docs/spec/10-salida-derrotas.md` (Fase A, con aprobación).
- `front/src/game/bosses.js` + tests `front/src/game/__tests__/bosses.*.test.js` (Fases B–C).
- Inserciones mínimas en adaptador (`GamePage.jsx` o hook de encuentro) y retoques tontos en `BossZone.jsx` (Fase B).
- Orden: A → B1 → B2 → B3/B4 → C. Sin tocar `MatchProvider.jsx` de golpe, sin migraciones ni `routes/api.php`.
