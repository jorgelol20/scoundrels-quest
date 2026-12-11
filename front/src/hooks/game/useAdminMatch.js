import { useCallback, useRef, useState } from "react";
import {
    setAdminRound,
    spawnAdminCard,
    applyAdminModifier,
    setAdminCharacter,
    startAdminBoss,
    setAdminNoDamage,
    resolveAdminDamage,
    openAdminShop,
    setAdminGold,
} from "../../game/adminMatch.js";

/**
 * Adaptador fino del modo admin de partida (spec 003, T5: RF-1–RF-7).
 *
 * Cablea la capa 1 (`game/adminMatch.js`, T1–T4) sin reescribir: cada
 * acción construye el snapshot con `getSnapshot()`, aplica la función
 * pura y ejecuta los `events` con las funciones existentes (setters,
 * `shuffle`, `uid`, refs). Sin azar propio (la baraja previa la aporta
 * `helpers.shuffleCatalog`), sin DOM y sin texto visible.
 *
 * Timers: el adaptador no crea ninguno; el único diferido (volcado de
 * `logs` de los eventos) usa `helpers.scheduleTimeout` (el mecanismo
 * vigente de `useScheduledTimeouts`). Acciones a mitad de Boss o de
 * mano con timers no tocan `room`/`dungeon` salvo que la pura lo pida
 * (CL-3, la partida sigue jugable).
 *
 * La primera acción aceptada (`handled: true`) marca
 * `adminManipulated` (badge de T6/RF-9); las rechazadas (CL-1/CL-2)
 * no mutan nada ni marcan.
 *
 * @param {object} [deps]
 * @param {() => object} [deps.getSnapshot] snapshot vivo de la partida
 * @param {object} [deps.setters] setters existentes (`setRounds`, ...)
 * @param {object} [deps.catalogs] catálogos vigentes (`enemyCatalog`,
 *   `cardCatalog`, `modifierCatalog`, `characterCatalog`, `bossCatalog`)
 * @param {object} [deps.helpers] funciones existentes (`shuffleCatalog`,
 *   `uidFn`, `scheduleTimeout`, `pushLog`, `resetBossHandsPlayed`,
 *   `onRoundSet`, `onSpawned`, `onPatch`, `onDisguise`,
 *   `onModifierEvent`, `onBossStarted`, `onManipulated`, `spawnExtra`,
 *   `resolveEnemyEffect`)
 * @param {boolean} [deps.enabled] gating solo-dev (CL-6): con `false`
 *   todas las acciones devuelven `handled: false` sin mutar ni marcar;
 *   `resolveDamage` no se guarda (el flag sin-daño nunca se activa).
 * @returns {{adminManipulated: boolean, adminNoDamage: boolean, setRound: Function, spawnCard: Function, applyModifier: Function, changeCharacter: Function, startBoss: Function, setNoDamage: Function, resolveDamage: Function, openShop: Function, setGoldAmount: Function}}
 */
export const useAdminMatch = (deps = {}) => {
    const { getSnapshot, setters = {}, catalogs = {}, helpers = {}, enabled = true } = deps;
    const [adminManipulated, setAdminManipulated] = useState(false);
    const [adminNoDamage, setAdminNoDamageState] = useState(false);
    const noDamageRef = useRef(false);
    const adminDisabled = enabled === false;

    const markManipulated = useCallback(() => {
        setAdminManipulated(true);
        helpers.onManipulated?.();
    }, [helpers]);

    const flushLogs = useCallback((events) => {
        const logs = events.flatMap((event) => event?.logs ?? []);
        if (logs.length === 0 || typeof helpers.pushLog !== "function") {
            return;
        }
        const schedule = typeof helpers.scheduleTimeout === "function"
            ? helpers.scheduleTimeout
            : (fn) => fn();
        schedule(() => {
            logs.forEach((entry) => helpers.pushLog(entry));
        });
    }, [helpers]);

    /**
     * Aplica solo los deltas del estado puro con los setters existentes
     * (comparados por referencia/valor contra el snapshot previo; los
     * intactos no se tocan, CL-3). Setters ausentes se ignoran sin romper.
     * @param {object} nextState estado devuelto por la capa 1
     * @param {object} prevState snapshot previo a la acción
     */
    const applyState = useCallback((nextState, prevState) => {
        if (!nextState || typeof nextState !== "object") {
            return;
        }
        const apply = (key, setterName) => {
            const value = nextState[key];
            if (
                value !== undefined
                && value !== prevState?.[key]
                && typeof setters[setterName] === "function"
            ) {
                setters[setterName](value);
            }
        };
        apply("rounds", "setRounds");
        apply("room", "setRoom");
        apply("dungeon", "setDungeon");
        apply("health", "setHealth");
        apply("character", "setCharacter");
        apply("activeModifiers", "setActiveModifiers");
        apply("availableAbility", "setAvailableAbility");
        apply("abilityUsesLeft", "setAbilityUsesLeft");
        apply("bossCodigo", "setBossCodigo");
        apply("bossHp", "setBossHp");
        apply("bossMaxHp", "setBossMaxHp");
        apply("bossActive", "setBossActive");
        apply("bossPoisonStacks", "setBossPoisonStacks");
        apply("shopAvailable", "setShopAvailable");
        apply("gold", "setGold");
        apply("maxHealth", "setMaxHealth");
        apply("maxScapes", "setMaxScapes");
        apply("isWarrior", "setIsWarrior");
        apply("isWizard", "setIsWizard");
        apply("isGambler", "setIsGambler");
        apply("isVampire", "setIsVampire");
        apply("isSpectre", "setIsSpectre");
        apply("isAlchemist", "setIsAlchemist");
        apply("isGuardian", "setIsGuardian");
        apply("blacksmithDmg", "setBlacksmithDmg");
        apply("maxHealthSteal", "setMaxHealthSteal");
        apply("tameDamage", "setTameDamage");
    }, [setters]);

    /**
     * Deriva las claves del `patch` de miniboss a la función existente
     * `onPatch` (el adaptador no conoce los refs de la partida).
     * @param {object} patch `event.patch` de `adminCardSpawned`
     */
    const forwardPatch = useCallback((patch) => {
        if (!patch || typeof patch !== "object" || typeof helpers.onPatch !== "function") {
            return;
        }
        Object.entries(patch).forEach(([key, value]) => {
            helpers.onPatch(key, value);
        });
    }, [helpers]);

    const snapshot = useCallback(() => (
        typeof getSnapshot === "function" ? getSnapshot() : {}
    ), [getSnapshot]);

    const uidNext = useCallback(() => (
        typeof helpers.uidFn === "function" ? helpers.uidFn() : `admin-${Date.now()}`
    ), [helpers]);

    /**
     * Rechazo por gating: fuera de dev (`enabled: false`, CL-6) ninguna
     * acción muta nada ni marca manipulada; el panel ni se monta.
     */
    const disabledResult = useCallback(() => ({
        state: snapshot(),
        handled: false,
        events: [],
    }), [snapshot]);

    /** RF-1: fijar ronda con recálculo (azar: catálogo pre-barajado). */
    const setRound = useCallback((round, extra = {}) => {
        if (adminDisabled) {
            return disabledResult();
        }
        const shuffled = typeof helpers.shuffleCatalog === "function"
            ? helpers.shuffleCatalog(catalogs.enemyCatalog)
            : catalogs.enemyCatalog;
        const prev = snapshot();
        const resolveEnemyEffect = extra.resolveEnemyEffect
            ?? helpers.resolveEnemyEffect
            ?? null;
        const result = setAdminRound(
            prev,
            { round },
            {
                enemyCatalog: shuffled,
                uidFn: () => uidNext(),
                ...(typeof resolveEnemyEffect === "function" ? { resolveEnemyEffect } : {}),
                ...extra,
            },
        );
        if (!result.handled) {
            return result;
        }
        applyState(result.state, prev);
        helpers.onRoundSet?.(result.events[0]);
        flushLogs(result.events);
        markManipulated();
        return result;
    }, [adminDisabled, applyState, catalogs, disabledResult, flushLogs, helpers, markManipulated, snapshot, uidNext]);

    /** RF-2 + RF-6: aparecer carta o miniboss en mano o mazo. */
    const spawnCard = useCallback((effect, extra = {}) => {
        if (adminDisabled) {
            return disabledResult();
        }
        const injected = typeof helpers.spawnExtra === "function"
            ? helpers.spawnExtra() ?? {}
            : {};
        const prev = snapshot();
        const result = spawnAdminCard(
            prev,
            effect,
            { cardCatalog: catalogs.cardCatalog, uidFn: () => uidNext(), ...injected, ...extra },
        );
        if (!result.handled) {
            return result;
        }
        applyState(result.state, prev);
        const event = result.events[0];
        forwardPatch(event?.patch);
        if (event?.newDisguise !== undefined) {
            helpers.onDisguise?.(event.newDisguise);
        }
        helpers.onSpawned?.(event);
        flushLogs(result.events);
        markManipulated();
        return result;
    }, [adminDisabled, applyState, catalogs, disabledResult, flushLogs, forwardPatch, helpers, markManipulated, snapshot, uidNext]);

    /** RF-3: aplicar modificador concreto sin azar. */
    const applyModifier = useCallback((effect, extra = {}) => {
        if (adminDisabled) {
            return disabledResult();
        }
        const prev = snapshot();
        const result = applyAdminModifier(
            prev,
            effect,
            { modifierCatalog: catalogs.modifierCatalog, ...extra },
        );
        if (!result.handled) {
            return result;
        }
        applyState(result.state, prev);
        helpers.onModifierEvent?.(result.events[0]);
        flushLogs(result.events);
        markManipulated();
        return result;
    }, [adminDisabled, applyState, catalogs, disabledResult, flushLogs, helpers, markManipulated, snapshot]);

    /** RF-7: cambiar de personaje sin reiniciar. */
    const changeCharacter = useCallback((effect, extra = {}) => {
        if (adminDisabled) {
            return disabledResult();
        }
        const prev = snapshot();
        const result = setAdminCharacter(
            prev,
            effect,
            { characterCatalog: catalogs.characterCatalog, ...extra },
        );
        if (!result.handled) {
            return result;
        }
        applyState(result.state, prev);
        // `actualScapes` vive en un ref de la partida: sale por `onPatch`.
        if (result.state.actualScapes !== prev.actualScapes) {
            helpers.onPatch?.('actualScapes', result.state.actualScapes);
        }
        flushLogs(result.events);
        markManipulated();
        return result;
    }, [adminDisabled, applyState, catalogs, disabledResult, flushLogs, helpers, markManipulated, snapshot]);

    /** RF-4: arrancar encuentro del Boss elegido (sustituye el previo). */
    const startBoss = useCallback((effect, extra = {}) => {
        if (adminDisabled) {
            return disabledResult();
        }
        const prev = snapshot();
        const result = startAdminBoss(
            prev,
            effect,
            { bossCatalog: catalogs.bossCatalog, ...extra },
        );
        if (!result.handled) {
            return result;
        }
        applyState(result.state, prev);
        if (result.events[0]?.resetHandsPlayed) {
            helpers.resetBossHandsPlayed?.();
        }
        helpers.onBossStarted?.(result.events[0]);
        flushLogs(result.events);
        markManipulated();
        return result;
    }, [adminDisabled, applyState, catalogs, disabledResult, flushLogs, helpers, markManipulated, snapshot]);

    /** RF-5: activar/desactivar la supresión de daño (solo sesión). */
    const setNoDamage = useCallback((disabled) => {
        if (adminDisabled) {
            return disabledResult();
        }
        const result = setAdminNoDamage(
            { adminNoDamage: noDamageRef.current },
            { disabled },
        );
        if (!result.handled) {
            return result;
        }
        noDamageRef.current = result.state.adminNoDamage;
        setAdminNoDamageState(result.state.adminNoDamage);
        markManipulated();
        return result;
    }, [adminDisabled, disabledResult, markManipulated]);

    /**
     * RF-5: resuelve un golpe ya calculado respetando el flag sin-daño
     * (el robo de vida sigue curando). Para los puntos de daño de la
     * partida; la vista usa `adminNoDamage` como guarda directa.
     * @param {{damage?: number, heal?: number}} [effect]
     */
    const resolveDamage = useCallback((effect = {}) => {
        const live = snapshot();
        const result = resolveAdminDamage(
            {
                health: live.health,
                maxHealth: live.maxHealth,
                adminNoDamage: noDamageRef.current,
            },
            effect,
        );
        if (!result.handled) {
            return result;
        }
        if (typeof setters.setHealth === "function") {
            setters.setHealth(result.state.health);
        }
        return result;
    }, [setters, snapshot]);

    /**
     * RF-10: abre la tienda vigente a petición en dev (T9). La pura
     * solo marca `shopAvailable`; el setter existente muestra el
     * flujo/render vigente sin tocar precios ni efectos (RNF-2).
     */
    const openShop = useCallback(() => {
        if (adminDisabled) {
            return disabledResult();
        }
        const prev = snapshot();
        const result = openAdminShop(prev);
        if (!result.handled) {
            return result;
        }
        applyState(result.state, prev);
        helpers.onShopOpened?.(result.events[0]);
        flushLogs(result.events);
        markManipulated();
        return result;
    }, [adminDisabled, applyState, disabledResult, flushLogs, helpers, markManipulated, snapshot]);

    /**
     * Fija el oro visible exacto con suelo 0 (solo-dev, §07-tienda). La
     * pura solo toca `gold` (vía `setGold` existente); no toca
     * `totalEarnedGold` ni precios. El log sale por `scheduleTimeout`.
     * @param {number} amount cantidad exacta a fijar
     */
    const setGoldAmount = useCallback((amount) => {
        if (adminDisabled) {
            return disabledResult();
        }
        const prev = snapshot();
        const result = setAdminGold(prev, { gold: amount });
        if (!result.handled) {
            return result;
        }
        applyState(result.state, prev);
        flushLogs(result.events);
        markManipulated();
        return result;
    }, [adminDisabled, applyState, disabledResult, flushLogs, markManipulated, snapshot]);

    /**
     * RF-9: reiniciar limpia el badge y el flag sin-daño (T6: la marca
     * de manipulada dura hasta reiniciar; el adaptador la llama al
     * reiniciar la partida).
     */    const resetAdmin = useCallback(() => {
        noDamageRef.current = false;
        setAdminNoDamageState(false);
        setAdminManipulated(false);
    }, []);

    return {
        adminManipulated,
        adminNoDamage,
        setRound,
        spawnCard,
        applyModifier,
        changeCharacter,
        startBoss,
        setNoDamage,
        resolveDamage,
        openShop,
        setGoldAmount,
        resetAdmin,
    };
};
