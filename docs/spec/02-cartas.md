# === CARTAS ===

En la ronda 1 se empieza con un total de 44 cartas compuestas por 26 enemigos, 9  armas y 9 curaciones.

Se van añadiendo cartas a lo largo de las rondas.

Cada tipo de carta de la baraja de póker tiene un rol en específico y ser­án los siguientes:

## ENEMIGOS

- Los enemigos son las picas y los tréboles.

    Tras cada ronda, se añadirán enemigos de la siguiente forma:

    ```JS
        // Llamada en el juego
        const addEnemys = async (anti_exec) => {
            const quantity = 5 + (((round - 1) % 3) * 2); // Ciclo 5, 7, 9 por ronda
            const newEnemys = await addEnemysToMatchDeck(quantity, rounds);
            return newEnemys;
        };
        // ===>
        const addRandomEnemysToMatchDeck = (quantity, round = 1) => {
            const minPower = Math.min(10, Math.max(2, round));
            const maxPower = Math.min(round + 5, 14);
            const candidates = cards.filter(({ palo, valor }) =>
                (palo === "Trebol" || palo === "Pica") &&
                valor >= minPower &&
                valor <= maxPower
            );
            const shuffled = lodash.shuffle(candidates);
            const selectedEnemys = shuffled.slice(0, quantity);
            const effectProbability = Math.min(5 + (round - 1) * 5, 100);
            const newEnemys = selectedEnemys.map((card) => {
                const roll = Math.random() * 100;
                let appliedEffect = null;
                if (roll < effectProbability) {
                    const randomEffectIndex = Math.floor(Math.random() * enemyCardEffectList.length);
                    appliedEffect = { ...enemyCardEffectList[randomEffectIndex] };
                }
                const enemyDmg = round > 5 ? Math.floor(card.valor + (round / 5)) : card.valor;
                return {
                    ...card,
                    valor: enemyDmg,
                    x: 200,
                    y: 0,
                    key: generateCardKey(),
                    especial: appliedEffect !== null ? true : false,
                    efectos: appliedEffect
                };
        });
        setMatchDeck(prevDeck => [...prevDeck, ...newEnemys]);
        return newEnemys;
    };
    ```

    Los posibles efectos de estas cartas son los siguientes:

        ```json
        { 'name': 'Anticuras', 'description': 'Durante el resto de la mano, te impide curarte.', 'image': AntihealIcon, 'target': 'Enemigo' },
        { 'name': 'Reducción de daño', 'description': 'Reduce el daño que sufres.', 'image': DmgReductionIcon, 'target': 'Curación' },
        { 'name': 'Oro extra', 'description': 'El enemigo te da una cantidad de oro equivalente a su valor.', 'image': ExtraGoldIcon, 'target': 'Enemigo' },
        { 'name': 'Ruleta de curación', 'description': 'Hay una probabilidad de que te cure o te haga daño.', 'image': HealRouleteIcon, 'target': 'Curación' },
        { 'name': 'Invencibilidad', 'description': 'No recibes daño directo del enemigo.', 'image': InvincibilityIcon, 'target': 'Arma' },
        { 'name': 'Saqueo', 'description': 'El enemigo te quita una cantidad de oro equivalente al doble de su valor.', 'image': PlunderIcon, 'target': 'Enemigo' },
        { 'name': 'Veneno', 'description': 'Te va causando daño al pasar de mano durante una cantidad de manos fijas.', 'image': PoisonIcon, 'target': 'Enemigo' },
        { 'name': 'Curación progresiva', 'description': 'Te cura una cantidad de vida al pasar de mano durante una cantidad de manos fijas.', 'image': ProgresiveHealIcon, 'target': 'Curación' },
        { 'name': 'Restaurar habilidad', 'description': 'Restaura tu habilidad, pero no te cura.', 'image': RestoreAbilityIcon, 'target': 'Curación' },
        { 'name': 'Revivir', 'description': 'Si fueses a morir golpeando con el arma portadora del efecto, sobrevives a 1 de vida.', 'image': ReviveIcon, 'target': 'Arma' },
        { 'name': 'Espinoso', 'description': 'Recibes 3 de daño fijo.', 'image': ThornyIcon, 'target': 'Enemigo' },
        { 'name': 'Rompe Armas', 'description': 'Rompe el arma activa.', 'image': WeaponBreakerIcon, 'target': 'Enemigo' },
        { 'name': 'Mitosis', 'description': 'Al matar al enemigo, crea dos enemigos más debiles.', 'image': MitosisIcon, 'target': 'Enemigo' },
        { 'name': 'Robaalmas', 'description': 'Durante 3 turnos, pierdes 3 de vida máxima.', 'image': SouleaterIcon, 'target': 'Enemigo' },
        { 'name': 'Sello Arcano', 'description': 'Durante 3 turnos, la habilidad permanece bloqueada.', 'image': SealIcon, 'target': 'Enemigo' },
        ***Nota (expiración):*** *Al terminar el sello se restaura la disponibilidad que había al aplicarse: si ya habías usado la habilidad, sigue usada. El Apostador se rige por el oro (>= 25) y el Vampiro por vida (> 5) y no haberla usado.*
        { 'name': 'Bloqueo', 'description': 'Aunque huyas, la carta se mantendrá en la mano.', 'image': BlockedIcon, 'target': 'Enemigo' },
        ```

    ***Nota:*** *El efecto de ricochet no tiene limitante de uso*

## ARMAS

- Las armas son los diamantes.

    Al empezar la partida cuentas con una copia de cada con valores desde el 1 hasta el 10.

    Los valores superiores únicamente aparecen si son comprados en la tienda.

    Las armas con valores superiores cuentan con efectos especiales o mecánicas únicas.

    ```json
        '11-Diamante' => [['name' => 'invincibility_turns', 'value' => 1, 'description' => 'El primer ataque que recibes con esta arma te hace 0 de daño.']],
        '12-Diamante' => [['name' => 'revive', 'value' => true, 'description' => 'Si fueras a atacar a un enemigo y fueras a morir, te deja a 1 de vida.'], ['name' => 'revive_health', 'value' => 1]],
        '13-Diamante' => [['name' => 'health_steal', 'value' => 1, 'description' => 'Robas 1 de vida a los enemigos derrotados con esta arma.']],
        '14-Diamante' => [['name' => 'weapon_dmg', 'value' => 14, 'description' => '¡La poderosa excalibur! No hay enemigo que sea rival para esta arma.']],
    ```

    ***Nota:*** *Excalibur sigue la degradación normal de armas, siendo que si atacas a un enemigo con valor X, no podrás atacar a continuación a un enemigo con Valor > X*

    ***Nota 2:*** *Las armas con valor 11, 12 y 13 hacen 10 de daño*

## CURACIONES

- Las curaciones son los corazones

    Al empezar la partida cuentas con una copia de cada con valores desde el 1 hasta el 10.

    Los valores superiores únicamente aparecen si son comprados en la tienda.

    Las armas con valores superiores cuentan con efectos especiales o mecánicas únicas.

    ```json
        '11-Corazon' => [['name' => 'restore_ability', 'value' => true, 'description' => 'Restaura la habilidad de tu personaje pero no te cura nada.'], ['name' => 'heal', 'value' => 0]],
        '12-Corazon' => [['name' => 'progresive_heal', 'value' => 3, 'description' => 'Te cura 10 de daño y te cura 3 de vida cada ronda durante 3 rondas.'], ['name'=>'progresive_heal_turns', *'value'=>*3]],
        '13-Corazon' => [['name' => 'dmg_reduction', 'value' => 10, 'description' => 'Reduce en 10 el siguiente ataque que fueras a sufrir.']],
        '14-Corazon' => [['name' => 'heal_roulete', 'value' => true, 'description' => 'Te cura 100 de vida, pero hay una probabilidad del 25*%* de hacer el efecto contrario.']],
    ```

    ***Nota:*** *Las curaciones con valor 13 te cura 10 de daño*
