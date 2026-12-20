# web-cesta-tracker

Static website that shows how the price of a grocery basket at bonÀrea changes day by day. The interface is in Spanish.

The data comes from [casa-api](https://github.com/Horiol/casa-api) (`/api/basket/…`), which runs on a Raspberry Pi at home where a daily job stores the prices.

- `index.html`, `app.js`: the page, in plain HTML and JS, with no libraries or build step.
- `config.js`: the API base URL.

## Deploy

There is no build step: the folder is published as is.

- **Cloudflare Pages:** connect the repo, *Framework preset* = None, empty *Build command*, *Build output directory* = `/`.
- **AWS Amplify** (personal account): connect the repo, no build settings, *Base directory* = `/`.

## Run locally

```bash
python3 -m http.server 8080
```

Open http://localhost:8080. The API allows CORS from any origin.
