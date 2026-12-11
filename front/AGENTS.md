# front/AGENTS.md — Capas, i18n y verificación del front

Normas: principios 3, 4 y 6 de `docs/constitution.md`. Aquí el detalle operativo.

## Las 3 capas
| Capa | Ruta | Rol |
|------|------|-----|
| 1. Lógica pura | `front/src/game/` (`utils.js`, `cardEffects.js`, `modifiers.js`) | Funciones puras sin React, testeables con vitest en `front/src/game/__tests__/` |
| 2. Adaptadores React | `front/src/hooks/game/` (`useScheduledTimeouts.js`) + adaptador fino en `GamePage.jsx` | Conectan la lógica pura con `useState`/`useRef`/contexto (`MatchProvider.jsx`) |
| 3. Vista | `front/src/components/` | Render tonto (JSX). No decide reglas |

Patrón de las funciones puras: `(state, effect, extra) => { state, handled, events }`.
Aritmética/booleanos devuelven el siguiente estado; los efectos secundarios (animaciones,
oro, mazo, contexto, azar) salen como `events` que ejecuta el adaptador. `CARD_EFFECT_DEFAULTS`
y `MODIFIER_DEFAULTS` definen el snapshot plano de entrada.

El adaptador de `GamePage.jsx` construye el snapshot, llama a la función pura, aplica el
`state` con los setters existentes y ejecuta cada `event` con las funciones ya disponibles.
Timeouts solo vía `useScheduledTimeouts` (`scheduleTimeout` / `cancelTimeout` /
`clearScheduledTimeouts`): se registran en un `Set` y se limpian al reiniciar o desmontar.

## Añadir una regla nueva
1. Función pura en `front/src/game/` (p. ej. `cardEffects.js` o fichero nuevo):
```js
export const applyMyRuleToState = (state, effect) => {
    if (effect?.name !== 'my_rule') return { state, handled: false, events: [] };
    return { state: { ...state, myFlag: true }, handled: true, events: [] };
    // Si necesita azar/DOM/contexto: devolver { type: '...', ... } en events
    // y ejecutarlo en el adaptador, nunca en game/.
};
```
2. Test en `front/src/game/__tests__/myRule.test.js`:
```js
import { describe, it, expect } from 'vitest';
import { applyMyRuleToState } from '../cardEffects.js';

describe('applyMyRuleToState', () => {
    it('marca myFlag', () => {
        const { state, handled } = applyMyRuleToState({}, { name: 'my_rule' });
        expect(handled).toBe(true);
        expect(state.myFlag).toBe(true);
    });
});
```
3. Adaptador fino en `GamePage.jsx` (snapshot → función pura → setters → `events`).

## Idiomas (i18n) — es / en
| Pieza | Ruta | Rol |
|-------|------|-----|
| Init | `front/src/i18n/index.js` | Registra idiomas y namespaces (añadir un namespace aquí y en el test) |
| Detección | `front/src/i18n/detector.js` | `?lang=` > `localStorage['sq_locale']` > `user.locale` > `navigator` (`es*` → español) > `en` |
| Formato | `front/src/i18n/format.js` | `fmtDate` / `fmtNum` / `fmtRel` por locale (no `toLocaleDateString('es-ES')`) |
| Estado | `front/src/context/SettingsProvider.jsx` | `locale` + `changeLocale()` (persiste en localStorage y en `users.locale`) |

No se traduce: contenido de usuario (nicks, comentarios, reportes) ni logs de `console`.
El contenido del juego (cartas, personajes, habilidades, logros…) lo localiza el back con sus tablas
de traducciones según `Accept-Language` (ver `back/AGENTS.md`); el front lo recibe ya localizado.

Tests que lo vigilan: `src/i18n/__tests__/locales.test.js` (paridad de claves, mismas
variables `{{var}}`, sin HTML), `src/i18n/__tests__/keys-used.test.js` (toda clave `t('...')`
existe en es y en) y `src/testSetup.js` (i18n en `es` para los tests de componentes).

## Verificación
`pnpm test` (`vitest run`) desde `front/`, en verde. Si la tarea toca UI o flujo jugable,
además chrome-devtools.
