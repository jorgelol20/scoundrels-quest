import { describe, it, expect } from 'vitest';
import {
    ADMIN_SPAWN_DESTINATIONS,
    isSpawnableCard,
    spawnAdminCard,
} from '../adminMatch.js';

const catalog = [
    { id: 1, palo: 'Pica', valor: 7 },
    { id: 2, palo: 'Diamante', valor: 5 },
    { id: 3, palo: 'Corazon', valor: 8 },
    {
        id: 11, palo: 'Miniboss', valor: 16, imagen: 'img/1Miniboss.webp',
        efectos: [{ name: 'sticky', value: 16 }],
    },
    {
        id: 12, palo: 'Miniboss', valor: 6, imagen: 'img/2Miniboss.webp',
        efectos: [{ name: 'spider_web', value: 6 }],
    },
    {
        id: 13, palo: 'Miniboss', valor: 9, imagen: 'img/5Miniboss.webp',
        efectos: [{ name: 'last_pillage', value: 9 }],
    },
];

let n = 0;
const uidMock = () => `k-${++n}`;

const card = (key, palo = 'Pica', valor = 4) => ({ key, palo, valor });

describe('isSpawnableCard', () => {
    it('acepta enemigo, arma, curación y miniboss con efecto (RF-2/RF-6)', () => {
        expect(isSpawnableCard(catalog[0])).toBe(true);
        expect(isSpawnableCard(catalog[1])).toBe(true);
        expect(isSpawnableCard(catalog[2])).toBe(true);
        expect(isSpawnableCard(catalog[3])).toBe(true);
    });

    it('rechaza palo desconocido, sin valor o miniboss sin mecánica (CL-2)', () => {
        expect(isSpawnableCard({ id: 99, palo: 'Joker', valor: 5 })).toBe(false);
        expect(isSpawnableCard({ id: 98, palo: 'Pica' })).toBe(false);
        expect(isSpawnableCard({ id: 97, palo: 'Miniboss', valor: 6 })).toBe(false);
        expect(isSpawnableCard(null)).toBe(false);
    });
});

describe('spawnAdminCard', () => {
    it('enemigo al mazo: queda el siguiente con valores vigentes (RF-2)', () => {
        n = 0;
        const state = { room: [card('r1')], dungeon: [card('d1')], gold: 10 };
        const { state: next, handled, events } = spawnAdminCard(
            state,
            { cardId: 1, destination: 'deck' },
            { cardCatalog: catalog, uidFn: uidMock },
        );
        expect(handled).toBe(true);
        expect(next.room).toEqual(state.room);
        expect(next.dungeon).toHaveLength(2);
        const [spawned] = next.dungeon.slice(-1);
        expect(spawned.palo).toBe('Pica');
        expect(spawned.valor).toBe(7);
        expect(spawned.key).toBe('k-1');
        expect(next.gold).toBe(10);
        expect(events).toHaveLength(1);
        expect(events[0].type).toBe('adminCardSpawned');
        expect(events[0].destination).toBe('deck');
        expect(events[0].cards).toEqual([spawned]);
        expect(events[0].displaced).toEqual([]);
    });

    it('arma a mano con hueco: se suma sin desplazar (RF-2)', () => {
        n = 0;
        const state = { room: [card('r1'), card('r2')], dungeon: [card('d1')] };
        const { state: next, handled, events } = spawnAdminCard(
            state,
            { card: { id: 2 }, destination: 'hand' },
            { cardCatalog: catalog, uidFn: uidMock },
        );
        expect(handled).toBe(true);
        expect(next.room).toHaveLength(3);
        expect(next.room[2]).toMatchObject({ palo: 'Diamante', valor: 5 });
        expect(next.dungeon).toEqual(state.dungeon);
        expect(events[0].displaced).toEqual([]);
    });

    it('mano llena: desplazadas arriba del mazo en LIFO, la última es la siguiente (RF-2)', () => {
        n = 0;
        const state = {
            room: [card('r1'), card('r2'), card('r3'), card('r4')],
            dungeon: [card('d1')],
        };
        const { state: next, handled, events } = spawnAdminCard(
            state,
            { cardId: 3, destination: 'hand' },
            { cardCatalog: catalog, uidFn: uidMock },
        );
        expect(handled).toBe(true);
        expect(next.room).toHaveLength(4);
        expect(next.room.map((c) => c.key)).toEqual(['r2', 'r3', 'r4', 'k-1']);
        expect(next.room[3]).toMatchObject({ palo: 'Corazon', valor: 8 });
        expect(next.dungeon.map((c) => c.key)).toEqual(['d1', 'r1']);
        expect(next.dungeon.slice(-1)[0].key).toBe('r1');
        expect(events[0].displaced.map((c) => c.key)).toEqual(['r1']);
    });

    it('varias desplazadas: LIFO simple, la última desplazada sale primera (RF-2/RF-6)', () => {
        n = 0;
        const state = {
            room: [card('r1'), card('r2'), card('r3'), card('r4')],
            dungeon: [card('d1')],
        };
        const { state: next, handled } = spawnAdminCard(
            state,
            { cardId: 12, destination: 'hand' },
            { cardCatalog: catalog, uidFn: uidMock },
        );
        expect(handled).toBe(true);
        expect(next.room).toHaveLength(4);
        // 9 partes de araña (k-1..k-9) desplazan r1..r4 y las 5 primeras
        // partes: LIFO simple, la última desplazada (k-5) queda arriba del
        // todo y es la siguiente en salir (el robo coge del final).
        expect(next.dungeon.map((c) => c.key)).toEqual(
            ['d1', 'r1', 'r2', 'r3', 'r4', 'k-1', 'k-2', 'k-3', 'k-4', 'k-5'],
        );
        expect(next.dungeon.slice(-1)[0].key).toBe('k-5');
    });

    it('miniboss a mano: conserva codigo y mecánica vigentes (RF-6)', () => {
        n = 0;
        const state = { room: [], dungeon: [] };
        const { state: next, handled } = spawnAdminCard(
            state,
            { cardId: 11, destination: 'hand' },
            { cardCatalog: catalog, uidFn: uidMock },
        );
        expect(handled).toBe(true);
        expect(next.room).toHaveLength(1);
        expect(next.room[0]).toMatchObject({
            palo: 'Miniboss',
            codigo: 'slime',
            valor: 16,
            efectos: [{ name: 'sticky', value: 16 }],
        });
    });

    it('araña al mazo: coloca sus 9 partes y el patch (RF-6)', () => {
        n = 0;
        const state = { room: [], dungeon: [] };
        const { state: next, handled, events } = spawnAdminCard(
            state,
            { cardId: 12, destination: 'deck' },
            { cardCatalog: catalog, uidFn: uidMock },
        );
        expect(handled).toBe(true);
        expect(next.dungeon).toHaveLength(9);
        expect(next.dungeon.every((c) => c.codigo === 'arana' && c.valor === 6)).toBe(true);
        expect(next.spiderPartsLeft).toBe(9);
        expect(events[0].patch).toEqual({ spiderPartsLeft: 9 });
    });

    it('ladrona a mano: carta + flag en estado y evento (RF-6)', () => {
        n = 0;
        const state = { room: [], dungeon: [] };
        const { state: next, handled, events } = spawnAdminCard(
            state,
            { cardId: 13, destination: 'hand' },
            { cardCatalog: catalog, uidFn: uidMock },
        );
        expect(handled).toBe(true);
        expect(next.room[0]).toMatchObject({ palo: 'Miniboss', codigo: 'ladrona' });
        expect(next.pillageQueenActive).toBe(true);
        expect(events[0].patch).toEqual({ pillageQueenActive: true });
    });

    it('los valores los manda el catálogo, no el efecto (RNF-2)', () => {
        n = 0;
        const state = { room: [], dungeon: [] };
        const { state: next, handled } = spawnAdminCard(
            state,
            { card: { id: 1, palo: 'Pica', valor: 99 }, destination: 'deck' },
            { cardCatalog: catalog, uidFn: uidMock },
        );
        expect(handled).toBe(true);
        expect(next.dungeon[0].valor).toBe(7);
    });

    it('id inexistente, destino inválido o fuera de spec: rechazo sin mutar (CL-2)', () => {
        const cases = [
            [{ cardId: 999, destination: 'deck' }, { cardCatalog: catalog }],
            [{ cardId: 1, destination: 'mesa' }, { cardCatalog: catalog }],
            [{ cardId: 1 }, { cardCatalog: catalog }],
            [{ cardId: 1, destination: 'hand' }, { cardCatalog: [] }],
            [{ cardId: 1, destination: 'hand' }, {}],
        ];
        for (const [effect, extra] of cases) {
            const state = { room: [card('r1')], dungeon: [card('d1')] };
            const before = structuredClone(state);
            const result = spawnAdminCard(state, effect, extra);
            expect(result.handled).toBe(false);
            expect(result.state).toBe(state);
            expect(result.state).toEqual(before);
            expect(result.events).toEqual([]);
        }
        const badCatalog = [
            { id: 90, palo: 'Joker', valor: 5 },
            { id: 91, palo: 'Miniboss', valor: 6 },
        ];
        for (const badId of [90, 91]) {
            const state = { room: [], dungeon: [] };
            const result = spawnAdminCard(
                state,
                { cardId: badId, destination: 'deck' },
                { cardCatalog: badCatalog },
            );
            expect(result.handled).toBe(false);
            expect(result.state).toBe(state);
        }
    });

    it('no muta la entrada y genera claves por defecto', () => {
        const state = { room: [card('r1')], dungeon: [] };
        const before = structuredClone(state);
        const { state: next, handled } = spawnAdminCard(
            state,
            { cardId: 1, destination: 'hand' },
            { cardCatalog: catalog },
        );
        expect(handled).toBe(true);
        expect(state).toEqual(before);
        expect(next.room[1].key).toMatch(/^admin-spawn-/);
    });

    it('expone los destinos válidos', () => {
        expect(ADMIN_SPAWN_DESTINATIONS).toEqual(['hand', 'deck']);
    });
});
