import { describe, it, expect } from 'vitest';
import {
    GUIDED_OPENING_SEQUENCE,
    GUIDED_STEPS,
    advanceGuidedStep,
    buildGuidedOpeningDeck,
    guidedStepTip,
    guidedTargetCard,
    isGuidedCardAllowed,
    isGuidedFreeStep,
    nextGuidedStepAfterHand,
} from '../guidedOpening.js';

const card = (palo, valor, key) => ({ palo, valor, key: key ?? `${palo}-${valor}` });
const filler = [
    card('Pica', 10, 'f1'),
    card('Trebol', 9, 'f2'),
    card('Corazon', 8, 'f3'),
    card('Diamante', 4, 'f4'),
];
const guidedCards = GUIDED_OPENING_SEQUENCE.map((spec, i) => (
    card(spec.palo, spec.valor, `g${i}`)
));
const deck = [...filler, ...guidedCards];
const keys = (cards) => cards.map((c) => c.key).sort();

describe('guidedOpening: construcción del mazo', () => {
    it('coloca la primera mano en orden de robo', () => {
        const { deck: arranged, applied } = buildGuidedOpeningDeck(deck);
        const hand = arranged.slice(-4).reverse();

        expect(applied).toBe(true);
        expect(hand.map((c) => `${c.palo}-${c.valor}`)).toEqual([
            'Diamante-5',
            'Pica-3',
            'Trebol-6',
            'Corazon-5',
        ]);
    });

    it('coloca la segunda mano después de la primera', () => {
        const { deck: arranged } = buildGuidedOpeningDeck(deck);
        const afterFirstHand = arranged.slice(0, -4);
        const nextThree = afterFirstHand.slice(-3).reverse();

        expect(nextThree.map((c) => `${c.palo}-${c.valor}`)).toEqual([
            'Diamante-7',
            'Pica-6',
            'Corazon-6',
        ]);
    });

    it('conserva todas las cartas, sin duplicar ni perder', () => {
        const { deck: arranged } = buildGuidedOpeningDeck(deck);

        expect(keys(arranged)).toEqual(keys(deck));
        expect(arranged).toHaveLength(deck.length);
    });

    it('no muta el mazo de entrada', () => {
        const original = [...deck];
        buildGuidedOpeningDeck(deck);
        expect(deck).toEqual(original);
    });

    it('devuelve applied=false y el mazo intacto si falta una carta', () => {
        const incomplete = deck.filter((c) => !(c.palo === 'Diamante' && c.valor === 5));
        const result = buildGuidedOpeningDeck(incomplete);

        expect(result.applied).toBe(false);
        expect(result.deck).toEqual(incomplete);
    });
});

describe('guidedOpening: pasos', () => {
    const w5 = card('Diamante', 5);
    const e3 = card('Pica', 3);
    const w7 = card('Diamante', 7);
    const e6 = card('Pica', 6);
    const heart = card('Corazon', 5);
    const trebol = card('Trebol', 6);

    it('solo permite la carta del paso actual', () => {
        expect(isGuidedCardAllowed(GUIDED_STEPS.EQUIP_5, w5)).toBe(true);
        expect(isGuidedCardAllowed(GUIDED_STEPS.EQUIP_5, e3)).toBe(false);
        expect(isGuidedCardAllowed(GUIDED_STEPS.ATTACK_3, e3)).toBe(true);
        expect(isGuidedCardAllowed(GUIDED_STEPS.ATTACK_3, heart)).toBe(false);
        expect(isGuidedCardAllowed(GUIDED_STEPS.EQUIP_7, w7)).toBe(true);
        expect(isGuidedCardAllowed(GUIDED_STEPS.ATTACK_6, e6)).toBe(true);
        expect(isGuidedCardAllowed(GUIDED_STEPS.FREE_1, trebol)).toBe(true);
        expect(isGuidedCardAllowed(GUIDED_STEPS.FREE_2, heart)).toBe(true);
        expect(isGuidedCardAllowed(GUIDED_STEPS.DONE, heart)).toBe(true);
    });

    it('avanza al jugar la carta correcta y se queda si es otra', () => {
        expect(advanceGuidedStep(GUIDED_STEPS.EQUIP_5, w5)).toBe(GUIDED_STEPS.ATTACK_3);
        expect(advanceGuidedStep(GUIDED_STEPS.EQUIP_5, heart)).toBe(GUIDED_STEPS.EQUIP_5);
        expect(advanceGuidedStep(GUIDED_STEPS.ATTACK_3, e3)).toBe(GUIDED_STEPS.FREE_1);
        expect(advanceGuidedStep(GUIDED_STEPS.EQUIP_7, w7)).toBe(GUIDED_STEPS.ATTACK_6);
        expect(advanceGuidedStep(GUIDED_STEPS.ATTACK_6, e6)).toBe(GUIDED_STEPS.FREE_2);
        expect(advanceGuidedStep(GUIDED_STEPS.FREE_1, trebol)).toBe(GUIDED_STEPS.FREE_1);
    });

    it('cierra la mano 1 y la mano 2 al repartir la siguiente', () => {
        expect(nextGuidedStepAfterHand(GUIDED_STEPS.FREE_1)).toBe(GUIDED_STEPS.EQUIP_7);
        expect(nextGuidedStepAfterHand(GUIDED_STEPS.FREE_2)).toBe(GUIDED_STEPS.DONE);
        expect(nextGuidedStepAfterHand(GUIDED_STEPS.EQUIP_5)).toBe(GUIDED_STEPS.EQUIP_5);
    });

    it('marca los pasos libres para huir/habilidad', () => {
        expect(isGuidedFreeStep(GUIDED_STEPS.FREE_1)).toBe(true);
        expect(isGuidedFreeStep(GUIDED_STEPS.FREE_2)).toBe(true);
        expect(isGuidedFreeStep(GUIDED_STEPS.DONE)).toBe(true);
        expect(isGuidedFreeStep(GUIDED_STEPS.EQUIP_5)).toBe(false);
        expect(isGuidedFreeStep(GUIDED_STEPS.ATTACK_3)).toBe(false);
    });

    it('devuelve el aviso de cada paso', () => {
        expect(guidedStepTip(GUIDED_STEPS.EQUIP_5)).toBe('guidedEquip5');
        expect(guidedStepTip(GUIDED_STEPS.ATTACK_3)).toBe('guidedAttack3');
        expect(guidedStepTip(GUIDED_STEPS.FREE_1)).toBe('guidedFree1');
        expect(guidedStepTip(GUIDED_STEPS.EQUIP_7)).toBe('guidedEquip7');
        expect(guidedStepTip(GUIDED_STEPS.ATTACK_6)).toBe('guidedAttack6');
        expect(guidedStepTip(GUIDED_STEPS.FREE_2)).toBe('guidedFree2');
        expect(guidedStepTip(GUIDED_STEPS.DONE)).toBeNull();
    });

    it('encuentra la carta a resaltar en cada paso', () => {
        const hand = [w5, e3, heart, trebol];

        expect(guidedTargetCard(GUIDED_STEPS.EQUIP_5, hand)?.key).toBe('Diamante-5');
        expect(guidedTargetCard(GUIDED_STEPS.ATTACK_3, hand)?.key).toBe('Pica-3');
        expect(guidedTargetCard(GUIDED_STEPS.EQUIP_7, hand)).toBeNull();
        expect(guidedTargetCard(GUIDED_STEPS.ATTACK_6, hand)).toBeNull();
        expect(guidedTargetCard(GUIDED_STEPS.FREE_1, hand)).toBeNull();
        expect(guidedTargetCard(GUIDED_STEPS.DONE, hand)).toBeNull();
    });
});
