# About me — Jaroslav Lufinka

Osobní stránka: fullstack vývoj a agentní systémy. Čisté HTML, CSS a JS bez frameworku.

## Spuštění lokálně

```
python -m http.server 5173
```

Pak otevřete http://localhost:5173.

## Editor blogu

```
node _admin/server.mjs
```

Pak otevřete http://localhost:5180/blog/. Text článku se upravuje kliknutím přímo na stránce a ukládá se rovnou do HTML souboru.
Označením textu se otevřou návrhy od AI a úprava se sama promítne do druhého jazyka.

- Klíč pro AI: soubor `.about-me-admin.env` v domovské složce s řádkem `OPENAI_API_KEY=...`. Bez něj funguje jen ruční úprava.
- Jiný model: řádek `EDITOR_MODEL=...` ve stejném souboru. Pravidla stylu pro AI: `_admin/style.md`.
- Testy: `node --test _admin/html.test.mjs`
- Na web se editor nedostane, GitHub Pages složky začínající podtržítkem vynechává.
