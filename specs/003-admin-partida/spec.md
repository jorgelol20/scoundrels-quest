Secciones afectadas: §03-personajes, §04-habilidades, §05-modificadores, §06-combate, §07-tienda, §09-bosses

# Spec 003 — Modo administrador durante partidas (solo-dev, con guardado a elección)

## Contexto y objetivo

La petición pide un modo administrador durante las partidas para debugging y mantenimiento con 7 acciones concretas. Existe `specs/002-admin-dev/spec.md` (panel solo-dev con entrada F2, gating dev, badge de manipulada y RF-5 que permitía elegir guardado como victoria/derrota) y `specs/001-admin-mode/spec.md` (propuesta antigua de backoffice con ruta API protegida). Esta spec concreta la petición nueva como herramienta local solo-dev de depuración en el front, sin backend y sin cambiar mecánicas ni balance. El "no guardar" original de la petición queda sustituido por decisión del usuario: se mantiene RF-5 de 002 (elección de guardado manual como victoria/derrota al salir); el `keepalive` de recarga/cierre sigue registrando derrota (ver RF-5 de `specs/002-admin-dev/spec.md`).

Choque de vocabulario declarado: "modo administrador" (petición) vs `admin`/`es_admin` existente (backoffice de reportes en `AdminPanel.jsx`). En esta spec "modo admin de partida" = herramienta local de depuración solo-dev, sin relación con el rol `es_admin` del backend.

## Historias de usuario

- H1: Como desarrollador quiero modificar la ronda en curso para reproducir situaciones de rondas concretas sin jugarlas manualmente.
- H2: Como desarrollador quiero hacer aparecer cartas concretas (enemigo, arma, curación) para comprobar cambios de combate y precios/efectos de tienda, y poder abrir la tienda manualmente en dev para comprobar su flujo sin alterar sus precios/efectos.
- H3: Como desarrollador quiero obtener modificadores concretos para comprobar sus efectos sin depender del azar.
- H4: Como desarrollador quiero hacer aparecer bosses para depurar sus encuentros sin esperar a la ronda 10/20/30.
- H5: Como desarrollador quiero activar o desactivar el modo 'dios' para probar flujos sin morir ni matar por accidente.
- H6: Como desarrollador quiero hacer aparecer minibosses para depurar sus mecánicas sin esperar a que salgan del mazo.
- H7: Como desarrollador quiero modificar el personaje en curso para comprobar habilidades y pasivas sin reiniciar la partida.
- H8: Como desarrollador quiero elegir al salir si la partida manipulada se guarda como victoria o derrota para no contaminar rankings ni logros sin perder el control del guardado.

## Requisitos funcionales (EARS, verificables)

- RF-1 (modificar ronda): CUANDO el desarrollador fije un número de ronda válido en dev, EL SISTEMA establece la ronda de la partida en curso a ese valor y recalcula la baraja y los enemigos pendientes con el crecimiento por ronda de la nueva ronda. Fuente: §03-personajes/ENEMIGOS. Verificable con test de que la ronda cambia al valor fijado y los enemigos pendientes usan el crecimiento de la nueva ronda.
- RF-2 (aparecer cartas): CUANDO el desarrollador elija una carta concreta de enemigo, arma o curación y un destino (mano actual o mazo/siguiente posición) en dev, EL SISTEMA la coloca en el destino elegido con sus valores y efectos vigentes; SI el destino es la mano actual, EL SISTEMA devuelve las cartas desplazadas a la parte superior de la baraja en orden LIFO simple (la última desplazada queda arriba del todo y es la siguiente en salir), como comportamiento de depuración solo-dev firme (no regla de juego, sin cambio de balance). Fuente: §03-personajes/ENEMIGOS; §03-personajes/ARMAS; §03-personajes/CURACIONES. Verificable con test de que la carta elegida aparece en el destino elegido y las desplazadas quedan arriba de la baraja en orden LIFO.
- RF-3 (obtener modificadores): CUANDO el desarrollador elija un modificador concreto de los 32 vigentes en dev, EL SISTEMA lo aplica a la partida en curso con sus `efectos` vigentes, sin pasar por la selección aleatoria ni sus probabilidades por nivel/ronda. Fuente: §05-modificadores. Verificable con test de que el modificador elegido queda activo con sus efectos.
- RF-4 (aparecer bosses): CUANDO el desarrollador elija un Boss (Rey Lich, Drácula, Zombie putrefacto) en dev, EL SISTEMA sustituye o interrumpe el encuentro en curso y arranca el encuentro del Boss elegido con su vida/daño/cadencia y efectos únicos vigentes; el encuentro de Boss cada 10 rondas sustituye el flujo normal y la victoria pone fin según §09-bosses. Fuente: §09-bosses; §06-combate (redondeo y V/2). Verificable con test de que el encuentro arranca con los valores del Boss elegido y el encuentro previo queda sustituido/interrumpido.
- RF-5 (modo 'dios', activa/desactiva daño): CUANDO el desarrollador active el modo 'dios' en dev, EL SISTEMA no aplica ningún daño de combate al jugador mientras el modo siga activado según §06-combate (daño de enemigos con su redondeo); el robo de vida sigue curando según las reglas vigentes (§06-combate); CUANDO lo desactive, EL SISTEMA vuelve a aplicar todo el daño según las reglas vigentes. La supresión vive dentro del modo 'dios' (toggle dios = sin daño al jugador) y cubre SOLO el daño de §06-combate y es solo local en sesión, sin cambio de reglas ni de balance. Queda FUERA de la supresión: el veneno/corrosión del Zombie (§09-bosses; §10-salida-derrotas) y cualquier efecto que la propia spec ya excluye del daño de combate —la nota del Guardián lo confirma al indicar que su reducción no aplica "sobre veneno, espinoso u oro" (§04-habilidades/Guardián)—, por lo que esos efectos siguen su curso normal aunque el daño esté desactivado. Es decisión solo-dev de alcance (no cambia reglas: en partida normal todo aplica según spec). Fuente: §06-combate. Verificable con test de que con daño desactivado la vida no baja ante ataques, el robo de vida sigue curando, y al reactivar vuelve a bajar.
- RF-6 (aparecer minibosses): CUANDO el desarrollador elija un miniboss vigente y un destino (mano actual o mazo/siguiente) en dev, EL SISTEMA lo hace aparecer en el destino elegido con su mecánica vigente (p. ej. Reina Slime, Araña, Chamán Demoniaco, Guantes, Reina de los ladrones, Rey Hada, Mímico); SI el destino es la mano actual, EL SISTEMA devuelve las cartas desplazadas a la parte superior de la baraja en orden LIFO simple (la última desplazada queda arriba del todo y es la siguiente en salir), como comportamiento de depuración solo-dev firme (no regla de juego, sin cambio de balance). Fuente: §09-bosses. Verificable con test de que el miniboss elegido aparece en el destino elegido con su mecánica según spec y las desplazadas quedan arriba de la baraja en orden LIFO.
- RF-7 (modificar personaje): CUANDO el desarrollador elija otro personaje de los 12 vigentes en dev, EL SISTEMA cambia el personaje en curso (con su `habilidad_id`, `codigo`, `coste_oro` y `usos_por_ronda` vigentes) conservando vida, oro, modificadores y arma actuales, y deja los usos de la nueva habilidad disponibles de inmediato a tope (p. ej. 1/1 si `usos_por_ronda` es 1). Todo ello por decisión solo-dev de depuración —permite probar la habilidad entrante sin reiniciar la partida— y no es regla de juego ni cambia balance: la partida no se reinicia (ronda, mazo y mano siguen su curso) y las interacciones posteriores siguen las reglas vigentes (p. ej. la Reina de los ladrones o un rompe-armas pueden destruir el arma conservada con normalidad). Fuente: §03-personajes; §04-habilidades. Verificable con test de que el personaje y su habilidad cambian, la vida/oro/modificadores/arma se conservan, los usos quedan a tope y la partida no se reinicia.
- RF-8 (guardado a elección): SI se ha usado cualquier acción del modo admin en la partida en curso, EL SISTEMA permite al desarrollador elegir al salir si la partida se guarda como victoria o como derrota (igual que RF-5 de `specs/002-admin-dev/spec.md`); la recarga/cierre de pestaña sigue registrando derrota (`victoria: false` por `fetch keepalive`, sin logros, sin duplicar) según RF-5 de `specs/002-admin-dev/spec.md`. Fuente: RF-5 de `specs/002-admin-dev/spec.md`. Verificable con test de que el guardado manual respeta la elección victoria/derrota y que el `keepalive` de recarga/cierre siempre registra derrota.
- RF-9 (gating solo-dev y trazabilidad): EL SISTEMA reutiliza la entrada F2 de 002 (o Ctrl+Shift+D como alternativa) solo en entorno de desarrollo para abrir el panel de RF-1–RF-7 y RF-10 (ver RF-2 de `specs/002-admin-dev/spec.md`); CUANDO se ejecute la primera acción en dev, EL SISTEMA muestra el badge de partida manipulada de 002 hasta reiniciar (ver RF-7 de `specs/002-admin-dev/spec.md`). Fuente: RF-2 y RF-7 de `specs/002-admin-dev/spec.md` (no contaminar persistencia). Verificable con test de que fuera de dev el panel no aparece ni responde a F2/Ctrl+Shift+D, y en dev F2 lo abre y el badge aparece tras la primera acción.
- RF-10 (abrir tienda manualmente): CUANDO el desarrollador abra la tienda manualmente en dev, EL SISTEMA muestra la tienda vigente con sus precios y efectos sin alterarlos (`calculateWeaponPrice`/`calculateHealPrice` y precio de modificadores según §07-tienda); es solo apertura manual de depuración, sin cambio de reglas ni de balance. Fuente: §07-tienda. Verificable con test de que la tienda se abre a petición en dev con los precios/efectos vigentes.

## Requisitos no funcionales

- RNF-1: Solo-dev, sin tocar `auth`/`roles`/`throttle` ni `routes/api.php`; sin relación con el rol `es_admin` (diferencia con 001).
- RNF-2: Sin rebalanceo: no cambian daños, `calculateWeaponPrice`/`calculateHealPrice`, probabilidades de modificadores ni valores de bosses/minibosses; el modo admin solo manipula estado local efímero en sesión.
- RNF-3: Lógica nueva, si la hay, en `front/src/game/` como funciones puras `(state, effect, extra) => { state, handled, events }`; azar/DOM/contexto vía `events`; JSX sin texto hardcodeado (i18n por `t()` con paridad es/en).
- RNF-4: Cambios pequeños y localizados; prohibidas reescrituras de golpe de `GamePage.jsx` y `MatchProvider.jsx`.

## Casos límite

- CL-1: Ronda fijada inválida (0, negativa, no numérica): se rechaza sin romper la partida.
- CL-2: Carta/modificador/personaje/miniboss/Boss inexistente o fuera de spec: se rechaza sin romper la partida.
- CL-3: Fijar ronda o cambiar personaje a mitad de encuentro de Boss o de mano con timers: la partida sigue jugable; timers solo vía mecanismo vigente.
- CL-4: Modo 'dios' activado con efectos pendientes: el daño de §06-combate queda suprimido mientras el modo siga activado; el robo de vida sigue curando según §06-combate. Supresión solo local en sesión. Fuera de la supresión (siguen su curso normal): veneno/corrosión del Zombie y demás efectos excluidos del daño de combate (ver RF-5 y nota del Guardián en §04-habilidades/Guardián).
- CL-5: Recarga/cierre tras usar el modo admin: se registra derrota por `keepalive` según RF-5 de `specs/002-admin-dev/spec.md` (RF-8); solo el guardado manual ofrece elección victoria/derrota.
- CL-6: Producción: el bundle de producción no incluye ni ejecuta el modo admin aunque queden restos de código.

## Fuera de alcance

- Cambios de mecánicas o balance de `SCOUNDRELSQUEST.md` (cartas, personajes, habilidades, modificadores, combate, tienda, minibosses, bosses, salida/derrotas).
- Backend: migraciones, seeders, dependencias, `auth`/`roles`/`throttle`, `routes/api.php` o cualquier rol/permiso nuevo (incluido reutilizar `es_admin`).
- Persistencia de depuración: guardar/cargar escenarios, seeds reproducibles o sincronización con el back.
- Disponibilidad en producción, betas o flags remotos para usuarios finales.
- Reescrituras de golpe de `GamePage.jsx` o `MatchProvider.jsx`.
- Nuevos personajes (`/personaje`), logros, misiones o contenido traducible de API.

## Criterios de finalización

- Spec con historias H1–H8, RF-1–RF-10 en EARS verificables (7 acciones + tienda manual + guardado a elección + gating/trazabilidad), cada RF con su cita §.
- RNF, casos límite, fuera de alcance y dudas abiertas completos; sin valores inventados y sin [NECESITA ACLARACIÓN] pendientes.
- Solo se crea `specs/003-admin-partida/spec.md`; sin `plan.md`/`tasks.md` en esta fase y sin modificar otro fichero.

## Dudas abiertas

- Decisión registrada (sustituye el "no guardar" original): la petición pedía "No debe guardarse la partida", pero el usuario ha matizado que prevalece mantener RF-5 de `specs/002-admin-dev/spec.md` (elegir guardado manual como victoria/derrota al salir; `keepalive` de recarga/cierre siempre derrota según RF-5 de 002). RF-8 refleja esa decisión; 002 no queda obsoleto en este punto.
- Decisión registrada (destino de desplazadas, RF-2/RF-6): lo provisional (vuelta al mazo sin destino definido) queda sustituido por decisión firme del usuario —"las cartas desplazadas volverán a la parte superior de la baraja"— concretada como LIFO simple (última desplazada arriba del todo y siguiente en salir), salvo que una spec futura diga otra cosa. Comportamiento solo-dev, sin cambio de reglas ni de balance.
- Decisión solo-dev de alcance (RF-5 modo 'dios', sin cambio de reglas): la supresión de daño vive dentro del modo 'dios' (toggle dios = sin daño al jugador) y cubre solo el daño de §06-combate; el veneno/corrosión del Zombie (§09-bosses; §10-salida-derrotas) y los efectos que la spec ya excluye del daño de combate quedan fuera y siguen su curso normal —la nota del Guardián (§04-habilidades/Guardián) confirma que esas reducciones no aplican "sobre veneno, espinoso u oro"—; el robo de vida sigue curando (§06-combate).
- Decisión solo-dev de alcance (RF-7, sin cambio de reglas): al cambiar de personaje se conservan vida, oro, modificadores y arma, y los usos de la nueva habilidad quedan a tope de inmediato, para probar habilidades sin reiniciar; las interacciones posteriores (Reina de los ladrones, rompe-armas) siguen las reglas vigentes. RF-7 se mantiene tal cual por decisión firme del usuario.
- Decisión solo-dev de alcance (H2/tienda, RF-10): además de hacer aparecer armas/curaciones con RF-2 para comprobar precios/efectos, el desarrollador puede abrir la tienda manualmente en dev (RF-10), sin alterar precios ni efectos de §07-tienda.
- Aprobación previa requerida si surgieran: balance, dependencias, migraciones/seeders o `auth`/`routes/api.php`. Esta spec no los necesita ni los propone.
