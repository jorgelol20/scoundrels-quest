# === HABILIDADES ===

Las habilidades podrán usarse por ronda el número de veces que se indica.

Las habilidades donde `usos_por_ronda` es nulo, significa que pueden usarse varias veces por ronda bajo una condición exacta.

    ```JSON
        [
                'nombre' => 'Grito de guerra',
                'descripcion' => 'Cambias a los 2 primeros enemigos del frente por las 2 siguientes cartas en la baraja. Además, estás a mitad de vida o menos, obtienes un 50*%* más de daño. Usar la habilidad cuenta como `Escapar`.',
                'icono' => '/storage/habilidades/GritoGuerra.webp',
                'codigo' => 'guerrero',
                'efectos' => null,
                'coste_oro' => null,
                'usos_por_ronda' => null,
            ],
            [
                'nombre' => 'Vitalismo',
                'descripcion' => 'Obtienes más vida base y la capacidad de curarte 5 de vida cada ronda.',
                'icono' => '/storage/habilidades/Vitalismo.webp',
                'codigo' => 'paladin',
                'efectos' => [
                    ['name' => 'max_hp', 'value' => 5],
                ],
                'coste_oro' => null,
                'usos_por_ronda' => 1,
            ],
            [
                'nombre' => 'Abrojos',
                'descripcion' => 'Una vez por ronda, puedes bajar el valor en 5 a las dos últimas cartas del frente. Además, te permite huir 1 más.',
                'icono' => '/storage/habilidades/Abrojos.webp',
                'codigo' => 'elfo',
                'efectos' => [
                    ['name' => 'max_scapes', 'value' => 1],
                ],
                'coste_oro' => null,
                'usos_por_ronda' => 1,
            ],
            [
                'nombre' => 'Visión arcana',
                'descripcion' => 'Permite ver el palo de las 4 siguientes cartas siempre que quieras y barajar el mazo 1 vez por ronda.',
                'icono' => '/storage/habilidades/VisionArcana.webp',
                'codigo' => 'mago',
                'efectos' => null,
                'coste_oro' => null,
                'usos_por_ronda' => 1,
            ],
            [
                'nombre' => 'Apuesta Ciega',
                'descripcion' => 'Gastas 25 de oro por un efecto aleatorio. Suerte, vas a necesitarla...',
                'icono' => '/storage/habilidades/ApuestaCiega.webp',
                'codigo' => 'apostador',
                'efectos' => [
                    ['name' => 'extra_gold_inicial', 'value' => 50],
                ],
                'coste_oro' => 25,
                'usos_por_ronda' => null,
            ],
            [
                'nombre' => 'Forja de Emergencia',
                'descripcion' => 'Permite crear un arma aleatoria una vez por ronda (No se guarda en el mazo). Además, ganas 1 más de daño con armas.',
                'icono' => '/storage/habilidades/ForjaDeEmergencia.webp',
                'codigo' => 'herrero',
                'efectos' => [
                    ['name' => 'blacksmith_dmg', 'value' => 1],
                ],
                'coste_oro' => null,
                'usos_por_ronda' => 1,
            ],
            [
                'nombre' => 'Cazarecompensas',
                'descripcion' => 'Aplica el modificador `botín` a dos enemigos de la mano actual. Además, desbloqueas las misiones en tienda.',
                'icono' => '/storage/habilidades/Cazarrecompensas.webp',
                'codigo' => 'cazador',
                'efectos' => null,
                'coste_oro' => null,
                'usos_por_ronda' => 1,
            ],
            [
                'nombre' => 'Sacrificio de sangre',
                'descripcion' => 'Sacrificar un 25*%* de la vida actual por 5 de daño extra en la siguiente acción. Las curaciones dejan de tener efecto y obtienes robo de vida, cambiando las limitaciones de robo de vida de 3 a 10*.'*,
                'icono' => '/storage/habilidades/PactoDeSangre.webp',
                'codigo' => 'vampiro',
                'efectos' => ['name' => 'life_steal', 'value' => 3],
                'coste_oro' => null,
                'usos_por_ronda' => null,
            ],
            [
                'nombre' => 'Domesticación',
                'descripcion' => 'El siguiente enemigo al que derrotes, se volverá tu arma. Cuando tengas un enemigo como arma, harás 1 más de daño y los efectos que este tenga se activarán cada vez que ataques.',
                'icono' => '/storage/habilidades/Domesticacion.webp',
                'codigo' => 'domador',
                'efectos' => ['name' => 'tamer_dmg', 'value' => 1],
                'coste_oro' => null,
                'usos_por_ronda' => 1,
            ],
            [
                'nombre' => 'Toque espectral',
                'descripcion' => 'Permite bajar el daño recibido en 3 durante 3 manos contando la mano activa. Además, eres inmune a cualquier efecto de carta enemiga.',
                'icono' => '/storage/habilidades/ToqueEspectral.webp',
                'codigo' => 'espectro',
                'efectos' => null,
                'coste_oro' => null,
                'usos_por_ronda' => 1,
            ],
            [
                'nombre' => 'Alquimia Básica',
                'descripcion' => 'Crea una pócima con efectos únicos que te ayudarán en la expedición. Las curaciones otorgan más poder de curación o daño.',
                'icono' => '/storage/habilidades/AlquimiaBasica.webp',
                'codigo' => 'alquimista',
                'efectos' => null,
                'coste_oro' => null,
                'usos_por_ronda' => 1,
            ],
            [
                'nombre' => 'Posición defensiva',
                'descripcion' => 'Te endureces más que un portón de acero de un castillo, reduciendo el daño de los enemigos en la mano activa un 50%. Recibes -1 de daño de enemigos.',
                'icono' => '/storage/habilidades/PosicionDefensiva.webp',
                'codigo' => 'guardian',
                'efectos' => null,
                'coste_oro' => null,
                'usos_por_ronda' => 1,
            ],
    ```

    ***Nota:*** *Cazarecompensas (código `cazador`) existe en BD pero su habilidad no está implementada en partida: el botón no hace nada.*

    ***Alquimista (código `alquimista`):*** *pasiva con dos tiradas independientes del 50% solo cuando una carta de curación (Corazón) cura de verdad —descartada sin efecto (anticura/vampiro/ya curado) no dispara—: +25% de curación (suelo, con clamp a vida máxima) y +1 de daño en la siguiente acción. Activa `Alquimia Básica` (1 uso por ronda, efecto inmediato): poción aleatoria 25% cada una — curativa (+2 si vida > 50% máx, +4 si < 50%, +3 si = 50%, con clamp), fuerza (+2 daño siguiente acción), avaricia (dobla el oro del siguiente enemigo derrotado con arma; extra_gold y midas aplican antes; un uso, sin apilar) y velocidad (+1 huida en `actualScapes` de la mano actual). La poción curativa es directa y no dispara la pasiva.*

    ***Guardián (código `guardian`):*** *pasiva −1 al daño final de combate, solo Pica/Trebol (minibosses exentos; sin efecto sobre veneno, espinoso u oro). Activa `Posición defensiva` (1 uso por ronda): protege la mano activa (las cartas en mesa al activarla) con −50% (floor) al daño final y luego −1 de la pasiva, con suelo 0. Precedencia: invencibilidad > stance+pasiva; `dmgReduction` (13-Corazón) se consume igual. La stance se pierde al huir, al cambiar de ronda o al reiniciar.*

    ***Elfo:*** *`Abrojos` no afecta a minibosses (palo `Miniboss`): −5 (suelo 0) a las dos últimas cartas de la mano, saltando minibosses.*

    ***Glosario:*** *`mano` = cartas en mesa (antes `sala`); `ronda` = conjunto de todas las manos hasta completar la baraja.*

    Posibles efectos apuesta ciega:

```JavaScript
    const gambler = async () => {
            const roll = Math.floor(Math.random() * 100) + 1;
            if (roll === 100) {
                setGold(prev => prev + 50);
                if (!antiheal.current) {
                    setHealth(prev => Math.min(maxHealth, prev + 10));
                    healedLife.current += 10;
                }
                userExtraDmg.current += 10;
                setLastGamblerEffect(`¡JACKTPOT! +50 oro, +10 vida y +10 daño en la siguiente acción.`)
                logsRef.current.push((logsRef.current.length + 1) + " - " + `Gambler -> ¡JACKTPOT! +50 oro, +10 vida y +10 daño en la siguiente acción.`)
                handleNewAchievement('desafio_apostador')
            }
            else if (roll === 1) {
                setGold(0)
                setLastGamblerEffect(`La banca gana, tú pierdes todo tu dinero.`);
                logsRef.current.push((logsRef.current.length + 1) + " - " + `Gambler -> La banca gana, tú pierdes todo tu dinero.`)
            }
            else if (roll <= 10) {
                //Veneno
                poison.current += 3;
                setLastGamblerEffect(`Estás envenenado 3 turnos. Ese chupito tenia un sabor raro...`)
                logsRef.current.push((logsRef.current.length + 1) + " - " + `Gambler -> La banca gana, tú pierdes todo tu dinero.`)
            }
            else if (roll <= 20) {
                //Modificar daño
                const randomDmg = Math.floor(Math.random() * 7) - 3;
                userExtraDmg.current += randomDmg;
                setLastGamblerEffect(`${randomDmg} de daño extra en la siguiente acción.`)
                logsRef.current.push((logsRef.current.length + 1) + " - " + `Gambler -> ${randomDmg} de daño extra en la siguiente acción.`)
            } else if (roll <= 30) {
                progresiveHeal.current = 1;
                progresiveHealTurns.current = 3;
                setLastGamblerEffect(`Curación progresiva 3 turnos. ¡La hidromiel no falla!`)
                logsRef.current.push((logsRef.current.length + 1) + " - " + `Gambler -> Curación progresiva 3 turnos. ¡La hidromiel no falla!.`)
            }
            else if (roll <= 40) {
                //Curación/Daño
                const randomHeal = Math.floor(Math.random() * 7) - 3;
                const appliedHeal = (randomHeal > 0 && antiheal.current) ? 0 : randomHeal;
                if (randomHeal < 0) {
                    damageAnimation(Math.abs(randomHeal))
                } else if (appliedHeal > 0) {
                    healAnimation(appliedHeal)
                    healedLife.current += appliedHeal;
                }
                setHealth(prev => Math.min(maxHealth, Math.max(0, prev + appliedHeal)));
                setLastGamblerEffect(`${randomHeal} de vida.`)
                logsRef.current.push((logsRef.current.length + 1) + " - " + `Gambler -> ${randomHeal} de vida.`)
            } else if (roll <= 60) {
                //Añadir arma
                const randomPower = Math.floor(Math.random() * (rounds + 3))
                const filter = Math.max(2, randomPower)
                const weaponPower = Math.min(filter, 13)
                const newWeapon = await getWeapon(weaponPower);
                addCardToMatchDeck(newWeapon);
                setLastGamblerEffect(`Añadida una nueva arma con valor ${newWeapon?.valor}.`)
                logsRef.current.push((logsRef.current.length + 1) + " - " + `Gambler -> Añadida una nueva arma con valor ${newWeapon?.valor}.`)
                setDungeon(prev => [newWeapon, ...prev])
            } else if (roll <= 80) {
                //Añadir curación
                const randomPower = Math.floor(Math.random() * (rounds + 3))
                const filter = Math.max(2, randomPower)
                const healPower = Math.min(filter, 13)
                const newHeal = await getHealItem(healPower);
                addCardToMatchDeck(newHeal);
                setLastGamblerEffect(`Añadida una nueva curación con valor ${newHeal?.valor}.`)
                logsRef.current.push((logsRef.current.length + 1) + " - " + `Gambler -> Añadida una nueva curación con valor ${newHeal?.valor}.`)
                setDungeon(prev => [newHeal, ...prev])
            } else if (roll <= 90) {
                const randomHealth = Math.floor(Math.random() * 3) - 1;
                if (randomHealth == -1) {
                    damageAnimation(randomHealth)
                } else {
                    healAnimation(randomHealth)
                }
                setMaxHealth(prev => prev + randomHealth);
                setLastGamblerEffect(`${randomHealth} de vida máxima.`)
                logsRef.current.push((logsRef.current.length + 1) + " - " + `Gambler -> ${randomHealth} de vida máxima.`)
            } else {
                //Añadir enemigo
                const newEnemy = await addEnemy();
                setLastGamblerEffect(`Añadido un nuevo enemigo con valor ${newEnemy?.valor}.`)
                logsRef.current.push((logsRef.current.length + 1) + " - " + `Gambler -> Añadido un nuevo enemigo con valor ${newEnemy?.valor}.`)
                setDungeon(prev => [newEnemy, ...prev])
            }
        }
```
