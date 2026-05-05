import nodemailer from 'nodemailer'
import log from 'electron-log'
import { Account } from './database'

export interface EmailData {
  to: string[]
  cc?: string[]
  bcc?: string[]
  subject: string
  body: string
  bodyHtml?: string
  attachments?: Array<{
    filename: string
    content: Buffer | string
    contentType?: string
  }>
}

export class SmtpService {
  async sendEmail(account: Account, email: EmailData): Promise<void> {
    try {
      const transporter = nodemailer.createTransport({
        host: account.smtpHost,
        port: account.smtpPort,
        secure: account.useSSL,
        auth: {
          user: account.username,
          pass: account.password
        },
        tls: {
          rejectUnauthorized: false
        }
      })

      const mailOptions = {
        from: account.email,
        to: email.to.join(', '),
        cc: email.cc?.join(', '),
        bcc: email.bcc?.join(', '),
        subject: email.subject,
        text: email.body,
        html: email.bodyHtml,
        attachments: email.attachments
      }

      const info = await transporter.sendMail(mailOptions)
      log.info(`Email sent successfully: ${info.messageId}`)
    } catch (error) {
      log.error('SMTP send error:', error)
      throw error
    }
  }

  async verifyConnection(account: Account): Promise<boolean> {
    try {
      const transporter = nodemailer.createTransport({
        host: account.smtpHost,
        port: account.smtpPort,
        secure: account.useSSL,
        auth: {
          user: account.username,
          pass: account.password
        },
        tls: {
          rejectUnauthorized: false
        }
      })

      await transporter.verify()
      log.info('SMTP connection verified')
      return true
    } catch (error) {
      log.error('SMTP verify error:', error)
      return false
    }
  }
}
