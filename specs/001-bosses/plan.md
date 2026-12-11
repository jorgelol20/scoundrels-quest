# Plan 001 — Bosses (Fase 3 SDD, rev. entidad independiente)

## Enfoque por capas (principios 3, 6, 7)

### Capa 1 — Lógica pura (`front/src/game/bosses.js` nuevo + reutilización)
- Fichero nuevo `front/src/game/bosses.js`: único hogar de la lógica Boss.
  Patrón `(state, effect, extra) => { state, handled, events }` (AGENTS.md § Arquitectura).
- El Boss NO es Carta: sin `palo`/`valor` de baraja (ni `palo: 'Boss'` ni
  reutilización de `palo: 'Miniboss'`); solo se le ataca vía enemigos
  Pica/Trébol con `V/2` (spec.md RF-4a/RF-5). Entidad independiente con
  identidad `codigo`/slug estable (misma que el seeder usa en `updateOrCreate`).
- Reutiliza sin duplicar: `calcCombatDamage` / `calcWeaponLifesteal` /
  `calcBarehandLifesteal` / `resolveDeath` / `calcGoldReward` de `game/combat.js`;
  patrón de `planMinibossSpawn` / `planMinibossDefeat` de `game/minibosses.js`
  (planifica, no aplica).
- Reglas puras: predicado `isBossRound(round)` (múltiplo de 10); snapshot
  `{ bossCodigo, bossHp, bossMaxHp, bossBaseDmg }` (sin palo); daño al Boss `V/2`
  con acumulación exacta; contraataque `f(dañoBase, ronda, params)` parametrizado;
  efectos de catálogo como funciones puras por `codigo`; predicados de fin
  `bossHp<=0` (victoria = FIN DE PARTIDA, no continúa ronda) / `health<=0`.
- Prohibido en `game/`: React/JSX, `setTimeout`, `document`, `Math.random`
  (salvo fallback de `uid`), `t()`, imports de contexto (constitución 3).
  Azar (tirada variable de vida, enemigo aleatorio de Drácula, críticos),
  DOM/animaciones y mazo/contexto se devuelven como `events` y los ejecuta
  el adaptador.

### Capa 2 — Adaptador fino (`front/src/components/pages/GamePage.jsx`)
- Solo: construir snapshot plano (`BOSS_DEFAULTS`), llamar a la función pura,
  aplicar el `state` con los setters existentes y ejecutar cada `event` con
  las funciones ya disponibles (daño, oro, mazo, `useScheduledTimeouts`,
  `POST /partidas`, logros). Sin reescritura de golpe (constitución 7).
- El adaptador aporta: `criticalRoll`, cantidad variable de vida (azar),
  `shuffle`/mazo vía `MatchProvider.jsx` (dueño actual del azar/mazo),
  `fetch keepalive` para derrota por recarga/cierre (SCOUNDRELSQUEST.md
  SALIDA Y DERROTAS). Consume el catálogo vía `GET /bosses` (RF-11); no
  hardcodea daños 6/7/6 ni vida/escalado (PROPUESTA pendiente de aprobación).
- El encuentro Boss NO mete filas Carta en la mano: el adaptador mantiene la
  baraja/mano intacta y activa la zona separada (ver Capa 3).

### Capa 3 — Vista tonta, zona separada (`front/src/components/` + `locales/`)
- Encuentro Boss en ZONA UI SEPARADA de la baraja/mano (decisión de usuario en
  spec.md): barra propia `bossHp / bossMaxHp` + sprite del Boss, fuera del
  tapete de 4 cartas. Render tonto: lee snapshot, formatea con `fmtNum`
  (`front/src/i18n/format.js`), sin decidir reglas. Organización concreta del
  layout pendiente (vista tonta, fuera de la lógica pura).
- Todo texto visible por `t()` con paridad es/en (namespace `game.json`);
  tests `locales` / `keys-used` en verde (constitución 6). Sprites los aporta
  el usuario; maquetación final fuera de la lógica.

### Capa 4 — Backend, entidad independiente (RF-11/RF-12, bloqueado con aprobación previa)
- Migración nueva `create_bosses_table` (`back/src/database/migrations/`):
  tabla `bosses` con `codigo`/slug estable único + nombre, daño base, vida,
  efectos, imagen, `activo`, `translations` (patrón Carta/Personajes + casts
  `array`/`boolean`; ver `2026_04_09_092500_create_cartas_table.php` y
  `2026_04_05_084022_create_personajes_table.php` como referencia).
- Modelo `Boss` (`back/src/app/Models/`, PHPDoc en español, `HasTranslations`
  si sigue el patrón Personajes/Carta) + `Requests/Bosses/` (validación
  `store`/`update`: `codigo` único, numéricos, `translations` es/en) + `Resource`
  (`etiqueta traducida + efectos traducidos`, patrón `CartaResource`) +
  `Controllers/Api/BossApiController.php` (o `BossesApiController`, coherente
  con `CartaController`/`PersonajesApiController`; solo `index`/`show` públicos
  + `store`/`update`/`destroy` admin; sin lógica de encuentro).
- Rutas en `back/src/routes/api.php` (sección Contenido del juego, mismo patrón
  que `/cartas` y `/personajes`): `index`/`show` lectura pública con middleware
  `locale` + `store`/`update`/`destroy` con `auth:sanctum` + `admin`.
- Seeder propio `Bosses` (`back/src/database/seeders/Bosses.php`, registrado en
  `DatabaseSeeder.php`): `updateOrCreate` por `codigo`/slug estable (NO por
  `palo`+`valor` como `Minibosses.php`, pues el Boss no es Carta); 3 entradas
  PROPUESTA (Rey Lich 6, Drácula 7, Zombie putrefacto 6 + efectos/PLaga/
  Vampirismo/Corrosión) solo como parámetros pendientes de aprobación explícita;
  `translations` es/en con descripción adaptada no literal (patrón
  `Minibosses.php`: columna `efectos` legacy ES + `translations`).
- Sprites en storage público (los aporta/sube el usuario); ruta definitiva
  pendiente (NO `storage/app/public/personajes`, reservada a personajes
  jugables `/personaje`). Back sin comandos automatizados (verificación manual:
  `migrate`, `db:seed`, `storage:link` por el usuario).

## Archivos afectados (orden de implementación)

1. Backend primero (T0, en paralelo posible con T1 si hay dos ramas; si una
   sola persona, T0 antes que el front que lo consume):
   `back/src/database/migrations/*_create_bosses_table.php` (nueva),
   `back/src/app/Models/Boss.php` (nuevo), `back/src/app/Http/Requests/Bosses/*`
   (nuevos), `back/src/app/Http/Resources/*BossResource.php` (nuevo),
   `back/src/app/Http/Controllers/Api/*Boss*Controller.php` (nuevo),
   `back/src/routes/api.php` (recurso `/bosses`), `back/src/database/seeders/Bosses.php`
   (nuevo) + `DatabaseSeeder.php` (registro), sprites en storage público.
2. `front/src/game/bosses.js` (nuevo) — predicados, snapshot sin palo, daño V/2,
   contraataque/escalado parametrizados, efectos de catálogo por `codigo`,
   fin de partida.
3. `front/src/game/__tests__/bosses.test.js` (nuevo, uno por regla; se puede
   dividir en `bosses.*.test.js` si crece) — `pnpm test` en verde (constitución 4).
4. `front/src/components/pages/GamePage.jsx` (adaptador fino, por tareas) —
   disparo ronda 10, aplicación de daño, contraataque, efectos, fin/guardado.
5. `front/src/components/...` (vista zona separada: barra + sprite fuera de la
   baraja/mano) + `front/src/locales/es/game.json` +
   `front/src/locales/en/game.json` (paridad).
6. `front/src/i18n/index.js` solo si hiciera falta un namespace nuevo
   (fuente de verdad; actualizar su test). No se tocan `auth`, `throttle`,
   dependencias ni precios `calculateWeaponPrice`/`calculateHealPrice`.

## Orden (corresponde a tasks.md T0→T12)

- T0-backend: migración + modelo + Requests + Resource + Controller + routes
  `/bosses` + seeder `Bosses` (RF-11, RF-12). Bloqueado hasta aprobación previa
  (migración/seeder, routes, balance, storage); sin aplicar balance en silencio.
- T1: predicado disparo + snapshot sin palo + zona separada y barra (RF-1,
  RF-2 esqueleto, RF-3).
- T2: daño V/2 + fraccionario exacto (RF-4a, RF-4b).
- T3: combate normal reutilizando `calcCombatDamage` (RF-5; Boss sin palo:
  exenciones Guardián/Abrojos/Espectro NO heredadas, interacción explícita
  pendiente).
- T4: contraataque + escalado parametrizados (RF-6, RF-7).
- T5: efectos 3 Bosses parametrizados por `codigo` (RF-8).
- T6: fin victoria = FIN DE PARTIDA / derrota + `POST /partidas` sin duplicar
  (RF-9, RF-10).
- Ampliación aprobada 2026-10-05 (PROPUESTA aprobada pendiente de aplicación
  efectiva; ver sección al final): T7-vida (RF-2/RF-12: 60/60/65 + fórmula +
  seeder `vida_minima`) → T8-escalado enemigos (RF-7) → T9-redondeo floor/ceil
  (RF-4b + texto propuesto) → T10-derrota ronda=10 (RF-10) → T11-cadencia 3 +
  huida mano (RF-6) → T12-oro f(max) (RF-4a/RF-11/12). Cada una exige su
  aprobación previa antes de aplicarse (ver tasks.md).

## Riesgos

- Contaminación de capas: meter azar/DOM/`t()` en `game/` o reglas en la vista.
  Mitigación: `grep` de tokens prohibidos + revisión RF por RF.
- Reescritura de `GamePage.jsx`/`MatchProvider.jsx`: mitigación con adaptador
  fino por tarea (diff pequeño, principio 7).
- Balance silencioso: aplicar 6/7/6, vida o escalado sin aprobación (principio 2).
  Mitigación: todo número va como parámetro con valor de ejemplo marcado
  `PROPUESTA` y test parametrizado; sin valores por defecto efectivos. En T0 el
  seeder NO fija balance efectivo hasta aprobación explícita.
- Tratar al Boss como Carta (palo `Boss`/`Miniboss`, filas en mano, reutilizar
  `GET /cartas` o `Minibosses.php` por `palo`+`valor`): PROHIBIDO por spec.md
  (entidad independiente, recurso propio, `updateOrCreate` por `codigo`).
  Mitigación: revisión de que `bosses.js`/vista nunca crean filas Carta Boss.
- Rutas/auth: tocar `routes/api.php` o `auth`/`admin`/`throttle` sin aprobación
  (principios 1 y 5). Mitigación: T0 exige aprobación previa explícita.
- Choque Boss vs MINIBOSSES existentes (Guantes/Reina al final de la baraja,
  palo `Miniboss` exento de Guardián/Abrojos/Espectro): no se resuelve aquí;
  queda bloqueado hasta aclaración (el Boss no hereda exenciones por tipo).

## Qué queda parametrizado / bloqueado (no se inventa)

| Tema | Estado |
|------|--------|
| Esquema `bosses` (columnas, casts, Resource, validación, paginación) | PROPUESTA en T0; [NECESITA ACLARACIÓN], bloquea RF-11/RF-12 |
| Vida Boss (mínimo fijo + cantidad variable, dependencia de ronda) | Parametrizado (`bossMaxHp = fijo + variable`); fijo/rango/distribución = [NECESITA ACLARACIÓN], bloquea RF-2 |
| Escalado por ronda (fórmula lineal/escalones/otra) | Parametrizado (`dañoEfectivo = f(dañoBase, ronda, params)`); fórmula = [NECESITA ACLARACIÓN], bloquea RF-7 |
| Cadencia contraataque (por ataque / mano / turno) + mitigaciones | Parametrizada; [NECESITA ACLARACIÓN], bloquea RF-6 |
| Redondeo 6,5 (decimales vs redondeo barra; exacto vs redondeado p/oro) | Estado exacto + regla de vista única; regla pendiente = [NECESITA ACLARACIÓN], bloquea RF-4b |
| Huida / mazo / tienda / modificadores / Guantes-Reina / Bloqueo durante encuentro | [NECESITA ACLARACIÓN], bloquea RF-1/RF-5 |
| Oro por dañar al Boss; tipo Boss (sin palo: ni Pica/Trébol ni Miniboss); muerte simultánea; campos `POST /partidas` | [NECESITA ACLARACIÓN] (ver spec.md Dudas abiertas) |
| Catálogo 3 Bosses (Rey Lich 6, Drácula 7, Zombie 6 + efectos) y sprites/storage | PROPUESTA pendiente de aprobación explícita + sprites del usuario; bloquea RF-6/RF-7/RF-8/RF-12 |

## Ampliación aprobada 2026-10-05 — T7→T12 (PROPUESTA aprobada, pendiente de aplicación efectiva)

Decisiones del usuario ya recogidas en spec.md (vida 60/60/65 aprobada como
PROPUESTA, margen 60-90, escalado por enemigos, floor/ceil, derrota ronda=10,
cadencia 3 manos + huida=mano, oro f(max)). Nada de lo siguiente se aplica en
silencio: cada tarea exige su aprobación previa efectiva antes de implementarse.

### Enfoque por capas (común a T7→T12)

- Capa 1 (`front/src/game/bosses.js`): toda regla nueva como función pura con
  patrón `(state, effect, extra) => { state, handled, events }`; sin
  React/`setTimeout`/`document`/`Math.random` (salvo fallback de `uid`) ni
  `t()` (constitución 3). Azar/DOM/contexto vía `events`.
- Capa 2 (adaptador fino en `GamePage.jsx`): snapshot plano, llamada pura,
  aplicación con setters existentes y ejecución de `events` (oro, mazo,
  `useScheduledTimeouts`, `POST /partidas`). Sin reescritura de golpe
  (constitución 7).
- Capa 3 (vista tonta + `locales/{es,en}/game.json`): todo texto por `t()` con
  paridad es/en; números por `fmtNum`; tests `locales`/`keys-used` en verde
  (constitución 6).
- Capa 4 (back, solo T7/T10/T12 si lo exigen): sin comandos automatizados
  (verificación manual por el usuario).
- Tests: cada regla nueva con test en `front/src/game/__tests__/bosses*.test.js`;
  `pnpm test` en verde (constitución 4).

### Archivos afectados (ampliación)

- T7: `back/src/database/seeders/Bosses.php` (+ migración nueva solo si la
  columna `vida_minima` no existe) → `front/src/game/bosses.js`
  (`initBossEncounter` con `vida_minima` por `codigo` + fórmula) →
  `__tests__/bosses*.test.js` → adaptador `GamePage.jsx` (consume
  `GET /bosses`).
- T8: `front/src/game/bosses.js` (`dañoEfectivo = dañoBase + g(nEnemigos,
  vMedio, ronda, params)`) → `__tests__` parametrizado → adaptador.
- T9: `front/src/game/bosses.js` (acumulación exacta; redondeo solo en
  adaptador/vista: floor daño enemigo/Boss, ceil daño usuario) → vista
  (`fmtNum`) → propuesta de texto para SCOUNDRELSQUEST.md SOLO en spec.md
  Dudas (sin editar SCOUNDRELSQUEST.md en ninguna tarea).
- T10: adaptador `GamePage.jsx` (derrota Boss → `POST /partidas`
  `victoria=false`, `ronda=10`, sin logros, sin duplicar, `keepalive`) +
  `locales` si hay texto nuevo. Sin tocar `routes/api.php`/`auth` en la tarea.
- T11: `front/src/game/bosses.js` (cadencia `CADENCE_COUNTER=3` manos,
  `bossHandsPlayed++` por jugada válida y en `scape`/huida) → `__tests__` →
  adaptador (contador ref + Lich-huida).
- T12: `front/src/game/bosses.js` (`oroBoss = f(bossMaxHp)`, ej.
  `ceil(bossMaxHp x RATIO_ORO)`) → adaptador (pago al vencer vía `events`) →
  back solo si el oro vive en tabla `bosses`. Sin tocar
  `calculateWeaponPrice`/`calculateHealPrice`.
