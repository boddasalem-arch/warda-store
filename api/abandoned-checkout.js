export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { name, phone, items, total } = req.body;

    if (!phone) {
      return res.status(400).json({ error: 'Phone is required' });
    }

    // تنسيق الرقم المصري لرابط واتساب مباشر
    let cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.startsWith('0')) {
      cleanPhone = '2' + cleanPhone;
    } else if (!cleanPhone.startsWith('20')) {
      cleanPhone = '20' + cleanPhone;
    }

    const customerName = name || 'عميل جديد';
    const messageText = encodeURIComponent(
      `أهلاً ${customerName}، لاحظنا إنك بدأت طلب من متجر WARDA ومكملتوش. تحب نساعدك في تأكيد الأوردر؟`
    );
    const whatsappLink = `https://wa.me/${cleanPhone}?text=${messageText}`;

    const telegramText = [
      `🔔 *سلة متروكة جديدة - WARDA*`,
      `👤 *الاسم:* ${customerName}`,
      `📱 *الرقم:* \`${phone}\``,
      total ? `💰 *الإجمالي:* ${total} ج.م` : '',
      items ? `🛍️ *المنتجات:* ${items}` : '',
      ``,
      `💬 [اضغط هنا لمراسلة العميل على واتساب فوراً](${whatsappLink})`
    ].filter(Boolean).join('\n');

    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;

    const tgResponse = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: telegramText,
        parse_mode: 'Markdown',
        disable_web_page_preview: true
      })
    });

    if (!tgResponse.ok) {
      const err = await tgResponse.text();
      return res.status(500).json({ error: err });
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
