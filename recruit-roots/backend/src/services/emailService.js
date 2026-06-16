import nodemailer from 'nodemailer';

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  const { SMTP_HOST, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  return transporter;
}

export async function sendReminderEmail(to, subject, html) {
  const transport = getTransporter();
  if (!transport) {
    console.log('[Email reminder - SMTP not configured]', { to, subject });
    return { sent: false, simulated: true };
  }
  await transport.sendMail({
    from: `"Recruit Roots" <${process.env.SMTP_USER}>`,
    to,
    subject,
    html,
  });
  return { sent: true };
}

export async function sendInterviewReminder(user, application) {
  const date = application.interviewDate
    ? new Date(application.interviewDate).toLocaleString()
    : 'TBD';
  const html = `
    <h2>Interview Reminder — Recruit Roots</h2>
    <p>Hi ${user.name},</p>
    <p>You have an upcoming interview:</p>
    <ul>
      <li><strong>Company:</strong> ${application.companyName}</li>
      <li><strong>Role:</strong> ${application.role}</li>
      <li><strong>Date:</strong> ${date}</li>
    </ul>
    <p>Good luck! Review your notes in the Job Tracker dashboard.</p>
  `;
  return sendReminderEmail(
    user.email,
    `Interview reminder: ${application.companyName}`,
    html
  );
}
