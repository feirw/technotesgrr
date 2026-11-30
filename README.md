# technotesgr — Technotes

**Live site:** [www.technotes.gr](https://www.technotes.gr)

Δωρεάν πλατφόρμα προετοιμασίας για τις **Πανελλήνιες Πληροφορικής** (ΑΕΠΠ / Γ΄ Λυκείου). Όλα τα εργαλεία μελέτης και ο οδηγός σχολών είναι ανοιχτά χωρίς λογαριασμό.

**Stack:** React + Vite + TypeScript + Tailwind + Framer Motion. Το frontend είναι PWA (στατικό site). Προαιρετικό FastAPI backend (PostgreSQL) για sync προόδου, προσανατολισμό και metrics.

## Πώς δουλεύει το site

Το μεγαλύτερο μέρος του περιεχομένου είναι **στατικό στο frontend** (JSON, PDFs, generated TypeScript). Δεν χρειάζεσαι backend για quiz, flashcards, οπτικοποιήσεις, σχολές ή παλιά θέματα.

Η **σύνδεση χρηστών είναι απενεργοποιημένη** στο μενού. Πρόοδος quiz / flashcards / study timer μένει στο `localStorage`. Αν κάποιος είναι συνδεδεμένος, το ίδιο state συγχρονίζεται στο `/api/progress/{key}`.

Η φόρμα επικοινωνίας στην αρχική είναι επίσης απενεργοποιημένη. Επικοινωνία μέσω [Instagram](https://instagram.com/technotesgr) / Discord.

## Quick start

### Frontend

Χρειάζεται [Bun](https://bun.sh) (ή `npm` / `pnpm` με τα ίδια scripts).

```bash
cd frontend
bun install
cp .env.example .env   # προαιρετικό
bun run dev
```

Dev server: **http://localhost:5173** (το Vite κάνει proxy το `/api` στο `127.0.0.1:8001`).

```bash
bun run format   # πριν από PR
bun run build    # production build → frontend/build
```

### Backend (προαιρετικό)

Χρειάζεται μόνο για auth, sync προόδου, υποβολή προσανατολισμού, leaderboard, contact και AI endpoints.

```bash
cd backend
python -m venv env
# Windows: env\Scripts\activate
# macOS/Linux: source env/bin/activate
pip install -r requirements.txt
cp .env.example .env
python server.py
```

API: **http://localhost:8001** · Python 3.12 (`runtime.txt`).

## Features

Μενού: **Προετοιμασία** · **Σχολές** · Ανακοινώσεις · FAQ.

### Προετοιμασία (πριν τις Πανελλήνιες)

| Σελίδα | Path | Τι κάνει |
|--------|------|----------|
| Quiz | `/quiz` | Κεφάλαια ύλης από `src/data/quizzes/`. Συνέχεια από την πρώτη αναπάντητη. |
| Flashcards | `/flashcards` | Κεφάλαια από `src/data/flashcards/`. |
| Μεθοδολογίες | `/methodologies` | Σημειώσεις / παραδείγματα ΑΕΠΠ. |
| Δομές δεδομένων | `/domes-dedomenon` | Interactive visualizer: δέντρα, BST, λίστες, γράφοι. |
| Παλιά θέματα | `/paliathemata` | PDFs (κανονικές, επαναληπτικές, ΟΕΦΕ, τράπεζα θεμάτων). |
| Αλγόριθμοι | `/algorithms` | Προσομοίωση ταξινόμησης / αναζήτησης σε ψευδοκώδικα ΓΛΩΣΣΑΣ. |
| Progress Tracker | `/progress-tracker` | Checklist ύλης (τοπικά). |
| Study Timer | `/study-timer` | Χρόνος μελέτης και ημερήσιος στόχος. |
| Διερμηνευτής ΓΛΩΣΣΑΣ | `/gloglossa` | Link στο [didactics.gr/glossa](https://www.didactics.gr/glossa). |
| Σχολικά βιβλία | `/vivlia` | PDF βιβλίο μαθητή + συμπληρωματικό υλικό. |

Η παλιά ενότητα **Ασκήσεις** (`/askiseis`) ανακατευθύνει στην αρχική.

### Σχολές (μετά τις Πανελλήνιες)

| Σελίδα | Path | Τι κάνει |
|--------|------|----------|
| Σχολές | `/sxoles` | Κατάλογος τμημάτων 4ου πεδίου: αναζήτηση, βάσεις, πρόγραμμα σπουδών, καριέρες, σύγκριση μαθημάτων (`?view=compare`). |
| Συντελεστές | `/syntelestes-sxolon` | Συντελεστές 2026. |
| Υπολογισμός μορίων | `/ypologismos-morion` | Μόρια + ΕΒΕ από βαθμούς. |
| Μηχανογραφικό (πρόβα) | `/mixanografiko` | Πρόχειρη σειρά προτίμησης (τοπικά). |
| Αντιστοιχίες | `/antistoixies-sxolon` | Αντίστοιχα τμήματα για μετεγγραφές. |
| Μετεγγραφές | `/meteggrafes` | FAQ μετεγγραφών. |
| Προσανατολισμός | `/prosanatolismos` | Ερωτηματολόγιο καριέρας. |
| Προσανατολισμός Πληροφορικής | `/prosanatolismos-pliroforikis` | Ρόλοι CS + link στο cscareerpath. |
| ΣΑΕΚ | `/saek` | Πληροφορίες ΔΥΠΑ ΣΑΕΚ. |

Προγράμματα σπουδών: `frontend/src/data/curricula/` (generated) και mapping στο `schoolCurricula.ts`. Καριέρες: `frontend/src/data/careers/`. Νέο curriculum:

```bash
python scripts/generate_<school>_curriculum.py
```

### Άλλες σελίδες

- `/` αρχική · `/about` · `/announcements` · `/faq`
- `/privacy-policy` · `/data`
- Light / dark theme (`starr.png` / `sun.png`)
- Discord, Instagram, TikTok, LinkedIn, YouTube στο footer

## Environment

### Frontend (`frontend/.env`)

| Variable | Description |
|----------|-------------|
| `VITE_BACKEND_URL` | Production API (π.χ. Render). Στο localhost χρησιμοποιείται το Vite proxy αν δεν οριστεί. |
| `VITE_SUPABASE_URL` | URL του Supabase project (Auth). |
| `VITE_SUPABASE_ANON_KEY` | Publishable (anon) key του Supabase — δημόσιο, προστατεύεται από RLS. |
| `VITE_SITE_URL` | Canonical URL για τα links των email (προαιρετικό στο localhost). |
| `VITE_GA_MEASUREMENT_ID` | Google Analytics (προαιρετικό). |

### Backend (`backend/.env`)

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL |
| `JWT_SECRET_KEY` | Auth (ενεργό στο API, όχι στο UI) |
| `GEMINI_API_KEY` | Chat / AI corrector (χωρίς frontend σελίδα αυτή τη στιγμή) |
| `GEMINI_MODEL` | Default: `gemini-2.5-flash` |
| `PORT` | Default: `8001` |
| `CORS_ORIGINS` | Extra origins (comma-separated). Το `server.py` επιτρέπει ήδη `.gr` / `.com` + local. |
| `SMTP_*`, `CONTACT_RECEIVER_EMAIL` | Email για contact / reset password (αν ρυθμιστούν) |

Πλήρης λίστα: `backend/.env.example`.

## Backend API (όταν τρέχει)

Χρήσιμα από το τρέχον UI:

- `GET /api/health`
- `GET` / `PUT /api/progress/{key}` — sync quiz, flashcards, timer
- `POST /api/quiz/submit` · `GET /api/leaderboard`
- `POST /api/career-orientation/submit` · `GET /api/career-orientation/result`
- `POST /api/metrics/web-vitals`

Υπάρχουν ακόμα, **χωρίς UI**: `POST /api/chat`, `POST /api/correct` (διορθωτής ΑΕΠΠ με OCR + RAG). Knowledge base:

```bash
python scripts/build_corrector_knowledge.py
```

## Σύνδεση χρηστών (Supabase Auth)

Οι σελίδες `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/verify-email`, `/verify-otp` και `/account`
χρησιμοποιούν το Supabase Auth (`frontend/src/lib/auth/authService.ts`). Οι κωδικοί (bcrypt), τα sessions και η
επιβεβαίωση email ζουν στο `auth.users`· τα στοιχεία προφίλ στον πίνακα `public.profiles` (RLS: κάθε χρήστης βλέπει
και αλλάζει μόνο το δικό του), που τον γεμίζει trigger στη βάση σε κάθε εγγραφή (`supabase/migrations/`).

### Ρύθμιση στο Supabase dashboard (Authentication)

1. **URL Configuration**: Site URL = `https://www.technotes.gr` και στα *Redirect URLs* τα
   `http://localhost:5173/**` και `https://www.technotes.gr/**`.
2. **Sign In / Providers → Email**: το **Confirm email** πρέπει να είναι **ενεργό**. Αν είναι ανενεργό, οποιοσδήποτε
   μπορεί να φτιάξει λογαριασμό με οποιοδήποτε email χωρίς επιβεβαίωση. Προαιρετικά ελάχιστο μήκος κωδικού 8 και
   απαίτηση για πεζά, κεφαλαία, αριθμούς και σύμβολα (όπως ο έλεγχος στη φόρμα).
3. **Email με Resend** (χωρίς αυτό το Supabase στέλνει μόνο σε μέλη της ομάδας σου και με πολύ χαμηλό όριο):
   1. Στο [Resend](https://resend.com/domains) πρόσθεσε το domain `technotes.gr` και βάλε στο DNS του domain τα
      records που δείχνει (SPF, DKIM). Περίμενε να γίνει **Verified**.
   2. Resend → *API Keys* → δημιούργησε key με δικαίωμα *Sending access* για αυτό το domain.
   3. Supabase → *Authentication → Emails → SMTP Settings* → ενεργοποίησε το **Custom SMTP**:
      Sender email `no-reply@technotes.gr`, Sender name `Technotes`, Host `smtp.resend.com`, Port `465`,
      Username `resend`, Password = το API key του Resend.
      (Εναλλακτικά: Resend → *Integrations → Supabase*, που τα ρυθμίζει αυτόματα.)
   4. Supabase → *Authentication → Rate Limits*: το όριο αποστολής email με custom SMTP ξεκινά από 30 την ώρα·
      ανέβασέ το ανάλογα με την κίνηση.
4. **Email templates**: *Authentication → Emails → Templates*. Επικόλλησε το περιεχόμενο των αρχείων από
   `supabase/email-templates/` και όρισε το θέμα:

   | Template | Αρχείο | Subject |
   |----------|--------|---------|
   | Confirm sign up | `confirmation.html` | `Επιβεβαίωσε το email σου \| Technotes` |
   | Reset password | `recovery.html` | `Επαναφορά κωδικού \| Technotes` |

   Το template επιβεβαίωσης περιέχει και τον 6ψήφιο κωδικό (`{{ .Token }}`) για το «Εισαγωγή κωδικού» όταν το email
   ανοίγει σε άλλη συσκευή. Κράτα το *Email OTP expiration* στα 3600 δευτερόλεπτα (1 ώρα), όπως γράφει το email.

### Τοπική δοκιμή

Στο `frontend/.env` βάλε `VITE_SITE_URL=http://localhost:5173`, τρέξε `bun dev` και κάνε εγγραφή με πραγματικό email.
Αν δεν έχει στηθεί ακόμα το Resend, το Supabase θα στείλει μόνο σε email μελών της ομάδας του project.

### Σύνδεση με Google και Apple

Τα κουμπιά «Συνέχεια με Google / Apple» χρησιμοποιούν το OAuth του Supabase (`signInWithProvider` και η σελίδα
`/auth/callback`). Ο χρήστης πηγαίνει στον πάροχο, γυρνά στο Supabase και από εκεί στο `/auth/callback`, όπου το
PKCE code ανταλλάσσεται με session. Το URL επιστροφής των παρόχων είναι πάντα
`https://<project-ref>.supabase.co/auth/v1/callback` (για αυτό το project: `https://lviaexpkqasrszktbvcf.supabase.co/auth/v1/callback`).

Πρέπει να είναι στα Redirect URLs (Authentication → URL Configuration) τα `http://localhost:5173/**` και
`https://www.technotes.gr/**`, που καλύπτουν και το `/auth/callback`.

**Google**
1. Google Cloud Console → *Google Auth Platform* (OAuth consent screen): όνομα εφαρμογής, email υποστήριξης, authorized
   domains `technotes.gr` και `lviaexpkqasrszktbvcf.supabase.co`. Στο τέλος πάτα *Publish app* (αλλιώς συνδέονται μόνο
   test users).
2. *Clients → Create client → Web application*. Authorized JavaScript origins: `https://www.technotes.gr` και
   `http://localhost:5173`. Authorized redirect URIs: το Supabase callback URL από πάνω.
3. Αντίγραψε Client ID και Client secret στο Supabase → *Authentication → Sign In / Providers → Google*, ενεργοποίησε και Save.

**Apple** (χρειάζεται Apple Developer account, 99$/έτος)
1. developer.apple.com → *Identifiers*: φτιάξε **App ID** (π.χ. `gr.technotes.app`) με ενεργό *Sign in with Apple* και μετά
   **Services ID** (π.χ. `gr.technotes.web`). Στο Services ID ενεργοποίησε *Sign in with Apple* → Configure: Domain
   `lviaexpkqasrszktbvcf.supabase.co`, Return URL το Supabase callback URL.
2. *Keys* → νέο key με *Sign in with Apple* (κατεβαίνει αρχείο `AuthKey_XXXXXXXXXX.p8`, κράτα το ασφαλές). Σημείωσε το
   **Key ID** και το **Team ID** (πάνω δεξιά στην κονσόλα).
3. Φτιάξε το client secret (JWT) με το εργαλείο της σελίδας
   [Supabase: Sign in with Apple](https://supabase.com/docs/guides/auth/social-sign-in/auth-apple) (δουλεύει τοπικά στον
   browser, όχι σε Safari) με Services ID, Team ID, Key ID και το `.p8`.
4. Supabase → *Providers → Apple*: Client IDs = το **Services ID**, Secret Key = το JWT. Enable και Save.
5. *Services → Sign in with Apple for Email Communication*: δήλωσε το domain/email αποστολής ώστε να φτάνουν τα emails
   και σε χρήστες που κρύβουν το email τους (Hide My Email).

⚠️ Το Apple secret **λήγει κάθε 6 μήνες**: βάλε υπενθύμιση να φτιάχνεις νέο JWT, αλλιώς το Apple login θα σταματήσει.

Οι χρήστες OAuth παίρνουν το όνομά τους από τον πάροχο (`full_name`, trigger στη βάση). Το email τους θεωρείται
επιβεβαιωμένο από τον πάροχο. Αν υπάρχει ήδη λογαριασμός με το ίδιο επιβεβαιωμένο email, το Supabase τον συνδέει
αυτόματα με την ταυτότητα Google/Apple.

Το FastAPI (`/api/auth/*`) και το `fastify-backend/` (better-auth) δεν χρησιμοποιούνται πια από το login του UI.

## Project structure

```
backend/                 FastAPI (server.py, database, Gemini)
frontend/
  src/
    pages/public/        Home, FAQ, announcements, legal
    pages/private/       Quiz, schools, visualizers, calculators
    features/dsv/        Data-structure visualizer
    features/algo-viz/   Algorithm simulator
    data/                quizzes, flashcards, schools, curricula, careers
    layouts/             Nav, theme, footer
    utils/               apiClient, backendUrl, moria, synced storage
scripts/                 Curriculum generators, sitemap, OG images
```

## Deploy

- **Frontend:** static (`frontend/build`). Vercel: root `vercel.json` (Bun install + SPA rewrite).
- **Backend:** Render / αντίστοιχο (`Procfile`: uvicorn). CORS για `technotes.gr` / `technotesgr.gr` / `technotesgr.com`.
- CI στο `main`: `bun run build` του frontend (`.github/workflows/frontend.yml`).

## Development notes

- Quiz/flashcards δένονται στο bundle στο build (`import.meta.glob`) — χωρίς round trip στο API.
- `apiFetch` δοκιμάζει same-origin proxy στο localhost και `VITE_BACKEND_URL` σε production.
- Lazy routes + code-split chunks (schools / curricula / PDF).
- DB schema στο backend γίνεται idempotent init στο startup.

## Contributing

Δες [CONTRIBUTING.md](CONTRIBUTING.md). Issues και PRs καλοδεχούμενα. Ευπάθειες: [SECURITY.md](SECURITY.md).

## Acknowledgements

- [ABSanthosh](https://github.com/ABSanthosh) — αρχική ιδέα flashcards σε React.
- [didactics.gr](https://www.didactics.gr/glossa) — διερμηνευτής ΓΛΩΣΣΑΣ και παλιά θέματα
