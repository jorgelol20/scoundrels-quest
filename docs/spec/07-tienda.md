# === TIENDA ===

Tras terminar cada ronda, aparecerá la tienda donde podrás comprar con el oro obtenido cartas de curación, armas e incluso modificadores.

Obtienes 5 de oro base cada vez que derrotas a un enemigo con un arma (10 con el Apostador).

El precio de los objetos sigue las siguientes formulas:

```JS
    const calculateWeaponPrice = (valor, multiplicador, id) => {
        const timesBought = boughtCards.get(id) ?? 0; // 0 = nunca comprada
        console.log( timesBought)
        const base = valor <= 10
            ? valor * 5
            : ((valor - 4) * 5) + ((valor >= 14 ? 15 : 10) * (valor - 8));
        const price = Math.max(10, base) * multiplicador;
        // Cada compra multiplica el precio anterior por 1.25
        const finalPrice = price * Math.pow(1.25, timesBought);
        return Math.floor(finalPrice);
    };
    const calculateHealPrice = (valor, multiplicador, id) => {
        const timesBought = boughtCards.get(id) ?? 0;
        const base = valor <= 10
            ? valor * 5
            : ((valor - 4) * 5) + (10 * (valor - 8));
        const price = Math.max(10, base) * multiplicador;
        // Cada compra multiplica el precio anterior por 1.25
        const finalPrice = price * Math.pow(1.25, timesBought);
        return Math.floor(finalPrice);
    };
    //Calcular precio mods: 75 * (mod.nivel || 1) * multiplicador,
```
