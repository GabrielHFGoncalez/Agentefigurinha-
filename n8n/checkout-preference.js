const body = $input.first().json.body || $input.first().json;
const baseUrl = process.env.PUBLIC_BASE_URL || 'https://figurinhacerta.com.br';

const nome = String(body.nome || '').trim();
const telefone = String(body.telefone || body.whatsapp || '').replace(/\D/g, '');
const email = String(body.email || '').trim();

if (!nome || !telefone) {
  throw new Error('Nome e telefone sao obrigatorios para criar o checkout.');
}

return [
  {
    json: {
      items: [
        {
          title: 'FigurinhaCerta - Acesso Vitalicio',
          quantity: 1,
          unit_price: 9.9,
          currency_id: 'BRL'
        }
      ],
      payer: {
        email: email || undefined,
        phone: {
          number: telefone
        }
      },
      back_urls: {
        success: `${baseUrl}/obrigado`,
        pending: `${baseUrl}/obrigado`,
        failure: baseUrl
      },
      auto_return: 'approved',
      notification_url: `${process.env.N8N_PUBLIC_URL || 'https://SEU-N8N.railway.app'}/webhook/mp-pagamento`,
      metadata: {
        whatsapp: telefone,
        nome,
        email
      }
    }
  }
];
