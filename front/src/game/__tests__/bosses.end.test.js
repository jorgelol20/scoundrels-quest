import { describe, it, expect } from 'vitest';
import {
    isBossDefeated,
    isPlayerDefeated,
    resolveBossEnd,
    BOSS_DEFAULTS,
} from '../bosses.js';

/**
 * Tests T6 (spec 001, RF-9/RF-10) + T2 spec 004 (RF-1): el Boss a 0 NUNCA
 * dispara victoria ni fin (evento `bossDefeated`, flag `bossDefeated`).
 * Predicados puros + `resolveBossEnd` sin azar, DOM ni t().
 * Muerte simultánea (ambos a 0): caso documentado como pendiente de orden
 * (spec.md RF-9); aquí se emite `bossSimultaneous` y el adaptador ya no
 * lo trata como victoria (spec 004 RF-1: el Boss a 0 nunca gana).
 */
const activeBoss = (overrides = {}) => ({
    ...BOSS_DEFAULTS,
    bossCodigo: 'rey_lich',
    bossHp: 10,
    bossMaxHp: 10,
    bossActive: true,
    ...overrides,
});

describe('isBossDefeated', () => {
    it('bossHp=0 → derrotado', () => {
        expect(isBossDefeated(0)).toBe(true);
    });

    it('bossHp negativo → derrotado', () => {
        expect(isBossDefeated(-1.5)).toBe(true);
    });

    it('bossHp positivo → no derrotado', () => {
        expect(isBossDefeated(0.5)).toBe(false);
    });

    it('no finito (NaN/undefined/null) → no derrotado', () => {
        expect(isBossDefeated(NaN)).toBe(false);
        expect(isBossDefeated(undefined)).toBe(false);
        expect(isBossDefeated(null)).toBe(false);
    });
});

describe('isPlayerDefeated', () => {
    it('health=0 → derrotado', () => {
        expect(isPlayerDefeated(0)).toBe(true);
    });

    it('health positiva → no derrotado', () => {
        expect(isPlayerDefeated(1)).toBe(false);
    });

    it('no finito → no derrotado', () => {
        expect(isPlayerDefeated(undefined)).toBe(false);
        expect(isPlayerDefeated('muerto')).toBe(false);
    });
});

describe('resolveBossEnd', () => {
    it('sin encuentro activo → handled=false', () => {
        const { state, handled, events } = resolveBossEnd(
            { ...BOSS_DEFAULTS },
            { health: 0 },
        );
        expect(handled).toBe(false);
        expect(events).toEqual([]);
        expect(state).toEqual({ ...BOSS_DEFAULTS });
    });

    it('bossHp=0 y jugador vivo → bossDefeated (sin victoria ni fin, spec 004 T2)', () => {
        const { state, handled, events } = resolveBossEnd(
            activeBoss({ bossHp: 0 }),
            { health: 12 },
        );
        expect(handled).toBe(true);
        expect(events).toEqual([{ type: 'bossDefeated', codigo: 'rey_lich', achievement: 'boss_rey_lich' }]);
        expect(state.bossHp).toBe(0);
        expect(state.bossDefeated).toBe(true);
    });

    it.each([
        ['rey_lich', 'boss_rey_lich'],
        ['dracula', 'boss_dracula'],
        ['zombie_putrefacto', 'boss_zombie_putrefacto'],
    ])('derrotar a %s emite su logro %s', (codigo, achievement) => {
        const { handled, events } = resolveBossEnd(
            activeBoss({ bossCodigo: codigo, bossHp: 0 }),
            { health: 12 },
        );
        expect(handled).toBe(true);
        expect(events).toEqual([{ type: 'bossDefeated', codigo, achievement }]);
    });

    it('codigo desconocido a 0 → logro null (sin inventar códigos)', () => {
        const { handled, events } = resolveBossEnd(
            activeBoss({ bossCodigo: 'inexistente', bossHp: 0 }),
            { health: 12 },
        );
        expect(handled).toBe(true);
        expect(events).toEqual([{ type: 'bossDefeated', codigo: 'inexistente', achievement: null }]);
    });

    it('jugador a 0 y Boss vivo → bossDefeat (derrota normal)', () => {
        const { handled, events } = resolveBossEnd(
            activeBoss({ bossHp: 7 }),
            { health: 0 },
        );
        expect(handled).toBe(true);
        expect(events).toEqual([{ type: 'bossDefeat', codigo: 'rey_lich' }]);
    });

    it('ambos a 0 → bossSimultaneous (orden pendiente, documentado)', () => {
        const { handled, events } = resolveBossEnd(
            activeBoss({ bossHp: 0 }),
            { health: 0 },
        );
        expect(handled).toBe(true);
        expect(events[0].type).toBe('bossSimultaneous');
        expect(events[0].codigo).toBe('rey_lich');
    });

    it('nadie a 0 → handled=false', () => {
        const { handled, events } = resolveBossEnd(
            activeBoss({ bossHp: 4 }),
            { health: 8 },
        );
        expect(handled).toBe(false);
        expect(events).toEqual([]);
    });

    it('acepta la vida por extra si effect no la trae', () => {
        const { state, handled, events } = resolveBossEnd(
            activeBoss({ bossHp: 0 }),
            null,
            { health: 3 },
        );
        expect(handled).toBe(true);
        expect(events[0].type).toBe('bossDefeated');
        expect(state.bossDefeated).toBe(true);
    });
});
