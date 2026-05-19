const payment = $input.first().json;

if (payment.status !== 'approved') {
  return [
    {
      json: {
        approved: false,
        status: payment.status
      }
    }
  ];
}

const metadata = payment.metadata || {};
const whatsapp = String(metadata.whatsapp || payment.additional_info?.payer?.phone?.number || '').replace(/\D/g, '');
const nome = String(metadata.nome || payment.payer?.first_name || 'colecionador').trim();
const email = String(metadata.email || payment.payer?.email || '').trim();

if (!whatsapp) {
  throw new Error('Pagamento aprovado sem whatsapp em metadata.');
}

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const zapiInstance = process.env.ZAPI_INSTANCE_ID;
const zapiToken = process.env.ZAPI_TOKEN;

if (!supabaseUrl || !supabaseKey || !zapiInstance || !zapiToken) {
  throw new Error('Variaveis SUPABASE_URL, SUPABASE_KEY, ZAPI_INSTANCE_ID e ZAPI_TOKEN sao obrigatorias.');
}

const supabaseHeaders = {
  apikey: supabaseKey,
  Authorization: `Bearer ${supabaseKey}`,
  'Content-Type': 'application/json',
  Prefer: 'resolution=merge-duplicates,return=representation'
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

async function main() {
  const users = await supabase('usuarios?on_conflict=whatsapp', {
    method: 'POST',
    body: JSON.stringify({
      nome,
      whatsapp,
      email: email || null,
      ativo: true
    })
  });

  const user = Array.isArray(users) ? users[0] : users;

  const existingAlbums = await supabase(`albuns?usuario_id=eq.${user.id}&select=*`, {
    method: 'GET'
  });

  let album = existingAlbums[0];
  if (!album) {
    const albums = await supabase('albuns', {
      method: 'POST',
      body: JSON.stringify({
        usuario_id: user.id,
        nome: 'Album Copa 2026'
      })
    });
    album = Array.isArray(albums) ? albums[0] : albums;
  }

  await supabase('sessoes_bot?on_conflict=whatsapp', {
    method: 'POST',
    body: JSON.stringify({
      whatsapp,
      estado: 'menu',
      contexto: {
        usuarioId: user.id,
        albumId: album.id
      },
      updated_at: new Date().toISOString()
    })
  });

  const welcomeMessage = `🎉 *Bem-vindo ao FigurinhaCerta, ${nome}!*

Sua Copa 2026 vai ser muito mais organizada agora! ⚽

Aqui está o que você pode fazer comigo:

📸 *Cadastrar figurinhas* — Me manda uma foto da página do álbum
🔍 *Consultar o que tem/falta* — É só perguntar por país
🔄 *Ver suas repetidas* — Para fazer trocas certeiras

Para começar, me manda uma foto de qualquer página do seu álbum!

_Ou digite_ *AJUDA* _para ver todos os comandos._`;

  const zapiUrl = `https://api.z-api.io/instances/${zapiInstance}/token/${zapiToken}/send-text`;
  const zapiResponse = await fetch(zapiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(process.env.ZAPI_CLIENT_TOKEN ? { 'Client-Token': process.env.ZAPI_CLIENT_TOKEN } : {})
    },
    body: JSON.stringify({
      phone: whatsapp,
      message: welcomeMessage
    })
  });

  if (!zapiResponse.ok) {
    const text = await zapiResponse.text();
    throw new Error(`Z-API boas-vindas: ${zapiResponse.status} ${text}`);
  }

  return [
    {
      json: {
        approved: true,
        usuario_id: user.id,
        album_id: album.id,
        whatsapp
      }
    }
  ];
}

return main();
