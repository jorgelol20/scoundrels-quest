import { describe, it, expect } from 'vitest';
import {
    isAdminBoss,
    resolveAdminDamage,
    setAdminNoDamage,
    startAdminBoss,
} from '../adminMatch.js';

const bossCatalog = [
    {
        id: 1,
        codigo: 'rey_lich',
        nombre: 'Rey Lich',
        dano_base: 6,
        vida_minima: 60,
        efectos: [{ name: 'plaga_muerte', value: 2 }],
    },
    {
        id: 2,
        codigo: 'dracula',
        nombre: 'Drácula',
        dano_base: 7,
        vida_minima: 60,
        efectos: [{ name: 'vampirismo', value: 3 }],
    },
    {
        id: 3,
        codigo: 'zombie_putrefacto',
        nombre: 'Zombie putrefacto',
        dano_base: 6,
        vida_minima: 65,
        efectos: [{ name: 'corrosion', value: 1 }],
    },
    { id: 99, codigo: '', vida_minima: 60 },
    { id: 100, codigo: 'fantasma', vida_minima: 0 },
];

describe('isAdminBoss', () => {
    it('acepta los 3 Bosses vigentes con codigo y vida mínima (RF-4)', () => {
        expect(isAdminBoss(bossCatalog[0])).toBe(true);
        expect(isAdminBoss(bossCatalog[1])).toBe(true);
        expect(isAdminBoss(bossCatalog[2])).toBe(true);
    });

    it('rechaza fuera de spec: sin codigo o sin vida mínima (CL-2)', () => {
        expect(isAdminBoss(bossCatalog[3])).toBe(false);
        expect(isAdminBoss(bossCatalog[4])).toBe(false);
        expect(isAdminBoss(null)).toBe(false);
        expect(isAdminBoss({ codigo: 'dracula' })).toBe(false);
    });
});

describe('startAdminBoss', () => {
    const baseState = () => ({
        bossCodigo: 'rey_lich',
        bossHp: 12,
        bossMaxHp: 60,
        bossActive: true,
        bossPoisonStacks: 2,
        health: 20,
        room: [{ key: 'a' }],
    });

    it('el Boss elegido arranca con sus valores vigentes (RF-4)', () => {
        const { state: next, handled, events } = startAdminBoss(
            { bossCodigo: null, bossHp: 0, bossMaxHp: 0, bossActive: false },
            { bossCodigo: 'dracula' },
            { bossCatalog },
        );
        expect(handled).toBe(true);
        expect(next).toMatchObject({
            bossCodigo: 'dracula',
            bossMaxHp: 60,
            bossHp: 60,
            bossActive: true,
        });
        expect(events).toEqual([
            {
                type: 'adminBossStarted',
                codigo: 'dracula',
                previousCodigo: null,
                bossMaxHp: 60,
                bossHp: 60,
                baseDamage: 7,
                efectos: [{ name: 'vampirismo', value: 3 }],
                resetHandsPlayed: true,
            },
        ]);
    });

    it('el encuentro previo queda sustituido e interrumpido (RF-4)', () => {
        const before = baseState();
        const { state: next, handled, events } = startAdminBoss(
            before,
            'zombie_putrefacto',
            { bossCatalog },
        );
        expect(handled).toBe(true);
        expect(next.bossCodigo).toBe('zombie_putrefacto');
        expect(next.bossHp).toBe(65);
        expect(next.bossMaxHp).toBe(65);
        expect(next.bossActive).toBe(true);
        expect(next.bossPoisonStacks).toBe(0);
        expect(events[0].previousCodigo).toBe('rey_lich');
        expect(events[0].resetHandsPlayed).toBe(true);
        expect(next.health).toBe(20);
        expect(next.room).toEqual([{ key: 'a' }]);
    });

    it('codigo inexistente o fuera de spec: rechazo sin mutar (CL-2)', () => {
        for (const effect of [{ bossCodigo: 'fantasma' }, { bossCodigo: 'sauron' }, {}, null, '']) {
            const state = baseState();
            const before = structuredClone(state);
            const result = startAdminBoss(state, effect, { bossCatalog });
            expect(result.handled).toBe(false);
            expect(result.state).toBe(state);
            expect(result.state).toEqual(before);
            expect(result.events).toEqual([]);
        }
        const state = baseState();
        const result = startAdminBoss(state, { bossCodigo: 'dracula' }, { bossCatalog: [] });
        expect(result.handled).toBe(false);
        expect(result.state).toBe(state);
    });

    it('no muta la entrada', () => {
        const state = baseState();
        const before = structuredClone(state);
        startAdminBoss(state, { bossCodigo: 'dracula' }, { bossCatalog });
        expect(state).toEqual(before);
    });
});

describe('setAdminNoDamage + resolveAdminDamage', () => {
    it('activa el flag sin-daño solo en sesión (RF-5)', () => {
        const { state: next, handled, events } = setAdminNoDamage({ health: 20 }, true);
        expect(handled).toBe(true);
        expect(next.adminNoDamage).toBe(true);
        expect(events).toEqual([{ type: 'adminNoDamageChanged', disabled: true }]);
    });

    it('con daño desactivado la vida no baja pero el robo de vida cura (RF-5/CL-4)', () => {
        const flagged = setAdminNoDamage({ health: 10, maxHealth: 20 }, true).state;
        const { state: next, handled, events } = resolveAdminDamage(
            flagged,
            { damage: 8, heal: 3 },
        );
        expect(handled).toBe(true);
        expect(next.health).toBe(13);
        expect(events[0].type).toBe('adminDamageSuppressed');
        expect(events[0].incomingDamage).toBe(8);
        expect(events[0].lifestealHeal).toBe(3);
    });

    it('la cura sin-daño respeta el tope de vida máxima', () => {
        const flagged = setAdminNoDamage({ health: 19, maxHealth: 20 }, true).state;
        const { state: next } = resolveAdminDamage(flagged, { damage: 99, heal: 5 });
        expect(next.health).toBe(20);
    });

    it('al reactivar el daño vuelve a bajar (RF-5)', () => {
        const on = setAdminNoDamage({ health: 13, maxHealth: 20 }, true).state;
        const off = setAdminNoDamage(on, { disabled: false }).state;
        expect(off.adminNoDamage).toBe(false);
        const { state: next, handled, events } = resolveAdminDamage(off, { damage: 8, heal: 3 });
        expect(handled).toBe(true);
        expect(next.health).toBe(8);
        expect(events[0].type).toBe('adminDamageApplied');
    });

    it('el daño sin cura no puede dejar vida negativa', () => {
        const { state: next } = resolveAdminDamage(
            { health: 5, maxHealth: 20, adminNoDamage: false },
            { damage: 99 },
        );
        expect(next.health).toBe(0);
    });

    it('flag inválido o vida ausente: rechazo sin mutar (CL-2)', () => {
        for (const effect of [{ disabled: 'si' }, {}, null]) {
            const state = { health: 10 };
            const result = setAdminNoDamage(state, effect);
            expect(result.handled).toBe(false);
            expect(result.state).toBe(state);
        }
        const state = { adminNoDamage: true };
        const result = resolveAdminDamage(state, { damage: 5, heal: 2 });
        expect(result.handled).toBe(false);
        expect(result.state).toBe(state);
    });

    it('no muta la entrada', () => {
        const state = { health: 10, maxHealth: 20, adminNoDamage: true };
        const before = structuredClone(state);
        resolveAdminDamage(state, { damage: 8, heal: 3 });
        expect(state).toEqual(before);
    });
});
