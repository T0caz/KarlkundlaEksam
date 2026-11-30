# Nautilus — süvamere uurimisjaam · Multimeedia eksam

**Autor:** Karl Kundla · **Eksami kood:** 8F3E5A · **Variant 3:** Süvamere uurimisjaam (vrakkide kaardistamine)
**Bränd:** Nautilus · **Maskott:** meduus · **Logo:** lettermark · **Eelisvärv:** ploomililla

Nautilus on süvamere uurimisjaam, mis kaardistab vrakke ja viib inimesi uurimisallveelaevaga veealustele seiklustele —
Läänemere galeonist Filipiini süviku mustade suitsetajateni. Iga ekspeditsioon rahastab avatud mereteadust.

## Moodulid

| Moodul | Kaust | Sisu | Juhend |
|---|---|---|---|
| 1. Veebikujundus | `moodul1/` | Figma plugin (loob .fig faili), logo kõik variandid, fondid, renderdused | [moodul1/README.md](moodul1/README.md) |
| 2. AI-pildid | `moodul2/` | 22 pilti (PNG originaal + WebP/AVIF), `promptid.md` | [moodul2/promptid.md](moodul2/promptid.md) |
| 3. Front-end | `moodul3/` | Vite + HTML/CSS/JS, 5 lehte, Lighthouse 95–100 | [moodul3/README.md](moodul3/README.md) |
| 4. Back-end | `moodul4/` | Node.js + Express + SQLite, admin, API, testid, Docker | [moodul4/README.md](moodul4/README.md) |
| Abiskriptid | `tools/` | logo-, pildi- ja Figma-plugina generaatorid, pakkimine | — |

## Kiirstart

Vajalik: **Node.js 24 LTS** (<https://nodejs.org>).

```bash
# Front-end (moodul 3)
cd moodul3 && npm install && npm run dev          # http://localhost:5173

# Back-end (moodul 4)
cd moodul4 && npm install && cp .env.example .env # täida .env (SESSION_SECRET, ADMIN_PASSWORD)
npm run setup && npm start                        # http://localhost:3000  (admin: /admin)
```

## Lõppväljundi pakkimine

```bash
bash tools/pack.sh
```

Loob kausta `valjund/`: `moodul1.zip`, `moodul2.zip`, `moodul3.zip`, `moodul4.zip` ja nende kõigiga `KarlkundlaEksam.zip`
(ilma `node_modules`, `dist`, `.env` ja andmebaasifailita).

## Läbipaistvus

Selle töö tegemisel on kasutatud tehisintellekti (Claude, Anthropic): koodi, pildigeneraatorid, Figma plugin ja tekstid.
AI-pildid on märgitud failis `moodul2/promptid.md` ja jaluses. Git'i commit'idel on rida `Co-Authored-By: Claude`.
Eksami reegli järgi peab **logo olema ise loodud** — vt märkust failis `moodul1/README.md`.

Ettevalmistus kaitsmiseks: [KAITSMINE.md](KAITSMINE.md).
