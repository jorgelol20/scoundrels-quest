import { describe, it, expect } from 'vitest';
import {
    BOSS_BASE_DAMAGE,
    resolveBossBaseDamage,
    applyBossCounterattack,
    BOSS_DEFAULTS,
} from '../bosses.js';

/**
 * Tests `dano_base` (spec 001, RF-6/RF-7): el contraataque resuelve su base
 * desde el catálogo `GET /bosses` por `codigo`, con repliegue documentado
 * 6/7/6 (los mismos del seeder `Bosses`) si el catálogo aún no está.
 */
describe('resolveBossBaseDamage (dano_base del GET /bosses por codigo)', () => {
    it('repliegue documentado 6/7/6', () => {
        expect(BOSS_BASE_DAMAGE).toMatchObject({
            rey_lich: 6,
            dracula: 7,
            zombie_putrefacto: 6,
            rey_conejo_asesino: 10,
        });
    });

    it('resuelve array plano con dano_base', () => {
        const catalog = [
            { codigo: 'rey_lich', dano_base: 6 },
            { codigo: 'dracula', dano_base: 7 },
            { codigo: 'zombie_putrefacto', dano_base: 6 },
        ];
        expect(resolveBossBaseDamage(catalog, 'dracula')).toBe(7);
        expect(resolveBossBaseDamage(catalog, 'rey_lich')).toBe(6);
        expect(resolveBossBaseDamage([], 'rey_conejo_asesino')).toBe(10);
    });

    it('tolera envoltura { data: [...] } (JsonResource)', () => {
        const catalog = { data: [{ codigo: 'dracula', dano_base: 9 }] };
        expect(resolveBossBaseDamage(catalog, 'dracula')).toBe(9);
    });

    it('sin entrada en el catálogo usa el repliegue', () => {
        expect(resolveBossBaseDamage([], 'dracula')).toBe(7);
        expect(resolveBossBaseDamage(null, 'rey_lich')).toBe(6);
    });

    it('null sin codigo o sin base conocida', () => {
        expect(resolveBossBaseDamage([], 'inexistente')).toBeNull();
        expect(resolveBossBaseDamage([], null)).toBeNull();
        expect(resolveBossBaseDamage([{ codigo: 'dracula', dano_base: 0 }], 'dracula')).toBe(7);
    });
});

describe('applyBossCounterattack con dano_base resuelto (Dracula pega)', () => {
    /** Encuentro activo de Drácula. */
    const activeDracula = () => ({
        ...BOSS_DEFAULTS,
        bossCodigo: 'dracula',
        bossHp: 60,
        bossMaxHp: 60,
        bossActive: true,
    });

    it('base 7 en mano 3 (cadencia) emite bossCounterattack', () => {
        const baseDamage = resolveBossBaseDamage(
            [{ codigo: 'dracula', dano_base: 7 }],
            'dracula',
        );
        const { handled, events } = applyBossCounterattack(
            activeDracula(),
            { baseDamage, codigo: 'dracula' },
            { round: 10, handsPlayed: 3 },
        );
        expect(handled).toBe(true);
        expect(events[0]).toMatchObject({
            type: 'bossCounterattack',
            codigo: 'dracula',
            damage: 7,
            appliedDamage: 7,
        });
    });

    it('fuera de cadencia (mano 4) no pega aunque haya base', () => {
        const { handled, events } = applyBossCounterattack(
            activeDracula(),
            { baseDamage: 7, codigo: 'dracula' },
            { round: 10, handsPlayed: 4 },
        );
        expect(handled).toBe(false);
        expect(events).toEqual([]);
    });

    it('Boss admin en ronda 4: pega la base y el adaptador muestra el mensaje', () => {
        const baseDamage = resolveBossBaseDamage(
            [{ codigo: 'dracula', dano_base: 7 }],
            'dracula',
        );
        const { handled, events } = applyBossCounterattack(
            activeDracula(),
            { baseDamage, codigo: 'dracula' },
            { round: 4, handsPlayed: 3 },
        );
        expect(handled).toBe(true);
        expect(events).toEqual([
            { type: 'bossCounterattack', codigo: 'dracula', damage: 7, appliedDamage: 7, round: 4 },
        ]);
    });

    it('sin base conocida no hay escalado silencioso', () => {
        const { handled, events } = applyBossCounterattack(
            activeDracula(),
            { baseDamage: resolveBossBaseDamage([], 'inexistente') ?? undefined, codigo: 'inexistente' },
            { round: 10, handsPlayed: 3 },
        );
        expect(handled).toBe(false);
        expect(events).toEqual([]);
    });
});
