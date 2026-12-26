import nodemailer from 'nodemailer';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'POST 요청만 가능합니다.' });
  }

  const { email } = req.body || {};
  if (!email) {
    return res.status(400).json({ error: '이메일을 입력해 주세요.' });
  }

  const code = String(Math.floor(100000 + Math.random() * 900000));

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  });

  try {
    await transporter.sendMail({
      from: `"Everrent" <${process.env.GMAIL_USER}>`,
      to: email,
      subject: '[Everrent] 이메일 인증코드 안내',
      html: `
        <div style="font-family: sans-serif; padding: 16px;">
          <h3>Everrent 이메일 인증</h3>
          <p>아래 6자리 숫자를 3분 안에 입력해 주세요.</p>
          <p style="font-size: 24px; font-weight: bold; letter-spacing: 4px;">${code}</p>
        </div>
      `,
    });

    return res.status(200).json({ ok: true, code });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: '메일 발송에 실패했습니다.' });
  }
}