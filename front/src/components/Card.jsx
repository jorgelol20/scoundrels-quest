import { useRef, useImperativeHandle, forwardRef, useState, useEffect } from "react";
import { Group, Rect, Text, Image } from 'react-konva';
import Konva from 'konva';
import useImage from 'use-image';
import PoisonIcon from '/images/cardEffects/Poison.webp';
import AntihealIcon from '/images/cardEffects/Antiheal.webp';
import WeaponBreakerIcon from '/images/cardEffects/WeaponBreaker.webp';
import RestoreAbilityIcon from '/images/cardEffects/RestoreAbility.webp';
import DmgReductionIcon from '/images/cardEffects/DmgReduction.webp';
import ProgresiveHealIcon from '/images/cardEffects/ProgresiveHeal.webp';
import HealRouleteIcon from '/images/cardEffects/HealRoulete.webp';
import InvincibilityIcon from '/images/cardEffects/Invincibility.webp';
import ReviveIcon from '/images/cardEffects/Revive.webp';
import HealthStealIcon from '/images/cardEffects/HealthSteal.webp';
import ThornyIcon from '/images/cardEffects/Thorny.webp';
import PlunderIcon from '/images/cardEffects/Plunder.webp';
import ExtraGoldIcon from '/images/cardEffects/ExtraGold.webp';
import MitosisIcon from '/images/cardEffects/Mitosis.webp';
import SouleaterIcon from '/images/cardEffects/Souleater.webp';
import SealIcon from '/images/cardEffects/Seal.webp';
import BlockedIcon from '/images/cardEffects/Blocked.webp';
import SpiderWebIcon from '/images/cardEffects/SpiderWeb.webp';
import SuppliesIcon from '/images/cardEffects/Supplies.webp';

const Card = forwardRef(({ cardInfo, x, y, onDragEnd, onClick, isDraggable = true, onDeck = false, isWizard = false, haveCatEye = false, setOverDungeonZone, canBeClicked, cardSuit, defaultImage, scale = 1 }, ref) => {

    const groupRef = useRef(null);
    const [strokeWidth, setStrokeWidth] = useState(2);
    const [hasEffect, setHasEffect] = useState(false);

    // Exponemos métodos al padre (GamePage)
    useImperativeHandle(ref, () => ({
        animateTo: (targetX, targetY, duration = 0.3) => {
            if (groupRef.current) {
                groupRef.current.to({
                    x: targetX,
                    y: targetY,
                    duration: duration,
                    easing: Konva.Easings.EaseInOut,
                });
            }
        },
        /**
         * Rectángulo en píxeles de viewport para el foco del tutorial guiado.
         * Tiene en cuenta la escala del Stage y el posible escalado CSS del
         * canvas. Devuelve `null` si el nodo aún no está montado.
         */
        getScreenRect: () => {
            const node = groupRef.current;
            const stage = node?.getStage();
            const container = stage?.container();
            if (!node || !stage || !container) return null;

            const box = container.getBoundingClientRect();
            const stageWidth = stage.width() || 1;
            const stageHeight = stage.height() || 1;
            const contentWidth = container.clientWidth || box.width;
            const contentHeight = container.clientHeight || box.height;
            const cssScaleX = contentWidth / stageWidth;
            const cssScaleY = contentHeight / stageHeight;
            const offsetX = box.left + (container.clientLeft || 0);
            const offsetY = box.top + (container.clientTop || 0);
            const scaleX = stage.scaleX() || 1;
            const scaleY = stage.scaleY() || 1;
            const pos = node.getAbsolutePosition();
            const margin = 4;

            return {
                x: offsetX + pos.x * cssScaleX - margin * scaleX * cssScaleX,
                y: offsetY + pos.y * cssScaleY - margin * scaleY * cssScaleY,
                width: (120 + margin * 2) * scaleX * cssScaleX,
                height: (150 + margin * 2) * scaleY * cssScaleY,
            };
        }
    }));

    // --- Mímico (efecto "mimicry") ---
    // Mientras `disfrazado` sea true, la carta se dibuja con el aspecto de la
    // carta de curación que suplanta (imagen, valor y palo superior). El valor
    // interno `cardInfo.valor` NO se toca: sigue siendo el verdadero (16) y es
    // el que usa el combate.
    // PISTA SUTIL del camuflaje: la esquina INFERIOR derecha (palo rotado 180°)
    // sigue enseñando el palo de Miniboss ("si tienes buen ojo, lo verás").
    const isDisguised = !!(cardInfo?.disfrazado && cardInfo?.disfraz?.imagen);
    const rawValor = isDisguised ? cardInfo?.disfraz?.valor : cardInfo?.valor;
    // Clamp cosmético: Diamante/Corazón con valor 11-13 se muestran como 10
    // (el 14 se muestra tal cual). El juego sigue usando `cardInfo.valor` real.
    const needsValorClamp = !isDisguised
        && rawValor > 10 && rawValor !== 14
        && (cardInfo?.palo === 'Diamante' || cardInfo?.palo === 'Corazon');
    const displayValor = needsValorClamp ? 10 : rawValor;

    // Carga de imágenes
    const [image] = useImage(isDisguised ? cardInfo?.disfraz?.imagen : cardInfo?.imagen);
    const [suit] = useImage(cardSuit);
    const [topSuit] = useImage(isDisguised ? (cardInfo?.disfraz?.suit ?? cardSuit) : cardSuit);
    const topSuitImage = isDisguised ? topSuit : suit;

    const selectEffectImage = () => {
        if (cardInfo?.efectos) {
            const effectsList = Array.isArray(cardInfo.efectos) ? cardInfo.efectos : [cardInfo.efectos];
            switch (effectsList[0].name) {
                case 'antiheal': return AntihealIcon;
                case 'weapon_breaker': return WeaponBreakerIcon;
                case 'poison': return PoisonIcon;
                case 'restore_ability': return RestoreAbilityIcon;
                case 'progresive_heal': return ProgresiveHealIcon;
                case 'heal_roulete': return HealRouleteIcon;
                case 'dmg_reduction': return DmgReductionIcon;
                case 'revive': return ReviveIcon;
                case 'invincibility_turns': return InvincibilityIcon;
                case 'health_steal': return HealthStealIcon;
                case 'thorny': return ThornyIcon;
                case 'plunder': return PlunderIcon;
                case 'extra_gold': return ExtraGoldIcon;
                case 'mitosis': return MitosisIcon;
                case 'souleater': return SouleaterIcon;
                case 'seal': return SealIcon;
                case 'blocked': return BlockedIcon; 
                case 'supplies': return SuppliesIcon;
                case 'spider_web': return SpiderWebIcon;
                default: return null;
            }
        }
        return null;
    };
    const [effectIcon] = useImage(selectEffectImage());

    // Color de la carta
    const colorRef = useRef('');

    // --- SISTEMA DE CACHÉ PARA LA CARTA ---
    // pixelRatio capado: 2x en caché por carta es muy caro en Firefox/integradas.
    // Firefox usa 1, el resto como máximo 1.5 (el pixelart no gana con más).
    const cachePixelRatio = typeof navigator !== 'undefined' && /firefox/i.test(navigator.userAgent)
        ? 1
        : Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 1.5);
    useEffect(() => {
        const imagesLoaded = image && suit && (!hasEffect || effectIcon);

        if (imagesLoaded && groupRef.current) {
            // Un pequeño timeout asegura que Konva ya tenga los textos listos antes de congelar la imagen
            const timeoutId = setTimeout(() => {
                if (groupRef.current) {
                    groupRef.current.clearCache();
                    groupRef.current.cache({
                        x: -5,          // Margen para que el stroke (borde) no se corte
                        y: -5,
                        width: 130,     // Un poco más ancho que los 120 del Rect
                        height: 160,    // Un poco más alto que los 150 del Rect
                        pixelRatio: cachePixelRatio
                    });

                    // Desactivamos el suavizado de curvas en el canvas interno del caché
                    const nativeCanvas = groupRef.current._cache?.canvas?._canvas;
                    if (nativeCanvas) {
                        const ctx = nativeCanvas.getContext('2d');
                        if (ctx) ctx.imageSmoothingEnabled = false;
                    }

                    groupRef.current.getLayer()?.batchDraw();
                }
            }, 60);

            return () => clearTimeout(timeoutId);
        }
    }, [image, suit, effectIcon, hasEffect, cardInfo?.valor, strokeWidth, onDeck, isWizard, cachePixelRatio]);

    const handleDragEndInternal = (e) => {
        const finalX = e.target.x();
        const finalY = e.target.y();
        const isValidMove = onDragEnd(cardInfo, finalX, finalY);
        setStrokeWidth(2);

        if (!isValidMove) {
            groupRef.current.to({
                x: x,
                y: y,
                duration: 0.2,
                easing: Konva.Easings.EaseInOut,
            });
        }
    };

    useEffect(() => {
        // NOTA: ya NO se muta `cardInfo.valor` (rompía la identidad de la carta
        // y hacía que el juego usara el valor recortado). El clamp es SOLO
        // cosmético y se aplica en `displayValor` al inicio del componente.
        setHasEffect(!!cardInfo?.efectos);
        // El Mímico camuflado adopta el verde de una carta de curación (Corazon)
        colorRef.current = isDisguised ? '#1E5128' : cardInfo?.especial ? '#D4AF37' : cardInfo?.palo === 'Corazon' ? '#1E5128' : cardInfo?.palo === 'Diamante' ? '#F77F00' : '#0C0C0C';
    }, [cardInfo, isDisguised]);

    return (
        <Group
            ref={groupRef}
            x={x}
            y={y}
            draggable={isDraggable}
            onClick={() => !onDeck ? (canBeClicked ? onClick(cardInfo) : null) : (canBeClicked && setOverDungeonZone ? setOverDungeonZone(prev => !prev) : null)}
            onTap={() => !onDeck ? (canBeClicked ? onClick(cardInfo) : null) : (canBeClicked && setOverDungeonZone ? setOverDungeonZone(prev => !prev) : null)}
            onDragEnd={handleDragEndInternal}
            onDragStart={() => {
                setStrokeWidth(6);
                groupRef.current.getStage().container().style.cursor =
                    "url('/images/cursor/Cursor_4.webp') 3 7, auto";
            }}

            onMouseEnter={() => {
                groupRef.current.getStage().container().style.cursor = isDraggable
                    ? "url('/images/cursor/Cursor_3.webp') 3 7, auto"
                    : "url('/images/cursor/Cursor_5.webp') 3 7, auto";
                if (isWizard && setOverDungeonZone) setOverDungeonZone(true);
            }}

            onMouseLeave={() => {
                groupRef.current.getStage().container().style.cursor =
                    "url('/images/cursor/Cursor_1.webp') 3 7, auto";
                if (isWizard && setOverDungeonZone) setOverDungeonZone(false);
            }}
        >
            <Rect
                width={120}
                height={150}
                fill={onDeck ? ((!isWizard && !haveCatEye) ? "#000000" : "#ffffffe5") : "white"}
                cornerRadius={8}
                stroke={!onDeck ? colorRef.current : '#0C0C0C'}
                strokeWidth={!onDeck ? strokeWidth : 0}
                lineJoin="round"
            />

            {!onDeck && (
                <>
                    <Text
                        text={`${displayValor}`}
                        fill={colorRef.current}
                        fontSize={34}
                        fontFamily="Alagard"
                        x={15}
                        y={4}
                        listening={false}
                    />
                    <Image
                        image={topSuitImage}
                        width={25}
                        height={25}
                        x={75}
                        y={8}
                        imageSmoothingEnabled={false}
                        listening={false}
                    />
                    <Image
                        image={image}
                        width={90}
                        height={90}
                        x={15}
                        y={35}
                        imageSmoothingEnabled={false}
                        listening={false}
                    />
                    {hasEffect && (
                        <Image
                            image={effectIcon}
                            width={30}
                            height={30}
                            x={45}
                            y={112}
                            imageSmoothingEnabled={false}
                            listening={false}
                        />
                    )}
                    <Image
                        image={topSuitImage}
                        width={25}
                        height={25}
                        x={40}
                        y={142}
                        imageSmoothingEnabled={false}
                        rotation={180}
                        listening={false}
                    />
                    <Text
                        text={`${displayValor}`}
                        fill={colorRef.current}
                        fontSize={34}
                        fontFamily="Alagard"
                        x={100}
                        y={146}
                        rotation={180}
                        listening={false}
                    />
                </>
            )}

            {onDeck && (
                !isWizard && !haveCatEye ? (
                    <Image
                        image={defaultImage}
                        width={120}
                        height={150}
                        x={0}
                        y={0}
                        imageSmoothingEnabled={false}
                        listening={false}
                    />
                ) : (
                    <>
                        <Image
                            image={defaultImage}
                            width={120}
                            height={150}
                            x={0}
                            y={0}
                            opacity={0.2}
                            imageSmoothingEnabled={false}
                            listening={false}
                        />
                        <Text
                            text={`${displayValor}`}
                            fill={colorRef.current}
                            fontSize={34}
                            fontFamily="Alagard"
                            x={15}
                            y={4}
                            listening={false}
                        />
                        <Image
                            image={topSuitImage}
                            width={25}
                            height={25}
                            x={75}
                            y={8}
                            imageSmoothingEnabled={false}
                            listening={false}
                        />
                        <Image
                            image={image}
                            width={90}
                            height={90}
                            x={15}
                            y={35}
                            imageSmoothingEnabled={false}
                            listening={false}
                        />
                        <Image
                            image={suit}
                            width={25}
                            height={25}
                            x={40}
                            y={142}
                            imageSmoothingEnabled={false}
                            rotation={180}
                            listening={false}
                        />
                        <Text
                            text={`${displayValor}`}
                            fill={colorRef.current}
                            fontSize={34}
                            fontFamily="Alagard"
                            x={100}
                            y={146}
                            rotation={180}
                            listening={false}
                        />
                    </>
                )
            )}
        </Group>
    );
});

export default Card;