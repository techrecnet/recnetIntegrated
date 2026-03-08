import nodemailer, { Transporter } from 'nodemailer';
import { appConfig } from '../config/app.config.js';
import { logger } from '../utils/logger.js';

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  cc?: string[];
  bcc?: string[];
}

export class EmailService {
  private transporter: Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: appConfig.email.smtpHost,
      port: appConfig.email.smtpPort,
      secure: appConfig.email.smtpPort === 465,
      auth: {
        user: appConfig.email.smtpUser,
        pass: appConfig.email.smtpPass,
      },
    });
  }

  async sendEmail(options: EmailOptions): Promise<boolean> {
    try {
      await this.transporter.sendMail({
        from: `${appConfig.email.fromName} <${appConfig.email.fromEmail}>`,
        to: options.to,
        subject: options.subject,
        html: options.html,
        cc: options.cc,
        bcc: options.bcc,
      });

      logger.info(`Email sent to ${options.to}`);
      return true;
    } catch (error) {
      logger.error('Failed to send email', error);
      return false;
    }
  }

  async sendBulkEmails(emails: string[], subject: string, html: string): Promise<number> {
    let successCount = 0;

    for (const email of emails) {
      const success = await this.sendEmail({ to: email, subject, html });
      if (success) successCount++;
    }

    return successCount;
  }

  // Template methods
  getWelcomeEmailTemplate(firstName: string, email: string, tempPassword: string): string {
    return `
      <h1>Welcome to Exam Management System</h1>
      <p>Hi ${firstName},</p>
      <p>Your account has been created successfully.</p>
      <p><strong>Login Credentials:</strong></p>
      <ul>
        <li>Email: ${email}</li>
        <li>Temporary Password: ${tempPassword}</li>
      </ul>
      <p>Please change your password on first login.</p>
      <p>Visit: ${appConfig.baseAppUrl}</p>
    `;
  }

  getTestInviteTemplate(studentName: string, testTitle: string, testLink: string, startTime: string): string {
    return `
      <h1>Test Invitation</h1>
      <p>Hi ${studentName},</p>
      <p>You have been invited to attempt the test: <strong>${testTitle}</strong></p>
      <p><strong>Start Time:</strong> ${startTime}</p>
      <p><a href="${testLink}" style="padding: 10px 20px; background: #007bff; color: white; text-decoration: none; border-radius: 5px;">Attempt Test</a></p>
    `;
  }

  getResetPasswordTemplate(name: string, resetLink: string): string {
    return `
      <h1>Password Reset</h1>
      <p>Hi ${name},</p>
      <p>Click the link below to reset your password:</p>
      <p><a href="${resetLink}" style="padding: 10px 20px; background: #007bff; color: white; text-decoration: none; border-radius: 5px;">Reset Password</a></p>
      <p>This link will expire in 24 hours.</p>
    `;
  }
}

export const emailService = new EmailService();
