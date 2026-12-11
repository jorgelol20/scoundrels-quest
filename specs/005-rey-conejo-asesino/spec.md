# Spec — Rey conejo asesino (4.º boss)

Secciones afectadas: §09-bosses, §02-cartas/CURACIONES, §06-combate/ROBO DE VIDA, §10-salida-derrotas

## Contexto y objetivo

Añadir al «Rey conejo asesino» como 4.ª entrada de `docs/spec/09-bosses.md`, con efecto
`sed_zanahorias`, sorteo aleatorio entre los 4 bosses en rondas múltiplo de 10 y logro
único de victoria. Traducciones/seeder/sprite requieren
**ACCIÓN/APROBACIÓN DEL USUARIO**.

Decisiones YA CERRADAS (no se cuestionan): ubicación en 09-bosses; sorteo aleatorio en
múltiplos de 10; lista cerrada de bloqueo; exención Vampiro = solo robo de vida
(`life_steal`); balance a aprobar después; sin logro de efecto.

## Historias de usuario

- H1: Como jugador quiero que en rondas múltiplo de 10 pueda tocarme el Rey conejo asesino
  (sorteo entre los 4) para tener variedad en el reto periódico.
- H2: Como jugador quiero que durante su encuentro la «sed de zanahorias» bloquee las
  curaciones (lista cerrada) para que el encuentro se juegue distinto.
- H3: Como jugador que lleva Vampiro quiero seguir robando vida (`life_steal`) aunque haya
  sed de zanahorias, para que el personaje siga viable.
- H4: Como jugador quiero un logro solo por vencerlo («Estofado de conejo»/«Rabbit Stew»).

## Requisitos funcionales (EARS, verificables)

- RF01 (catálogo; §09-bosses): EL SISTEMA añade al «Rey conejo asesino» como 4.ª entrada de
  `docs/spec/09-bosses.md` con los textos literales ya acordados:
  - Efecto: `- Rey conejo asesino: Sed de zanahorias — todas las fuentes de curación, restauración de habilidades y reducción de daño están desactivadas excepto las cartas de curación (Corazones con tipo heal). Bloqueados: poción curativa del Alquimista, Drenaje de Vitalidad, 13-Diamante, heal_roulete, progresive_heal, 13-Corazón (dmg_reduction) y 11-Corazón (restore_ability). El personaje Vampiro conserva únicamente su robo de vida de personaje.`
  - Contraataque: `Contraataque del Boss: daño base por Boss 6/7/6/10 (Rey Lich 6, Drácula 7, Zombie putrefacto 6, Rey conejo asesino 10) + escalado f(enemigos, ronda) en función de los enemigos (única vía de dañarle) y de la ronda del encuentro (10/20/30). El daño aplicado del Boss se redondea hacia abajo (floor) según COMBATE.`
  - Selección de Boss: `Selección de Boss: el Boss de cada encuentro de ronda múltiplo de 10 se sortea de forma aleatoria entre los 4 bosses (Rey Lich, Drácula, Zombie putrefacto, Rey conejo asesino).`
  - EN (localización adaptada, no literal): efecto `Carrot Craze`; boss `Mad Rabbit King`, tono feroz-absurdo en la descripción.
- RF02 (sorteo; §09-bosses): CUANDO inicie una ronda múltiplo de 10 (10, 20, 30…),
  EL SISTEMA sortea el boss uniformemente entre los 4 (Rey Lich, Drácula, Zombie putrefacto,
  Rey conejo asesino). Azar vía `events` (sin `Math.random` en puro).
- RF03 (daño; §09-bosses/Contraataque): EL SISTEMA fija daño base 10 al Rey conejo asesino +
  escalado con la misma f que los otros 3 bosses (BALANCE APROBADO, definitivo).
- RF04 (vida; §09-bosses/Vida): EL SISTEMA fija vida mínima 65 al Rey conejo asesino +
  escalado con la misma f que los otros 3 bosses (BALANCE APROBADO, definitivo).
- RF05 (efecto; §09-bosses/Efectos únicos + §02-cartas/CURACIONES): MIENTRAS el encuentro del
  Rey conejo esté activo, EL SISTEMA bloquea TODO lo que cure HP o restaure salvo las cartas
  de curación con tipo `heal`. Bloqueados: poción curativa del Alquimista,
  `Drenaje de Vitalidad`, `13-Diamante`, `heal_roulete`, `progresive_heal`,
  `13-Corazón` (dmg_reduction) y `11-Corazón` (restore_ability). Exención: cartas de
  curación tipo `heal` + `life_steal` del Vampiro (ver RF06).
- RF06 (exención; §06-combate/ROBO DE VIDA): MIENTRAS `sed_zanahorias` esté activo, EL SISTEMA
  mantiene operativo SOLO el robo de vida del Vampiro (`life_steal`, tope 10 según spec);
  el resto de curaciones de la lista cerrada sigue bloqueado (decisión cerrada).
- RF07 (logro; §10-salida-derrotas): CUANDO el Rey conejo quede a 0 (oro + continúa ronda según
  regla vigente), EL SISTEMA otorga SOLO el logro `victoria_rey_conejo` («Estofado de conejo» /
  «Rabbit Stew»). Sin logro por sufrir/usar `sed_zanahorias` (decisión cerrada).
- RF08 (contenido; §09-bosses): EL SISTEMA añade traducciones es/en (descripción adaptada, no
  literal) + fila del seeder del boss con `updateOrCreate` por `codigo` estable (APROBADO;
  trabajo a implementar).
- RF09 (sprite): EL SISTEMA usa el sprite `ReyConejo.webp` (zona separada del boss, fuera del
  tapete). **PENDIENTE DE ACCIÓN DEL USUARIO** (falta subir el fichero).
- RF10 (caso límite; §02-cartas/CURACIONES): SI había una `12-Corazón` (`progresive_heal`)
  iniciada antes del encuentro, EL SISTEMA la corta al entrar el Rey conejo.

## Requisitos no funcionales

- Lógica pura en `front/src/game/` (`(state, effect, extra) => (state, handled, events)`),
  azar/DOM/contexto vía `events`; JSX sin texto hardcodeado (`t()` es/en); contenido solo
  `auth:sanctum` + `admin`.
- Sin dependencias nuevas ni cambios de balance efectivos; `calculateWeaponPrice` /
  `calculateHealPrice` intactos.

## Casos límite

- Sorteo en ronda 10 con Boss invocado desde admin: se aplica la regla vigente de admin
  (sin victoria por Boss a 0).
- Muerte simultánea y recarga durante el encuentro: según §09-bosses/§10-salida-derrotas
  vigentes (fuera de esta spec).

## Fuera de alcance

- Fijar valores efectivos de balance distintos de daño 10 / vida 65 / escalado f
  (valores ya aprobados como definitivos).
- Rebalanceo de otros bosses, armas, robo de vida o tienda; postgame 11+.
- Boss como personaje jugable `/personaje`.

## Criterios de finalización

- RF01–RF10 verificables con test.
- `docs/spec/09-bosses.md` solo se edita con aprobación del usuario.

## Dudas para el usuario

- Nota: falta subir `ReyConejo.webp` (RF09).
