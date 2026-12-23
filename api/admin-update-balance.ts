import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer';

function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return (text || '').replace(/[&<>"']/g, (m) => map[m]);
}

async function sendEmail({
  from,
  to,
  replyTo = 'contact@openbanque.company',
  subject,
  html,
  text
}: {
  from: string;
  to: string;
  replyTo?: string;
  subject: string;
  html: string;
  text: string;
}) {
  const resendApiKey = process.env.RESEND_API_KEY;
  if (resendApiKey) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: replyTo,
        subject,
        html,
        text,
        headers: {
          'List-Unsubscribe': '<mailto:contact@openbanque.company?subject=unsubscribe>',
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
          'X-Entity-Ref-ID': `OB-CR-${Date.now()}`
        }
      })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || 'Resend API failed');
    }
    return { messageId: data.id };
  }

  const smtpUser = process.env.SMTP_USER;
  const smtpPassword = process.env.SMTP_PASSWORD;
  if (!smtpUser || !smtpPassword) {
    throw new Error('No email provider configured');
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.zoho.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user: smtpUser, pass: smtpPassword },
    tls: { rejectUnauthorized: false }
  });

  return await transporter.sendMail({ from, to, replyTo, subject, html, text });
}

interface CreditStrings {
  subject: (amount: string) => string;
  badge: string;
  title: string;
  greeting: string;
  message: (amount: string) => string;
  creditedLabel: string;
  newBalanceLabel: string;
  dateLabel: string;
  refLabel: string;
  cta: string;
  note: string;
  footer: string;
  footerTeam: string;
}

const CREDIT_TRANSLATIONS: Record<string, CreditStrings> = {
  fr: {
    subject: (a) => `Votre compte Open Banque a été crédité (+${a} €)`,
    badge: 'Crédit Confirmé',
    title: 'Votre compte a été crédité',
    greeting: 'Bonjour',
    message: (a) => `Nous avons le plaisir de vous informer qu'un crédit de <strong>+${a} €</strong> vient d'être ajouté à votre compte Open Banque.`,
    creditedLabel: 'Montant crédité',
    newBalanceLabel: 'Nouveau solde disponible',
    dateLabel: 'Date d\'opération',
    refLabel: 'Référence',
    cta: 'Accéder à mon compte',
    note: 'Les fonds sont immédiatement disponibles sur votre tableau de bord.',
    footer: 'Cordialement,',
    footerTeam: 'L\'équipe Open Banque'
  },
  en: {
    subject: (a) => `Your Open Banque account has been credited (+${a} €)`,
    badge: 'Credit Confirmed',
    title: 'Your account has been credited',
    greeting: 'Hello',
    message: (a) => `We are pleased to inform you that a credit of <strong>+${a} €</strong> has been added to your Open Banque account.`,
    creditedLabel: 'Credited amount',
    newBalanceLabel: 'New available balance',
    dateLabel: 'Operation date',
    refLabel: 'Reference',
    cta: 'Access my account',
    note: 'The funds are immediately available on your dashboard.',
    footer: 'Best regards,',
    footerTeam: 'The Open Banque Team'
  },
  es: {
    subject: (a) => `Su cuenta Open Banque ha sido acreditada (+${a} €)`,
    badge: 'Abono Confirmado',
    title: 'Su cuenta ha sido acreditada',
    greeting: 'Hola',
    message: (a) => `Nos complace informarle que se ha añadido un abono de <strong>+${a} €</strong> a su cuenta Open Banque.`,
    creditedLabel: 'Importe acreditado',
    newBalanceLabel: 'Nuevo saldo disponible',
    dateLabel: 'Fecha de operación',
    refLabel: 'Referencia',
    cta: 'Acceder a mi cuenta',
    note: 'Los fondos están disponibles de inmediato en su panel de control.',
    footer: 'Atentamente,',
    footerTeam: 'El equipo Open Banque'
  },
  de: {
    subject: (a) => `Ihrem Open Banque-Konto wurde ein Betrag gutgeschrieben (+${a} €)`,
    badge: 'Gutschrift bestätigt',
    title: 'Ihr Konto wurde gutgeschrieben',
    greeting: 'Hallo',
    message: (a) => `Wir freuen uns, Ihnen mitteilen zu können, dass Ihrem Open Banque-Konto <strong>+${a} €</strong> gutgeschrieben wurden.`,
    creditedLabel: 'Gutgeschriebener Betrag',
    newBalanceLabel: 'Neuer verfügbarer Saldo',
    dateLabel: 'Buchungsdatum',
    refLabel: 'Referenz',
    cta: 'Zum Konto',
    note: 'Der Betrag steht Ihnen ab sofort in Ihrem Dashboard zur Verfügung.',
    footer: 'Mit freundlichen Grüßen,',
    footerTeam: 'Das Open Banque Team'
  },
  it: {
    subject: (a) => `Il tuo conto Open Banque è stato accreditato (+${a} €)`,
    badge: 'Accredito Confermato',
    title: 'Il tuo conto è stato accreditato',
    greeting: 'Ciao',
    message: (a) => `Siamo lieti di informarti che un accredito di <strong>+${a} €</strong> è stato aggiunto al tuo conto Open Banque.`,
    creditedLabel: 'Importo accreditato',
    newBalanceLabel: 'Nuovo saldo disponibile',
    dateLabel: 'Data operazione',
    refLabel: 'Riferimento',
    cta: 'Accedi al conto',
    note: 'I fondi sono immediatamente disponibili nella tua area clienti.',
    footer: 'Cordiali saluti,',
    footerTeam: 'Il team Open Banque'
  },
  pt: {
    subject: (a) => `A sua conta Open Banque foi creditada (+${a} €)`,
    badge: 'Crédito Confirmado',
    title: 'A sua conta foi creditada',
    greeting: 'Olá',
    message: (a) => `Temos o prazer de informar que um crédito de <strong>+${a} €</strong> foi adicionado à sua conta Open Banque.`,
    creditedLabel: 'Montante creditado',
    newBalanceLabel: 'Novo saldo disponível',
    dateLabel: 'Data da operação',
    refLabel: 'Referência',
    cta: 'Aceder à minha conta',
    note: 'Os fundos estão imediatamente disponíveis no seu painel.',
    footer: 'Atenciosamente,',
    footerTeam: 'A equipa Open Banque'
  },
  nl: {
    subject: (a) => `Uw Open Banque-rekening is gecrediteerd (+${a} €)`,
    badge: 'Bijschrijving Bevestigd',
    title: 'Uw rekening is gecrediteerd',
    greeting: 'Hallo',
    message: (a) => `Wij informeren u graag dat er <strong>+${a} €</strong> op uw Open Banque-rekening is bijgeschreven.`,
    creditedLabel: 'Bijgeschreven bedrag',
    newBalanceLabel: 'Nieuw beschikbaar saldo',
    dateLabel: 'Transactiedatum',
    refLabel: 'Referentie',
    cta: 'Ga naar mijn rekening',
    note: 'Het bedrag is direct beschikbaar op uw dashboard.',
    footer: 'Met vriendelijke groet,',
    footerTeam: 'Het Open Banque Team'
  },
  ru: {
    subject: (a) => `Ваш счет Open Banque пополнен (+${a} €)`,
    badge: 'Зачисление подтверждено',
    title: 'Ваш счет пополнен',
    greeting: 'Здравствуйте',
    message: (a) => `Рады сообщить, что на ваш счет Open Banque зачислено <strong>+${a} €</strong>.`,
    creditedLabel: 'Сумма зачисления',
    newBalanceLabel: 'Новый доступный баланс',
    dateLabel: 'Дата операции',
    refLabel: 'Номер операции',
    cta: 'Перейти к счету',
    note: 'Средства сразу доступны в вашем личном кабинете.',
    footer: 'С уважением,',
    footerTeam: 'Команда Open Banque'
  },
  zh: {
    subject: (a) => `您的 Open Banque 账户已入账 (+${a} €)`,
    badge: '入账已确认',
    title: '您的账户已入账',
    greeting: '您好',
    message: (a) => `我们很高兴通知您，您的 Open Banque 账户已收到一笔 <strong>+${a} €</strong> 的入账资金。`,
    creditedLabel: '入账金额',
    newBalanceLabel: '最新可用余额',
    dateLabel: '交易日期',
    refLabel: '参考编号',
    cta: '访问我的账户',
    note: '资金现已在您的账户面板中立即可用。',
    footer: '此致，',
    footerTeam: 'Open Banque 团队'
  },
  ja: {
    subject: (a) => `Open Banque口座に入金がありました (+${a} €)`,
    badge: '入金確認済み',
    title: '口座に入金されました',
    greeting: 'こんにちは',
    message: (a) => `お客様のOpen Banque口座に <strong>+${a} €</strong> が入金されましたことをお知らせいたします。`,
    creditedLabel: '入金額',
    newBalanceLabel: '新しい利用可能残高',
    dateLabel: '取引日',
    refLabel: '参照番号',
    cta: '口座を確認する',
    note: '資金はダッシュボードですぐにご利用いただけます。',
    footer: '敬具',
    footerTeam: 'Open Banqueチーム'
  },
  ar: {
    subject: (a) => `تم إيداع رصيد في حسابك Open Banque (+${a} €)`,
    badge: 'تم تأكيد الإيداع',
    title: 'تم إضافة رصيد إلى حسابك',
    greeting: 'مرحباً',
    message: (a) => `يسعدنا إبلاغك بأنه تمت إضافة مبلغ <strong>+${a} €</strong> إلى حسابك في Open Banque.`,
    creditedLabel: 'المبلغ المضاف',
    newBalanceLabel: 'الرصيد المتاح الجديد',
    dateLabel: 'تاريخ العملية',
    refLabel: 'المرجع',
    cta: 'الدخول إلى حسابي',
    note: 'الأموال متاحة فوراً في لوحة التحكم الخاصة بك.',
    footer: 'مع أطيب التحيات،',
    footerTeam: 'فريق Open Banque'
  },
  no: {
    subject: (a) => `Open Banque-kontoen din er kreditert (+${a} €)`,
    badge: 'Innskudd bekreftet',
    title: 'Kontoen din er kreditert',
    greeting: 'Hei',
    message: (a) => `Vi har gleden av å informere deg om at <strong>+${a} €</strong> er lagt til på din Open Banque-konto.`,
    creditedLabel: 'Kreditert beløp',
    newBalanceLabel: 'Ny tilgjengelig saldo',
    dateLabel: 'Operasjonsdato',
    refLabel: 'Referanse',
    cta: 'Gå til kontoen min',
    note: 'Midlene er umiddelbart tilgjengelige på dashbordet ditt.',
    footer: 'Med vennlig hilsen,',
    footerTeam: 'Open Banque-teamet'
  },
  da: {
    subject: (a) => `Din Open Banque-konto er krediteret (+${a} €)`,
    badge: 'Indbetaling bekræftet',
    title: 'Din konto er krediteret',
    greeting: 'Hej',
    message: (a) => `Vi er glade for at informere dig om, at <strong>+${a} €</strong> er blevet indsat på din Open Banque-konto.`,
    creditedLabel: 'Krediteret beløb',
    newBalanceLabel: 'Ny disponibel saldo',
    dateLabel: 'Dato',
    refLabel: 'Reference',
    cta: 'Gå til min konto',
    note: 'Beløbet er straks tilgængeligt på dit dashboard.',
    footer: 'Med venlig hilsen,',
    footerTeam: 'Open Banque-teamet'
  },
  sk: {
    subject: (a) => `Na váš účet Open Banque bola pripísaná suma (+${a} €)`,
    badge: 'Pripísanie potvrdené',
    title: 'Váš účet bol pripísaný',
    greeting: 'Dobrý deň',
    message: (a) => `S radosťou vám oznamujeme, že na váš účet Open Banque bola pridaná suma <strong>+${a} €</strong>.`,
    creditedLabel: 'Pripísaná suma',
    newBalanceLabel: 'Nový dostupný zostatok',
    dateLabel: 'Dátum operácie',
    refLabel: 'Referencia',
    cta: 'Prejsť na môj účet',
    note: 'Prostriedky sú okamžite k dispozícii na vašom účte.',
    footer: 'S pozdravom,',
    footerTeam: 'Tím Open Banque'
  },
  sl: {
    subject: (a) => `Na vaš račun Open Banque je bil knjižen znesek (+${a} €)`,
    badge: 'Dobroimetje potrjeno',
    title: 'Vaš račun je bil kreditiran',
    greeting: 'Pozdravljeni',
    message: (a) => `Z veseljem vas obveščamo, da je bil na vaš račun Open Banque dodan znesek <strong>+${a} €</strong>.`,
    creditedLabel: 'Knjiženi znesek',
    newBalanceLabel: 'Novo razpoložljivo stanje',
    dateLabel: 'Datum transakcije',
    refLabel: 'Referenca',
    cta: 'Odpri moj račun',
    note: 'Sredstva so takoj na voljo na vaši nadzorni plošči.',
    footer: 'Lep pozdrav,',
    footerTeam: 'Ekipa Open Banque'
  },
  hr: {
    subject: (a) => `Na vaš Open Banque račun uplaćen je iznos (+${a} €)`,
    badge: 'Uplata potvrđena',
    title: 'Vaš račun je kreditiran',
    greeting: 'Pozdrav',
    message: (a) => `S radošću vas obavještavamo da je na vaš Open Banque račun dodan iznos od <strong>+${a} €</strong>.`,
    creditedLabel: 'Uplaćeni iznos',
    newBalanceLabel: 'Novo raspoloživo stanje',
    dateLabel: 'Datum transakcije',
    refLabel: 'Referenca',
    cta: 'Pristupi mom računu',
    note: 'Sredstva su odmah dostupna na vašoj nadzornoj ploči.',
    footer: 'S poštovanjem,',
    footerTeam: 'Open Banque tim'
  },
  fi: {
    subject: (a) => `Open Banque -tilillesi on hyvitetty (+${a} €)`,
    badge: 'Hyvitys vahvistettu',
    title: 'Tilillesi on hyvitetty varoja',
    greeting: 'Hei',
    message: (a) => `Ilmoitamme ilolla, että Open Banque -tilillesi on lisätty <strong>+${a} €</strong>.`,
    creditedLabel: 'Hyvitetty summa',
    newBalanceLabel: 'Uusi käytettävissä oleva saldo',
    dateLabel: 'Tapahtumapäivä',
    refLabel: 'Viite',
    cta: 'Avaa tilini',
    note: 'Varat ovat heti käytettävissäsi hallintapaneelissa.',
    footer: 'Ystävällisin terveisin,',
    footerTeam: 'Open Banque -tiimi'
  },
  ro: {
    subject: (a) => `Contul dvs. Open Banque a fost creditat (+${a} €)`,
    badge: 'Creditare Confirmată',
    title: 'Contul dvs. a fost creditat',
    greeting: 'Bună ziua',
    message: (a) => `Avem plăcerea să vă informăm că un credit de <strong>+${a} €</strong> a fost adăugat în contul dvs. Open Banque.`,
    creditedLabel: 'Suma creditată',
    newBalanceLabel: 'Sold nou disponibil',
    dateLabel: 'Data operațiunii',
    refLabel: 'Referință',
    cta: 'Accesează contul meu',
    note: 'Fondurile sunt disponibile imediat în panoul dvs. de control.',
    footer: 'Cu stimă,',
    footerTeam: 'Echipa Open Banque'
  }
};

function resolveLanguageFromCountry(countryCode?: string): string | null {
  const c = (countryCode || '').toUpperCase();
  const map: Record<string, string> = {
    FR: 'fr', BE: 'fr', CH: 'fr', MC: 'fr', GP: 'fr', GF: 'fr', RE: 'fr', MQ: 'fr', LU: 'fr',
    US: 'en', GB: 'en', CA: 'en', AU: 'en', IE: 'en',
    ES: 'es', MX: 'es', AR: 'es', CO: 'es', CL: 'es', PE: 'es',
    DE: 'de', AT: 'de',
    IT: 'it',
    PT: 'pt', BR: 'pt',
    NL: 'nl',
    RU: 'ru',
    CN: 'zh',
    JP: 'ja',
    SA: 'ar', AE: 'ar', MA: 'ar', DZ: 'ar', TN: 'ar',
    NO: 'no', DK: 'da', SK: 'sk', SI: 'sl', HR: 'hr', FI: 'fi', RO: 'ro'
  };
  return map[c] || null;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { userId, amount, adminId, adminName, description, language } = req.body || {};
  if (!userId || typeof amount !== 'number') {
    return res.status(400).json({ error: 'userId and numeric amount are required' });
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || 'https://qodpfcallckvlxxlhrlc.supabase.co';
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseServiceKey) {
    console.error('Missing SUPABASE_SERVICE_ROLE_KEY');
    return res.status(500).json({ error: 'Server misconfiguration' });
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // 1. Fetch target user to get current balance, name, email, and country_code
    const { data: targetUser, error: userError } = await supabase
      .from('users')
      .select('id, name, email, country_code, balance')
      .eq('id', userId)
      .single();

    if (userError || !targetUser) {
      return res.status(404).json({ error: 'User not found in database' });
    }

    const currentBalance = typeof targetUser.balance === 'string'
      ? parseFloat(targetUser.balance)
      : (Number(targetUser.balance) || 0);

    const newBalance = currentBalance + amount;
    const balanceString = newBalance.toFixed(2);

    // 2. Update user balance in database
    const { error: updateError } = await supabase
      .from('users')
      .update({
        balance: balanceString,
        updated_at: new Date().toISOString()
      })
      .eq('id', userId);

    if (updateError) {
      console.error('Error updating user balance:', updateError);
      return res.status(500).json({ error: 'Failed to update user balance in database' });
    }

    // 3. Create transaction record in database
    const isCredit = amount > 0;
    const { data: transaction, error: txError } = await supabase
      .from('transactions')
      .insert([{
        user_id: userId,
        type: isCredit ? 'CREDIT' : 'DEBIT',
        recipient_name: isCredit ? 'Dépôt Admin' : 'Retrait Admin',
        recipient_bank: 'Open Banque System',
        recipient_iban: 'N/A',
        amount: Math.abs(amount).toFixed(2),
        status: 'COMPLETED'
      }])
      .select()
      .single();

    if (txError) {
      console.error('Error inserting transaction in database:', txError);
      return res.status(500).json({ error: 'Failed to create transaction record: ' + txError.message });
    }

    // 4. Log admin action
    const actionDesc = description || (isCredit
      ? `Crédit de ${Math.abs(amount)} € ajouté au compte.`
      : `Débit de ${Math.abs(amount)} € retiré du compte.`);

    await supabase.from('admin_logs').insert([{
      admin_id: adminId || null,
      admin_name: adminName || 'Super Administrator',
      action_type: 'BALANCE_UPDATE',
      target_user_id: userId,
      target_user_name: targetUser.name,
      description: actionDesc
    }]).then(({ error: logErr }) => {
      if (logErr) console.warn('Admin log warning:', logErr);
    });

    // 5. Send personalized credit notification email (non-blocking) when crediting funds
    let creditEmailSent = false;
    if (isCredit && targetUser.email) {
      try {
        const langKey = (
          resolveLanguageFromCountry(targetUser.country_code) ||
          (typeof language === 'string' && CREDIT_TRANSLATIONS[language.toLowerCase()] ? language.toLowerCase() : null) ||
          'fr'
        );
        const t = CREDIT_TRANSLATIONS[langKey] || CREDIT_TRANSLATIONS.fr;
        const formattedAmount = Math.abs(amount).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        const formattedBalance = newBalance.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        const safeName = escapeHtml(targetUser.name || '');
        const refId = `OB-CR-${(transaction?.id || Date.now().toString()).toString().slice(0, 8).toUpperCase()}`;
        const dateStr = new Date().toLocaleString('fr-FR', { timeZone: 'Europe/Paris' });
        const fromEmail = process.env.FROM_EMAIL || 'Open Banque <contact@openbanque.company>';

        const html = `
          <!DOCTYPE html>
          <html lang="${langKey}">
          <head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${t.subject(formattedAmount)}</title></head>
          <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0f172a; color: #f8fafc;">
            <table role="presentation" style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 36px 16px;" align="center">
                  <table role="presentation" style="max-width: 600px; width: 100%; background-color: #1e293b; border: 1px solid #334155; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 30px -10px rgba(0,0,0,0.55);">
                    <tr>
                      <td style="background: linear-gradient(135deg, #059669 0%, #0d9488 100%); padding: 34px 30px; text-align: center;">
                        <img src="https://www.openbanque.company/logo.png" alt="Open Banque" width="56" height="56" style="display: block; margin: 0 auto 12px auto; border-radius: 14px; border: 2px solid rgba(255,255,255,0.25);" />
                        <div style="font-size: 23px; font-weight: 800; color: #ffffff; letter-spacing: 0.5px;">OPEN <span style="color: #d1fae5;">BANQUE</span></div>
                        <div style="font-size: 12px; color: #a7f3d0; margin-top: 6px; text-transform: uppercase; letter-spacing: 1.5px;">${t.badge}</div>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding: 34px 30px;">
                        <h2 style="margin: 0 0 14px 0; color: #ffffff; font-size: 20px; font-weight: 700;">${t.greeting} ${safeName},</h2>
                        <p style="margin: 0 0 24px 0; color: #cbd5e1; font-size: 15px; line-height: 1.65;">${t.message(formattedAmount)}</p>

                        <div style="background: linear-gradient(135deg, rgba(16,185,129,0.16) 0%, rgba(13,148,136,0.10) 100%); border: 1px solid rgba(16,185,129,0.4); border-radius: 12px; padding: 20px; text-align: center; margin-bottom: 24px;">
                          <div style="font-size: 12px; color: #a7f3d0; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px;">${t.creditedLabel}</div>
                          <div style="font-size: 32px; font-weight: 900; color: #34d399; font-family: 'Courier New', monospace;">+${formattedAmount} €</div>
                        </div>

                        <table role="presentation" style="width: 100%; background-color: #0f172a; border: 1px solid #334155; border-radius: 12px; border-collapse: collapse; margin-bottom: 26px;">
                          <tr>
                            <td style="padding: 13px 18px; border-bottom: 1px solid #1e293b; color: #94a3b8; font-size: 13px;">${t.newBalanceLabel}</td>
                            <td style="padding: 13px 18px; border-bottom: 1px solid #1e293b; color: #ffffff; font-size: 15px; font-weight: 700; text-align: right; font-family: 'Courier New', monospace;">${formattedBalance} €</td>
                          </tr>
                          <tr>
                            <td style="padding: 13px 18px; border-bottom: 1px solid #1e293b; color: #94a3b8; font-size: 13px;">${t.dateLabel}</td>
                            <td style="padding: 13px 18px; border-bottom: 1px solid #1e293b; color: #cbd5e1; font-size: 13px; text-align: right;">${dateStr}</td>
                          </tr>
                          <tr>
                            <td style="padding: 13px 18px; color: #94a3b8; font-size: 13px;">${t.refLabel}</td>
                            <td style="padding: 13px 18px; color: #34d399; font-size: 13px; font-weight: 700; text-align: right; font-family: 'Courier New', monospace;">${refId}</td>
                          </tr>
                        </table>

                        <p style="margin: 0 0 22px 0; color: #94a3b8; font-size: 14px; line-height: 1.6;">${t.note}</p>

                        <div style="text-align: center; margin: 26px 0;">
                          <a href="https://www.openbanque.company" style="display: inline-block; background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: #ffffff; text-decoration: none; padding: 14px 30px; border-radius: 10px; font-weight: 700; font-size: 15px;">${t.cta} →</a>
                        </div>

                        <p style="margin: 26px 0 0 0; color: #64748b; font-size: 13px; line-height: 1.6;">
                          ${t.footer}<br>
                          <strong style="color: #e2e8f0;">${t.footerTeam}</strong>
                        </p>
                      </td>
                    </tr>
                    <tr>
                      <td style="background-color: #0f172a; border-top: 1px solid #334155; padding: 20px 30px; text-align: center; color: #64748b; font-size: 11px; line-height: 1.5;">
                        <p style="margin: 0 0 6px 0;">Open Banque S.A. • Établissement de crédit agréé • 12 Place Vendôme, 75001 Paris, France</p>
                        <p style="margin: 0;">© ${new Date().getFullYear()} Open Banque Corporation • <a href="https://www.openbanque.company" style="color: #10b981; text-decoration: none;">openbanque.company</a></p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </body>
          </html>
        `;

        await sendEmail({
          from: fromEmail,
          to: targetUser.email,
          subject: t.subject(formattedAmount),
          html,
          text: `${t.greeting} ${targetUser.name},\n\n+${formattedAmount} € (${refId})\n${t.newBalanceLabel}: ${formattedBalance} €\n${t.dateLabel}: ${dateStr}\n\n${t.footer}\n${t.footerTeam}`
        });
        creditEmailSent = true;
      } catch (emailErr: any) {
        console.warn('⚠️ Credit notification email skipped (non-blocking):', emailErr.message);
      }
    }

    console.log(`✅ Successfully updated balance for user ${userId} (${targetUser.name}): was ${currentBalance}, added ${amount}, now ${newBalance}, emailSent=${creditEmailSent}`);

    return res.status(200).json({
      success: true,
      newBalance,
      creditEmailSent,
      transaction: transaction ? {
        id: transaction.id,
        userId: transaction.user_id,
        type: transaction.type,
        recipientName: transaction.recipient_name,
        recipientBank: transaction.recipient_bank,
        recipientIban: transaction.recipient_iban,
        amount: parseFloat(transaction.amount),
        date: transaction.created_at,
        status: transaction.status
      } : null
    });
  } catch (err: any) {
    console.error('Error in admin-update-balance:', err);
    return res.status(500).json({ error: err.message || 'Internal error updating balance' });
  }
}
