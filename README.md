# fastnote

Open `/new`, type, and it's saved. `/home` lists what you wrote.

A sheet gets its id only after you've typed and the first autosave has landed. Until then nothing is written.

```sh
npm install
npm run dev      # web on :5173, fate server on :8790
npm test         # Playwright, against a throwaway database
npm run build && npm start   # one server for the API and the built app
```

Notes live in `data/fastnote.db` (SQLite). Set `FASTNOTE_DB` to move it, `PORT` and `HOST` to change where the server listens.

Data goes through [fate](https://fate.technology) over its native HTTP protocol: `server/views.ts` declares what a note exposes, `server/fate.ts` holds the three mutations, and `src/views.ts` is what each screen selects.
