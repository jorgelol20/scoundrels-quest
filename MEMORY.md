# MEMORY.md — Scoundrel's Quest
Memoria del proyecto entre sesiones. Máximo ~50 líneas: resume o elimina lo que ya no aporte.
## Estado actual
- `AGENTS.md` completo (stack, arquitectura 3 capas, i18n, datos, límites, verificación manual). `README.md` aligerado a uso operativo + enlace a `AGENTS.md`.
- Alquimista (id 11, codigo `alquimista`, activa): pasiva 2x50% independiente solo-Corazón-que-cura (+25% suelo+clamp, +1 daño); activa `Alquimia Básica` 1/ronda inmediata (pociones 25% c/u; avaricia x2 con arma, sin apilar). Arte `Alquimista.webp` + icono `AlquimiaBasica.webp` pendientes de subir. Logros `victoria_alquimista` (Juventud Eterna) y `habilidad_alquimista` (Transmutación perfecta).
- Espectro (id 10, codigo `espectro`, activo): pasiva inmune a efectos Pica/Trebol no-miniboss, activa `spectreWeaken` -3 sala activa +2 manos, 1 uso/ronda. Arte `Espectro.webp` + icono pendiente de subir.
- `Personajes.php` referencia habilidades por `codigo` (no id hardcodeado): robusto ante huecos del autoincremento (caso local `Toque espectral`=11).
- i18n contenido: rutas públicas (`personajes`, `habilidades`, `cartas`, `modificadores`, `logros`, `partidas`) con middleware `locale`; `useCharacters` con queryKey por idioma + sync a `availableCharacters` (cambio en caliente sin recarga).
- `Character.css`: color negro explícito en `.abilitie-text p` y `.character-description p` (texto heredaba color claro → ilegible sobre caja blanca).
- Tema Halloween: predicado puro `game/season.js` (1-31 oct) + `theme` en `SettingsProvider` (`data-theme`, override `localStorage['sq_theme']` auto/halloween/default) + bloque `[data-theme="halloween"]` en `index.css` + selector en Ajustes (i18n es/en) + banner del menú por tema (`MainPage.jsx`). `Navbar.css` sin hardcodes: fondos/bordes/links a variables (`color-mix` para las transparencias) + brillo naranja del activo en Halloween.
- Guardián (id 12, codigo `guardian`): pasiva −1 a `finalDmg` solo Pica/Trebol (minibosses exentos); activa `Posición defensiva` 1/ronda (−50% floor + −1 a la mano activa, se pierde al huir/cambiar ronda). Logros `victoria_guardian` (Gran Muralla) y `habilidad_guardian` (Guerrero Inamovible, meta 100). Arte `Guardian.webp` + icono `PosicionDefensiva.webp` pendientes de subir por el usuario.
- Elfo: `Abrojos` ya no afecta a minibosses (palo `Miniboss` exento, como Espectro). Glosario unificado: `mano` (antes `sala` en textos visibles); `ronda` = todas las manos hasta completar la baraja.
- `MatchProvider.loadAchievements`: añadidos `victoria_alquimista` (faltaba) y `victoria_guardian`.
- `calcCombatDamage` acepta `guardian: { flat, stance }` namespaced (patrón para futuras mitigaciones); `characters.js` aporta `GUARDIAN_FLAT_REDUCTION`/`calcGuardianStanceDamage`/`isGuardianTarget`.
- Bugs de hooks corregidos: `useUser` llamaba a `requestMatch`/`getNotificaciones` inexistentes y `MatchPage` usaba `error` sin definir; `pnpm test` 53/569 y lint sin `no-undef` en esos ficheros.
- 005 T2–T7: `rey_conejo_asesino` (10/65) + `sed_zanahorias` (cardEffects/combat) + `drawBoss` (MatchProvider/GamePage) + BossZone/locales + seeders; `pnpm test` 54/582.
- 005 completo: T8 textos en `docs/spec/09-bosses.md` (efecto/contraataque/selección/vida 65) y T9 sprite `rey_conejo_asesino.webp` (HTTP 200); seeders aplicados.
- 006 (2026-12-11): reparto adaptativo (`game/deal.js`), tips in-game (`game/tips.js`) y ajustes modales con tuerca en footer; `pnpm test` 57/618. Pendiente T10 (texto en `docs/spec/02-cartas.md`).
- 007 (2026-12-11): apertura guiada de 2 manos con bloqueo por pasos y foco visual en la primera partida/reset (`game/guidedOpening.js`); `pnpm test` 58/629.
- BossZone: sprite y nombre apilados encima de la barra, barra al 100% del contenedor (flex column + inline-size); verificado en Chrome, sin errores de consola.
## Decisiones (y por qué)
- Detalle técnico vive en `AGENTS.md`, no duplicado en `README.md` (evita deriva).m 
- Verificación = manual, sin comandos automatizados (decisión del usuario).
## Aprendizajes y errores a evitar
- `SCOUNDRELSQUEST.md` es fuente de verdad de mecánicas; si discrepa del código, preguntar.
- No meter `Math.random`/`setTimeout` crudo en `game/` ni texto hardcodeado en JSX (rompe paridad i18n).
- Fin de línea: `.gitattributes` fija LF (`* text=auto eol=lf`); Git for Windows usa `core.autocrlf=true` y el git de MSYS2 no, y eso genera ruido CRLF si se mezclan.
- check-rules en Windows: anteponer `C:\Program Files\Git\cmd` al PATH (ERR03); con eso corre y deja solo los 3 ERROR preexistentes.
- Prod: el volumen `app_storage` tapa `storage/app/public`; los assets estáticos se copian desde `/opt/static-storage` en el entrypoint PHP (sin pisar subidas).
## Próximos pasos
- (pendiente)
- 004-T3 (2026-10-07): `resolveRoundTenVictory` puro en `game/bosses.js` + rama de victoria en el efecto de mazo agotado (`GamePage.jsx`, reutiliza `saveAuto`; sin POST directo ni claves i18n nuevas); `bosses.roundten.test.js` (9 tests). `pnpm test` verde (50 ficheros/515 tests).
- 004-T4 (2026-10-08): `planBossGold` idempotente (`bossGoldPaid`, params passthrough, sin pago sin ratio) + adaptador (`bossGoldPaid` con reset por encuentro) + `bosses.bossgold-once.test.js`. `pnpm test` verde (51 ficheros/521 tests). Stash redundante eliminado. Pendiente balance: RATIO_ORO, E, ALFA/MARGEN.
- Desenganche+logro Boss (2026-10-08): `BOSS_ACHIEVEMENTS` + `achievement` en evento `bossDefeated`; adaptador desactiva encuentro (`setBossActive(false)`, manos a 0) tras oro/logro, la ronda sigue. Seeder `Logros.php`: filas `boss_rey_lich/dracula/zombie_putrefacto` (aprobado; re-seed manual pendiente). `pnpm test` verde (51/525).
- `docs/constitution.md`: 7 principios innegociables (stack, spec, capas, tests, datos, idioma, disciplina unipersonal). Detalle operativo sigue en `AGENTS.md`.
- `AGENTS.md` podado (~250→~160 líneas): sin árboles de directorios ni reglas duplicadas; cada sección referencia a su principio y conserva solo el *cómo* (rutas, firmas, ejemplos, pendientes).
- Agentes SDD (`.opencode/agents/`): `coordinator.md` solo-lectura + `planner`/`implementer`/`reviewer` base; specs en `specs/NNN-slug/` (`spec.md`+`plan.md`+`tasks.md`); `/feature` cambio pequeño, `/personaje` trazable.
- Drácula nerf (2026-10-08): fuera robo 3 vida con arma<7; solo festín cada 5 manos de la mano a descartes (tope maxHp), pendiente si no hay enemigo, huidas cuentan. `pnpm test` verde (51/525).
- `dano_base` cableado (2026-10-08): `resolveBossBaseDamage` (GET /bosses por `codigo`, repliegue 6/7/6) + adaptador lo pasa al contraataque (antes `undefined`, nunca pegaba). `bosses.basedamage.test.js` (8 tests). `pnpm test` verde (52/533).
- Contraataque en admin (2026-10-08): ronda válida ≥1 (antes múltiplo de 10); en ronda temprana pega la base sin escalado y el mensaje sale también en admin. `pnpm test` verde (52/537).
- 005-T1 (2026-10-08): sorteo RF02 ya implementado (`selectBossForRound`+`BOSS_DRAW_POOL`, azar vía evento `drawBoss`/`random01`); test `bosses.draw.test.js`. `pnpm test` verde 53/569.
- check-rules 1ª ejecución: 3 ERROR preexistentes de specs anteriores (GamePage.jsx:1246/2465 `Math.random` adaptador; adminMatch.js:177 sin test) → pendiente T10.
