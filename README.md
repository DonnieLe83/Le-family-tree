# Gia phả họ Lê

A mobile-friendly family register for the Lê family. People are cards on a pannable tree, couples sit side by side, and each profile shows the Vietnamese kinship term from a chosen “me” person (Cường by default).

The register is bilingual (Vietnamese and English). Names stay in Vietnamese. Southern birth-order custom is built in: the eldest child is thứ 2, the next is thứ 3, so a card can read **Ông 2 Phấn** or **Chú 7**.

## Run

```bash
npm install
npm test
npm run dev
```

Open http://localhost:5173. The API and SQLite database run on port 8787; Vite proxies `/api` to it.

Production, including the installable PWA:

```bash
npm run build
npm start
```

Then open http://localhost:8787. Data is stored in `data/family.db` and survives restarts. There is no login yet — treat a shared deployment as a private family server.

From the ··· menu you can export JSON, import JSON, or restore the sample.

## Sample

The seed is editable. Assumptions are listed in the app under **Giả định của dữ liệu mẫu** and on each person’s notes.

- Ông cố (name unknown) has 10 children. Because the eldest is thứ 2, they are numbered Ông 2 through Ông 11.
- Ông 2 Phấn is Cường’s paternal grandfather. Four living children are recorded: Ba, Chú 7 (wife Phú), Chú Khả (wife Trinh), and Chú Chính (wife Nguyệt).
- Ba has five children. Tuấn (wife Hà) and Cường are known; the other three are placeholders.
- Tuấn and Hà have two sons, Lê Ân and Lê Thái Ân.
- No birth years were provided. Spouses, genders of the unknown great-uncles, and sibling order are assumptions.

Set **Xem họ từ người này** on a profile to retitle the whole tree from that person.
