# Installation

Install Node.js 22+, clone the repository, and run `npm ci`. Copy `.env.example` to `.env` and replace every placeholder. Run `npm run build`, then `npm start`. For local development use `npm run dev`.

The web server must be reachable at `APP_URL` from Discord’s OAuth flow; use an HTTPS tunnel only for local experimentation, never as a permanent production endpoint.
