const input = $input.first().json;
const body = input.body || input;

const phone = String(body.phone || body.whatsapp || body.senderPhone || '').replace(/\D/g, '');
const message = String(body.message || body.text?.message || body.text || '').trim();
const normalizedMessage = message.toLowerCase();
const type = body.type || (body.imageUrl || body.image?.imageUrl ? 'image' : 'text');
const imageUrl = body.imageUrl || body.image?.imageUrl || body.image?.url || body.mediaUrl;

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const zapiInstance = process.env.ZAPI_INSTANCE_ID;
const zapiToken = process.env.ZAPI_TOKEN;

if (!phone) throw new Error('Webhook Z-API recebido sem phone.');
if (!supabaseUrl || !supabaseKey || !zapiInstance || !zapiToken) {
  throw new Error('Configure SUPABASE_URL, SUPABASE_KEY, ZAPI_INSTANCE_ID e ZAPI_TOKEN.');
}

const supabaseHeaders = {
  apikey: supabaseKey,
  Authorization: `Bearer ${supabaseKey}`,
  'Content-Type': 'application/json'
};

async function supabase(path, options = {}) {
  const response = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    ...options,
    headers: {
      ...supabaseHeaders,
      ...(options.headers || {})
    }
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Supabase ${path}: ${response.status} ${text}`);
  }

  if (response.status === 204) return null;
  return response.json();
}

async function sendZapi(endpoint, payload) {
  const response = await fetch(`https://api.z-api.io/instances/${zapiInstance}/token/${zapiToken}/${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(process.env.ZAPI_CLIENT_TOKEN ? { 'Client-Token': process.env.ZAPI_CLIENT_TOKEN } : {})
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Z-API ${endpoint}: ${response.status} ${text}`);
  }
}

async function sendText(text) {
  await sendZapi('send-text', {
    phone,
    message: text
  });
}

async function sendButtons(text, buttons) {
  await sendZapi('send-button-list', {
    phone,
    message: text,
    buttonList: {
      buttons: buttons.map((button) => ({
        id: button.id,
        label: button.text
      }))
    }
  });
}

async function sendCountryList(countries) {
  await sendZapi('send-option-list', {
    phone,
    title: '🌎 Escolha o País',
    buttonLabel: 'Ver países',
    sections: [
      {
        title: 'Países da Copa 2026',
        rows: countries.map((country) => ({
          id: country.codigo,
          title: `${country.flag || '🏳️'} ${country.nome}`
        }))
      }
    ]
  });
}

async function updateSession(state, context) {
  await supabase('sessoes_bot?on_conflict=whatsapp', {
    method: 'POST',
    headers: {
      Prefer: 'resolution=merge-duplicates,return=representation'
    },
    body: JSON.stringify({
      whatsapp: phone,
      estado: state,
      contexto: context,
      updated_at: new Date().toISOString()
    })
  });
}

const defaultCountries = [
  { nome: 'Brasil', codigo: 'BRA', flag: '🇧🇷' },
  { nome: 'Argentina', codigo: 'ARG', flag: '🇦🇷' },
  { nome: 'França', codigo: 'FRA', flag: '🇫🇷' },
  { nome: 'Alemanha', codigo: 'DEU', flag: '🇩🇪' },
  { nome: 'Espanha', codigo: 'ESP', flag: '🇪🇸' },
  { nome: 'Portugal', codigo: 'POR', flag: '🇵🇹' },
  { nome: 'Inglaterra', codigo: 'ENG', flag: '🏴' },
  { nome: 'Itália', codigo: 'ITA', flag: '🇮🇹' }
];

async function getCountries() {
  const rows = await supabase('catalogo?select=pais,codigo_pais&order=pais.asc', {
    method: 'GET'
  });

  const byCode = new Map();
  for (const row of rows || []) {
    if (!byCode.has(row.codigo_pais)) {
      byCode.set(row.codigo_pais, {
        nome: row.pais,
        codigo: row.codigo_pais,
        flag: ''
      });
    }
  }

  return byCode.size > 0 ? [...byCode.values()] : defaultCountries;
}

function findCountry(countries) {
  return countries.find((country) => {
    return (
      normalizedMessage.includes(country.nome.toLowerCase()) ||
      normalizedMessage.includes(country.codigo.toLowerCase()) ||
      normalizedMessage === country.codigo.toLowerCase()
    );
  });
}

async function showMenu(context) {
  await updateSession('menu', context);
  await sendButtons(
    `🏠 *Menu FigurinhaCerta*

Escolha uma opção ou digite o que você precisa:

📸 *Cadastrar figurinhas* — envie uma foto da página
🔍 *Consultar por país* — exemplo: Brasil ou BRA
🔄 *Repetidas* — veja figurinhas para troca`,
    [
      { id: 'cadastrar_figurinhas', text: '📸 Cadastrar figurinhas' },
      { id: 'consultar_figurinhas', text: '🔍 Consultar figurinhas' },
      { id: 'repetidas', text: '🔄 Ver repetidas' }
    ]
  );
}

async function showRepeated(context) {
  const repeated = await supabase(
    `figurinhas?album_id=eq.${context.albumId}&repetidas=gt.0&select=numero,pais,repetidas&order=pais.asc`,
    { method: 'GET' }
  );

  if (!repeated.length) {
    await sendText('Você ainda não tem figurinhas repetidas cadastradas. Quando tiver, eu listo aqui para facilitar suas trocas.');
    return;
  }

  const lines = repeated.map((item) => `• ${item.numero} (${item.pais}) - ${item.repetidas}x`);
  await sendText(`🔄 *Suas repetidas*\n\n${lines.join('\n')}`);
}

async function startPhotoRegistration(context) {
  await updateSession('aguardando_foto', context);
  await sendText('Perfeito! Me mande uma *foto* da página do álbum 📸\n\nTire a foto de perto e com boa iluminação.');
}

async function upsertSticker(context, numero, pais, colada = true, repetidas = 0) {
  await supabase('figurinhas?on_conflict=album_id,numero', {
    method: 'POST',
    headers: {
      Prefer: 'resolution=merge-duplicates,return=representation'
    },
    body: JSON.stringify({
      album_id: context.albumId,
      numero,
      pais,
      colada,
      repetidas
    })
  });
}

function parseAiJson(content) {
  const clean = String(content || '')
    .replace(/```json/g, '')
    .replace(/```/g, '')
    .trim();
  return JSON.parse(clean);
}

async function handlePhoto(context) {
  if (!imageUrl) {
    await sendText('Por favor, mande uma *foto* da página do álbum 📸');
    return;
  }

  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY nao configurada.');
  }

  const imageResponse = await fetch(imageUrl);
  const imageBuffer = await imageResponse.arrayBuffer();
  const base64 = Buffer.from(imageBuffer).toString('base64');

  const aiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: {
                url: `data:image/jpeg;base64,${base64}`
              }
            },
            {
              type: 'text',
              text: `Esta é uma foto de páginas de um álbum de figurinhas da Copa do Mundo 2026.

Identifique e liste TODOS os números/códigos das figurinhas que estão COLADAS (presentes) nesta página.

Retorne APENAS um JSON no formato:
{
  "pais": "nome do país da página",
  "figurinhas_coladas": ["BRA-1", "BRA-2", "BRA-3"],
  "total_encontradas": 8
}

Se não conseguir identificar claramente, retorne:
{ "erro": "imagem não legível" }`
            }
          ]
        }
      ],
      max_tokens: 500
    })
  });

  if (!aiResponse.ok) {
    const text = await aiResponse.text();
    throw new Error(`OpenAI Vision: ${aiResponse.status} ${text}`);
  }

  const result = await aiResponse.json();
  const parsed = parseAiJson(result.choices?.[0]?.message?.content);

  if (parsed.erro) {
    await sendText('Ops! Não consegui ler bem a imagem 😕\n\nTente tirar uma foto mais próxima e com boa iluminação, ou cadastre manualmente digitando o número da figurinha.');
    return;
  }

  const stickers = parsed.figurinhas_coladas || [];
  for (const numero of stickers) {
    await upsertSticker(context, numero, parsed.pais, true, 0);
  }

  await updateSession('menu', context);
  await sendButtons(
    `✅ *${parsed.total_encontradas || stickers.length} figurinhas cadastradas!*

*${parsed.pais}*: ${stickers.join(', ')}

Quer cadastrar outra página?`,
    [
      { id: 'enviar_outra_foto', text: '📸 Enviar outra foto' },
      { id: 'consultar_agora', text: '🔍 Consultar álbum' }
    ]
  );
}

async function consultCountry(context) {
  const countries = await getCountries();
  const country = findCountry(countries);

  if (!country) {
    await updateSession('aguardando_pais', context);
    await sendCountryList(countries.slice(0, 48));
    return;
  }

  const catalog = await supabase(
    `catalogo?codigo_pais=eq.${country.codigo}&select=numero,pais,codigo_pais&order=numero.asc`,
    { method: 'GET' }
  );
  const stickers = await supabase(
    `figurinhas?album_id=eq.${context.albumId}&pais=eq.${encodeURIComponent(country.nome)}&select=numero,pais,colada,repetidas&order=numero.asc`,
    { method: 'GET' }
  );

  const glued = stickers.filter((sticker) => sticker.colada);
  const repeated = stickers.filter((sticker) => Number(sticker.repetidas || 0) > 0);
  const gluedNumbers = new Set(glued.map((sticker) => sticker.numero));
  const missing = catalog.length
    ? catalog.filter((sticker) => !gluedNumbers.has(sticker.numero)).map((sticker) => sticker.numero)
    : [];

  const missingBlock = catalog.length
    ? missing.length > 0
      ? `*Faltam:*\n${missing.join(', ')}`
      : '🏆 *País completo!*'
    : '*Catálogo ainda não carregado para este país.*';

  const repeatedBlock = repeated.length
    ? `\n\n*Repetidas:*\n${repeated.map((sticker) => `${sticker.numero}(${sticker.repetidas}x)`).join(', ')}`
    : '';

  const response = `${country.flag || '🏳️'} *${country.nome}*

✅ Coladas: ${glued.length}
❌ Faltando: ${catalog.length ? missing.length : 'catalogo pendente'}
🔄 Repetidas: ${repeated.length}

${missingBlock}${repeatedBlock}`;

  await updateSession('visualizando_time', {
    ...context,
    paisAtual: country.codigo
  });

  await sendButtons(response, [
    { id: 'cadastrar_figurinha', text: '➕ Cadastrar Figurinha' },
    { id: 'consultar_outro_time', text: '🔄 Consultar Outro Time' },
    { id: 'menu_principal', text: '🏠 Menu Principal' }
  ]);
}

async function ensureCustomer() {
  const users = await supabase(`usuarios?whatsapp=eq.${phone}&ativo=eq.true&select=*`, {
    method: 'GET'
  });

  if (!users.length) {
    await sendText('Oi! Para usar o FigurinhaCerta, compre seu acesso vitalício por R$9,90 na landing page: https://figurinhacerta.com.br');
    return null;
  }

  const user = users[0];
  let albums = await supabase(`albuns?usuario_id=eq.${user.id}&select=*`, {
    method: 'GET'
  });

  if (!albums.length) {
    albums = await supabase('albuns', {
      method: 'POST',
      headers: {
        Prefer: 'return=representation'
      },
      body: JSON.stringify({
        usuario_id: user.id,
        nome: 'Album Copa 2026'
      })
    });
  }

  const album = albums[0];
  const sessions = await supabase(`sessoes_bot?whatsapp=eq.${phone}&select=*`, {
    method: 'GET'
  });
  const session = sessions[0] || {
    estado: 'inicio',
    contexto: {}
  };

  return {
    user,
    album,
    state: session.estado || 'inicio',
    context: {
      ...(session.contexto || {}),
      usuarioId: user.id,
      albumId: album.id
    }
  };
}

async function main() {
  const customer = await ensureCustomer();
  if (!customer) {
    return [{ json: { ok: true, action: 'purchase_required' } }];
  }

  const context = customer.context;
  const command = normalizedMessage || String(body.buttonId || body.id || '').toLowerCase();

  if (type === 'image' || customer.state === 'aguardando_foto') {
    await handlePhoto(context);
  } else if (command.includes('ajuda') || command.includes('menu') || command === 'menu_principal') {
    await showMenu(context);
  } else if (command.includes('cadastrar') || command.includes('foto') || command === 'enviar_outra_foto') {
    await startPhotoRegistration(context);
  } else if (command.includes('repetida')) {
    await showRepeated(context);
  } else if (command.includes('consultar') || command === 'consultar_agora' || customer.state === 'aguardando_pais') {
    await consultCountry(context);
  } else {
    await consultCountry(context);
  }

  return [
    {
      json: {
        ok: true,
        phone,
        state: customer.state
      }
    }
  ];
}

return main();
