# HunarProof AI — Frontend

React + TypeScript + Vite + Tailwind CSS. *Turning Practical Skills into Verifiable Evidence.*

## Run
```bash
npm install
cp .env.example .env   # VITE_API_BASE_URL, default http://127.0.0.1:5050
npm run dev            # http://localhost:5173
npm test               # vitest
npm run build          # type-check + production build
npm run lint
```
The backend API is expected at `VITE_API_BASE_URL` with routes under `/api` and a bearer token stored in `localStorage` (`hunarproof_token`).

## Routes
`/` landing · `/login` · `/register` (worker/assessor) · `/app/dashboard`, `/app/profile`, `/app/evidence`, `/app/evidence/new`, `/app/evidence/:id`, `/app/mapping`, `/app/gaps`, `/app/portfolio` (worker) · `/app/assessor`, `/app/assessor/cases/:id` (assessor/admin) · `/app/admin` (admin) · `/app/standards`, `/app/settings` (all roles) · `*` 404. Role guards redirect each user to their own home.

HunarProof AI is not affiliated with NAVTTC/NVQF; demo standards are labelled; AI output does not certify competence — a human assessor decides.
