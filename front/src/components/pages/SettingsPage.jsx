import React, { Fragment, useContext } from "react";
import { useNavigate } from "react-router-dom";
import SettingsPanel from "../settings/SettingsPanel.jsx";
import { settingsContext } from "../../context/SettingsProvider.jsx";
import './SettingsPage.css'

const SettingsPage = () => {
    const navigate = useNavigate();
    const { startButtonSound } = useContext(settingsContext);

    return (
        <Fragment>
            <div className="settings">
                <div className="settings-container">
                    <SettingsPanel onBack={() => { startButtonSound(true); navigate('/'); }} />
                </div>
            </div>
        </Fragment>
    );
};

export default SettingsPage;
