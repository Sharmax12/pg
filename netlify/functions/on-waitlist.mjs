import nodemailer from 'nodemailer';

// Netlify invokes this event only for verified form submissions.
// Registration is stored by Netlify Forms before this email is attempted.
export default {
  async formSubmitted(event) {
    const data = event.data;
    if (!data || data.source !== 'Habirove website') return;
    const email = typeof data.email === 'string' ? data.email.trim() : '';
    if (data['bot-field'] || email.length > 254 || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) return;

    const { SMTP_HOST, SMTP_USER, SMTP_PASS, EMAIL_FROM } = process.env;
    if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !EMAIL_FROM) {
      console.error('Habirove welcome email skipped: SMTP configuration missing.');
      throw new Error('SMTP configuration missing');
    }
    const port = Number(process.env.SMTP_PORT || 465);
    if (![465, 587].includes(port)) throw new Error('Unsupported SMTP port');
    const transporter = nodemailer.createTransport({
      host: SMTP_HOST, port, secure: port === 465, requireTLS: port === 587,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
      connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
      disableFileAccess: true, disableUrlAccess: true
    });
    try {
      const info = await transporter.sendMail({
        from: { name: 'Habirove', address: EMAIL_FROM },
        to: { address: email, name: '' },
        replyTo: EMAIL_FROM,
        subject: "Welcome to Habirove — you're on the list!",
        text: "Welcome to Habirove.\n\nThanks for joining our early-access list. We're building a better way to discover accommodation and make informed housing decisions. We'll share launch updates as the experience takes shape.\n\nYour move-in checklist: https://www.habirove.com/guides/pg-safety-checklist/#move-in-checklist\n\nAniruddh Sharma\nFounder, Habirove\nhttps://www.habirove.com/\n\nYou received this message because an email address was submitted to our waitlist. If that wasn't you, you can ignore this email or reply to request removal.",
        html: `<div style="max-width:560px;margin:auto;font-family:Arial,sans-serif;color:#173d32;border:1px solid #e0e7e1;padding:28px"><p style="font-size:13px;letter-spacing:2px;font-weight:bold">HABIROVE</p><h1 style="font-size:28px">You're on the list.</h1><p style="line-height:1.6">Thanks for joining our early-access community. We're building a better way to discover accommodation and make informed housing decisions.</p><p style="line-height:1.6">We'll share launch updates as the experience takes shape.</p><p style="line-height:1.6"><a style="color:#173d32;font-weight:bold" href="https://www.habirove.com/guides/pg-safety-checklist/#move-in-checklist">Open your move-in checklist</a> — use it when visiting a property and before paying a deposit.</p><p>Warm regards,<br><strong>Aniruddh Sharma</strong><br>Founder, Habirove</p><p><a style="color:#173d32" href="https://www.habirove.com/">www.habirove.com</a></p><hr style="border:0;border-top:1px solid #e0e7e1"><p style="font-size:12px;color:#596660">You received this message because an email address was submitted to our waitlist. If that wasn't you, ignore this email or reply to request removal.</p></div>`
      });
      if (!info.accepted?.length) throw new Error('SMTP recipient not accepted');
      console.log('Habirove welcome email accepted by SMTP server.');
    } catch (error) {
      console.error('Habirove welcome email failed:', error.code || 'SEND_FAILED');
      throw new Error('Welcome email dispatch failed');
    } finally {
      transporter.close();
    }
  }
};
