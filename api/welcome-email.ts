import type { VercelRequest, VercelResponse } from '@vercel/node';
import nodemailer from 'nodemailer';

// Helper function to escape HTML to prevent XSS
function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, (m) => map[m]);
}

// Helper to send email via Resend API or Nodemailer
async function sendEmail({
  from,
  to,
  replyTo,
  subject,
  html,
  text
}: {
  from: string;
  to: string | string[];
  replyTo?: string;
  subject: string;
  html: string;
  text: string;
}) {
  const resendApiKey = process.env.RESEND_API_KEY;

  if (resendApiKey) {
    const toArray = Array.isArray(to) ? to : [to];
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from,
        to: toArray,
        reply_to: replyTo || 'contact@openbanque.company',
        subject,
        html,
        text,
        headers: {
          'List-Unsubscribe': '<mailto:contact@openbanque.company?subject=unsubscribe>',
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
          'X-Entity-Ref-ID': `OB-WEL-${Date.now()}`
        }
      })
    });

    const data = await res.json();
    if (!res.ok) {
      console.error('❌ Resend API welcome error:', data);
      throw new Error(data.message || 'Resend API failed');
    }
    return { messageId: data.id };
  }

  // Fallback to Nodemailer
  const smtpUser = process.env.SMTP_USER;
  const smtpPassword = process.env.SMTP_PASSWORD;
  if (!smtpUser || !smtpPassword) {
    throw new Error('No email provider configured. Please set RESEND_API_KEY or SMTP credentials.');
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.zoho.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user: smtpUser, pass: smtpPassword },
    tls: { rejectUnauthorized: false }
  });

  return await transporter.sendMail({
    from,
    to: Array.isArray(to) ? to.join(', ') : to,
    replyTo,
    subject,
    html,
    text
  });
}

// Translations for welcome email (to be replaced with translations.ts import if needed)
const WELCOME_EMAIL_TRANSLATIONS: Record<string, Record<string, string>> = {
  fr: {
    subject: 'Bienvenue chez Open Banque - Votre compte a été créé avec succès',
    greeting: 'Bonjour',
    title: 'Bienvenue chez Open Banque !',
    message1: 'Félicitations ! Votre compte Open Banque a été créé avec succès.',
    message2: 'Vous pouvez maintenant accéder à votre espace client et profiter de tous nos services bancaires innovants.',
    message3: 'Voici quelques informations importantes concernant votre compte :',
    accountCreated: 'Votre compte a été créé avec succès',
    nextSteps: 'Prochaines étapes',
    nextStepsDesc: 'Connectez-vous à votre compte pour commencer à utiliser nos services.',
    loginButton: 'Se connecter',
    support: 'Besoin d\'aide ?',
    supportDesc: 'Notre équipe est là pour vous accompagner. N\'hésitez pas à nous contacter si vous avez des questions.',
    footer: 'Cordialement,',
    footerTeam: 'L\'équipe Open Banque',
    footerNote: 'Cet email a été envoyé automatiquement. Veuillez ne pas répondre à cet email.'
  },
  en: {
    subject: 'Welcome to Open Banque - Your account has been successfully created',
    greeting: 'Hello',
    title: 'Welcome to Open Banque!',
    message1: 'Congratulations! Your Open Banque account has been successfully created.',
    message2: 'You can now access your client area and enjoy all our innovative banking services.',
    message3: 'Here are some important information about your account:',
    accountCreated: 'Your account has been successfully created',
    nextSteps: 'Next Steps',
    nextStepsDesc: 'Log in to your account to start using our services.',
    loginButton: 'Log in',
    support: 'Need Help?',
    supportDesc: 'Our team is here to assist you. Feel free to contact us if you have any questions.',
    footer: 'Best regards,',
    footerTeam: 'The Open Banque Team',
    footerNote: 'This email was sent automatically. Please do not reply to this email.'
  },
  es: {
    subject: 'Bienvenido a Open Banque - Su cuenta ha sido creada con éxito',
    greeting: 'Hola',
    title: '¡Bienvenido a Open Banque!',
    message1: '¡Felicitaciones! Su cuenta de Open Banque ha sido creada con éxito.',
    message2: 'Ahora puede acceder a su área de cliente y disfrutar de todos nuestros servicios bancarios innovadores.',
    message3: 'Aquí hay información importante sobre su cuenta:',
    accountCreated: 'Su cuenta ha sido creada con éxito',
    nextSteps: 'Próximos pasos',
    nextStepsDesc: 'Inicie sesión en su cuenta para comenzar a usar nuestros servicios.',
    loginButton: 'Iniciar sesión',
    support: '¿Necesita ayuda?',
    supportDesc: 'Nuestro equipo está aquí para ayudarle. No dude en contactarnos si tiene alguna pregunta.',
    footer: 'Saludos cordiales,',
    footerTeam: 'El equipo de Open Banque',
    footerNote: 'Este correo electrónico fue enviado automáticamente. Por favor, no responda a este correo.'
  },
  de: {
    subject: 'Willkommen bei Open Banque - Ihr Konto wurde erfolgreich erstellt',
    greeting: 'Hallo',
    title: 'Willkommen bei Open Banque!',
    message1: 'Herzlichen Glückwunsch! Ihr Open Banque-Konto wurde erfolgreich erstellt.',
    message2: 'Sie können jetzt auf Ihren Kundenbereich zugreifen und alle unsere innovativen Bankdienstleistungen nutzen.',
    message3: 'Hier sind wichtige Informationen zu Ihrem Konto:',
    accountCreated: 'Ihr Konto wurde erfolgreich erstellt',
    nextSteps: 'Nächste Schritte',
    nextStepsDesc: 'Melden Sie sich in Ihrem Konto an, um unsere Dienstleistungen zu nutzen.',
    loginButton: 'Anmelden',
    support: 'Brauchen Sie Hilfe?',
    supportDesc: 'Unser Team steht Ihnen zur Verfügung. Kontaktieren Sie uns gerne, wenn Sie Fragen haben.',
    footer: 'Mit freundlichen Grüßen,',
    footerTeam: 'Das Open Banque Team',
    footerNote: 'Diese E-Mail wurde automatisch gesendet. Bitte antworten Sie nicht auf diese E-Mail.'
  },
  it: {
    subject: 'Benvenuto in Open Banque - Il tuo account è stato creato con successo',
    greeting: 'Ciao',
    title: 'Benvenuto in Open Banque!',
    message1: 'Congratulazioni! Il tuo account Open Banque è stato creato con successo.',
    message2: 'Ora puoi accedere alla tua area clienti e godere di tutti i nostri servizi bancari innovativi.',
    message3: 'Ecco alcune informazioni importanti sul tuo account:',
    accountCreated: 'Il tuo account è stato creato con successo',
    nextSteps: 'Prossimi passi',
    nextStepsDesc: 'Accedi al tuo account per iniziare a utilizzare i nostri servizi.',
    loginButton: 'Accedi',
    support: 'Hai bisogno di aiuto?',
    supportDesc: 'Il nostro team è qui per assisterti. Non esitare a contattarci se hai domande.',
    footer: 'Cordiali saluti,',
    footerTeam: 'Il team Open Banque',
    footerNote: 'Questa email è stata inviata automaticamente. Si prega di non rispondere a questa email.'
  },
  pt: {
    subject: 'Bem-vindo ao Open Banque - Sua conta foi criada com sucesso',
    greeting: 'Olá',
    title: 'Bem-vindo ao Open Banque!',
    message1: 'Parabéns! Sua conta Open Banque foi criada com sucesso.',
    message2: 'Agora você pode acessar sua área de cliente e desfrutar de todos os nossos serviços bancários inovadores.',
    message3: 'Aqui estão algumas informações importantes sobre sua conta:',
    accountCreated: 'Sua conta foi criada com sucesso',
    nextSteps: 'Próximos passos',
    nextStepsDesc: 'Faça login em sua conta para começar a usar nossos serviços.',
    loginButton: 'Fazer login',
    support: 'Precisa de ajuda?',
    supportDesc: 'Nossa equipe está aqui para ajudá-lo. Sinta-se à vontade para nos contatar se tiver alguma dúvida.',
    footer: 'Atenciosamente,',
    footerTeam: 'A equipe Open Banque',
    footerNote: 'Este e-mail foi enviado automaticamente. Por favor, não responda a este e-mail.'
  },
  nl: {
    subject: 'Welkom bij Open Banque - Uw account is succesvol aangemaakt',
    greeting: 'Hallo',
    title: 'Welkom bij Open Banque!',
    message1: 'Gefeliciteerd! Uw Open Banque-account is succesvol aangemaakt.',
    message2: 'U kunt nu toegang krijgen tot uw klantenruimte en genieten van al onze innovatieve bankdiensten.',
    message3: 'Hier is belangrijke informatie over uw account:',
    accountCreated: 'Uw account is succesvol aangemaakt',
    nextSteps: 'Volgende stappen',
    nextStepsDesc: 'Log in op uw account om onze diensten te gebruiken.',
    loginButton: 'Inloggen',
    support: 'Hulp nodig?',
    supportDesc: 'Ons team staat klaar om u te helpen. Neem gerust contact met ons op als u vragen heeft.',
    footer: 'Met vriendelijke groet,',
    footerTeam: 'Het Open Banque Team',
    footerNote: 'Deze e-mail is automatisch verzonden. Gelieve niet te antwoorden op deze e-mail.'
  },
  ru: {
    subject: 'Добро пожаловать в Open Banque - Ваш счет успешно создан',
    greeting: 'Здравствуйте',
    title: 'Добро пожаловать в Open Banque!',
    message1: 'Поздравляем! Ваш счет Open Banque успешно создан.',
    message2: 'Теперь вы можете получить доступ к своей клиентской зоне и пользоваться всеми нашими инновационными банковскими услугами.',
    message3: 'Вот важная информация о вашем счете:',
    accountCreated: 'Ваш счет успешно создан',
    nextSteps: 'Следующие шаги',
    nextStepsDesc: 'Войдите в свой аккаунт, чтобы начать пользоваться нашими услугами.',
    loginButton: 'Войти',
    support: 'Нужна помощь?',
    supportDesc: 'Наша команда готова помочь вам. Не стесняйтесь обращаться к нам, если у вас есть вопросы.',
    footer: 'С уважением,',
    footerTeam: 'Команда Open Banque',
    footerNote: 'Это письмо было отправлено автоматически. Пожалуйста, не отвечайте на это письмо.'
  },
  zh: {
    subject: '欢迎加入 Open Banque - 您的账户已成功创建',
    greeting: '您好',
    title: '欢迎加入 Open Banque！',
    message1: '恭喜！您的 Open Banque 账户已成功创建。',
    message2: '您现在可以访问您的客户区域并享受我们所有创新的银行服务。',
    message3: '以下是您账户的重要信息：',
    accountCreated: '您的账户已成功创建',
    nextSteps: '下一步',
    nextStepsDesc: '登录您的账户以开始使用我们的服务。',
    loginButton: '登录',
    support: '需要帮助？',
    supportDesc: '我们的团队随时为您提供帮助。如果您有任何问题，请随时与我们联系。',
    footer: '此致敬礼，',
    footerTeam: 'Open Banque 团队',
    footerNote: '此邮件是自动发送的。请不要回复此邮件。'
  },
  ja: {
    subject: 'Open Banqueへようこそ - アカウントが正常に作成されました',
    greeting: 'こんにちは',
    title: 'Open Banqueへようこそ！',
    message1: 'おめでとうございます！Open Banqueアカウントが正常に作成されました。',
    message2: 'これで、クライアントエリアにアクセスし、革新的な銀行サービスをすべて利用できます。',
    message3: 'アカウントに関する重要な情報は以下のとおりです：',
    accountCreated: 'アカウントが正常に作成されました',
    nextSteps: '次のステップ',
    nextStepsDesc: 'アカウントにログインして、サービスを利用し始めてください。',
    loginButton: 'ログイン',
    support: 'サポートが必要ですか？',
    supportDesc: '私たちのチームがサポートいたします。ご質問がございましたら、お気軽にお問い合わせください。',
    footer: '敬具、',
    footerTeam: 'Open Banqueチーム',
    footerNote: 'このメールは自動送信されました。このメールに返信しないでください。'
  },
  ar: {
    subject: 'مرحباً بك في Open Banque - تم إنشاء حسابك بنجاح',
    greeting: 'مرحباً',
    title: 'مرحباً بك في Open Banque!',
    message1: 'تهانينا! تم إنشاء حساب Open Banque الخاص بك بنجاح.',
    message2: 'يمكنك الآن الوصول إلى مساحة العميل والاستمتاع بجميع خدماتنا المصرفية المبتكرة.',
    message3: 'إليك بعض المعلومات المهمة حول حسابك:',
    accountCreated: 'تم إنشاء حسابك بنجاح',
    nextSteps: 'الخطوات التالية',
    nextStepsDesc: 'قم بتسجيل الدخول إلى حسابك لبدء استخدام خدماتنا.',
    loginButton: 'تسجيل الدخول',
    support: 'تحتاج إلى مساعدة؟',
    supportDesc: 'فريقنا هنا لمساعدتك. لا تتردد في الاتصال بنا إذا كان لديك أي أسئلة.',
    footer: 'مع أطيب التحيات،',
    footerTeam: 'فريق Open Banque',
    footerNote: 'تم إرسال هذا البريد الإلكتروني تلقائياً. يرجى عدم الرد على هذا البريد الإلكتروني.'
  },
  no: {
    subject: 'Velkommen til Open Banque - Kontoen din er opprettet',
    greeting: 'Hei',
    title: 'Velkommen til Open Banque!',
    message1: 'Gratulerer! Din Open Banque-konto er nå opprettet.',
    message2: 'Du kan nå logge inn i kundeportalen din og dra nytte av alle våre moderne banktjenester.',
    message3: 'Her er viktig informasjon om kontoen din:',
    accountCreated: 'Kontoen din er opprettet',
    nextSteps: 'Neste steg',
    nextStepsDesc: 'Logg inn på kontoen din for å begynne å bruke tjenestene våre.',
    loginButton: 'Logg inn',
    support: 'Trenger du hjelp?',
    supportDesc: 'Teamet vårt er her for å hjelpe deg. Ta gjerne kontakt hvis du har spørsmål.',
    footer: 'Med vennlig hilsen,',
    footerTeam: 'Open Banque-teamet',
    footerNote: 'Denne e-posten ble sendt automatisk. Vennligst ikke svar direkte på den.'
  },
  da: {
    subject: 'Velkommen til Open Banque - Din konto er oprettet',
    greeting: 'Hej',
    title: 'Velkommen til Open Banque!',
    message1: 'Tillykke! Din Open Banque-konto er blevet oprettet.',
    message2: 'Du kan nu få adgang til dit kundeområde og benytte alle vores innovative banktjenester.',
    message3: 'Her er vigtig information om din konto:',
    accountCreated: 'Din konto er oprettet',
    nextSteps: 'Næste skridt',
    nextStepsDesc: 'Log ind på din konto for at begynde at bruge vores tjenester.',
    loginButton: 'Log ind',
    support: 'Har du brug for hjælp?',
    supportDesc: 'Vores team står klar til at hjælpe dig. Kontakt os gerne, hvis du har spørgsmål.',
    footer: 'Med venlig hilsen,',
    footerTeam: 'Open Banque-teamet',
    footerNote: 'Denne e-mail er sendt automatisk. Besvar venligst ikke denne e-mail.'
  },
  sk: {
    subject: 'Vitajte v Open Banque - Váš účet bol úspešne vytvorený',
    greeting: 'Dobrý deň',
    title: 'Vitajte v Open Banque!',
    message1: 'Blahoželáme! Váš účet Open Banque bol úspešne vytvorený.',
    message2: 'Teraz máte prístup do svojej klientskej zóny a môžete využívať všetky naše moderné bankové služby.',
    message3: 'Tu sú dôležité informácie o vašom účte:',
    accountCreated: 'Váš účet bol úspešne vytvorený',
    nextSteps: 'Ďalšie kroky',
    nextStepsDesc: 'Prihláste sa do svojho účtu a začnite využívať naše služby.',
    loginButton: 'Prihlásiť sa',
    support: 'Potrebujete pomoc?',
    supportDesc: 'Náš tím je tu pre vás. V prípade otázok nás neváhajte kontaktovať.',
    footer: 'S pozdravom,',
    footerTeam: 'Tím Open Banque',
    footerNote: 'Tento e-mail bol odoslaný automaticky. Prosím, neodpovedajte naň.'
  },
  sl: {
    subject: 'Dobrodošli v Open Banque - Vaš račun je bil uspešno ustvarjen',
    greeting: 'Pozdravljeni',
    title: 'Dobrodošli v Open Banque!',
    message1: 'Čestitamo! Vaš račun Open Banque je bil uspešno ustvarjen.',
    message2: 'Zdaj lahko dostopate do svojega uporabniškega računa in uporabljate vse naše sodobne bančne storitve.',
    message3: 'Tukaj so pomembne informacije o vašem računu:',
    accountCreated: 'Vaš račun je bil uspešno ustvarjen',
    nextSteps: 'Naslednji koraki',
    nextStepsDesc: 'Prijavite se v svoj račun, da začnete uporabljati naše storitve.',
    loginButton: 'Prijava',
    support: 'Potrebujete pomoč?',
    supportDesc: 'Naša ekipa vam je na voljo. Če imate kakršna koli vprašanja, nas kontaktirajte.',
    footer: 'Lep pozdrav,',
    footerTeam: 'Ekipa Open Banque',
    footerNote: 'To e-poštno sporočilo je bilo poslano samodejno.'
  },
  hr: {
    subject: 'Dobrodošli u Open Banque - Vaš račun je uspješno kreiran',
    greeting: 'Pozdrav',
    title: 'Dobrodošli u Open Banque!',
    message1: 'Čestitamo! Vaš Open Banque račun je uspješno kreiran.',
    message2: 'Sada možete pristupiti svojoj klijentskoj zoni i koristiti sve naše moderne bankarske usluge.',
    message3: 'Ovdje su važne informacije o vašem računu:',
    accountCreated: 'Vaš račun je uspješno kreiran',
    nextSteps: 'Sljedeći koraci',
    nextStepsDesc: 'Prijavite se na svoj račun kako biste počeli koristiti naše usluge.',
    loginButton: 'Prijava',
    support: 'Trebate pomoć?',
    supportDesc: 'Naš tim je ovdje za vas. Slobodno nam se obratite ako imate pitanja.',
    footer: 'S poštovanjem,',
    footerTeam: 'Open Banque tim',
    footerNote: 'Ovaj e-mail je poslan automatski.'
  },
  fi: {
    subject: 'Tervetuloa Open Banque -palveluun - Tilisi on luotu',
    greeting: 'Hei',
    title: 'Tervetuloa Open Banque -palveluun!',
    message1: 'Onnittelut! Open Banque -tilisi on luotu onnistuneesti.',
    message2: 'Voit nyt kirjautua asiakasalueellesi ja käyttää kaikkia innovatiivisia pankkipalveluitamme.',
    message3: 'Tässä on tärkeitä tietoja tilistäsi:',
    accountCreated: 'Tilisi on luotu onnistuneesti',
    nextSteps: 'Seuraavat vaiheet',
    nextStepsDesc: 'Kirjaudu tilillesi aloittaaksesi palveluidemme käytön.',
    loginButton: 'Kirjaudu sisään',
    support: 'Tarvitsetko apua?',
    supportDesc: 'Tiimimme on täällä sinua varten. Ota rohkeasti yhteyttä, jos sinulla on kysyttävää.',
    footer: 'Ystävällisin terveisin,',
    footerTeam: 'Open Banque -tiimi',
    footerNote: 'Tämä sähköposti lähetettiin automaattisesti.'
  },
  ro: {
    subject: 'Bun venit la Open Banque - Contul dvs. a fost creat cu succes',
    greeting: 'Bună ziua',
    title: 'Bun venit la Open Banque!',
    message1: 'Felicitări! Contul dvs. Open Banque a fost creat cu succes.',
    message2: 'Acum puteți accesa zona de client și vă puteți bucura de toate serviciile noastre bancare moderne.',
    message3: 'Iată câteva informații importante despre contul dvs.:',
    accountCreated: 'Contul dvs. a fost creat cu succes',
    nextSteps: 'Următorii pași',
    nextStepsDesc: 'Conectați-vă la contul dvs. pentru a începe să utilizați serviciile noastre.',
    loginButton: 'Conectare',
    support: 'Aveți nevoie de ajutor?',
    supportDesc: 'Echipa noastră este aici pentru a vă sprijini. Nu ezitați să ne contactați dacă aveți întrebări.',
    footer: 'Cu stimă,',
    footerTeam: 'Echipa Open Banque',
    footerNote: 'Acest email a fost trimis automat.'
  }
};

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { name, email, language = 'fr' } = req.body;

    // Validate required fields
    if (!name || !email) {
      return res.status(400).json({ 
        error: 'Missing required fields',
        required: ['name', 'email']
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    // Get translations (default to French if language not found)
    const langKey = typeof language === 'string' ? language.toLowerCase() : 'fr';
    const t = WELCOME_EMAIL_TRANSLATIONS[langKey] || WELCOME_EMAIL_TRANSLATIONS['fr'];

    const fromEmail = process.env.FROM_EMAIL || 'Open Banque <contact@openbanque.company>';
    const adminEmail = process.env.ADMIN_ALERT_EMAIL || 'contact@openbanque.company';

    // Escape user input to prevent XSS
    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);

    const clientHtml = `
      <!DOCTYPE html>
      <html lang="${langKey}">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${t.subject}</title>
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0f172a; color: #f8fafc;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 36px 16px; text-align: center;">
              <table role="presentation" style="max-width: 600px; width: 100%; margin: 0 auto; background-color: #1e293b; border: 1px solid #334155; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 30px -10px rgba(0, 0, 0, 0.55); text-align: left;">
                <!-- Brand Header with PNG Logo -->
                <tr>
                  <td style="background: linear-gradient(135deg, #059669 0%, #0d9488 100%); padding: 36px 30px; text-align: center;">
                    <img src="https://www.openbanque.company/logo.png" alt="Open Banque" width="56" height="56" style="display: block; margin: 0 auto 12px auto; border-radius: 14px; border: 2px solid rgba(255,255,255,0.25);" />
                    <div style="font-size: 24px; font-weight: 800; color: #ffffff; letter-spacing: 0.6px; margin-bottom: 6px;">
                      OPEN <span style="color: #d1fae5;">BANQUE</span>
                    </div>
                    <h1 style="margin: 0; color: #ecfdf5; font-size: 20px; font-weight: 700;">${t.title}</h1>
                  </td>
                </tr>
                
                <!-- Content -->
                <tr>
                  <td style="padding: 36px 30px;">
                    <p style="margin: 0 0 18px 0; color: #ffffff; font-size: 17px; font-weight: 700; line-height: 1.5;">
                      ${t.greeting} ${safeName},
                    </p>
                    
                    <p style="margin: 0 0 16px 0; color: #cbd5e1; font-size: 15px; line-height: 1.65;">
                      ${t.message1}
                    </p>
                    
                    <p style="margin: 0 0 26px 0; color: #cbd5e1; font-size: 15px; line-height: 1.65;">
                      ${t.message2}
                    </p>
                    
                    <!-- Account Created Box -->
                    <div style="background-color: rgba(16, 185, 129, 0.12); border: 1px solid rgba(16, 185, 129, 0.35); border-left: 4px solid #10b981; padding: 18px 20px; border-radius: 10px; margin: 26px 0;">
                      <p style="margin: 0; color: #6ee7b7; font-size: 15px; font-weight: 700;">
                        ✓ ${t.accountCreated}
                      </p>
                    </div>
                    
                    <!-- Next Steps -->
                    <div style="margin: 28px 0;">
                      <h2 style="margin: 0 0 10px 0; color: #ffffff; font-size: 18px; font-weight: 700;">
                        ${t.nextSteps}
                      </h2>
                      <p style="margin: 0 0 22px 0; color: #94a3b8; font-size: 15px; line-height: 1.6;">
                        ${t.nextStepsDesc}
                      </p>
                      <a href="https://www.openbanque.company" style="display: inline-block; background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: #ffffff; text-decoration: none; padding: 14px 30px; border-radius: 10px; font-weight: 700; font-size: 15px;">
                        ${t.loginButton} →
                      </a>
                    </div>
                    
                    <!-- Support Section -->
                    <div style="background-color: #0f172a; border: 1px solid #334155; padding: 18px 20px; border-radius: 10px; margin: 28px 0;">
                      <h3 style="margin: 0 0 8px 0; color: #ffffff; font-size: 15px; font-weight: 700;">
                        ${t.support}
                      </h3>
                      <p style="margin: 0; color: #94a3b8; font-size: 13px; line-height: 1.6;">
                        ${t.supportDesc}
                      </p>
                    </div>
                    
                    <p style="margin: 26px 0 0 0; color: #64748b; font-size: 14px; line-height: 1.6;">
                      ${t.footer}<br>
                      <strong style="color: #e2e8f0;">${t.footerTeam}</strong>
                    </p>
                  </td>
                </tr>
                
                <!-- Footer -->
                <tr>
                  <td style="background-color: #0f172a; padding: 22px 30px; text-align: center; border-top: 1px solid #334155;">
                    <p style="margin: 0 0 6px 0; color: #64748b; font-size: 11px; line-height: 1.5;">
                      ${t.footerNote}
                    </p>
                    <p style="margin: 0 0 6px 0; color: #64748b; font-size: 11px;">
                      Open Banque S.A. • Établissement de crédit agréé • 12 Place Vendôme, 75001 Paris, France
                    </p>
                    <p style="margin: 0; color: #64748b; font-size: 11px;">
                      © ${new Date().getFullYear()} Open Banque Corporation • <a href="https://www.openbanque.company" style="color: #10b981; text-decoration: none;">openbanque.company</a>
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;

    // 1. Send welcome email to user
    const userSend = await sendEmail({
      from: fromEmail,
      to: email,
      subject: t.subject,
      html: clientHtml,
      text: `${t.greeting} ${safeName},\n\n${t.message1}\n\n${t.message2}\n\n${t.footer}\n${t.footerTeam}`
    });

    // 2. Alert admin of new user registration (Zoho sender: "Nouvel Utilisateur")
    try {
      await sendEmail({
        from: 'Nouvel Utilisateur <inscription@openbanque.company>',
        to: adminEmail,
        subject: `👤 [NOUVELLE INSCRIPTION] ${safeName} (${safeEmail})`,
        html: `
          <div style="font-family: sans-serif; background-color: #0f172a; color: #f8fafc; padding: 25px; border-radius: 12px;">
            <h2 style="color: #34d399; margin-top: 0;">👤 Nouvelle Inscription Client</h2>
            <p>Un nouvel utilisateur vient de créer un compte sur Open Banque :</p>
            <ul>
              <li><strong>Nom :</strong> ${safeName}</li>
              <li><strong>Email :</strong> <a href="mailto:${safeEmail}" style="color: #38bdf8;">${safeEmail}</a></li>
              <li><strong>Langue choisie :</strong> ${langKey.toUpperCase()}</li>
              <li><strong>Date :</strong> ${new Date().toLocaleString('fr-FR', { timeZone: 'Europe/Paris' })}</li>
            </ul>
          </div>
        `,
        text: `Nouvelle inscription sur Open Banque:\nNom: ${safeName}\nEmail: ${safeEmail}\nLangue: ${langKey}`
      });
    } catch (adminErr: any) {
      console.warn('⚠️ Admin notification for new registration skipped:', adminErr.message);
    }

    return res.status(200).json({ 
      success: true,
      messageId: userSend.messageId,
      message: 'Welcome email sent successfully'
    });

  } catch (error: any) {
    console.error('Error sending welcome email:', {
      code: error.code,
      command: error.command,
      response: error.response,
      responseCode: error.responseCode,
      message: error.message,
      stack: error.stack
    });
    
    // Don't fail registration if email sending fails
    // Just log the error and return success
    return res.status(200).json({ 
      success: false,
      error: 'Failed to send welcome email',
      details: error.message,
      note: 'Account creation succeeded, but welcome email could not be sent'
    });
  }
}

