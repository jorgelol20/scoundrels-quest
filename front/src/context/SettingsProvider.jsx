import { createContext, useState, useEffect, useRef } from "react";
import MainMusic from '/sounds/main-music.wav';
import ButtonSound from '/sounds/button-sound.mp3';
import AchievementSound from '/sounds/achievement-sound.aac';
import PlayCardSound from '/sounds/play-card-sound.aac'
import PlaceCardSound from '/sounds/place-card-sound.aac'
import ShuffleDeckSound from '/sounds/shuffle-deck-sound.aac'
import { useUser } from "../hooks/useUser";
import DefaultBanner from '/images/banner.webp'
import { useLocation } from "react-router-dom";
import i18n from "../i18n/index.js";
import { normalizeLocale, persistLocale, resolveInitialLocale } from "../i18n/detector.js";
import { normalizeThemePreference, resolveSeasonalTheme, THEMES, THEME_PREFERENCES, THEME_STORAGE_KEY } from "../game/season.js";
import api from "../api/api.js";

export const settingsContext = createContext();

/** Claves de localStorage del tutorial en partida (spec 006/007). */
export const TIPS_ENABLED_STORAGE_KEY = 'sq_tips_enabled';
export const TIPS_SEEN_STORAGE_KEY = 'sq_tips_seen';
export const GUIDED_OPENING_DONE_KEY = 'sq_guided_opening_done';

const SettingsProvider = ({ children }) => {
    const location = useLocation();
    const { user } = useUser();

    // Estados audio
    const [effectsVolume, setEffectsVolume] = useState(50);
    const [effectsMuted, setEffectsMuted] = useState(false);
    const [musicVolume, setMusicVolume] = useState(50);
    const [musicMuted, setMusicMuted] = useState(false);

    // Estados ajustes avanzados
    const [showFPS, setShowFPS] = useState(false);
    const [showLogs, setShowLogs] = useState(false);

    // Tutorial en partida (spec 006): consejos activables y marcas vistas.
    const [tipsEnabled, setTipsEnabled] = useState(() => {
        if (typeof localStorage === 'undefined') return true;
        const saved = localStorage.getItem(TIPS_ENABLED_STORAGE_KEY);
        return saved === null ? true : saved === 'true';
    });
    const [seenTips, setSeenTips] = useState(() => {
        if (typeof localStorage === 'undefined') return [];
        try {
            const saved = JSON.parse(localStorage.getItem(TIPS_SEEN_STORAGE_KEY) ?? '[]');
            return Array.isArray(saved) ? saved : [];
        } catch {
            return [];
        }
    });

    // Apertura guiada (spec 007): pendiente hasta que el jugador la completa.
    // Compatibilidad: si ya había consejos vistos antes de esta feature, no se
    // fuerza la apertura; el jugador puede activarla con "Reiniciar tutorial".
    const [guidedOpeningPending, setGuidedOpeningPending] = useState(() => {
        if (typeof localStorage === 'undefined') return true;
        const done = localStorage.getItem(GUIDED_OPENING_DONE_KEY);
        if (done === 'true') return false;
        if (done === 'false') return true;
        try {
            const seen = JSON.parse(localStorage.getItem(TIPS_SEEN_STORAGE_KEY) ?? '[]');
            return !(Array.isArray(seen) && seen.length > 0);
        } catch {
            return true;
        }
    });

    // Estado del banner
    const [bannerImage, setBannerImage] = useState();

    // Estado del idioma (Fase 0 i18n: 'es' | 'en', extensible)
    const [locale, setLocale] = useState(() => resolveInitialLocale(user?.locale));

    // Tema estacional: 'auto' | 'halloween' | 'default' (persistido, por defecto auto)
    const [themePreference, setThemePreference] = useState(() => {
        if (typeof localStorage === 'undefined') return THEME_PREFERENCES.AUTO;
        return normalizeThemePreference(localStorage.getItem(THEME_STORAGE_KEY));
    });
    const theme = resolveSeasonalTheme(new Date(), themePreference);

    // Refs
    const musicRef = useRef(null);
    const effectRef = useRef(null);
    // La música (27MB en WAV) NO se precarga: el src solo se asigna tras el
    // primer clic (los navegadores bloquean el autoplay de todos modos).
    // Así el landing no descarga 27MB de golpe. Conviene convertir
    // main-music.wav a .mp3/.opus (~2-3MB) cuando sea posible.
    const [musicSrc, setMusicSrc] = useState(null);

    // Carga inicial de preferencias guardadas
    useEffect(() => {
        const savedEffect = localStorage["effect_sound"];
        const savedMusic = localStorage["music_sound"];
        const savedMutedEffect = localStorage["effect_muted"];
        const savedMutedMusic = localStorage["music_muted"];
        const savedShowFPS = (localStorage.getItem('show_fps'));
        const savedShowLogs = (localStorage.getItem('show_logs'));

        if (savedMutedMusic !== null && savedMutedMusic !== undefined) setMusicMuted(Number(savedMutedMusic));
        if (savedMutedEffect !== null && savedMutedEffect !== undefined) setEffectsMuted(Number(savedMutedEffect));
        if (savedEffect !== null && savedEffect !== undefined) setEffectsVolume(Number(savedEffect));
        if (savedMusic !== null && savedMusic !== undefined) setMusicVolume(Number(savedMusic));
        if (savedShowFPS !== null && savedShowFPS !== undefined) setShowFPS(savedShowFPS);
        if (savedShowLogs !== null && savedShowLogs !== undefined) setShowLogs(savedShowLogs);
    }, []);

    // Sincronización del volumen/mute de la música con el elemento <audio>
    useEffect(() => {
        if (musicMuted) {
            if (musicRef.current) musicRef.current.volume = 0;
        } else {
            if (musicRef.current) musicRef.current.volume = musicVolume / 100;
        }
    }, [musicVolume, musicMuted]);

    // EventListener para iniciar la música cuando el jugador clicke dentro de la web.
    useEffect(() => {
        const enableAudio = () => {
            setMusicSrc((prev) => prev ?? MainMusic);
            // Espera un tick para que el <audio> tenga src antes del play.
            setTimeout(() => {
                musicRef.current?.play().catch(err => console.log("Audio bloqueado:", err));
            }, 0);
            window.removeEventListener('click', enableAudio);
        };
        window.addEventListener('click', enableAudio);
        return () => window.removeEventListener('click', enableAudio);
    }, []);

    // Handlers
    /**
     * Cambiar el volúmen de los efectos de sonido
     * 
     * @param {int} val Valor del volumen de los efectos de sonido (0-100)
     */
    const changeEffectsSound = (val) => {
        const num = Number(val);
        if (num >= 0 && num <= 100) {
            setEffectsMuted(false);
            setEffectsVolume(num);
            localStorage.setItem('effect_sound', num);
        }
    };

    /**
     * Cambiar el volúmen de la música del juego
     * 
     * @param {int} val Valor del volumen de la música (0-100)
     */
    const changeMusicSound = (val) => {
        const num = Number(val);
        if (num >= 0 && num <= 100) {
            setMusicMuted(false);
            setMusicVolume(num);
            localStorage.setItem('music_sound', num);
        }
    };

    /**
     * Función para mutear o desmutear la música
     * 
     * @param {boolean} change 
     */
    const muteMusic = (change) => {
        if (change) {
            localStorage['music_muted'] = !musicMuted;
            setMusicMuted(prev => !prev);
        }
    };

    /**
     * Función para mutear o desmutear los efectos de sonido
     * 
     * @param {boolean} change 
     */
    const muteEffects = (change) => {
        if (change) {
            localStorage['effect_muted'] = !effectsMuted;
            setEffectsMuted(prev => !prev);
        }
    };

    //Funciónes para ejecutar sonidos

    const playEffect = async (src = null, time = 0) => {
        if (effectsMuted) return;
        setTimeout(() => {
            const audio = new Audio(src);
            audio.volume = effectsVolume / 100;
            audio.play().catch(e => console.log("Playback prevented:", e));
        }, time)
    };

    //Funciónes para ejecutar sonidos
    const startButtonSound = (start) => playEffect(ButtonSound);
    const startAchievementSound = (start) => playEffect(AchievementSound);
    const startPlayCardSound = (start) => playEffect(PlayCardSound);
    const startPlaceCardSound = (start) => playEffect(PlaceCardSound);
    const startShuffleDeckSound = (start) => playEffect(ShuffleDeckSound);

    // Funciones de configuración avanzada

    /**
     * Función que cambia el estado actual de `Mostrar FPS`
     * 
     * @param {boolean} show true: Mostrar FPS false: Ocultar FPS 
     */
    const changeShowFPS = (show) => {
        localStorage.setItem('show_fps', show);
        setShowFPS(show);
    };

    /**
     * Función que cambia el estado actual de `Mostrar Logs`
     * 
     * @param {boolean} show true: Mostrar Logs false: Ocultar Logs 
     */
    const changeShowLogs = (show) => {
        localStorage.setItem('show_logs', show);
        setShowLogs(show);
    };

    /**
     * Activa o desactiva los avisos en partida y lo persiste.
     *
     * @param {boolean} enabled
     */
    const changeTipsEnabled = (enabled) => {
        const next = Boolean(enabled);
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(TIPS_ENABLED_STORAGE_KEY, String(next));
        }
        setTipsEnabled(next);
    };

    /**
     * Marca un aviso como visto para no repetirlo.
     *
     * @param {string} id
     */
    const markTipSeen = (id) => {
        if (!id) return;
        setSeenTips((prev) => {
            if (prev.includes(id)) return prev;
            const next = [...prev, id];
            if (typeof localStorage !== 'undefined') {
                localStorage.setItem(TIPS_SEEN_STORAGE_KEY, JSON.stringify(next));
            }
            return next;
        });
    };

    /**
     * ¿Ya se mostró este aviso?
     *
     * @param {string} id
     * @returns {boolean}
     */
    const isTipSeen = (id) => seenTips.includes(id);

    /** Reinicia el tutorial: vuelve a mostrar todos los avisos. */
    const resetTips = () => {
        if (typeof localStorage !== 'undefined') {
            localStorage.removeItem(TIPS_SEEN_STORAGE_KEY);
            localStorage.setItem(GUIDED_OPENING_DONE_KEY, 'false');
            localStorage.setItem(TIPS_ENABLED_STORAGE_KEY, 'true');
        }
        setSeenTips([]);
        setTipsEnabled(true);
        setGuidedOpeningPending(true);
    };

    /**
     * Marca la apertura guiada como completada. Los consejos genéricos que ya
     * cubre la apertura no se repiten después.
     */
    const completeGuidedOpening = () => {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(GUIDED_OPENING_DONE_KEY, 'true');
        }
        setGuidedOpeningPending(false);
        ['hand', 'weapon', 'enemy', 'heal'].forEach((id) => markTipSeen(id));
    };

    useEffect(() => {
        if (user == null || user.banner == null) {
            setBannerImage(DefaultBanner)
        } else {
            setBannerImage(user.banner)
        }
    }, [user])

    useEffect(() => {
        if (!location.pathname.startsWith('/perfil/')) {
            if (user == null || user.banner == null) {
                setBannerImage(DefaultBanner)
            } else {
                setBannerImage(user.banner)
            }
        }
    }, [location])

    // Aplica el idioma inicial al montar (html lang + i18next)
    useEffect(() => {
        const initial = normalizeLocale(locale);
        if (i18n.language !== initial) {
            i18n.changeLanguage(initial);
        }
        if (typeof document !== 'undefined') {
            document.documentElement.lang = initial;
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Si el usuario trae locale persistido y no hay preferencia local, adoptarlo
    useEffect(() => {
        if (typeof localStorage !== 'undefined' && localStorage.getItem('sq_locale')) return;
        if (user?.locale === 'es' || user?.locale === 'en') {
            changeLocale(user.locale);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user?.locale]);

    /**
     * Cambia el idioma en caliente (sin recarga), lo persiste en
     * localStorage y lo intenta guardar en el backend (best-effort).
     *
     * @param {string} lng 'es' | 'en'
     */
    const changeLocale = async (lng) => {
        const next = normalizeLocale(lng);
        await i18n.changeLanguage(next);
        if (typeof document !== 'undefined') {
            document.documentElement.lang = next;
        }
        persistLocale(next);
        setLocale(next);
        try {
            await api.put('/user/locale', { locale: next });
        } catch {
            // Best-effort: el endpoint puede no existir aún (Fase 0 back parcial)
        }
    };

    /**
     * Cambia el tema (auto | halloween | default) y lo persiste.
     * El adaptador aplica `data-theme="halloween"` en <html> o lo retira.
     *
     * @param {string} preference 'auto' | 'halloween' | 'default'
     */
    const changeTheme = (preference) => {
        const next = normalizeThemePreference(preference);
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(THEME_STORAGE_KEY, next);
        }
        setThemePreference(next);
    };

    // Aplica el tema efectivo en <html data-theme="halloween"> (o lo retira)
    useEffect(() => {
        if (typeof document === 'undefined') return;
        if (theme === THEMES.HALLOWEEN) {
            document.documentElement.dataset.theme = THEMES.HALLOWEEN;
        } else {
            delete document.documentElement.dataset.theme;
        }
    }, [theme]);

    const value = {
        effectsVolume,
        musicVolume,
        effectsMuted,
        musicMuted,
        showFPS,
        showLogs,
        tipsEnabled,
        seenTips,
        changeTipsEnabled,
        markTipSeen,
        isTipSeen,
        resetTips,
        guidedOpeningPending,
        completeGuidedOpening,
        bannerImage,
        locale,
        changeLocale,
        theme,
        themePreference,
        changeTheme,        changeEffectsSound,
        changeMusicSound,
        startButtonSound,
        startAchievementSound,
        startPlayCardSound,
        startPlaceCardSound,
        startShuffleDeckSound,
        muteEffects,
        muteMusic,
        changeShowFPS,
        changeShowLogs,
        setBannerImage
    };

    return (
        <settingsContext.Provider value={value}>
            <audio ref={musicRef} src={musicSrc} preload="none" volume={musicVolume} loop />
            {children}
        </settingsContext.Provider>
    );
};

export default SettingsProvider;