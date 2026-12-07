import nodemailer, { type Transporter } from 'nodemailer';
import { env } from '../config/env';
import { logger } from './logger';

let transporter: Transporter | null = null;

if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS) {
  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
  });
}

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  /** Development only: logged so links can be followed without an SMTP server. */
  devLink?: string;
}

/**
 * Sends a transactional email. In production SMTP is mandatory (validated at startup).
 * In development without SMTP the message is written to the server log instead.
 */
export async function sendMail(message: MailMessage): Promise<void> {
  if (!transporter) {
    if (!env.isTest) {
      logger.info({ to: message.to, subject: message.subject, link: message.devLink }, '[dev mail] SMTP not configured; email not sent');
    }
    return;
  }
  try {
    await transporter.sendMail({ from: env.MAIL_FROM, to: message.to, subject: message.subject, text: message.text });
  } catch (err) {
    logger.error({ err, subject: message.subject }, 'Failed to send email');
  }
}
