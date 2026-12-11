/**
 * Selector puro de avisos en partida (spec 006, RF06/RF07).
 *
 * Los coach marks de primera partida y los tips just-in-time comparten el
 * mismo mecanismo: se elige un aviso no visto según prioridad. La vista
 * (`GameTips`) solo traduce el id; aquí no hay React, DOM ni `t()`.
 */

import { isEnemyCard, isHealingCard, isWeaponCard } from './deal.js';

/**
 * Orden de prioridad: lo específico de un encuentro manda sobre lo genérico.
 * Así el aviso de jefe no queda tapado por el de "primer enemigo".
 */
export const GAME_TIP_ORDER = Object.freeze([
    'boss',
    'miniboss',
    'modifier',
    'shop',
    'hand',
    'weapon',
    'enemy',
    'heal',
    'flee',
    'ability',
]);

/**
 * Devuelve el id del siguiente aviso que toca mostrar, o `null`.
 *
 * @param {object} state
 * @param {number} [state.rounds] ronda actual (1-based)
 * @param {Array} [state.room] cartas en la mano
 * @param {object|null} [state.weapon] arma equipada
 * @param {number} [state.cardsUsed] cartas jugadas en la partida
 * @param {boolean} [state.canFlee] huida disponible
 * @param {boolean} [state.availableAbility] habilidad disponible
 * @param {boolean} [state.shopAvailable] tienda abierta
 * @param {boolean} [state.selectModifier] selección de modificador abierta
 * @param {boolean} [state.minibossActive] miniboss activo
 * @param {boolean} [state.bossActive] jefe activo
 * @param {Array|Set} [state.seen] ids ya vistos
 * @returns {string|null}
 */
export const pickGameTip = (state = {}) => {
    const {
        rounds = 0,
        room = [],
        weapon = null,
        cardsUsed = 0,
        canFlee = false,
        availableAbility = false,
        shopAvailable = false,
        selectModifier = false,
        minibossActive = false,
        bossActive = false,
        seen = [],
    } = state;

    const seenSet = seen instanceof Set ? seen : new Set(Array.isArray(seen) ? seen : []);
    const hasCard = (predicate) => Array.isArray(room) && room.some(predicate);

    const conditions = {
        boss: Boolean(bossActive),
        miniboss: Boolean(minibossActive),
        modifier: Boolean(selectModifier),
        shop: Boolean(shopAvailable),
        hand: rounds === 1 && room.length === 4 && cardsUsed === 0,
        weapon: !weapon && hasCard(isWeaponCard),
        enemy: hasCard(isEnemyCard),
        heal: hasCard(isHealingCard),
        flee: Boolean(canFlee) && cardsUsed > 0,
        ability: Boolean(availableAbility),
    };

    for (const id of GAME_TIP_ORDER) {
        if (conditions[id] && !seenSet.has(id)) return id;
    }
    return null;
};
