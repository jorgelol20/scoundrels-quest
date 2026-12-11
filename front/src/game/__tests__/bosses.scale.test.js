import { describe, it, expect } from 'vitest';
import { calcBossScaledDamage, applyBossCounterattack, BOSS_DEFAULTS } from '../bosses.js';

/**
 * T8 (RF-7): escalado del daño en función de los enemigos.
 * `dañoEfectivo = dañoBase + g(nEnemigos, vMedio, ronda, params)`, con ejemplo
 * NO efectivo `g = floor(k x n x vMedio/2 / divisor + porTramo x (ronda/10-1))`.
 * Puro y determinista: params inyectados, sin Math.random, sin t(), sin
 * hardcodear 6/7/6 (la base es parámetro).
 */
describe('calcBossScaledDamage (T8: escalado por enemigos)', () => {
    /** Params de ejemplo (NO efectivos, solo para los tests). */
    const params = { kEnemies: 1, divisor: 7, perStep: 1 };

    it('misma base en rondas 10/20/30 con params de ejemplo: resultados distintos y deterministas', () => {
        const enemies = { count: 8, avgValue: 14 };
        const at10 = calcBossScaledDamage(6, 10, enemies, params);
        const at20 = calcBossScaledDamage(6, 20, enemies, params);
        const at30 = calcBossScaledDamage(6, 30, enemies, params);
        // g(10) = floor(1x8x7/7 + 1x0) = 8 → 14; g(20) = 8+1 = 9 → 15; g(30) = 8+2 = 10 → 16.
        expect(at10).toBe(14);
        expect(at20).toBe(15);
        expect(at30).toBe(16);
        // Determinista: repetir da lo mismo (sin azar en game/).
        expect(calcBossScaledDamage(6, 20, enemies, params)).toBe(at20);
    });

    it('el tramo de enemigos escala con el conteo (parametrizado)', () => {
        const few = calcBossScaledDamage(6, 10, { count: 4, avgValue: 14 }, params);
        const many = calcBossScaledDamage(6, 10, { count: 12, avgValue: 14 }, params);
        // floor(1x4x7/7) = 4 → 10; floor(1x12x7/7) = 12 → 18.
        expect(few).toBe(10);
        expect(many).toBe(18);
        expect(many).toBeGreaterThan(few);
    });

    it('acepta los alias de la spec (nEnemigos/vMedio, kEnemigos/porTramo)', () => {
        const viaAliases = calcBossScaledDamage(
            6,
            20,
            { nEnemigos: 8, vMedio: 14 },
            { kEnemigos: 1, divisor: 7, porTramo: 1 },
        );
        expect(viaAliases).toBe(15);
    });

    it('acepta el alias damagePerStep de T4 como porTramo', () => {
        expect(calcBossScaledDamage(6, 20, { count: 8, avgValue: 14 }, { kEnemies: 1, divisor: 7, damagePerStep: 1 })).toBe(15);
    });

    it('sin escalado silencioso: params/enemigos ausentes o inválidos devuelven la base', () => {
        const enemies = { count: 8, avgValue: 14 };
        expect(calcBossScaledDamage(6, 20, enemies)).toBe(6);
        expect(calcBossScaledDamage(6, 20, enemies, null)).toBe(6);
        expect(calcBossScaledDamage(6, 20, enemies, {})).toBe(6);
        expect(calcBossScaledDamage(6, 20)).toBe(6);
        // Sin enemigos pero con params de ejemplo: solo aplica el tramo de
        // ronda (floor(0 + 1x1) = 1 → 7); la parte de enemigos es 0.
        expect(calcBossScaledDamage(6, 20, null, params)).toBe(7);
        expect(calcBossScaledDamage(6, 10, null, params)).toBe(6);
        // Divisor no positivo: sin parte de enemigos (sin división por cero), solo tramo.
        expect(calcBossScaledDamage(6, 20, enemies, { kEnemies: 1, divisor: 0, perStep: 1 })).toBe(7);
        // Conteo no positivo: sin parte de enemigos, solo tramo.
        expect(calcBossScaledDamage(6, 20, { count: 0, avgValue: 14 }, params)).toBe(7);
    });

    it('null con base o ronda inválidas (sin valor efectivo inventado)', () => {
        const enemies = { count: 8, avgValue: 14 };
        expect(calcBossScaledDamage(undefined, 20, enemies, params)).toBe(null);
        expect(calcBossScaledDamage(0, 20, enemies, params)).toBe(null);
        expect(calcBossScaledDamage(-3, 20, enemies, params)).toBe(null);
        expect(calcBossScaledDamage(6, 0, enemies, params)).toBe(null);
        expect(calcBossScaledDamage(6, 10.5, enemies, params)).toBe(null);
        expect(calcBossScaledDamage(6, null, enemies, params)).toBe(null);
    });

    it('ronda admin temprana: sin tramo de ronda (steps=0)', () => {
        const enemies = { count: 8, avgValue: 14 };
        expect(calcBossScaledDamage(6, 4, enemies, params)).toBe(14);
        expect(calcBossScaledDamage(6, 4, null, params)).toBe(6);
    });
});

describe('applyBossCounterattack con escalado T8 (enemies inyectados)', () => {
    /** Encuentro activo para los casos de contraataque. */
    const activeBoss = () => ({
        ...BOSS_DEFAULTS,
        bossCodigo: 'dracula',
        bossHp: 100,
        bossMaxHp: 100,
        bossActive: true,
    });

    it('usa el escalado por enemigos cuando vienen inyectados (evento bossCounterattack)', () => {
        const before = activeBoss();
        const { state, handled, events } = applyBossCounterattack(
            before,
            { baseDamage: 6, codigo: 'dracula' },
            { round: 20, params: { kEnemies: 1, divisor: 7, perStep: 1 }, enemies: { count: 8, avgValue: 14 } },
        );
        expect(handled).toBe(true);
        expect(state).toEqual(before);
        expect(events).toEqual([
            { type: 'bossCounterattack', codigo: 'dracula', damage: 15, appliedDamage: 15, round: 20 },
        ]);
    });

    it('mantiene la vía T4 sin enemies ni params de escala (sin cambio de comportamiento)', () => {
        const before = activeBoss();
        const { handled, events } = applyBossCounterattack(
            before,
            { baseDamage: 6, codigo: 'dracula' },
            { round: 20, params: { damagePerStep: 1 } },
        );
        expect(handled).toBe(true);
        expect(events).toEqual([
            { type: 'bossCounterattack', codigo: 'dracula', damage: 7, appliedDamage: 7, round: 20 },
        ]);
    });

    it('handled=false sin daño base de catálogo también en la vía T8 (sin inventar 6/7/6)', () => {
        const before = activeBoss();
        const { state, handled, events } = applyBossCounterattack(
            before,
            { baseDamage: undefined, codigo: 'dracula' },
            { round: 20, params: { kEnemies: 1, divisor: 7, perStep: 1 }, enemies: { count: 8, avgValue: 14 } },
        );
        expect(handled).toBe(false);
        expect(events).toEqual([]);
        expect(state).toEqual(before);
    });

    it('handled=false con ronda inválida también en la vía T8', () => {
        const before = activeBoss();
        const { state, handled, events } = applyBossCounterattack(
            before,
            { baseDamage: 6, codigo: 'dracula' },
            { round: 0, params: { kEnemies: 1, divisor: 7, perStep: 1 }, enemies: { count: 8, avgValue: 14 } },
        );
        expect(handled).toBe(false);
        expect(events).toEqual([]);
        expect(state).toEqual(before);
    });
});
