# Backend authentication

1. Copy `.env.example` to `.env` and set `MONGODB_URI`, `JWT_SECRET`, `SUPERADMIN_EMAIL`, and `SUPERADMIN_PASSWORD`. Use a random `JWT_SECRET` of at least 32 characters and a superadmin password of 12–128 characters. Keep `.env` private.
2. From this directory, run `npm run seed:superadmin`. The command creates the superadmin or updates that account's name and password from the current environment.
3. Start the API with `npm run dev`. The login page uses `http://localhost:5010` by default; set `VITE_API_URL` in the frontend environment if the API runs elsewhere.

The login endpoint is `POST /api/auth/login`; active superadmin and staff accounts sign in with their email and password. Authenticated sessions use an HTTP-only cookie and can be checked at `GET /api/auth/me`. Public sign-up is disabled.

Staff profiles and access settings are stored in the same `User` collection and managed through the superadmin-only `/api/staff` endpoints. The onboarding password is hashed before storage. The `createSignupCode` field is only saved as a boolean; no code is created or sent.

Run the backend unit tests with `npm test`.
