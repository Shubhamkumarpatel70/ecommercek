import nodemailer from 'nodemailer';

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;

  const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    return null;
  }

  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT) || 587,
    secure: SMTP_SECURE === 'true',
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });

  return transporter;
};

export const sendEmail = async ({ to, subject, html, text }) => {
  const from = process.env.EMAIL_FROM || 'Affiliate Platform <no-reply@example.com>';
  const mailTransporter = getTransporter();

  if (!mailTransporter) {
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[EMAIL MOCK] To: ${to} | Subject: ${subject}`);
      if (text) console.log(`[EMAIL BODY] ${text}`);
    } else {
      console.warn(`[EMAIL] SMTP not configured. Skipped email to ${to}: ${subject}`);
    }
    return { delivered: false, mocked: true };
  }

  const info = await mailTransporter.sendMail({ from, to, subject, html, text });
  return { delivered: true, messageId: info.messageId };
};

export const sendVerificationEmail = async ({ to, name, verificationUrl }) => {
  const subject = 'Verify your email address';
  const text = `Hello ${name},\n\nPlease verify your email address by visiting:\n${verificationUrl}\n\nThis link expires in 24 hours.`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #1E293B;">
      <h2 style="color: #0F172A;">Verify your email address</h2>
      <p>Hello ${name},</p>
      <p>Thank you for registering. Please confirm your email address to complete your account setup.</p>
      <p style="margin: 24px 0;">
        <a href="${verificationUrl}" style="background-color: #2563EB; color: #FFFFFF; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 600;">
          Verify Email
        </a>
      </p>
      <p style="font-size: 13px; color: #64748B;">Or copy and paste this link: ${verificationUrl}</p>
      <p style="font-size: 13px; color: #64748B;">This link expires in 24 hours.</p>
    </div>
  `;
  return sendEmail({ to, subject, html, text });
};

export const sendPasswordResetEmail = async ({ to, name, resetUrl }) => {
  const subject = 'Reset your password';
  const text = `Hello ${name},\n\nWe received a request to reset your password. Visit the link below:\n${resetUrl}\n\nThis link expires in 30 minutes. If you did not request this, you can safely ignore this email.`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #1E293B;">
      <h2 style="color: #0F172A;">Password Reset Request</h2>
      <p>Hello ${name},</p>
      <p>We received a request to reset your password. Click the button below to choose a new one.</p>
      <p style="margin: 24px 0;">
        <a href="${resetUrl}" style="background-color: #2563EB; color: #FFFFFF; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 600;">
          Reset Password
        </a>
      </p>
      <p style="font-size: 13px; color: #64748B;">Or copy and paste this link: ${resetUrl}</p>
      <p style="font-size: 13px; color: #64748B;">This link expires in 30 minutes. If you did not request this reset, please ignore this email.</p>
    </div>
  `;
  return sendEmail({ to, subject, html, text });
};
