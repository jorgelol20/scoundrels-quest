/**
 * Guardado a elección del modo admin de partida (spec 003, T7: RF-8, CL-5).
 *
 * Funciones puras `(state, effect, extra) => { state, handled, events }`:
 * sin React, sin azar, sin DOM. El adaptador (`GamePage.jsx`) ejecuta los
 * `events` con el guardado existente (`saveExit` manual, `fetch keepalive`
 * en recarga/cierre). Sin logros ni balance: la derrota por `keepalive`
 * nunca dispara logros (vía directa, sin `endGame`).
 */

/**
 * Resuelve el guardado manual al salir.
 *
 * Sin modo admin no se maneja (`handled: false`: el flujo normal guarda
 * derrota). Con partida manipulada respeta la elección del desarrollador
 * (`effect.victory`, por defecto derrota) en el evento `adminExitSaveChosen`.
 *
 * @param {object} [state] `{ adminManipulated?: boolean }`
 * @param {object} [effect] `{ victory?: boolean }` elección al salir
 * @returns {{state: object, handled: boolean, events: Array}}
 */
export const resolveAdminExitSave = (state = {}, effect = {}) => {
    if (state?.adminManipulated !== true) {
        return { state, handled: false, events: [] };
    }
    const victory = effect?.victory === true;
    return { state, handled: true, events: [{ type: 'adminExitSaveChosen', victory }] };
};

/**
 * Resuelve el guardado por recarga/cierre: siempre derrota
 * (`victoria: false`), con o sin modo admin y sin importar la elección
 * manual pendiente. El adaptador lo envía por `fetch keepalive`.
 *
 * @param {object} [state] estado intacto (no se muta nada)
 * @returns {{state: object, handled: boolean, events: Array}}
 */
export const resolveAdminUnloadSave = (state = {}) => (
    { state, handled: true, events: [{ type: 'adminUnloadSave', victory: false }] }
);
