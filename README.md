# Le Family Tree

Gia Phả Họ Lê — a phone-friendly family register. The product name lives in one place, `shared/brand.js` (`brand.name`). The header, page title, and PWA manifest all read it. After changing the name, refresh the icon:

```bash
node scripts/make-icons.mjs
```

People are cards on a pannable tree. Couples sit side by side. Each profile shows the Vietnamese kinship term from a chosen “me” person (Cường by default). The interface is bilingual. Names stay in Vietnamese. In the southern birth-order custom the eldest child is thứ 2, so a card can read **Ông 2 Phấn** or **Chú 7**.

## Run

```bash
npm install
npm test
npm run dev
```

Open http://localhost:5173. Vite proxies `/api` to the API on port 8787.

One Node process serves the built app and the API:

```bash
npm run build
npm start
```

Then open http://localhost:8787. It listens on `PORT` (default 8787). The SQLite file is `DB_PATH`, or `data/family.db` when that variable is unset.

From the ··· menu you can export JSON, import JSON, or restore the sample. There is no login yet — treat a shared deployment as a private family server.

## Hosting on Railway

Do not point Railway at a start command that only runs Vite. One Node process serves the built PWA and the API.

Build command: `npm run build`  
Start command: `npm start` (`NODE_ENV=production node server/index.js`)

`npm start` listens on `process.env.PORT` (Railway sets this) and binds `0.0.0.0`. Nixpacks uses Node 22 (`nixpacks.toml`) and installs dev dependencies so the Vite build can run. Health check: `GET /health`.

Volume: mount a persistent volume at `/data`. Railway sets `RAILWAY_VOLUME_MOUNT_PATH` to that path. When `DB_PATH` is unset and that variable is present, the database file is `$RAILWAY_VOLUME_MOUNT_PATH/family.db`, which is `/data/family.db` for a volume mounted at `/data`. The sample family is inserted the first time that file is empty.

| Variable | Required | Purpose |
|---|---|---|
| `PORT` | Set by Railway | HTTP port |
| `RAILWAY_VOLUME_MOUNT_PATH` | Set by Railway when a volume is attached | Directory for `family.db` |
| `DB_PATH` | No | Overrides the database file. Use `/data/family.db` if you want it explicit |

Without the volume, the database sits on the container disk and is wiped on the next deploy.

## Sample

The seed is editable. Assumptions are listed in the app under **Giả định của dữ liệu mẫu** and on each person’s notes.

- Ông cố (name unknown) has 10 children. Because the eldest is thứ 2, they are numbered Ông 2 through Ông 11.
- Ông 2 Phấn is Cường’s paternal grandfather. Four living children are recorded: Ba, Chú 7 (wife Phú), Chú Khả (wife Trinh), and Chú Chính (wife Nguyệt).
- Ba has five children, thứ 2 through thứ 6: Lê Tuấn (Hà; sons Lê Ân and Lê Thái Ân), Lê Tri (wife unknown; sons Lê Trung and Lê Khải), Lê Yến (Cao Sơn; sons Cao Nguyên and Cao Nghĩa), Lê Thuỳ, and Lê Cường, the youngest.
- No birth years were provided. Spouses, genders of the unknown great-uncles, and sibling order are assumptions.

Set **Xem họ từ người này** on a profile to retitle the whole tree from that person.
