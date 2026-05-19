# Deploy do FigurinhaCerta

Este documento transforma o guia construtivo em passos operacionais para subir a landing page,
o banco Supabase, o checkout Mercado Pago, o bot WhatsApp via Z-API e a automacao N8N no Railway.

## 1. Supabase

1. Crie um projeto em <https://supabase.com>.
2. Abra **SQL Editor**.
3. Execute o arquivo [`../supabase/schema.sql`](../supabase/schema.sql).
4. Em **Settings > API**, copie:
   - `SUPABASE_URL`
   - `SUPABASE_KEY`
5. Preencha o catalogo da Copa 2026 na tabela `catalogo` com, no minimo:
   - `pais`
   - `codigo_pais`
   - `numero`
   - `nome_jogador`
   - `posicao`

> O bot funciona sem catalogo completo, mas consultas de "faltando" ficam marcadas como
> "catalogo pendente" ate que as figurinhas oficiais sejam carregadas.

## 2. Railway + N8N

1. Crie uma conta em <https://railway.app>.
2. Faça deploy do template oficial do N8N.
3. Configure as variaveis de ambiente:

```bash
PUBLIC_BASE_URL=https://figurinhacerta.com.br
N8N_PUBLIC_URL=https://SEU-N8N.railway.app
ZAPI_INSTANCE_ID=xxx
ZAPI_TOKEN=xxx
ZAPI_CLIENT_TOKEN=xxx
SUPABASE_URL=xxx
SUPABASE_KEY=xxx
OPENAI_API_KEY=xxx
MP_ACCESS_TOKEN=xxx
```

4. Importe [`../n8n/figurinhacerta-workflow.json`](../n8n/figurinhacerta-workflow.json).
5. Ative o workflow.
6. Confirme que os webhooks publicos estao disponiveis:
   - `https://SEU-N8N.railway.app/webhook/criar-preferencia`
   - `https://SEU-N8N.railway.app/webhook/mp-pagamento`
   - `https://SEU-N8N.railway.app/webhook/whatsapp`

## 3. Vercel

1. Crie um projeto em <https://vercel.com>.
2. Conecte este repositorio.
3. Publique a raiz do projeto.
4. Em [`../index.html`](../index.html), ajuste:

```js
window.FIGURINHACERTA_CONFIG = {
  checkoutWebhookUrl: "https://SEU-N8N.railway.app/webhook/criar-preferencia"
};
```

5. A URL de sucesso do checkout aponta para `/obrigado`.

## 4. Mercado Pago

1. Crie ou acesse sua conta em <https://www.mercadopago.com.br>.
2. Abra **Suas integracoes > Credenciais**.
3. Copie o access token de producao para `MP_ACCESS_TOKEN`.
4. Configure o webhook:
   - Evento: pagamentos
   - URL: `https://SEU-N8N.railway.app/webhook/mp-pagamento`
5. Faça uma compra de teste de R$9,90 pela landing page.

## 5. Z-API

1. Crie uma conta em <https://z-api.io>.
2. Crie uma instancia.
3. Conecte o WhatsApp Business via QR Code.
4. Configure o webhook:
   - URL: `https://SEU-N8N.railway.app/webhook/whatsapp`
5. Copie para o Railway:
   - `ZAPI_INSTANCE_ID`
   - `ZAPI_TOKEN`
   - `ZAPI_CLIENT_TOKEN`, se exigido pela conta.

## 6. Fluxo de validacao

Execute estes testes antes do go-live:

- [ ] Landing page abre no dominio final.
- [ ] Formulario cria preferencia no Mercado Pago.
- [ ] Checkout redireciona para `/obrigado`.
- [ ] Webhook `mp-pagamento` recebe pagamento aprovado.
- [ ] Usuario e album sao criados no Supabase.
- [ ] Mensagem de boas-vindas chega no WhatsApp.
- [ ] Usuario cadastrado envia `AJUDA` e recebe o menu.
- [ ] Usuario envia foto e a OpenAI retorna JSON valido.
- [ ] Figurinhas coladas sao gravadas em `figurinhas`.
- [ ] Consulta por pais retorna coladas, faltantes e repetidas.
- [ ] Comando `repetidas` lista figurinhas com `repetidas > 0`.
