# Kaitsmise spikker

Kaitsmisel käid moodulid läbi ja vastad küsimustele. Siin on iga mooduli põhipunktid ja tõenäolised küsimused.
**Loe see läbi ja proovi kõik asjad enne kaitsmist ise läbi** — pead oskama oma valikuid selgitada.

## Enne kaitsmist (kontrollnimekiri)

- [ ] Node.js 24 on arvutis (`node -v`)
- [ ] Figma plugin käivitatud ja `moodul1/Nautilus-disain.fig` salvestatud; PNG renderdused eksporditud
- [ ] Logo ise ümber joonistatud (eksami reegel!) ja failid asendatud
- [ ] `moodul3`: `npm install && npm run dev` töötab
- [ ] `moodul4`: `.env` täidetud, `npm run setup && npm start` töötab, admini sisselogimine töötab
- [ ] GitHubi link lisatud faili `moodul4/git-link.txt`, GitHub Pages töötab
- [ ] `bash tools/pack.sh` → `valjund/KarlkundlaEksam.zip` üles laaditud

## Demo järjekord (umbes 10 minutit)

1. **Figma** (moodul 1): disainisüsteem (värvid = Variables, tekstistiilid, komponendid) → desktop/tablet/mobiil kavandid →
   ▶ Present: klikitav prototüüp → hele teema (Variables'i režiim).
2. **Pildid** (moodul 2): `promptid.md` — tööriist, prompt, seeme, järeltöötlus, WebP/AVIF suurused.
3. **Veebileht** (moodul 3): `npm run dev` → kerimine (sügavusmõõtur!), filtrid, karussell, galerii, vormide valideerimine,
   mobiilivaade (DevTools). Näita Lighthouse'i raportit.
4. **Server** (moodul 4): `npm start` → saada kontaktivorm → admin → Sõnumid → lisa uus ekspeditsioon koos pildiga →
   näita seda avalikul lehel → muuda → kustuta. Näita `npm test` (10 testi rohelised) ja `git log --oneline --graph`.

## Tõenäolised küsimused

**Miks need värvid?** Klient soovis ploomililla (`#9B5BC4`). Süvameri on tume → taustad sügavsinised; roheline aktsent
meenutab bioluminestsentsi (helendavad meduusid). Kõik tekstivärvid on WCAG AA (vähemalt 4,5 : 1), enamik AAA.

**Miks need fondid?** Unbounded = lai, tehniline, meeldejääv pealkirjades; Manrope = hästi loetav põhitekst;
JetBrains Mono = andmed (sügavus, koordinaadid) — nagu mõõteriista ekraan. Kõik OFL-litsentsiga ja eesti tähtedega.

**Kuidas leht on seadmetundlik?** Mobile-first CSS, kolm murdepunkti (768, 1200), CSS Grid + Flexbox, `clamp()` fondisuurustele,
`<picture>` + `srcset` laadib igale ekraanile sobiva pildi.

**Mis on CLS ja kuidas vältisid?** Cumulative Layout Shift — sisu hüppamine laadimisel. Igal pildil on `width`/`height`,
fondid on eellaetud ja `font-display: swap` + sarnaste mõõtudega varufont, kaardid on HTML-is juba build'i ajal. Tulemus: CLS 0.

**Miks Node.js + Express + SQLite?** Sama keel mis front-endis (JavaScript), samu HTML-malle saab kasutada serveris,
SQLite on üks fail — lihtne paigaldada, ei vaja eraldi andmebaasiserverit. Miinus: väga suure liikluse korral oleks parem PostgreSQL.

**Kuidas on paroolid kaitstud?** bcrypt räsi (cost 12) — parooli ennast ei salvestata. Sisselogimisel võrreldakse räsiga.

**Mis on SQL-süst ja kuidas kaitsed?** Kui kasutaja tekst pannakse otse SQL-lausesse, saab ta lauset muuta
(nt `' OR 1=1 --`). Mina kasutan ainult parameetritega päringuid (`prepare('… WHERE slug = ?').get(slug)`). Test kontrollib seda.

**Mis on CSRF?** Võõras leht saadab sinu brauseri nimel vormi (nt kustutab ekspeditsiooni). Kaitse: igas vormis on
sessiooniga seotud juhuslik token; server kontrollib seda iga POST-päringu juures. Ilma tokenita → 403.

**Kus on saladused?** `.env` failis (sessiooni saladus, admini parool, SMTP). `.env` on `.gitignore`-s; Gitis on ainult `.env.example`.

**Miks serveris valideerimine, kui brauser juba kontrollib?** Brauseri kontrolli saab mööda minna (DevTools, curl).
Server peab kõike ise kontrollima — kasutan zod skeeme, vead näidatakse eesti keeles vormi juures.

**Kuidas pildid optimeeritakse?** Moodulis 2: igast pildist 4 laiust × AVIF + WebP. Admini üleslaadimisel teeb server sama (sharp).

**Git töövoog?** Iga osa eraldi feature-harus, liidetud `main`-i `--no-ff` liitmisega; väikesed käskivas kõneviisis commit'id.

**Kas kasutasid AI-d?** Jah — Claude'i (Anthropic) koodi, piltide ja tekstide jaoks; see on dokumenteeritud (`promptid.md`,
README, commit'ide `Co-Authored-By` rida). Ole valmis näitama, et saad koodist aru: vali iga mooduli kohta üks fail ja
oska seda rida-realt selgitada (nt `moodul4/src/middleware/security.js`, `moodul3/src/js/filters.js`).
