# === SALIDA Y DERROTAS ===

Salir de una partida en curso cuenta como derrota (`victoria: false`):

- **Modal de salida** (atrás del navegador o enlaces del Navbar): solo salta si ya elegiste personaje. Sin personaje, la navegación es libre y no se guarda nada.

- **Recarga o cierre de pestaña**: muestra el diálogo nativo del navegador (el modal propio no puede abrirse en `unload`) y, al confirmarse, la derrota se envía por `fetch keepalive` (`POST /partidas`, misma forma que el guardado normal). No dispara logros.

- **Salida desde el Navbar**: solo guarda la derrota si hay personaje elegido; si no, navega sin guardar.

- Al terminar por derrota/victoria el guardado es automático; recargar después no duplica el registro.

- Victoria: completar la baraja de la ronda 10 para pasar a ronda 11 = FIN DE PARTIDA con victoria (`POST /partidas`, sin duplicar al recargar). Las rondas 11+ son postgame (fuera de esta victoria).