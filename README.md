# Digital Detective KG — версия для пилота (этапы 1–10)

```
npm install
npm run dev            # http://localhost:5173 (API работает в памяти)
npm test               # движок, 6 концовок, гонка 30 heartbeat
npm run check:content  # валидатор сценария + blocklist + счётчик [CHECK]
npm run build
```
Репетиция без класса: `/play?speed=20` (только в режиме без комнаты).
Деплой: `netlify deploy` (Functions v2 + Blobs, `netlify.toml`).
Тексты сценария: `src/content/case001/text.ru.json` / `text.ky.json`, структура — `case.json`.

Урок: тренер → «Начать pre-test» → «Начать игру» → «Post-test» → «Дебриф». Тест отдельно: `/test?phase=pre`.
PWA: service worker кэширует игру в production-сборке (`public/sw.js`).
