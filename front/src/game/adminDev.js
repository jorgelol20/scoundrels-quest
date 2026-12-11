/**
 * Gating solo-dev del modo admin de partida (spec 003 RF-9, CL-6).
 *
 * Puro, sin React ni DOM: la vista y el adaptador deciden con estas
 * funciones si el panel se monta y si responde al atajo. Fuera de dev
 * (`import.meta.env.DEV === false`, bundle de producción) no se monta
 * ni responde (CL-6); en dev F2 (o Ctrl+Shift+D) abre el panel (RF-9).
 *
 * @param {{DEV?: boolean}|null|undefined} env entorno (`import.meta.env`)
 * @returns {boolean} true solo en desarrollo
 */
export const isAdminMatchEnabled = (env) => env?.DEV === true;

/**
 * ¿Es el atajo del panel admin (F2 o Ctrl+Shift+D)?
 * @param {object|null|undefined} event evento `keydown`
 * @returns {boolean} true si abre/alterna el panel
 */
export const isAdminMatchShortcut = (event) => {
    if (!event || typeof event !== 'object') {
        return false;
    }
    if (event.key === 'F2') {
        return true;
    }
    const key = typeof event.key === 'string' ? event.key.toLowerCase() : '';
    return event.ctrlKey === true && event.shiftKey === true && key === 'd';
};
