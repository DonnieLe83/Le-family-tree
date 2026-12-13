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

The production server is a single Node process: `npm start` serves `dist/` and the API together.

1. Create a service from this repo. Nixpacks runs `npm run build`, then `npm start` (`railway.toml`).
2. Add a persistent volume mounted at `/data`.
3. Set `DB_PATH=/data/family.db`.

Without the volume, the database lives on the container disk and is wiped on the next deploy. `PORT` is provided by the host.

## Sample

The seed is editable. Assumptions are listed in the app under **Giả định của dữ liệu mẫu** and on each person’s notes.

- Ông cố (name unknown) has 10 children. Because the eldest is thứ 2, they are numbered Ông 2 through Ông 11.
- Ông 2 Phấn is Cường’s paternal grandfather. Four living children are recorded: Ba, Chú 7 (wife Phú), Chú Khả (wife Trinh), and Chú Chính (wife Nguyệt).
- Ba has five children, thứ 2 through thứ 6: Lê Tuấn (Hà; sons Lê Ân and Lê Thái Ân), Lê Tri (wife unknown; sons Lê Trung and Lê Khải), Lê Yến (Cao Sơn; sons Cao Nguyên and Cao Nghĩa), Lê Thuỳ, and Lê Cường, the youngest.
- No birth years were provided. Spouses, genders of the unknown great-uncles, and sibling order are assumptions.

Set **Xem họ từ người này** on a profile to retitle the whole tree from that person.
