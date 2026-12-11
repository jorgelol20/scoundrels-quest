import { describe, it, expect } from 'vitest';
import {
    BOSS_DEFAULTS,
    initBossEncounter,
    isBossDefeated,
    planBossGold,
    resolveBossEnd,
} from '../bosses.js';

/**
 * Tests T4 (spec 004, RF-2 + RF-5): al llegar `bossHp` a 0 se paga el
 * `oroBoss` UNA sola vez (idempotente ante recarga/re-resolución vía el
 * flag puro `bossGoldPaid`) y el encuentro/ronda continúa hasta
 * completarse, también con Boss invocado desde admin en ronda < 10.
 * Sin azar, DOM ni t(); sin valores de balance nuevos (el
 * `goldRatio: 0.5` copia el ejemplo ilustrativo NO efectivo de
 * `bosses.gold.test.js`, nunca efectivo en el adaptador).
 */
const downEncounter = (overrides = {}) => ({
    ...BOSS_DEFAULTS,
    bossCodigo: 'rey_lich',
    bossHp: 0,
    bossMaxHp: 60,
    bossActive: true,
    ...overrides,
});

/** El encuentro continúa: solo `bossDefeated`, sin victoria ni fin. */
const encounterContinues = (bossEndOut) => {
    expect(bossEndOut.handled).toBe(true);
    const types = bossEndOut.events.map((e) => e?.type);
    expect(types).toEqual(['bossDefeated']);
    expect(bossEndOut.state?.bossDefeated).toBe(true);
};

describe('T4 spec 004: oro una vez + encuentro continúa', () => {
    it('a 0 se paga el oro una vez y el encuentro continúa (sin victoria)', () => {
        const first = planBossGold(downEncounter(), null, { params: { goldRatio: 0.5 } });
        expect(first.handled).toBe(true);
        expect(first.events).toHaveLength(1);
        expect(first.events[0]).toMatchObject({ type: 'bossGold', codigo: 'rey_lich', amount: 30 });
        expect(first.state.bossGoldPaid).toBe(true);
        // El encuentro continúa: derrotado, sin victoria ni fin (RF-1).
        encounterContinues(resolveBossEnd(first.state, { health: 12 }));
    });

    it('la re-resolución con el flag no duplica el pago', () => {
        const first = planBossGold(downEncounter(), null, { params: { goldRatio: 0.5 } });
        const second = planBossGold(first.state, null, { params: { goldRatio: 0.5 } });
        expect(second.handled).toBe(false);
        expect(second.events).toEqual([]);
        expect(second.state.bossGoldPaid).toBe(true);
    });

    it('un snapshot ya pagado (recarga) no vuelve a pagar', () => {
        const { handled, events, state } = planBossGold(
            downEncounter({ bossGoldPaid: true }),
            null,
            { params: { goldRatio: 0.5 } },
        );
        expect(handled).toBe(false);
        expect(events).toEqual([]);
        expect(state.bossGoldPaid).toBe(true);
    });

    it('boss admin en ronda 4 a 0: se paga una vez y la ronda continúa', () => {
        const state = downEncounter({ round: 4 });
        expect(isBossDefeated(state.bossHp)).toBe(true);
        // Sin victoria ni fin aunque venga de admin temprano (RF-5 + RF-1).
        encounterContinues(resolveBossEnd(state, { health: 12 }));
        const first = planBossGold(state, null, { params: { goldRatio: 0.5 } });
        expect(first.handled).toBe(true);
        expect(first.events[0]?.type).toBe('bossGold');
        const second = planBossGold(first.state, null, { params: { goldRatio: 0.5 } });
        expect(second.handled).toBe(false);
        expect(second.events).toEqual([]);
    });

    it('sin ratio efectivo no hay pago silencioso (RATIO_ORO inerte, pendiente de balance)', () => {
        const { handled, events, state } = planBossGold(downEncounter(), null, { params: undefined });
        expect(handled).toBe(false);
        expect(events).toEqual([]);
        expect(state.bossGoldPaid ?? false).toBe(false);
    });

    it('un encuentro nuevo reinicia el flag de pagado', () => {
        const { state, handled } = initBossEncounter(
            downEncounter({ bossGoldPaid: true }),
            { codigo: 'dracula' },
            { round: 10, fixedHp: 0, variableHp: 0 },
        );
        expect(handled).toBe(true);
        expect(state.bossGoldPaid).toBe(false);
        expect(state.bossActive).toBe(true);
    });
});
