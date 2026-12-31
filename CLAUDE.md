# cube

CubeCoach, Lernhilfe für den 3×3-Zauberwürfel. Öffentlich ohne Login: https://niclasedge.github.io/cube/

- **Stack:** reines HTML, CSS und JavaScript, kein Framework, kein Build, keine Pakete. Quelle ist `CubeCoach/dist` (Dateiübersicht: `CubeCoach/README.md`).
- **Speicherung nur im Browser** (`localStorage`). Kein Backend, kein Upload. Die CSP in `index.html` und `full.html` sperrt mit `connect-src 'none'` ausgehende Verbindungen aus Skripten.
- **Lokal:** `node CubeCoach/start.cjs`, dann http://127.0.0.1:8080
- **Tests:** `pnpm --dir CubeCoach test`
- **Deploy:** Push auf `main`. `.github/workflows/pages.yml` testet und veröffentlicht `CubeCoach/dist` auf GitHub Pages.
- Das Repo ist öffentlich: keine Zugangsdaten, keine privaten Fotos.
