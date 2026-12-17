# Vocabulario de Inglés

App web sencilla para aprender vocabulario de inglés. No necesita instalar nada: es HTML, CSS y JS. Los datos se guardan en tu navegador (localStorage).

## Funciones
- **Vocabulario**: crea categorías y palabras (inglés, español, nivel y ejemplo). También puedes añadir varias de golpe con `inglés ; español`.
- **Tarjetas**: elige la categoría (o aleatorio) y la dirección (EN→ES o ES→EN). Toca la tarjeta para girarla. Las que no sabías se repiten al final.
- **Juego** (4 tipos): Tarjeta (giras y dices si la sabías), 4 opciones, Ordenar letras (con letras trampa en difícil) y Escribir. Dificultad: fácil sin tiempo, media 20 s, difícil 10 s y palabras más falladas primero.
- **IA**: genera vocabulario para una categoría.
  - Elige proveedor en Ajustes y pega su clave: Google Gemini (gratis, aistudio.google.com), Groq (gratis, console.groq.com), OpenRouter (modelos `:free`, openrouter.ai) o Claude (de pago, console.anthropic.com). La clave solo se guarda en tu navegador.
  - Puedes cambiar el modelo en Ajustes si el proveedor lo renombra.
  - O copia el prompt a cualquier chat de IA y pega aquí el JSON que te dé.
- **Copia de seguridad**: exporta e importa en JSON.

## Usarla
- En local: abre `index.html` con un servidor estático, por ejemplo `python3 -m http.server`, y entra en http://localhost:8000.
- Online gratis: en GitHub, ve a Settings → Pages → Deploy from branch → `main` / root.

## En el móvil
Abre la web en el móvil y usa "Añadir a pantalla de inicio" (Safari: botón compartir; Chrome: menú ⋮). Se abre como una app a pantalla completa y funciona sin conexión.
