# AGENTS.md

## Cursor Cloud specific instructions

### Project Overview

FigurinhaCerta is a WhatsApp bot product for FIFA World Cup 2026 sticker album management. It consists of:

- **Static landing page** (`index.html`, `obrigado.html`) — deployed on Vercel, served locally via `npx serve`
- **N8N workflow automation** (`n8n/` directory) — business logic lives in N8N code nodes; the workflow JSON is imported into a Railway-hosted N8N instance
- **Supabase PostgreSQL schema** (`supabase/schema.sql`) — defines users, albums, stickers, catalog, and bot sessions

### Running Locally

```bash
npm run dev        # serves static files on http://localhost:3000
npm run lint       # lints n8n/ JS code nodes with ESLint
npm run lint:fix   # auto-fix lint issues
```

### Key Caveats

- The N8N code nodes (`n8n/*.js`) use top-level `return` statements because they run inside N8N's function wrapper. ESLint is configured with `globalReturn: true` to handle this.
- The checkout form on `index.html` calls a webhook URL configured in `window.FIGURINHACERTA_CONFIG.checkoutWebhookUrl`. Without a running N8N instance, the form will show an error — this is expected in local dev.
- There is no build step. The site is static HTML/CSS with inline JavaScript.
- External services (Mercado Pago, Z-API, OpenAI, Supabase) require API keys configured as env vars in the N8N/Railway environment (see `.env.example`).

### File Structure

| Path | Purpose |
|------|---------|
| `index.html` | Landing page with checkout form |
| `obrigado.html` | Post-payment thank-you page |
| `vercel.json` | Vercel routing/headers config |
| `n8n/*.js` | N8N code node implementations |
| `n8n/figurinhacerta-workflow.json` | Importable N8N workflow |
| `supabase/schema.sql` | Database schema DDL |
| `docs/deploy.md` | Full deployment guide |
| `docs/growth.md` | Growth/marketing playbook |
