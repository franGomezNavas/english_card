# Vocabulario de Inglés

App web sencilla para aprender vocabulario de inglés. No necesita instalar nada: es HTML, CSS y JS. Los datos se guardan en tu navegador (localStorage).

## Funciones
- **Vocabulario**: crea categorías y palabras (inglés, español, nivel y ejemplo). También puedes añadir varias de golpe con `inglés ; español`.
- **Tarjetas**: elige la categoría (o aleatorio) y la dirección (EN→ES o ES→EN). Toca la tarjeta para girarla. Las que no sabías se repiten al final.
- **Juego**: rondas de 5, 10, 20, 30 o todas las preguntas, por categoría o aleatorio.
  - Fácil: 4 opciones.
  - Media: escribes la respuesta.
  - Difícil: escribes con 10 s por pregunta; prioriza las palabras difíciles y las que más fallas.
- **IA**: genera vocabulario para una categoría con Claude.
  - Con tu clave API de Anthropic (en Ajustes; solo se guarda en tu navegador).
  - O copiando el prompt al chat de Claude y pegando aquí el JSON que te dé.
- **Copia de seguridad**: exporta e importa en JSON.

## Usarla
- En local: abre `index.html` con un servidor estático, por ejemplo `python3 -m http.server`, y entra en http://localhost:8000.
- Online gratis: en GitHub, ve a Settings → Pages → Deploy from branch → `main` / root.
