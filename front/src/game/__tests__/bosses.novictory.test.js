import { describe, it, expect } from 'vitest';
import {
    resolveBossEnd,
    applyBossCounterattack,
    applyLichPlague,
    BOSS_DEFAULTS,
} from '../bosses.js';

/**
 * Tests T2 (spec 004, RF-1 + U1–U4): el Boss a 0 NUNCA dispara victoria ni
 * fin de partida, en ningún encuentro (ronda 10/20/30 o Boss invocado desde
 * admin antes de tiempo). Queda marcado derrotado y cesan sus
 * contraataques/efectos. Sin azar, DOM ni t(); sin valores de balance
 * nuevos (el `baseDamage: 6` copia el usado en los tests de cadencia).
 */
const encounterAt = (round, overrides = {}) => ({
    ...BOSS_DEFAULTS,
    bossCodigo: 'rey_lich',
    bossHp: 0,
    bossMaxHp: 60,
    bossActive: true,
    round,
    ...overrides,
});

/** Mapeo del criterio T2 sobre la salida pura. */
const toT2 = ({ state, events }) => ({
    victoria: events.some((e) => e?.type === 'bossVictory'),
    fin: events.some((e) => e?.type === 'bossVictory' || e?.type === 'bossSimultaneous'),
    bossDerrotado: state?.bossDefeated === true,
});

describe('T2 spec 004: Boss a 0 → sin victoria ni fin, derrotado', () => {
    it.each([10, 20])('ronda %i: { victoria:false, fin:false, bossDerrotado:true }', (round) => {
        const out = resolveBossEnd(encounterAt(round), { health: 12 });
        expect(out.handled).toBe(true);
        expect(toT2(out)).toEqual({ victoria: false, fin: false, bossDerrotado: true });
    });

    it('boss admin en ronda 4 a 0: tampoco hay victoria ni fin', () => {
        const out = resolveBossEnd(encounterAt(4), { health: 12 });
        expect(out.handled).toBe(true);
        expect(toT2(out)).toEqual({ victoria: false, fin: false, bossDerrotado: true });
        expect(out.events).toEqual([{ type: 'bossDefeated', codigo: 'rey_lich', achievement: 'boss_rey_lich' }]);
    });

    it.each([10, 20])('ronda %i: con Boss a 0 no hay contraataque aunque toque cadencia', (round) => {
        const { handled, events } = applyBossCounterattack(
            encounterAt(round),
            { baseDamage: 6, codigo: 'rey_lich' },
            { round, handsPlayed: 3 },
        );
        expect(handled).toBe(false);
        expect(events).toEqual([]);
    });

    it('ronda 10: con Boss a 0 cesa el efecto único (plaga del Lich)', () => {
        const down = applyLichPlague(
            { ...encounterAt(10), maxHealth: 20 },
            { codigo: 'rey_lich' },
            { handsPlayed: 5 },
        );
        expect(down.handled).toBe(false);
        expect(down.events).toEqual([]);
        // Control: con Boss vivo y la misma cadencia sí dispara.
        const alive = applyLichPlague(
            { ...encounterAt(10, { bossHp: 30 }), maxHealth: 20 },
            { codigo: 'rey_lich' },
            { handsPlayed: 5 },
        );
        expect(alive.handled).toBe(true);
        expect(alive.events[0]?.type).toBe('bossLichPlague');
    });
});
