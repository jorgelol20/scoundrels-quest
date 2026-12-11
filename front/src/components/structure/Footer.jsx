import React, { useContext, useState } from "react";
import { useTranslation } from "react-i18next";
import "./Footer.css";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { bugReportContext } from "../../context/BugReportProvider";
import { settingsContext } from "../../context/SettingsProvider.jsx";
import { fmtDate } from "../../i18n/format.js";

const Footer = () => {
    const [isExpanded, setIsExpanded] = useState(false);
    const { openBugReport } = useContext(bugReportContext);
    const { startButtonSound } = useContext(settingsContext);
    const { t, i18n } = useTranslation('nav');
    const navigate = useNavigate();
    const location = useLocation();

    const lastCommitDate = import.meta.env.VITE_LAST_COMMIT_DATE;
    const formattedDate = lastCommitDate ? fmtDate(i18n.language, lastCommitDate) : '';
    const lastUpdate = formattedDate || t('footer.dateUnavailable');

    const toggleFooter = () => {
        setIsExpanded(!isExpanded);
    };

    /**
     * En partida abre el modal de ajustes sin desmontar `GamePage`; fuera de
     * `/jugar` navega a la página de ajustes (spec 006, RF09).
     */
    const openSettings = () => {
        startButtonSound(true);
        if (location.pathname === '/jugar') {
            window.dispatchEvent(new CustomEvent('abrirAjustesPartida'));
            return;
        }
        navigate('/ajustes');
    };

    return (
        <footer className={`footer ${isExpanded ? "expanded" : ""}`}>
            <button
                className="footer-toggle"
                onClick={toggleFooter}
                aria-expanded={isExpanded}
                aria-label={t('footer.toggleLabel')}
            >
                <span className="toggle-icon">
                    ▲
                </span>
            </button>

            <div>
                <div className="footer-info">
                    {t('footer.versionAndDate', { date: lastUpdate })}
                </div>

                <a
                    className="footer-link"
                    href="mailto:soporte@scoundrels-quest.com"
                >
                    {t('footer.support')}
                </a>
            </div>



            <nav className="footer-nav" aria-label={t('footer.legalNavLabel')}>
                <button
                    type="button"
                    className="footer-settings"
                    onClick={openSettings}
                    aria-label={t('footer.settings')}
                    title={t('footer.settings')}
                >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path fillRule="evenodd" d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z" />
                    </svg>
                </button>
                <NavLink
                    onClick={(event) => {
                        event.preventDefault()
                        openBugReport()
                    }
                    }
                >
                    {t('footer.reportError')}
                </NavLink>
                <NavLink to="/creditos">{t('footer.credits')}</NavLink>
                <NavLink to="/privacy">{t('footer.privacy')}</NavLink>
                <NavLink to="/cookies">{t('footer.cookies')}</NavLink>
                <NavLink to="/terms">{t('footer.terms')}</NavLink>
                <NavLink to="/legal">{t('footer.legal')}</NavLink>
            </nav>
        </footer>
    );
};

export default Footer;