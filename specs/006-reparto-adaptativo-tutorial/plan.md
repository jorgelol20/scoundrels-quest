# Plan — Reparto adaptativo, tutorial en partida y ajustes superpuestos (006)

## Enfoque por capas

1. **Pura (`front/src/game/`):**
   - `deal.js`: reglas RF01–RF05 (vida baja, arma fuerte, arma asegurada, prioridad,
     integridad). Entrada/salida sin React ni azar.
   - `tips.js`: selector puro de aviso (`pickGameTip`) con prioridad y marcas vistas
     (RF06/RF07).
   - Tests en `__tests__/deal.test.js` y `__tests__/tips.test.js`.
2. **Adaptador (`GamePage.jsx`, símbolo `fillRoom` y `startNewRound`):**
   - `fillRoom` usa `planRoomDraw` y actualiza `enemyStreakRef`.
   - `startNewRound` aplica `clusterEnemiesForStrongWeapon` tras barajar la ronda.
   - `useEffect` de avisos + estado `activeTip`; no se toca el resto del flujo.
3. **Estado/persistencia (`SettingsProvider.jsx`):**
   - `tipsEnabled`, `seenTips`, `changeTipsEnabled`, `markTipSeen`, `isTipSeen`,
     `resetTips`, persistidos en `localStorage` (RF08/RF10).
4. **Vista:**
   - `SettingsPanel.jsx` extraído de `SettingsPage.jsx` (mismos controles + tutorial).
   - `GameSettingsModal.jsx` superpuesto (RF09).
   - `GameTips.jsx` aviso no bloqueante (RF06/RF07).
   - Tuerca en `Footer.jsx`: en `/jugar` emite `abrirAjustesPartida`; fuera navega.
5. **i18n:** claves nuevas en `game.json`, `settings.json` y `nav.json` (es/en).
6. **Docs de mecánicas:** el texto de §02-cartas queda como tarea-para-usuario; el
   implementer no edita `docs/spec/`.

## Archivos afectados y orden

1. `front/src/game/deal.js` + test.
2. `front/src/game/tips.js` + test.
3. `front/src/context/SettingsProvider.jsx` (estado de tutorial).
4. `front/src/components/pages/GamePage.jsx` (símbolos: `fillRoom`, `startNewRound`,
   render; sin reescritura).
5. `front/src/components/settings/SettingsPanel.jsx` (nuevo).
6. `front/src/components/pages/SettingsPage.jsx` (pasa a usar el panel).
7. `front/src/components/settings/GameSettingsModal.jsx` (nuevo) + CSS.
8. `front/src/components/game-components/GameTips.jsx` (nuevo) + CSS.
9. `front/src/components/structure/Footer.jsx` + `Footer.css` (tuerca).
10. `front/src/locales/{es,en}/{game,settings,nav}.json`.
11. `specs/006-.../tasks.md` y `MEMORY.md`.

## Riesgos / notas

- El reparto es balance: los valores están aprobados y no se cambian sin nueva aprobación.
- `GamePage.jsx` y `MatchProvider.jsx` son grandes: solo editar los símbolos indicados.
- La salida de `/jugar` guarda derrota: el modal evita la navegación.
- No introducir `Math.random` en `game/`; el azar sigue en el adaptador.
- Probar `pnpm test` y `check-rules` al final.
