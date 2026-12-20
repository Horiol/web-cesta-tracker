# web-cesta-tracker

Web estática que enseña la evolución diaria del precio de una cesta de la compra en bonÀrea.

Los datos vienen de [casa-api](https://github.com/Horiol/casa-api) (`/api/cesta/…`), que corre en una Raspberry Pi de casa. Una tarea diaria guarda allí los precios.

- `index.html`, `app.js`: la página, en HTML y JS sin librerías ni compilación.
- `config.js`: la dirección de la API.

## Desplegar

No hay paso de compilación: se publica la carpeta tal cual.

- **Cloudflare Pages:** conectar el repo, *Framework preset* = None, *Build command* vacío, *Build output directory* = `/`.
- **AWS Amplify** (cuenta personal): conectar el repo, sin build. *Base directory* = `/`.

## Probar en local

```bash
python3 -m http.server 8080
```

Abre http://localhost:8080. La API admite CORS desde cualquier origen.
