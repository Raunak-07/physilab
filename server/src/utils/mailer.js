import nodemailer from 'nodemailer';
export function createMailer(env) {
  if (!env.SMTP_URL) {
    if (env.NODE_ENV === 'production') throw new Error('SMTP_URL is required');
    return async (to, subject, text) => console.log(`[mail] ${to} | ${subject}\n${text}`);
  }
  const t = nodemailer.createTransport(env.SMTP_URL);
  return (to, subject, text) => t.sendMail({ from: env.MAIL_FROM, to, subject, text });
}
