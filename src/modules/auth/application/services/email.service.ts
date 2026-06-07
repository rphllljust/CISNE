import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Transporter } from 'nodemailer';

interface SendEmailOptions {
  to: string;
  subject: string;
  text: string;
  html?: string;
  attachments?: Array<{
    filename: string;
    content?: Buffer;
    path?: string;
    contentType?: string;
  }>;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly smtpEnabled: boolean;
  private readonly fromEmail: string;
  private readonly fromName: string;

  constructor(private readonly configService: ConfigService) {
    this.smtpEnabled = this.configService.get<string>('SMTP_ENABLED') === 'true';
    this.fromEmail =
      this.configService.get<string>('SMTP_FROM_EMAIL') ?? 'noreply@oms.local';
    this.fromName =
      this.configService.get<string>('SMTP_FROM_NAME') ?? 'OMS - Sistema de Ordens';
  }

  /**
   * Envia e-mail usando nodemailer (SMTP) ou log em desenvolvimento
   */
  async send(options: SendEmailOptions): Promise<boolean> {
    if (!this.smtpEnabled) {
      this.logger.log(
        `[EMAIL_DEV] Para: ${options.to} | Assunto: ${options.subject} | Corpo: ${options.text.slice(0, 200)}...`
      );
      return true; // Em dev, simula sucesso
    }

    try {
      // Dynamic import com tipagem
      const nodemailer = (await import('nodemailer')) as any;
      const transporter: Transporter = nodemailer.createTransport({
        host: this.configService.get<string>('SMTP_HOST'),
        port: this.configService.get<number>('SMTP_PORT', 587),
        secure: this.configService.get<string>('SMTP_SECURE') === 'true',
        auth: {
          user: this.configService.get<string>('SMTP_USER'),
          pass: this.configService.get<string>('SMTP_PASS')
        }
      });

      await transporter.sendMail({
        from: `"${this.fromName}" <${this.fromEmail}>`,
        to: options.to,
        subject: options.subject,
        text: options.text,
        html: options.html ?? options.text.replace(/\n/g, '<br>'),
        attachments: options.attachments
      });

      this.logger.log(`Email enviado para ${options.to}: ${options.subject}`);
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Falha ao enviar email para ${options.to}: ${message}`);
      return false;
    }
  }

  /**
   * Envia e-mail de reset de senha
   */
  async sendPasswordResetEmail(
    email: string,
    resetToken: string,
    fullName: string
  ): Promise<boolean> {
    const appName =
      this.configService.get<string>('APP_NAME') ?? 'OMS';
    const baseUrl =
      this.configService.get<string>('APP_BASE_URL') ?? 'http://localhost:5173';
    const resetLink = `${baseUrl}/reset-password?token=${encodeURIComponent(resetToken)}`;

    const subject = `${appName} - Recuperacao de Senha`;
    const text = `Olá ${fullName},

Recebemos uma solicitacao de recuperacao de senha para sua conta no ${appName}.

Clique no link abaixo para redefinir sua senha:
${resetLink}

Este link expira em ${this.configService.get<string>('PASSWORD_RESET_EXPIRES_MINUTES', '30')} minutos.

Se voce nao solicitou esta alteracao, ignore este email.

Atenciosamente,
Equipe ${appName}`;

    const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: Arial, sans-serif; padding: 20px; max-width: 600px;">
  <div style="background: #f8f9fa; padding: 20px; border-radius: 8px;">
    <h2 style="color: #333;">Recuperacao de Senha</h2>
    <p>Ola <strong>${fullName}</strong>,</p>
    <p>Recebemos uma solicitacao de recuperacao de senha para sua conta no <strong>${appName}</strong>.</p>
    <p style="text-align: center; margin: 30px 0;">
      <a href="${resetLink}" style="background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
        Redefinir Senha
      </a>
    </p>
    <p>Este link expira em ${this.configService.get<string>('PASSWORD_RESET_EXPIRES_MINUTES', '30')} minutos.</p>
    <p>Se voce nao solicitou esta alteracao, ignore este email.</p>
    <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">
    <p style="color: #666; font-size: 12px;">Atenciosamente,<br>Equipe ${appName}</p>
  </div>
</body>
</html>`;

    return this.send({ to: email, subject, text, html });
  }
}
