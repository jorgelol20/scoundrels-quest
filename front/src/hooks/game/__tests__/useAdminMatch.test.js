// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useAdminMatch } from '../useAdminMatch.js';

const enemyCatalog = Array.from({ length: 6 }, (_, i) => ({
    id: 100 + i,
    palo: i % 2 === 0 ? 'Pica' : 'Trebol',
    valor: 9 + i,
}));

const cardCatalog = [
    { id: 1, palo: 'Pica', valor: 7 },
    { id: 2, palo: 'Diamante', valor: 5 },
    { id: 3, palo: 'Corazon', valor: 8 },
    {
        id: 12, palo: 'Miniboss', valor: 6, imagen: 'img/2Miniboss.webp',
        efectos: [{ name: 'spider_web', value: 6 }],
    },
];

const modifierCatalog = [{ id: 3, nombre: 'Mod', efectos: [{ name: 'oro_extra' }] }];

const characterCatalog = [
    { id: 7, habilidad_personaje: { codigo: 'cazador', coste_oro: 2, usos_por_ronda: 3 } },
];

const bossCatalog = [
    { codigo: 'rey_lich', vida_minima: 60, dano_base: 6, efectos: [{ name: 'plaga' }] },
];

const setup = (overrides = {}) => {
    let n = 0;
    const live = {
        rounds: 3,
        room: [{ key: 'r1', palo: 'Pica', valor: 4 }],
        dungeon: [{ key: 'd1', palo: 'Diamante', valor: 5 }],
        health: 18,
        maxHealth: 20,
        character: { id: 1 },
        activeModifiers: [],
        bossCodigo: null,
        bossHp: 0,
        bossMaxHp: 0,
        bossActive: false,
        availableAbility: false,
        ...(overrides.live ?? {}),
    };
    const setters = {
        setRounds: vi.fn(),
        setRoom: vi.fn(),
        setDungeon: vi.fn(),
        setHealth: vi.fn(),
        setCharacter: vi.fn(),
        setActiveModifiers: vi.fn(),
        setAvailableAbility: vi.fn(),
        setBossCodigo: vi.fn(),
        setBossHp: vi.fn(),
        setBossMaxHp: vi.fn(),
        setBossActive: vi.fn(),
        ...(overrides.setters ?? {}),
    };
    const helpers = {
        shuffleCatalog: vi.fn((list) => [...(list ?? [])].reverse()),
        uidFn: vi.fn(() => `t-${++n}`),
        scheduleTimeout: vi.fn((fn) => fn()),
        pushLog: vi.fn(),
        resetBossHandsPlayed: vi.fn(),
        onRoundSet: vi.fn(),
        onSpawned: vi.fn(),
        onPatch: vi.fn(),
        onDisguise: vi.fn(),
        onModifierEvent: vi.fn(),
        onBossStarted: vi.fn(),
        onManipulated: vi.fn(),
        ...(overrides.helpers ?? {}),
    };
    const catalogs = {
        enemyCatalog, cardCatalog, modifierCatalog, characterCatalog, bossCatalog,
        ...(overrides.catalogs ?? {}),
    };
    const utils = renderHook(() => useAdminMatch({
        enabled: overrides.enabled,
        getSnapshot: () => ({ ...live }),
        setters,
        catalogs,
        helpers,
    }));
    return { ...utils, live, setters, helpers };
};

describe('useAdminMatch', () => {
    it('setRound válido: snapshot, capa 1 y events con funciones existentes (RF-1)', () => {
        const { result, setters, helpers } = setup();
        let out;
        act(() => {
            out = result.current.setRound(9);
        });
        expect(out.handled).toBe(true);
        expect(helpers.shuffleCatalog).toHaveBeenCalledWith(enemyCatalog);
        expect(setters.setRounds).toHaveBeenCalledWith(9);
        expect(helpers.onRoundSet).toHaveBeenCalledTimes(1);
        expect(helpers.onRoundSet.mock.calls[0][0].type).toBe('adminRoundSet');
        expect(helpers.onRoundSet.mock.calls[0][0].pendingEnemies.length).toBeGreaterThan(0);
        // Simula cambio de ronda real: la mano se vacía (la pura devuelve
        // `room: []`); el dungeon lo rebaraja `onRoundSet` en GamePage,
        // no este adaptador.
        expect(setters.setRoom).toHaveBeenCalledWith([]);
        expect(setters.setDungeon).not.toHaveBeenCalled();
        expect(result.current.adminManipulated).toBe(true);
        expect(helpers.onManipulated).toHaveBeenCalledTimes(1);
    });

    it('setRound inválida: se rechaza sin mutar ni marcar (CL-1)', () => {        const { result, setters, helpers } = setup();
        let out;
        act(() => {
            out = result.current.setRound(0);
        });
        expect(out.handled).toBe(false);
        expect(setters.setRounds).not.toHaveBeenCalled();
        expect(helpers.onRoundSet).not.toHaveBeenCalled();
        expect(result.current.adminManipulated).toBe(false);
        expect(helpers.onManipulated).not.toHaveBeenCalled();
    });

    it('con enabled: false ninguna acción muta ni marca (CL-6, build)', () => {
        const { result, setters, helpers } = setup({ enabled: false });
        act(() => {
            expect(result.current.setRound(9).handled).toBe(false);
            expect(result.current.spawnCard({ cardId: 1, destination: 'deck' }).handled).toBe(false);
            expect(result.current.applyModifier(3).handled).toBe(false);
            expect(result.current.changeCharacter(7).handled).toBe(false);
            expect(result.current.startBoss('rey_lich').handled).toBe(false);
            expect(result.current.setNoDamage(true).handled).toBe(false);
            expect(result.current.openShop().handled).toBe(false);
        });
        for (const setter of Object.values(setters)) {
            expect(setter).not.toHaveBeenCalled();
        }
        for (const helper of Object.values(helpers)) {
            expect(helper).not.toHaveBeenCalled();
        }
        expect(result.current.adminManipulated).toBe(false);
    });

    it('spawnCard al mazo: aplica dungeon y ejecuta el evento (RF-2)', () => {
        const { result, setters, helpers, live } = setup();
        let out;
        act(() => {
            out = result.current.spawnCard({ cardId: 1, destination: 'deck' });
        });
        expect(out.handled).toBe(true);
        expect(setters.setDungeon).toHaveBeenCalledTimes(1);
        const nextDungeon = setters.setDungeon.mock.calls[0][0];
        expect(nextDungeon).toHaveLength(2);
        expect(nextDungeon[1]).toMatchObject({ palo: 'Pica', valor: 7 });
        // La mano queda intacta al ir al mazo (mismo contenido).
        setters.setRoom.mock.calls.forEach(([arg]) => {
            expect(arg).toEqual(live.room);
        });
        expect(helpers.onSpawned).toHaveBeenCalledTimes(1);
        expect(result.current.adminManipulated).toBe(true);
    });

    it('spawnCard con id inexistente: se rechaza sin romper (CL-2)', () => {
        const { result, setters, helpers } = setup();
        let out;
        act(() => {
            out = result.current.spawnCard({ cardId: 9999, destination: 'deck' });
        });
        expect(out.handled).toBe(false);
        expect(setters.setDungeon).not.toHaveBeenCalled();
        expect(helpers.onSpawned).not.toHaveBeenCalled();
        expect(result.current.adminManipulated).toBe(false);
    });

    it('spawnCard miniboss: deriva patch y vuelca logs por el mecanismo vigente (RF-6)', () => {
        const { result, setters, helpers } = setup();
        let out;
        act(() => {
            out = result.current.spawnCard({ cardId: 12, destination: 'deck' });
        });
        expect(out.handled).toBe(true);
        expect(setters.setDungeon).toHaveBeenCalledTimes(1);
        // El patch de la araña llega a la función existente.
        expect(helpers.onPatch).toHaveBeenCalledWith('spiderPartsLeft', 9);
        // Los logs salen por scheduleTimeout (mecanismo vigente), nunca crudos.
        expect(helpers.scheduleTimeout).toHaveBeenCalledTimes(1);
        expect(helpers.pushLog).toHaveBeenCalledWith(
            expect.objectContaining({ key: 'logs.spiderSpawn' }),
        );
    });

    it('applyModifier: queda activo con sus efectos (RF-3)', () => {
        const { result, setters, helpers } = setup();
        let out;
        act(() => {
            out = result.current.applyModifier(3);
        });
        expect(out.handled).toBe(true);
        expect(setters.setActiveModifiers).toHaveBeenCalledTimes(1);
        const next = setters.setActiveModifiers.mock.calls[0][0];
        expect(next).toHaveLength(1);
        expect(next[0]).toMatchObject({ id: 3, efectos: [{ name: 'oro_extra' }] });
        expect(result.current.adminManipulated).toBe(true);
    });

    it('applyModifier inexistente: se rechaza (CL-2)', () => {
        const { result, setters } = setup();
        let out;
        act(() => {
            out = result.current.applyModifier(9999);
        });
        expect(out.handled).toBe(false);
        expect(setters.setActiveModifiers).not.toHaveBeenCalled();
    });

    it('changeCharacter: cambia personaje y deja habilidad disponible (RF-7)', () => {
        const { result, setters } = setup();
        let out;
        act(() => {
            out = result.current.changeCharacter(7);
        });
        expect(out.handled).toBe(true);
        expect(setters.setCharacter).toHaveBeenCalledTimes(1);
        expect(setters.setCharacter.mock.calls[0][0]).toMatchObject({
            id: 7,
            habilidad_personaje: expect.objectContaining({ codigo: 'cazador' }),
        });
        expect(setters.setAvailableAbility).toHaveBeenCalledWith(true);
        // Sin reinicio: la vida no se toca.
        expect(setters.setHealth).not.toHaveBeenCalled();
    });

    it('changeCharacter: aplica la pasiva por los setters y huidas por onPatch (RF-7)', () => {
        const peerCatalog = [
            { id: 1, habilidad_personaje: { codigo: 'guerrero', coste_oro: null, usos_por_ronda: 1 } },
            { id: 3, habilidad_personaje: { codigo: 'elfo', coste_oro: null, usos_por_ronda: 1 } },
        ];
        const { result, setters, helpers } = setup({
            live: {
                character: peerCatalog[0],
                isWarrior: true,
                maxScapes: 1,
                actualScapes: 1,
            },
            setters: {
                setIsWarrior: vi.fn(),
                setIsVampire: vi.fn(),
                setMaxScapes: vi.fn(),
            },
            catalogs: { characterCatalog: peerCatalog },
        });
        let out;
        act(() => {
            out = result.current.changeCharacter(3);
        });
        expect(out.handled).toBe(true);
        expect(out.events[0].passive).toMatchObject({ maxScapes: 2, actualScapes: 2 });
        expect(setters.setIsWarrior).toHaveBeenCalledWith(false);
        expect(setters.setMaxScapes).toHaveBeenCalledWith(2);
        expect(helpers.onPatch).toHaveBeenCalledWith('actualScapes', 2);
        // Sin reinicio: vida, oro y mazo intactos.
        expect(setters.setHealth).not.toHaveBeenCalled();
        expect(setters.setRoom).not.toHaveBeenCalled();
        expect(setters.setDungeon).not.toHaveBeenCalled();
    });

    it('startBoss: sustituye el encuentro y reinicia manos sin tocar la mano (RF-4, CL-3)', () => {
        const { result, setters, helpers } = setup({
            live: { bossCodigo: 'dracula', bossHp: 10, bossMaxHp: 50, bossActive: false },
        });
        let out;
        act(() => {
            out = result.current.startBoss('rey_lich');
        });
        expect(out.handled).toBe(true);
        expect(out.events[0].previousCodigo).toBe('dracula');
        expect(setters.setBossCodigo).toHaveBeenCalledWith('rey_lich');
        expect(setters.setBossHp).toHaveBeenCalledWith(60);
        expect(setters.setBossMaxHp).toHaveBeenCalledWith(60);
        expect(setters.setBossActive).toHaveBeenCalledWith(true);
        expect(helpers.resetBossHandsPlayed).toHaveBeenCalledTimes(1);
        expect(helpers.onBossStarted).toHaveBeenCalledTimes(1);
        // CL-3: la mano y el mazo en curso siguen intactos.
        expect(setters.setRoom).not.toHaveBeenCalled();
        expect(setters.setDungeon).not.toHaveBeenCalled();
    });

    it('startBoss inexistente: se rechaza sin sustituir (CL-2)', () => {
        const { result, setters, helpers } = setup();
        let out;
        act(() => {
            out = result.current.startBoss('no_existe');
        });
        expect(out.handled).toBe(false);
        expect(setters.setBossActive).not.toHaveBeenCalled();
        expect(helpers.resetBossHandsPlayed).not.toHaveBeenCalled();
        expect(result.current.adminManipulated).toBe(false);
    });

    it('setNoDamage + resolveDamage: sin-daño no baja pero cura; al reactivar baja (RF-5)', () => {
        const { result, setters } = setup();
        act(() => {
            result.current.setNoDamage(true);
        });
        expect(result.current.adminNoDamage).toBe(true);
        let out;
        act(() => {
            out = result.current.resolveDamage({ damage: 5, heal: 0 });
        });
        expect(out.handled).toBe(true);
        expect(setters.setHealth).toHaveBeenLastCalledWith(18);
        act(() => {
            out = result.current.resolveDamage({ damage: 5, heal: 4 });
        });
        // El robo de vida sigue curando con tope en la máxima.
        expect(setters.setHealth).toHaveBeenLastCalledWith(20);
        act(() => {
            result.current.setNoDamage(false);
        });
        expect(result.current.adminNoDamage).toBe(false);
        act(() => {
            out = result.current.resolveDamage({ damage: 5, heal: 0 });
        });
        expect(setters.setHealth).toHaveBeenLastCalledWith(13);
    });

    it('openShop: muestra la tienda vigente sin tocar precios (RF-10, T9)', () => {
        const { result, setters, helpers } = setup({
            live: { shopAvailable: false },
            setters: { setShopAvailable: vi.fn() },
        });
        let out;
        act(() => {
            out = result.current.openShop();
        });
        expect(out.handled).toBe(true);
        expect(out.events).toEqual([{ type: 'adminShopOpened' }]);
        expect(setters.setShopAvailable).toHaveBeenCalledWith(true);
        expect(result.current.adminManipulated).toBe(true);
        expect(helpers.onManipulated).toHaveBeenCalledTimes(1);
    });

    it('resetAdmin: reiniciar limpia badge y flag sin-daño (RF-9, T6)', () => {
        const { result } = setup();
        act(() => {
            result.current.setRound(9);
            result.current.setNoDamage(true);
        });
        expect(result.current.adminManipulated).toBe(true);
        expect(result.current.adminNoDamage).toBe(true);
        act(() => {
            result.current.resetAdmin();
        });
        expect(result.current.adminManipulated).toBe(false);
        expect(result.current.adminNoDamage).toBe(false);
    });

    it('startBoss con catálogo de 3 bosses: arranca el elegido (RF-4, cableado catálogo)', () => {
        const threeBosses = [
            { codigo: 'rey_lich', vida_minima: 60, dano_base: 6, efectos: [{ name: 'plaga' }] },
            { codigo: 'dracula', vida_minima: 60, dano_base: 7, efectos: [{ name: 'vampirismo' }] },
            { codigo: 'zombie_putrefacto', vida_minima: 65, dano_base: 6, efectos: [{ name: 'corrosion' }] },
        ];
        const { result, setters, helpers } = setup({ catalogs: { bossCatalog: threeBosses } });
        let out;
        act(() => {
            out = result.current.startBoss('zombie_putrefacto');
        });
        expect(out.handled).toBe(true);
        expect(setters.setBossCodigo).toHaveBeenCalledWith('zombie_putrefacto');
        expect(setters.setBossHp).toHaveBeenCalledWith(65);
        expect(setters.setBossMaxHp).toHaveBeenCalledWith(65);
        expect(setters.setBossActive).toHaveBeenCalledWith(true);
        expect(helpers.onBossStarted).toHaveBeenCalledTimes(1);
        expect(result.current.adminManipulated).toBe(true);
    });
});
