# === COMBATE ===

Sigue las reglas del Scoundrel normal, no obstante, no está la opción de no utilizar el arma de forma voluntaria.

Si tienes arma y no has pegado aún a ningún enemigo, el daño que recibirás será el valor del enemigo menos el valor del arma.

Si ya dispones de un arma y ya la has usado contra un enemigo, para que el arma tenga efecto el último enemigo que has derrotado tiene que ser mayor que el que vas a derrotar a continuación

Si no tienes ninguna arma (Al empezar ronda o efecto de `Rompe armas`) o si el enemigo que vas a golpear es mayor o igual que el anterior, recibirás todo el daño del enemigo.

El daño recibido nunca puede ser menor a 0.

Regla de redondeo: todo daño infligido POR enemigos (incluidos Bosses) se redondea siempre hacia abajo (floor) y todo daño infligido POR el usuario (incluido el daño al Boss) se redondea siempre hacia arriba (ceil); la acumulación interna es exacta y el redondeo aplica en la aplicación y visualización.

***Nota:*** *Los enemigos no son eliminados permanentemente al ser derrotados, vuelven en la siguiente ronda junto con los nuevos añadadiso.*

## === ROBO DE VIDA ===

El robo de vida en Scoundrel's Quest solo está disponible de 3 formas:

- Modificador `Drenaje de vitalidad`.

- Personaje `Vampiro`.

- 13-Diamante y su efecto `Robo de vida`.

El robo de vida se calcula de la siguiente forma:

```JavaScript
    let heal = Math.min(maxHealthSteal, (weaponDmg.current + (isVampire ? userExtraDmg.current : 0)) - card?.valor);
```

Por defecto, `maxHealthSteal` es 3. No obstante, como el `Vampiro` no puede curarse con las cartas de curación, su tope sube hasta 10.
