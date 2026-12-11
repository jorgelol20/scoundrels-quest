import { describe, it, expect } from 'vitest';
import { BOSS_MIN_HP, resolveBossMinHp, calcBossMaxHp, initBossEncounter, BOSS_DEFAULTS } from '../bosses.js';

/**
 * T7 (RF-2/RF-12): vida mínima efectiva 60/60/65 + fórmula parametrizada
 * `ceil(ALFA x E x 7 x MARGEN)`. Sin Math.random, sin t(), sin DOM:
 * la variable la inyecta el adaptador vía `extra.variableHp`.
 */
describe('BOSS_MIN_HP (mínimos efectivos aprobados 2026-10-05)', () => {
    it('rey_lich 60, dracula 60, zombie_putrefacto 65, rey_conejo_asesino 65 (margen 60-90)', () => {
        expect(BOSS_MIN_HP.rey_lich).toBe(60);
        expect(BOSS_MIN_HP.dracula).toBe(60);
        expect(BOSS_MIN_HP.zombie_putrefacto).toBe(65);
        expect(BOSS_MIN_HP.rey_conejo_asesino).toBe(65);
    });
});

describe('resolveBossMinHp', () => {
    it('prioriza extra.minHp (vida_minima del GET /bosses)', () => {
        expect(resolveBossMinHp({ codigo: 'rey_lich' }, { minHp: 70 })).toBe(70);
    });

    it('repliega al catálogo por codigo sin minHp inyectado', () => {
        expect(resolveBossMinHp({ codigo: 'dracula' }, {})).toBe(60);
        expect(resolveBossMinHp({ codigo: 'zombie_putrefacto' }, {})).toBe(65);
        expect(resolveBossMinHp({ codigo: 'rey_conejo_asesino' }, {})).toBe(65);
    });

    it('devuelve 0 sin codigo ni minHp conocidos', () => {
        expect(resolveBossMinHp({ codigo: null }, {})).toBe(0);
        expect(resolveBossMinHp({ codigo: 'desconocido' }, {})).toBe(0);
    });
});

describe('calcBossMaxHp', () => {
    it('sujeta por debajo del mínimo al mínimo (60/60/65)', () => {
        expect(calcBossMaxHp(60, 20, 5)).toBe(60);
        expect(calcBossMaxHp(60, 20, 5)).toBe(60);
        expect(calcBossMaxHp(65, 20, 5)).toBe(65);
    });

    it('respeta fijo + variable cuando supera el mínimo', () => {
        expect(calcBossMaxHp(60, 50, 20)).toBe(70);
        expect(calcBossMaxHp(65, 0, 100)).toBe(100);
    });

    it('fórmula ceil(ALFA x E x 7 x MARGEN): E=8 → 56 → mínimo 60 (rey_lich)', () => {
        const hp = calcBossMaxHp(60, 0, 0, { alfa: 1, enemies: 8, avgHalfDamage: 7, margin: 1 });
        expect(hp).toBe(60);
    });

    it('fórmula: E=12 → 84, supera el mínimo (dracula y zombie)', () => {
        const params = { alfa: 1, enemies: 12, avgHalfDamage: 7, margin: 1 };
        expect(calcBossMaxHp(60, 0, 0, params)).toBe(84);
        expect(calcBossMaxHp(65, 0, 0, params)).toBe(84);
    });

    it('la variable inyectada suma sobre la fórmula', () => {
        const params = { alfa: 1, enemies: 8, avgHalfDamage: 7, margin: 1 };
        expect(calcBossMaxHp(60, 0, 10, params)).toBe(66);
    });

    it('sin hpParams no hay escalado silencioso (fijo + variable con suelo)', () => {
        expect(calcBossMaxHp(60, 50, 20, null)).toBe(70);
        expect(calcBossMaxHp(60, 50, 20, {})).toBe(70);
    });
});

describe('initBossEncounter con mínimos por codigo (T7)', () => {
    it('cada codigo inicia con su mínimo aunque fijo + variable quede por debajo', () => {
        for (const [codigo, minimo] of [['rey_lich', 60], ['dracula', 60], ['zombie_putrefacto', 65], ['rey_conejo_asesino', 65]]) {
            const { state, handled, events } = initBossEncounter(
                { ...BOSS_DEFAULTS },
                { codigo },
                { round: 10, fixedHp: 20, variableHp: 5 },
            );
            expect(handled).toBe(true);
            expect(events).toEqual([]);
            expect(state.bossMaxHp).toBe(minimo);
            expect(state.bossHp).toBe(minimo);
            expect(state.bossActive).toBe(true);
        }
    });

    it('extra.minHp (GET /bosses) prevalece sobre el catálogo', () => {
        const { state } = initBossEncounter(
            { ...BOSS_DEFAULTS },
            { codigo: 'rey_lich' },
            { round: 10, fixedHp: 20, variableHp: 5, minHp: 70 },
        );
        expect(state.bossMaxHp).toBe(70);
    });

    it('variable inyectada + fórmula: resultado determinista sobre el mínimo', () => {
        const { state, handled } = initBossEncounter(
            { ...BOSS_DEFAULTS },
            { codigo: 'dracula' },
            { round: 10, fixedHp: 0, variableHp: 10, hpParams: { alfa: 1, enemies: 12, avgHalfDamage: 7, margin: 1 } },
        );
        expect(handled).toBe(true);
        expect(state.bossMaxHp).toBe(94);
        expect(state.bossHp).toBe(94);
    });

    it('sin variable inyectada pide rollBossHp con el mínimo resuelto', () => {
        const before = { ...BOSS_DEFAULTS };
        const { state, handled, events } = initBossEncounter(
            before,
            { codigo: 'rey_lich' },
            { round: 10, fixedHp: 0 },
        );
        expect(handled).toBe(true);
        expect(state).toEqual(before);
        expect(events).toEqual([
            { type: 'rollBossHp', codigo: 'rey_lich', fixedHp: 0, minHp: 60, hpParams: null, round: 10 },
        ]);
    });

    it('handled=false sin encuentro (ronda no Boss)', () => {
        const before = { ...BOSS_DEFAULTS };
        const { state, handled, events } = initBossEncounter(
            before,
            { codigo: 'dracula' },
            { round: 9, fixedHp: 0, variableHp: 100 },
        );
        expect(handled).toBe(false);
        expect(events).toEqual([]);
        expect(state).toEqual(before);
    });
});
