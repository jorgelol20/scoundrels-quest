import { describe, it, expect } from 'vitest';
import { selectBossForRound, BOSS_DRAW_POOL } from '../bosses.js';

/**
 * Tests T1 (spec 005, RF02 §09-bosses/Selección de Boss): en rondas
 * múltiplo de 10 el Boss se sortea de forma aleatoria y uniforme entre los
 * 4 (Rey Lich, Drácula, Zombie putrefacto, Rey conejo asesino) SIEMPRE vía
 * `events`/extras (sin azar propio: el módulo nunca tira dados). Sin DOM,
 * sin t() y sin balance.
 */
describe('T1 spec 005: sorteo de Boss en ronda múltiplo de 10 (RF02)', () => {
    it('BOSS_DRAW_POOL es la lista cerrada de los 4 bosses en orden de spec', () => {
        expect(BOSS_DRAW_POOL).toEqual([
            'rey_lich',
            'dracula',
            'zombie_putrefacto',
            'rey_conejo_asesino',
        ]);
    });

    it.each([10, 20, 30])(
        'ronda %i sin azar inyectado pide el sorteo vía evento drawBoss con los 4',
        (round) => {
            const out = selectBossForRound({}, null, { round });
            expect(out.handled).toBe(true);
            expect(out.state).toEqual({});
            expect(out.events).toEqual([{ type: 'drawBoss', round, pool: BOSS_DRAW_POOL }]);
        },
    );

    it.each([1, 5, 9, 11, 15, 25, 0, -10, 10.5])(
        'ronda %i NO es de Boss → no gestionado sin eventos',
        (round) => {
            const out = selectBossForRound({ bossCodigo: 'rey_lich' }, null, { round });
            expect(out.handled).toBe(false);
            expect(out.events).toEqual([]);
            expect(out.state.bossCodigo).toBe('rey_lich');
        },
    );

    it('sin ronda no hay sorteo', () => {
        const out = selectBossForRound({}, null, {});
        expect(out.handled).toBe(false);
        expect(out.events).toEqual([]);
    });

    it.each([
        [0, 'rey_lich'],
        [0.2499, 'rey_lich'],
        [0.25, 'dracula'],
        [0.4999, 'dracula'],
        [0.5, 'zombie_putrefacto'],
        [0.7499, 'zombie_putrefacto'],
        [0.75, 'rey_conejo_asesino'],
        [0.9999, 'rey_conejo_asesino'],
    ])('random01=%s (inyectado) sortea a %s por cuartos iguales', (random01, codigo) => {
        const out = selectBossForRound({ bossCodigo: null }, null, { round: 10, random01 });
        expect(out.handled).toBe(true);
        expect(out.state.bossCodigo).toBe(codigo);
        expect(out.events).toEqual([]);
    });

    it('cuartos equiespaciados [0,1) recorren los 4 bosses una vez cada uno (uniforme)', () => {
        const draws = [0, 0.25, 0.5, 0.75].map(
            (random01) => selectBossForRound({}, null, { round: 20, random01 }).state.bossCodigo,
        );
        expect(draws).toEqual(BOSS_DRAW_POOL);
    });

    it.each([
        [-0.2, 'rey_lich'],
        [1, 'rey_conejo_asesino'],
        [1.7, 'rey_conejo_asesino'],
    ])('random01=%s fuera de [0,1) se recorta al extremo (%s)', (random01, codigo) => {
        const out = selectBossForRound({}, null, { round: 30, random01 });
        expect(out.state.bossCodigo).toBe(codigo);
    });

    it.each([undefined, null, NaN, Infinity, '0.5'])(
        'random01=%s no numérico → pide el sorteo vía evento (nunca tira él)',
        (random01) => {
            const out = selectBossForRound({}, null, { round: 10, random01 });
            expect(out.handled).toBe(true);
            expect(out.events).toEqual([
                { type: 'drawBoss', round: 10, pool: BOSS_DRAW_POOL },
            ]);
        },
    );

    it('no muta el estado de entrada y conserva el resto del snapshot', () => {
        const state = { bossCodigo: null, bossHp: 42, bossActive: false };
        const out = selectBossForRound(state, null, { round: 10, random01: 0.3 });
        expect(state.bossCodigo).toBeNull();
        expect(out.state).toEqual({
            bossCodigo: 'dracula',
            bossHp: 42,
            bossActive: false,
        });
    });
});
