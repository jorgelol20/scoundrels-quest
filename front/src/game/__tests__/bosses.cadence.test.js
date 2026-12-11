/**
 * Tests de la cadencia del contraataque del Boss (spec 001 T11, RF-6).
 *
 * El Boss contraataca cada 3 manos del encuentro (`BOSS_COUNTER_CADENCE`,
 * punto medio del rango pedido 2..4, PROPUESTA pendiente de aprobación) y
 * huir cuenta como una mano (`bossHandsPlayed++` también en `scape`).
 */
import { describe, it, expect } from 'vitest';
import {
    BOSS_COUNTER_CADENCE,
    CADENCE_COUNTER,
    BOSS_DEFAULTS,
    isBossCounterRound,
    applyBossCounterattack,
} from '../bosses.js';

/** Encuentro activo para los casos de contraataque. */
const activeBoss = () => ({
    ...BOSS_DEFAULTS,
    bossCodigo: 'dracula',
    bossHp: 100,
    bossMaxHp: 100,
    bossActive: true,
});

describe('BOSS_COUNTER_CADENCE (T11: cadencia parametrizada cada 3 manos)', () => {
    it('vale 3 (punto medio del rango pedido 2..4, PROPUESTA sin efecto)', () => {
        expect(BOSS_COUNTER_CADENCE).toBe(3);
        expect(CADENCE_COUNTER).toBe(3);
    });
});

describe('isBossCounterRound (T11: contraataque cada 3 manos)', () => {
    it('dispara en 3 y 6, no en 1, 2, 4 ni 5', () => {
        expect(isBossCounterRound(1)).toBe(false);
        expect(isBossCounterRound(2)).toBe(false);
        expect(isBossCounterRound(3)).toBe(true);
        expect(isBossCounterRound(4)).toBe(false);
        expect(isBossCounterRound(5)).toBe(false);
        expect(isBossCounterRound(6)).toBe(true);
    });

    it('acepta cadencia parametrizada (p. ej. 2 o 4 del rango pedido)', () => {
        expect(isBossCounterRound(2, 2)).toBe(true);
        expect(isBossCounterRound(4, 2)).toBe(true);
        expect(isBossCounterRound(3, 2)).toBe(false);
        expect(isBossCounterRound(4, 4)).toBe(true);
        expect(isBossCounterRound(6, 4)).toBe(false);
    });

    it('rechaza entradas inválidas (sin disparo silencioso)', () => {
        expect(isBossCounterRound(0)).toBe(false);
        expect(isBossCounterRound(undefined)).toBe(false);
        expect(isBossCounterRound(null)).toBe(false);
        expect(isBossCounterRound(3.5)).toBe(false);
        expect(isBossCounterRound(3, 0)).toBe(false);
        expect(isBossCounterRound(3, null)).toBe(false);
    });
});

describe('applyBossCounterattack con cadencia (T11: manos 1..6 → 3 y 6)', () => {
    it('secuencia de manos 1..6: solo 3 y 6 planifican bossCounterattack', () => {
        const fired = [];
        for (let hands = 1; hands <= 6; hands += 1) {
            const { handled, events } = applyBossCounterattack(
                activeBoss(),
                { baseDamage: 6, codigo: 'dracula' },
                { round: 10, handsPlayed: hands },
            );
            if (handled) {
                fired.push(hands);
            }
        }
        expect(fired).toEqual([3, 6]);
    });

    it('el evento en mano 3 lleva el daño base sin escalado silencioso', () => {
        const { handled, events } = applyBossCounterattack(
            activeBoss(),
            { baseDamage: 6, codigo: 'dracula' },
            { round: 10, handsPlayed: 3 },
        );
        expect(handled).toBe(true);
        expect(events).toEqual([
            { type: 'bossCounterattack', codigo: 'dracula', damage: 6, appliedDamage: 6, round: 10 },
        ]);
    });

    it('la huida cuenta como mano: tras 2 jugadas + 1 huida (3) hay contraataque', () => {
        // El adaptador hace `bossHandsPlayed++` también en `scape`; aquí se
        // verifica el efecto puro de ese contador (2 jugadas + huida = 3).
        const handsAfterFlee = 2 + 1;
        const { handled, events } = applyBossCounterattack(
            activeBoss(),
            { baseDamage: 6, codigo: 'dracula' },
            { round: 10, handsPlayed: handsAfterFlee },
        );
        expect(handled).toBe(true);
        expect(events[0]?.type).toBe('bossCounterattack');
    });

    it('respeta cadencia sobreescrita por params.cadenceHands', () => {
        const { handled: firesOnTwo } = applyBossCounterattack(
            activeBoss(),
            { baseDamage: 6, codigo: 'dracula' },
            { round: 10, handsPlayed: 2, params: { cadenceHands: 2 } },
        );
        const { handled: silentOnThree } = applyBossCounterattack(
            activeBoss(),
            { baseDamage: 6, codigo: 'dracula' },
            { round: 10, handsPlayed: 3, params: { cadenceHands: 2 } },
        );
        expect(firesOnTwo).toBe(true);
        expect(silentOnThree).toBe(false);
    });

    it('handled=false fuera de encuentro aunque la cadencia toque', () => {
        const { state, handled, events } = applyBossCounterattack(
            { ...BOSS_DEFAULTS },
            { baseDamage: 6, codigo: 'dracula' },
            { round: 10, handsPlayed: 3 },
        );
        expect(handled).toBe(false);
        expect(events).toEqual([]);
        expect(state).toEqual({ ...BOSS_DEFAULTS });
    });

    it('sin contador inyectado conserva el comportamiento T4 (disparo directo)', () => {
        const { handled, events } = applyBossCounterattack(
            activeBoss(),
            { baseDamage: 6, codigo: 'dracula' },
            { round: 10 },
        );
        expect(handled).toBe(true);
        expect(events[0]?.type).toBe('bossCounterattack');
    });
});
