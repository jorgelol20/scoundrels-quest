# Plan — Apertura guiada de la primera partida (007)

## Enfoque por capas

1. **Pura (`front/src/game/guidedOpening.js`):**
   - `buildGuidedOpeningDeck` reordena las 7 cartas sin cambiar la composición.
   - `isGuidedCardAllowed`, `advanceGuidedStep`, `nextGuidedStepAfterHand`,
     `isGuidedFreeStep` y `guidedStepTip`.
   - Tests en `__tests__/guidedOpening.test.js`.
2. **Estado (`SettingsProvider.jsx`):**
   - `guidedOpeningPending` + `completeGuidedOpening`.
   - `localStorage['sq_guided_opening_done']`.
   - `resetTips` deja la apertura pendiente para la siguiente partida.
3. **Adaptador (`GamePage.jsx`, símbolos `startNewRound`, `fillRoom`,
   `processCardAction`, `scape`, `handleUseAbility`):**
   - Inyecta el mazo guiado en la ronda 0 si la apertura está pendiente.
   - Bloquea cartas/huida/habilidad fuera del paso actual.
   - Avanza el paso al jugar la carta correcta y al repartir la mano siguiente.
4. **Vista:** avisos del paso actual con `GameTips`; foco visual con `GuidedSpotlight`
   (oscurece el resto y resalta la carta objetivo) y textos es/en en `game.json`.
5. **Ajustes:** nota en el bloque Tutorial de `SettingsPanel`.
6. **Verificación:** `pnpm test`, `vite build`, `check-rules` y `MEMORY.md`.

## Archivos afectados y orden

1. `front/src/game/guidedOpening.js` + test.
2. `front/src/context/SettingsProvider.jsx`.
3. `front/src/components/pages/GamePage.jsx`.
4. `front/src/locales/{es,en}/game.json` y `settings.json`.
5. `front/src/components/settings/SettingsPanel.jsx` + `SettingsPage.css`.
6. `specs/007-apertura-guiada/tasks.md`, `MEMORY.md`.

## Riesgos / notas

- El bloqueo debe liberarse siempre: al completar, al desactivar consejos o al fallar el
  mazo guiado (RF02/RF10).
- No tocar la composición del mazo ni el balance; solo el orden de las 7 cartas.
- Los pasos usan valores concretos; si una carta no existe, no se activa la apertura.
