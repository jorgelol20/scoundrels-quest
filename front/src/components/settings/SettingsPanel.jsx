import React, { useContext } from "react";
import { useTranslation } from 'react-i18next';
import { settingsContext } from "../../context/SettingsProvider.jsx";
import "../pages/SettingsPage.css";

import MusicOff from '/images/music_off.svg'
import MusicOn from '/images/music_on.svg'
import VolumeOff from '/images/volume_off.svg'
import VolumeOn from '/images/volume_on.svg'

/**
 * Controles de ajustes reutilizables por la página `/ajustes` y por el modal
 * de partida (spec 006, RF08/RF09). La persistencia vive en SettingsProvider.
 *
 * @param {{onBack?: () => void}} props
 */
const SettingsPanel = ({ onBack }) => {
    const { t } = useTranslation('settings');
    const {
        effectsVolume,
        musicVolume,
        changeEffectsSound,
        changeMusicSound,
        muteMusic,
        muteEffects,
        effectsMuted,
        musicMuted,
        startButtonSound,
        changeShowFPS,
        showFPS,
        changeShowLogs,
        showLogs,
        locale,
        changeLocale,
        themePreference,
        changeTheme,
        tipsEnabled,
        changeTipsEnabled,
        resetTips,
    } = useContext(settingsContext);

    return (
        <React.Fragment>
            <label htmlFor="music-range">{t('musicVolume')}</label>
            <div className="sound-setting">
                <button className="muteButton" onClick={() => { muteMusic(true) }}><img src={musicMuted ? MusicOff : MusicOn} alt="" /></button>
                <input
                    type="range"
                    id="music-range"
                    value={musicVolume}
                    min={0}
                    max={100}
                    onChange={(e) => changeMusicSound(e.target.value)}
                />
            </div>
            <br />
            <label htmlFor="effect-range">{t('effectsVolume')}</label>
            <div className="sound-setting">
                <button className="muteButton" onClick={() => { muteEffects(true) }}><img src={effectsMuted ? VolumeOff : VolumeOn} alt="" /></button>
                <input
                    type="range"
                    id="effect-range"
                    value={effectsVolume}
                    min={0}
                    max={100}
                    onChange={(e) => changeEffectsSound(e.target.value)}
                />
            </div>
            <div className="checkbox-settings">
                <div>
                    <label htmlFor="fps-setting">{t('showFps')}</label><br />
                    <input className="fps-setting checkbox-setting" type="checkbox" checked={showFPS ? true : false} id="fps-setting" onChange={(e) => { changeShowFPS(e.target.checked) }} />
                </div>
                <div>
                    <label htmlFor="logs-setting">{t('showLogs')}</label><br />
                    <input className="logs-setting checkbox-setting" type="checkbox" checked={showLogs ? true : false} id="logs-setting" onChange={(e) => { changeShowLogs(e.target.checked) }} />
                </div>
            </div>
            <div className="language-setting">
                <label htmlFor="locale-select">{t('language')}</label><br />
                <select
                    id="locale-select"
                    value={locale}
                    onChange={(e) => { startButtonSound(true); changeLocale(e.target.value); }}
                >
                    <option value="es">{t('languageEs')}</option>
                    <option value="en">{t('languageEn')}</option>
                </select>
                <p className="language-help">{t('languageHelp')}</p>
            </div>
            <div className="theme-setting">
                <label htmlFor="theme-select">{t('theme')}</label><br />
                <select
                    id="theme-select"
                    value={themePreference}
                    onChange={(e) => { startButtonSound(true); changeTheme(e.target.value); }}
                >
                    <option value="auto">{t('themeAuto')}</option>
                    <option value="halloween">{t('themeHalloween')}</option>
                    <option value="default">{t('themeDefault')}</option>
                </select>
            </div>
            <div className="tutorial-setting">
                <label>{t('tutorial')}</label>
                <label className="tutorial-toggle" htmlFor="tips-enabled">
                    <input
                        id="tips-enabled"
                        className="checkbox-setting"
                        type="checkbox"
                        checked={tipsEnabled}
                        onChange={(e) => { startButtonSound(true); changeTipsEnabled(e.target.checked); }}
                    />
                    <span>{t('tipsEnabled')}</span>
                </label>
                <button
                    type="button"
                    className="tutorial-reset"
                    onClick={() => { startButtonSound(true); resetTips(); }}
                >
                    {t('resetTutorial')}
                </button>
                <p className="tutorial-help">{t('tutorialHelp')}</p>
            </div>
            {onBack ? (
                <div>
                    <button type="button" onClick={() => onBack()}>{t('back')}</button>
                </div>
            ) : null}
        </React.Fragment>
    );
};

export default SettingsPanel;
