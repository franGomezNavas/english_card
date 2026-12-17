# Vocabulario de Inglés

App web sencilla para aprender vocabulario de inglés. No necesita instalar nada: es HTML, CSS y JS. Los datos se guardan en tu navegador (localStorage).

## Funciones
- **Vocabulario**: crea categorías y palabras (inglés, español, nivel y ejemplo). También puedes añadir varias de golpe con `inglés ; español`.
- **Tarjetas**: elige la categoría (o aleatorio) y la dirección (EN→ES o ES→EN). Toca la tarjeta para girarla. Las que no sabías se repiten al final.
- **Juego** (4 tipos): Tarjeta (giras y dices si la sabías), 4 opciones, Ordenar letras (con letras trampa en difícil) y Escribir. Dificultad: fácil sin tiempo, media 20 s, difícil 10 s y palabras más falladas primero.
- **IA**: genera vocabulario para una categoría con Claude.
  - Con tu clave API de Anthropic (en Ajustes; solo se guarda en tu navegador).
  - O copiando el prompt al chat de Claude y pegando aquí el JSON que te dé.
- **Copia de seguridad**: exporta e importa en JSON.

## Usarla
- En local: abre `index.html` con un servidor estático, por ejemplo `python3 -m http.server`, y entra en http://localhost:8000.
- Online gratis: en GitHub, ve a Settings → Pages → Deploy from branch → `main` / root.

## En el móvil
Abre la web en el móvil y usa "Añadir a pantalla de inicio" (Safari: botón compartir; Chrome: menú ⋮). Se abre como una app a pantalla completa y funciona sin conexión.
