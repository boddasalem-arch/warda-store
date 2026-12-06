export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  try {
    const {
      fullName,
      phone,
      country,
      governorate,
      city,
      items,
      total,
      message
    } = req.body || {};

    if (!phone) {
      return res.status(400).json({ ok: false, error: 'Phone is required' });
    }

    // Normalize Egyptian / international phone digits for WhatsApp Cloud API
    let normalizedPhone = String(phone).replace(/\D/g, '');
    if (normalizedPhone.startsWith('01') && normalizedPhone.length === 11) {
      normalizedPhone = `2${normalizedPhone}`;
    }

    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;

    const itemsSummary = Array.isArray(items) && items.length
      ? items.map((i) => `${i.title} x${i.qty}`).join(', ')
      : 'your WARDA order';

    const autoMessageText =
      message ||
      `Hi ${fullName || 'there'} from WARDA ✨ We saw you started your order (${itemsSummary}) ` +
      `for ${city || ''}, ${governorate || ''} (${country || 'Egypt'}) — Total EGP ${Number(total || 0).toLocaleString()}. ` +
      `Reply here if you need any help completing your order!`;

    if (!phoneNumberId || !accessToken) {
      return res.status(200).json({
        ok: true,
        queued: true,
        note: 'Set WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_ACCESS_TOKEN in Vercel Environment Variables to send live Cloud API messages.',
        previewMessage: autoMessageText
      });
    }

    const waRes = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: normalizedPhone,
        type: 'text',
        text: {
          preview_url: false,
          body: autoMessageText
        }
      })
    });

    const data = await waRes.json().catch(() => ({}));
    if (!waRes.ok) {
      return res.status(waRes.status).json({ ok: false, error: data });
    }

    return res.status(200).json({ ok: true, data });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}
