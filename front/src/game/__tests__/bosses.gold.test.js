import { describe, it, expect } from 'vitest';
import {
    BOSS_DEFAULTS,
    calcBossGold,
    planBossGold,
} from '../bosses.js';

/**
 * T12 (spec 001, RF-4a/RF-11/RF-12) + spec 004 T4 (RF-2/RF-5): oro del
 * Boss en función de su vida máxima. PROPUESTA parametrizada pendiente de
 * aprobación (sin valores efectivos): ejemplo ilustrativo NO efectivo
 * `ceil(maxHp x RATIO_ORO)`, pagado UNA sola vez AL LLEGAR A 0 (sin
 * victoria; la ronda continúa) vía evento `bossGold`, idempotente con
 * `state.bossGoldPaid`.
 */
describe('calcBossGold (T12, RF-4a)', () => {
    it('ejemplo ilustrativo: ceil(maxHp x ratio) determinista', () => {
        expect(calcBossGold(60, { goldRatio: 0.5 })).toBe(30);
        expect(calcBossGold(65, { goldRatio: 0.5 })).toBe(33);
        expect(calcBossGold(60, { goldRatio: 0.1 })).toBe(6);
    });

    it('acepta los alias RATIO_ORO / ratio de la spec', () => {
        expect(calcBossGold(60, { RATIO_ORO: 0.5 })).toBe(30);
        expect(calcBossGold(60, { ratio: 0.5 })).toBe(30);
    });

    it('sin ratio válido no hay oro silencioso (null)', () => {
        expect(calcBossGold(60, undefined)).toBe(null);
        expect(calcBossGold(60, null)).toBe(null);
        expect(calcBossGold(60, {})).toBe(null);
        expect(calcBossGold(60, { goldRatio: 0 })).toBe(null);
        expect(calcBossGold(60, { goldRatio: -1 })).toBe(null);
    });

    it('sin vida máxima válida no hay oro (null)', () => {
        expect(calcBossGold(0, { goldRatio: 0.5 })).toBe(null);
        expect(calcBossGold(-5, { goldRatio: 0.5 })).toBe(null);
        expect(calcBossGold(undefined, { goldRatio: 0.5 })).toBe(null);
    });
});

describe('planBossGold (T12, RF-4a)', () => {
    it('al llegar a 0 planifica el evento bossGold y marca pagado (momento de pago)', () => {
        const state = { ...BOSS_DEFAULTS, bossCodigo: 'rey_lich', bossHp: 0, bossMaxHp: 60, bossActive: true };
        const { state: next, handled, events } = planBossGold(state, null, { params: { goldRatio: 0.5 } });
        expect(handled).toBe(true);
        expect(next).toEqual({ ...state, bossGoldPaid: true });
        expect(events).toHaveLength(1);
        expect(events[0].type).toBe('bossGold');
        expect(events[0].codigo).toBe('rey_lich');
        expect(events[0].amount).toBe(30);
        expect(events[0].bossMaxHp).toBe(60);
    });

    it('a mitad del encuentro no hay pago (handled=false)', () => {
        const state = { ...BOSS_DEFAULTS, bossHp: 20, bossMaxHp: 60, bossActive: true };
        const { handled, events } = planBossGold(state, null, { params: { goldRatio: 0.5 } });
        expect(handled).toBe(false);
        expect(events).toEqual([]);
    });

    it('sin encuentro activo no hay pago (handled=false)', () => {
        const state = { ...BOSS_DEFAULTS, bossHp: 0, bossMaxHp: 60, bossActive: false };
        const { handled, events } = planBossGold(state, null, { params: { goldRatio: 0.5 } });
        expect(handled).toBe(false);
        expect(events).toEqual([]);
    });

    it('sin ratio aprobado no hay pago silencioso (handled=false)', () => {
        const state = { ...BOSS_DEFAULTS, bossHp: 0, bossMaxHp: 60, bossActive: true };
        const { handled, events } = planBossGold(state, null, { params: undefined });
        expect(handled).toBe(false);
        expect(events).toEqual([]);
    });
});
