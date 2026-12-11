# Tasks 004 — Boss victoria ronda 10

- [ ] T1 — Spec `docs/spec/`: reescribir Victoria + Vida + salida
  - Archivos: `docs/spec/09-bosses.md`, `docs/spec/10-salida-derrotas.md` (requiere aprobación del usuario, principio 2; sin código).
  - Leer: `spec.md` entera (§09-bosses/Victoria, §09-bosses/Vida, §10-salida-derrotas).
  - Criterio: §09-bosses/Victoria dice Boss a 0 = solo `oroBoss` y continúa la ronda; §09-bosses/Vida dice calibrado implica Boss muerto sin valores (`E` sin definir, `ALFA`/`MARGEN`+`RATIO_ORO` inertes); §10-salida-derrotas dice victoria = completar baraja ronda 10 → ronda 11.
  - Test: revisión del diff de los dos archivos contra RF-1…RF-5 (sin `pnpm test` exigible aquí).

- [ ] T2 — Quitar trigger boss→victoria (capa 1 + adaptador fino)
  - Archivos: `front/src/game/bosses.js` (puro), inserción mínima en adaptador (`GamePage.jsx` o hook de encuentro; sin reescritura de golpe, sin tocar `MatchProvider.jsx` de golpe).
  - Leer: `spec.md` RF-1 (§09-bosses/Victoria) + U1–U4.
  - Criterio: `bossHp` a 0 no emite fin/victoria en ningún encuentro (10/20/30 o admin temprano); contraataques/efectos del Boss cesan por flag derrotado.
  - Test: vitest `boss a 0 → { victoria: false, fin: false, bossDerrotado: true }` en rondas 10/20 y con boss admin en ronda 4.

- [ ] T3 — Trigger completar-baraja-ronda-10 (capa 1 + adaptador fino)
  - Archivos: `front/src/game/` (módulo de fin de ronda/bosses), adaptador fino para guardado.
  - Leer: `spec.md` RF-3 (§10-salida-derrotas).
  - Criterio: solo baraja completa en ronda 10 dispara victoria + guardado `POST /partidas` sin duplicar; rondas 11+ no disparan esta victoria (postgame).
  - Test: vitest `baraja completa ronda 10 → victoria`, `baraja completa ronda 9/11 → no victoria`, `ronda 10 incompleta → no victoria`.

- [ ] T4 — Oro sin victoria + continuar ronda (capa 1 + adaptador, vista tonta)
  - Archivos: `front/src/game/bosses.js`, adaptador (pago `oroBoss` vía `events`), `BossZone.jsx` (solo snapshot: boss derrotado, sin textos hardcodeados, `t()` paridad es/en).
  - Leer: `spec.md` RF-2 (§09-bosses/Oro del Boss) + RF-5 (§09-bosses/Victoria) + U5.
  - Criterio: a 0 se paga `oroBoss` una sola vez (idempotente ante recarga/re-resolución), la ronda/encuentro continúa hasta completarse también con boss admin temprano; JSDoc según capa, idioma por principio 6, `game/` sin `t()`.
  - Test: vitest `oro pagado una vez + encuentro continúa` y `boss admin ronda 4 a 0 → ronda continúa hasta baraja completa`.

- [ ] T5 — Tests vitest + `pnpm test` en verde
  - Archivos: `front/src/game/__tests__/bosses.*.test.js` (o equivalente), claves i18n si T4 añadió alguna.
  - Leer: `spec.md` RF-1…RF-5 + Casos límite + U1–U5.
  - Criterio: cobertura por RF (incl. muerte simultánea según lo aclarado o marcada `- [NECESITA ACLARACIÓN]`), sin valores de balance fijados, sin dependencias/migraciones/`routes/api.php`.
  - Test esperado: `pnpm test` verde (front); back verificación manual si el guardado cambió (sin comandos automatizados).
