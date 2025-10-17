const nodemailer = require('nodemailer');

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.ZOHO_SMTP_HOST || 'smtp.zoho.com',
      port: process.env.ZOHO_SMTP_PORT || 587,
      secure: false,
      auth: {
        user: process.env.ZOHO_EMAIL,
        pass: process.env.ZOHO_APP_PASSWORD
      }
    });
  }

  async sendOTP(email, otp, type = 'verification') {
    const subject = type === 'verification' 
      ? 'Verify Your InstaBot Account' 
      : 'Reset Your InstaBot Password';

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; background-color: #f4f4f4; margin: 0; padding: 20px; }
            .container { max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 10px; }
            .otp-code { font-size: 32px; font-weight: bold; color: #2563eb; text-align: center; margin: 20px 0; }
            .footer { margin-top: 30px; font-size: 12px; color: #666; }
          </style>
        </head>
        <body>
          <div class="container">
            <h2>${subject}</h2>
            <p>Use the following OTP to ${type === 'verification' ? 'verify your account' : 'reset your password'}:</p>
            <div class="otp-code">${otp}</div>
            <p>This OTP will expire in 10 minutes.</p>
            <div class="footer">
              <p>If you didn't request this, please ignore this email.</p>
              <p>&copy; 2024 InstaBot. All rights reserved.</p>
            </div>
          </div>
        </body>
      </html>
    `;

    try {
      await this.transporter.sendMail({
        from: process.env.ZOHO_EMAIL,
        to: email,
        subject: subject,
        html: html
      });
      return true;
    } catch (error) {
      console.error('Email sending error:', error);
      return false;
    }
  }
}

module.exports = new EmailService();