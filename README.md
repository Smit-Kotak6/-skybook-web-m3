# SkyBook — Flight Search, Booking & Check-in Platform (`WEB-M3`)

## 1. Project Title and PS Code
- **Project Title:** SkyBook — Precision Aviation & Seamless Journeys
- **PS Code:** `WEB-M3` (Track: Full Stack Web Development — Project Agamotto Round 2)

## 2. Team Name and Member Details
- **Team Name:** `<Your Team Name>`
- **Member 1 (Member A — Booking Engine & Payments):** `smit` | Reg No: `20253143` | Branch: `cs` | Year: `2nd`
- **Member 2 (Member B — Trips, Admin Operations & Data):** `<dhruv>` | Reg No: `20253125` | Branch: `cs` | Year: `2nd`

## 3. Problem Understanding and Proposed Solution
- **Problem:** Flight reservation and airline operations workflows often suffer from seat-selection race conditions, inconsistent persistence across page reloads, opaque multi-leg split itineraries, and lack of real-time disruption/cancellation handling for both passengers and airline staff.
- **Proposed Solution:** SkyBook (`WEB-M3`) is a full-stack flight search, seat-reservation, checkout, and airline operations web application backed by a relational SQLite database (via Prisma):
  - **Passenger Experience:** Search direct and split-ticket routes, inspect 30-day fare calendars, set fare alerts and receive notifications, lock seats with database conflict detection (`409`), complete test-mode checkout, view/download boarding passes/tickets, and manage or cancel trips with full persistence across refreshes (`F5`).
  - **Airline Operations (Admin):** View live flight loads and gate manifests, verify passenger boarding via Gate QR scan, schedule new flights, preview cancellation impact (affected passengers, connections, and refund exposure), and execute flight cancellations with automatic rebooking offers and passenger notifications.

## 4. Tech Stack, Libraries, APIs and Datasets Used
- **Frontend & UI:** HTML5, CSS3, Vanilla JavaScript modules (`public/js/*`), Next.js App Router (`src/app/*`), Tailwind CSS (CDN), Lucide Icons (CDN), Google Fonts (`Cormorant Garamond`, `Plus Jakarta Sans`, `JetBrains Mono`).
- **Backend & Database:** Next.js Route Handlers (`src/app/api/*`), Prisma ORM (`prisma@6`, `@prisma/client@6`), SQLite (`dev.db`).
- **Authentication, Payments & Documents:** `jose` (signed JWT session cookies), `bcryptjs` (password hashing), `zod` (validation), `razorpay` (test-mode order creation & HMAC-SHA256 signature verification with simulated fallback), `pdfkit` & `qrcode` (ticket/boarding pass generation).
- **Dataset:** Deterministic local aviation dataset generated via `prisma/data/generate.js` and seeded via `prisma/seed.js` (6 Indian/international airports, multiple airlines and routes, 46 days of scheduled flights from `2026-12-01` to `2027-01-15`, seat maps, and demo accounts). No external third-party flight dataset was used.


## 6. Setup and Run Instructions
1. **Install dependencies:**
   ```bash
   npm installpplication/deploying) for more details.
