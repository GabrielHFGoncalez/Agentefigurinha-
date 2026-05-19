# FigurinhaCerta

Kit construtivo do produto **FigurinhaCerta**, conforme o guia anexado:

- Landing page estatica para deploy gratuito na Vercel.
- Schema SQL do Supabase para usuarios, albuns, figurinhas, catalogo e sessoes do bot.
- Workflow N8N importavel para:
  - criar preferencia de pagamento no Mercado Pago;
  - receber webhook de pagamento aprovado;
  - criar usuario e album no Supabase;
  - enviar boas-vindas via Z-API;
  - receber mensagens/fotos do WhatsApp;
  - processar fotos com OpenAI GPT-4o mini;
  - responder consultas por pais, repetidas e comandos de ajuda.
- Documentacao de deploy e checklist de lancamento.

## Estrutura

```text
.
├── index.html
├── obrigado.html
├── vercel.json
├── .env.example
├── supabase/
│   └── schema.sql
├── n8n/
│   ├── checkout-preference.js
│   ├── figurinhacerta-workflow.json
│   ├── mercado-pago-approved-payment.js
│   └── whatsapp-handler.js
└── docs/
    ├── deploy.md
    └── growth.md
```

## Como executar

1. Rode `supabase/schema.sql` no SQL Editor do Supabase.
2. Importe `n8n/figurinhacerta-workflow.json` no N8N.
3. Configure as variaveis do `.env.example` no ambiente do N8N/Railway.
4. Publique este repositorio na Vercel.
5. Ajuste `window.FIGURINHACERTA_CONFIG.checkoutWebhookUrl` em `index.html` para a URL publica do webhook `criar-preferencia` do N8N.
6. Configure os webhooks:
   - Mercado Pago: `https://SEU-N8N.railway.app/webhook/mp-pagamento`
   - Z-API: `https://SEU-N8N.railway.app/webhook/whatsapp`

Detalhes operacionais completos estao em [`docs/deploy.md`](docs/deploy.md).
