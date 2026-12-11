/**
 * Apertura guiada de la primera partida (spec 007).
 *
 * La primera partida (o la siguiente tras reiniciar el tutorial) empieza con
 * dos manos preparadas: arma + enemigo + curación. El adaptador bloquea las
 * acciones que no correspondan al paso actual hasta completarlo.
 *
 * Funciones puras: sin React, DOM, i18n ni azar.
 */

/** Pasos de la apertura, en orden. */
export const GUIDED_STEPS = Object.freeze({
    EQUIP_5: 'equip_5',
    ATTACK_3: 'attack_3',
    FREE_1: 'free_1',
    EQUIP_7: 'equip_7',
    ATTACK_6: 'attack_6',
    FREE_2: 'free_2',
    DONE: 'done',
});

/**
 * Cartas de la apertura en orden de robo:
 * - Mano 1: Diamante 5, Pica 3, Trébol 6, Corazón 5.
 * - Mano 2: Diamante 7, Pica 6, Corazón 6.
 */
export const GUIDED_OPENING_SEQUENCE = Object.freeze([
    { palo: 'Diamante', valor: 5 },
    { palo: 'Pica', valor: 3 },
    { palo: 'Trebol', valor: 6 },
    { palo: 'Corazon', valor: 5 },
    { palo: 'Diamante', valor: 7 },
    { palo: 'Pica', valor: 6 },
    { palo: 'Corazon', valor: 6 },
]);

const isCard = (card, palo, valor) => (
    card?.palo === palo && Number(card?.valor) === valor
);

/** Extrae una carta concreta del mazo sin mutarlo. */
const takeCard = (deck, palo, valor) => {
    const index = deck.findIndex((card) => isCard(card, palo, valor));
    if (index < 0) return null;
    const next = [...deck];
    const [card] = next.splice(index, 1);
    return { card, deck: next };
};

/**
 * Reordena el mazo para que las primeras 7 cartas robadas sean la apertura.
 * El resto del mazo conserva su orden. Si falta alguna carta concreta,
 * devuelve `applied: false` y el mazo intacto (el adaptador no bloquea).
 *
 * El mazo guarda la siguiente carta al final; por eso la secuencia se añade
 * invertida y el primer robo (`slice(-4).reverse()`) sale en orden natural.
 *
 * @param {Array} deck
 * @returns {{deck: Array, applied: boolean}}
 */
export const buildGuidedOpeningDeck = (deck) => {
    const source = Array.isArray(deck) ? [...deck] : [];
    let remaining = source;
    const picked = [];

    for (const spec of GUIDED_OPENING_SEQUENCE) {
        const result = takeCard(remaining, spec.palo, spec.valor);
        if (!result) return { deck: source, applied: false };
        picked.push(result.card);
        remaining = result.deck;
    }

    return {
        deck: [...remaining, ...[...picked].reverse()],
        applied: true,
    };
};

/**
 * ¿Qué cartas permite jugar el paso actual?
 *
 * @param {string} step
 * @param {object} card
 * @returns {boolean}
 */
export const isGuidedCardAllowed = (step, card) => {
    switch (step) {
        case GUIDED_STEPS.EQUIP_5:
            return isCard(card, 'Diamante', 5);
        case GUIDED_STEPS.ATTACK_3:
            return isCard(card, 'Pica', 3);
        case GUIDED_STEPS.EQUIP_7:
            return isCard(card, 'Diamante', 7);
        case GUIDED_STEPS.ATTACK_6:
            return isCard(card, 'Pica', 6);
        case GUIDED_STEPS.FREE_1:
        case GUIDED_STEPS.FREE_2:
        case GUIDED_STEPS.DONE:
        default:
            return true;
    }
};

/**
 * Siguiente paso tras jugar una carta válida. Si la carta no es la del paso,
 * se mantiene el paso actual.
 *
 * @param {string} step
 * @param {object} card
 * @returns {string}
 */
export const advanceGuidedStep = (step, card) => {
    if (step === GUIDED_STEPS.EQUIP_5 && isCard(card, 'Diamante', 5)) return GUIDED_STEPS.ATTACK_3;
    if (step === GUIDED_STEPS.ATTACK_3 && isCard(card, 'Pica', 3)) return GUIDED_STEPS.FREE_1;
    if (step === GUIDED_STEPS.EQUIP_7 && isCard(card, 'Diamante', 7)) return GUIDED_STEPS.ATTACK_6;
    if (step === GUIDED_STEPS.ATTACK_6 && isCard(card, 'Pica', 6)) return GUIDED_STEPS.FREE_2;
    return step;
};

/**
 * Avance al repartir una mano nueva: la mano 1 libre da paso a la mano 2 y
 * la mano 2 libre cierra la apertura.
 *
 * @param {string} step
 * @returns {string}
 */
export const nextGuidedStepAfterHand = (step) => {
    if (step === GUIDED_STEPS.FREE_1) return GUIDED_STEPS.EQUIP_7;
    if (step === GUIDED_STEPS.FREE_2) return GUIDED_STEPS.DONE;
    return step;
};

/**
 * ¿El paso permite acciones libres (jugar cualquier carta, huir, habilidad)?
 *
 * @param {string} step
 * @returns {boolean}
 */
export const isGuidedFreeStep = (step) => (
    step === GUIDED_STEPS.FREE_1
    || step === GUIDED_STEPS.FREE_2
    || step === GUIDED_STEPS.DONE
);

/**
 * Carta concreta que hay que resaltar en el paso actual, o `null` si el paso
 * es libre o la carta no está en la mano.
 *
 * @param {string} step
 * @param {Array} cards
 * @returns {object|null}
 */
export const guidedTargetCard = (step, cards) => {
    const target = {
        [GUIDED_STEPS.EQUIP_5]: { palo: 'Diamante', valor: 5 },
        [GUIDED_STEPS.ATTACK_3]: { palo: 'Pica', valor: 3 },
        [GUIDED_STEPS.EQUIP_7]: { palo: 'Diamante', valor: 7 },
        [GUIDED_STEPS.ATTACK_6]: { palo: 'Pica', valor: 6 },
    }[step];
    if (!target) return null;
    return (Array.isArray(cards) ? cards : []).find((card) => isCard(card, target.palo, target.valor)) ?? null;
};

/**
 * Clave i18n del aviso del paso, o `null` si no hay.
 *
 * @param {string} step
 * @returns {string|null}
 */
export const guidedStepTip = (step) => {
    const tips = {
        [GUIDED_STEPS.EQUIP_5]: 'guidedEquip5',
        [GUIDED_STEPS.ATTACK_3]: 'guidedAttack3',
        [GUIDED_STEPS.FREE_1]: 'guidedFree1',
        [GUIDED_STEPS.EQUIP_7]: 'guidedEquip7',
        [GUIDED_STEPS.ATTACK_6]: 'guidedAttack6',
        [GUIDED_STEPS.FREE_2]: 'guidedFree2',
    };
    return tips[step] ?? null;
};
