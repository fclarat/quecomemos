# Qué comemos esta semana

Planificador de cenas gratis para Argentina: presupuesto en pesos, súper, familia y gustos. Devuelve menú, recetas y lista de compras con precios.

## Por qué no cuesta nada

- Son archivos estáticos: no hay servidor ni base de datos.
- El menú se calcula en el teléfono de cada persona. No usa IA paga.
- GitHub Pages la aloja gratis (repositorio público, tope orientativo de 100 GB por mes).
- GitHub Actions actualiza los precios una vez por día, gratis en repositorios públicos.

GitHub Pages no se puede usar para un negocio online. Si algún día se cobra algo, mover la carpeta `app` a Cloudflare Pages: su plan gratis no limita los pedidos de archivos estáticos.

## Publicarla (una sola vez)

1. Crear un repositorio **público** vacío en la cuenta de GitHub que quieras, por ejemplo `quecomemos`.
2. En Settings > Pages, elegir **Source: GitHub Actions**.
3. Subir esta carpeta a la rama `main`. Se publica sola en `https://USUARIO.github.io/quecomemos/`.
4. En Actions, correr a mano "Precios del día y publicación" para confirmar que los súper responden desde los servidores de GitHub. Eso no está probado: si alguno los bloquea, la app sigue con el último precio bueno y muestra su fecha.

## Archivos

- `app/`: lo que se publica. `recetas.js` tiene las recetas, `motor.js` arma el menú, `precios.js` se genera solo.
- `datos/bajar_precios.py` y `datos/filtrar.py`: bajan y limpian los precios.
- `datos/probar.js`: pruebas. Si fallan, no se publica nada y queda la versión anterior.

Actualizar a mano:

    python datos/bajar_precios.py datos
    python datos/filtrar.py
    node datos/probar.js

## A tener en cuenta

Los precios salen del buscador público de cada tienda online, con un pedido por ingrediente y por día. Los `robots.txt` no lo prohíben (revisados el 27/12/2026), pero no se revisaron los términos de uso de cada cadena. La alternativa oficial es SEPA (Precios Claros), que no respondió ese día.
