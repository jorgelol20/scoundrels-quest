import { useState } from "react";
import { useTranslation } from "react-i18next";

/**
 * Badge de partida manipulada (spec 003 RF-9): solo render, sin lógica.
 * Visible desde la primera acción del modo admin hasta reiniciar;
 * el adaptador (`useAdminMatch`) aporta `manipulated`.
 */
export const AdminMatchBadge = ({ manipulated }) => {
    const { t } = useTranslation("game");
    if (!manipulated) {
        return null;
    }
    return <span className="admin-match-badge">{t("admin.badge")}</span>;
};

/**
 * Panel solo-dev del modo admin de partida (spec 003 T6: RF-9 + surface
 * de RF-1–RF-7). Vista tonta: no decide reglas, solo reenvía por
 * callbacks; los selects reciben opciones ya mapeadas `{ value, label }`
 * del adaptador y todo el texto sale de `t()` (paridad es/en).
 * El gating (`enabled`, F2) lo aporta el adaptador tras
 * `import.meta.env.DEV`: con `enabled` falso o `open` falso no se monta.
 */
const AdminMatchPanel = ({
    open,
    enabled,
    manipulated,
    noDamage,
    cards = [],
    modifiers = [],
    characters = [],
    bosses = [],
    onSetRound,
    onSpawnCard,
    onApplyModifier,
    onChangeCharacter,
    onStartBoss,
    onToggleNoDamage,
    onOpenShop,
    onSetGoldAmount,
    onClose,
}) => {
    const { t } = useTranslation("game");
    const [roundInput, setRoundInput] = useState("");
    const [goldInput, setGoldInput] = useState("");
    const [cardId, setCardId] = useState("");
    const [destination, setDestination] = useState("hand");
    const [modifierId, setModifierId] = useState("");
    const [characterId, setCharacterId] = useState("");
    const [bossCodigo, setBossCodigo] = useState("");
    if (!enabled || !open) {
        return null;
    }
    return (
        <div className="admin-match-panel">
            <div className="admin-match-head">
                <h2>{t("admin.title")}</h2>
                <AdminMatchBadge manipulated={manipulated} />
                <button type="button" onClick={onClose}>{t("admin.close")}</button>
            </div>
            <section>
                <h3>{t("admin.round.title")}</h3>
                <label>{t("admin.round.label")}<input value={roundInput} inputMode="numeric" onChange={(e) => setRoundInput(e.target.value)} /></label>
                <button type="button" onClick={() => onSetRound?.(Number(roundInput))}>{t("admin.round.apply")}</button>
            </section>
            <section>
                <h3>{t("admin.spawn.title")}</h3>
                <label>{t("admin.spawn.cardLabel")}
                    <select value={cardId} onChange={(e) => setCardId(e.target.value)}>
                        <option value="">{t("admin.spawn.empty")}</option>
                        {console.log(cards)}
                        {cards.map((card) => (
                            <option key={String(card.value)} value={card.value}>{card.label}</option>
                        ))}
                    </select>
                </label>
                <label>{t("admin.spawn.destinationLabel")}
                    <select value={destination} onChange={(e) => setDestination(e.target.value)}>
                        <option value="hand">{t("admin.spawn.hand")}</option>
                        <option value="deck">{t("admin.spawn.deck")}</option>
                    </select>
                </label>
                <button type="button" disabled={!cardId} onClick={() => onSpawnCard?.({ cardId, destination })}>{t("admin.spawn.apply")}</button>
            </section>
            <section>
                <h3>{t("admin.modifier.title")}</h3>
                <label>{t("admin.modifier.label")}
                    <select value={modifierId} onChange={(e) => setModifierId(e.target.value)}>
                        <option value="">{t("admin.modifier.empty")}</option>
                        {modifiers.map((modifier) => (
                            <option key={String(modifier.value)} value={modifier.value}>{modifier.label}</option>
                        ))}
                    </select>
                </label>
                <button type="button" disabled={!modifierId} onClick={() => onApplyModifier?.(modifierId)}>{t("admin.modifier.apply")}</button>
            </section>
            <section>
                <h3>{t("admin.character.title")}</h3>
                <label>{t("admin.character.label")}
                    <select value={characterId} onChange={(e) => setCharacterId(e.target.value)}>
                        <option value="">{t("admin.character.empty")}</option>
                        {characters.map((character) => (
                            <option key={String(character.value)} value={character.value}>{character.label}</option>
                        ))}
                    </select>
                </label>
                <button type="button" disabled={!characterId} onClick={() => onChangeCharacter?.(characterId)}>{t("admin.character.apply")}</button>
            </section>
            <section>
                <h3>{t("admin.boss.title")}</h3>
                <label>{t("admin.boss.label")}
                    <select value={bossCodigo} onChange={(e) => setBossCodigo(e.target.value)}>
                        <option value="">{t("admin.boss.empty")}</option>
                        {bosses.map((boss) => (
                            <option key={String(boss.value)} value={boss.value}>{boss.label}</option>
                        ))}
                    </select>
                </label>
                <button type="button" disabled={!bossCodigo} onClick={() => onStartBoss?.(bossCodigo)}>{t("admin.boss.apply")}</button>
            </section>
            <section>
                <h3>{t("admin.noDamage.title")}</h3>
                <button type="button" onClick={() => onToggleNoDamage?.(!noDamage)}>
                    {noDamage ? t("admin.noDamage.disable") : t("admin.noDamage.enable")}
                </button>
            </section>
            <section>
                <h3>{t("admin.shop.title")}</h3>
                <button type="button" onClick={() => onOpenShop?.()}>{t("admin.shop.apply")}</button>
            </section>
            <section>
                <h3>{t("admin.gold.title")}</h3>
                <label>{t("admin.gold.label")}<input value={goldInput} inputMode="numeric" onChange={(e) => setGoldInput(e.target.value)} /></label>
                <button type="button" onClick={() => onSetGoldAmount?.(Number(goldInput))}>{t("admin.gold.apply")}</button>
            </section>
        </div>
    );
};

export default AdminMatchPanel;
