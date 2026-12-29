import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Helper to escape HTML characters in email content
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Resolve Brevo API key supporting direct xkeysib, MCP base64 format, or JSON
function getBrevoApiKey() {
  let key = process.env.BREVO_API_KEY || process.env.Brevo_API_Key || process.env.brevo_api_key || process.env.BREVO_KEY || '';
  key = key.trim();
  if (!key) return null;

  // If MCP encoded (base64 JSON)
  if (key.startsWith('eyJ')) {
    try {
      const decoded = Buffer.from(key, 'base64').toString('utf8');
      const parsed = JSON.parse(decoded);
      if (parsed.api_key) return parsed.api_key;
    } catch (e) {
      console.warn('[Brevo] Failed to decode base64 key:', e.message);
    }
  }

  // If raw JSON string
  if (key.startsWith('{')) {
    try {
      const parsed = JSON.parse(key);
      if (parsed.api_key) return parsed.api_key;
    } catch (e) {
      console.warn('[Brevo] Failed to parse JSON key:', e.message);
    }
  }

  return key;
}

// Brevo Transactional Email Helper
async function sendBrevoEmail({ to, subject, htmlContent, replyTo }) {
  const apiKey = getBrevoApiKey();
  if (!apiKey) {
    console.warn('[Brevo] Brevo API key is not set in environment. Skipping email sending.');
    return { skipped: true };
  }

  const payload = {
    sender: {
      name: "GRND Consulting",
      email: "notification@staygrnd.xyz"
    },
    to,
    subject,
    htmlContent
  };

  if (replyTo) {
    payload.replyTo = replyTo;
  }

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': apiKey,
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorBody = await response.text();
    console.error(`[Brevo] Failed to send email to ${JSON.stringify(to)}:`, errorBody);
    throw new Error(`Brevo API Error (${response.status}): ${errorBody}`);
  }

  return await response.json();
}

// API endpoint for form submission & Brevo email triggering
app.post('/api/contact', async (req, res) => {
  try {
    const { name, email, phone, message } = req.body;

    if (!name || !email || !phone || !message) {
      return res.status(400).json({ success: false, message: 'All fields (name, email, phone, message) are required.' });
    }

    const cleanName = escapeHtml(name.trim());
    const cleanEmail = escapeHtml(email.trim());
    const cleanPhone = escapeHtml(phone.trim());
    const cleanMessage = escapeHtml(message.trim()).replace(/\n/g, '<br>');
    const numericPhone = phone.replace(/[^0-9]/g, '');
    const whatsappLink = numericPhone ? `https://wa.me/${numericPhone}` : 'https://wa.me/60126274178';
    const timestamp = new Date().toUTCString();

    // Send Customer Auto-Reply Email to client via Brevo
    const customerHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0b0b0d; color: #e1e1e6; margin: 0; padding: 24px; }
          .card { max-width: 600px; margin: 0 auto; background: #141417; border: 1px solid #27272a; border-radius: 12px; padding: 32px; box-shadow: 0 10px 30px rgba(0,0,0,0.5); }
          .logo { font-size: 20px; font-weight: 800; color: #ffffff; letter-spacing: -0.02em; margin-bottom: 24px; }
          .logo-dot { color: #7c6aef; }
          h1 { font-size: 22px; margin: 0 0 16px; color: #ffffff; }
          p { font-size: 15px; line-height: 1.6; color: #a1a1aa; margin: 0 0 16px; }
          .summary-box { background: #1c1c21; border: 1px solid #27272a; border-radius: 8px; padding: 20px; margin: 20px 0; }
          .summary-item { margin-bottom: 10px; font-size: 14px; color: #d4d4d8; }
          .summary-item:last-child { margin-bottom: 0; }
          .summary-label { color: #888; font-weight: 600; }
          .highlight { color: #fff; font-weight: 600; }
          .btn-wa { display: inline-block; background-color: #7c6aef; color: #ffffff !important; font-weight: 600; padding: 12px 24px; border-radius: 9999px; text-decoration: none; font-size: 14px; margin-top: 8px; }
          .footer { margin-top: 32px; padding-top: 20px; border-top: 1px solid #202024; font-size: 13px; color: #71717a; }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="logo" style="display: flex; align-items: center; gap: 8px;">
            <img src="https://pub-c2af9e917f3c48e0b8049c3dcabbcda1.r2.dev/grnd_icon.svg" alt="GRND" width="24" height="24" style="vertical-align: middle; display: inline-block; margin-right: 8px;">
            <span style="vertical-align: middle;">GRND<span class="logo-dot">.</span></span>
          </div>
          <h1>We received your inquiry, ${cleanName}.</h1>
          <p>Thank you for reaching out to <strong>GRND Consulting</strong>. We have received your details and our team is already reviewing your workflow requirements.</p>
          
          <div class="summary-box">
            <div class="summary-item"><span class="summary-label">Submitted Phone:</span> ${cleanPhone}</div>
            <div class="summary-item"><span class="summary-label">Your Operational Challenge:</span><br>"${cleanMessage}"</div>
          </div>

          <p><span class="highlight">What happens next:</span></p>
          <p>We will review your operations workflow and follow up directly via WhatsApp or email within <strong>1 business day</strong> with actionable suggestions.</p>
          
          <p>If you have an urgent question or want to chat right away, feel free to reach out directly:</p>
          <a href="https://wa.me/60126274178" target="_blank" class="btn-wa" style="display: inline-block; background-color: #7c6aef; color: #ffffff !important; text-decoration: none; font-weight: 600; padding: 12px 24px; border-radius: 9999px; font-size: 14px; margin-top: 8px;"><span style="color: #ffffff !important; text-decoration: none;">💬 Chat with us on WhatsApp</span></a>

          <div class="footer">
            Best regards,<br>
            <strong>The GRND Consulting Team</strong><br>
            <a href="https://staygrnd.xyz" style="color: #7c6aef; text-decoration: none;">staygrnd.xyz</a> &bull; notification@staygrnd.xyz
          </div>
        </div>
      </body>
      </html>
    `;

    // Trigger Brevo customer auto-reply email
    await sendBrevoEmail({
      to: [{ email: cleanEmail, name: cleanName }],
      replyTo: { email: "notification@staygrnd.xyz", name: "GRND Consulting" },
      subject: `We've received your inquiry - GRND Consulting`,
      htmlContent: customerHtml
    });

    return res.status(200).json({
      success: true,
      message: "Message sent! We'll be in touch within one business day."
    });
  } catch (error) {
    console.error('Error processing contact form submission:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to process submission. Please try again or reach out on WhatsApp.'
    });
  }
});

// Explicit routes for search engine crawlers
app.get('/robots.txt', (req, res) => {
  res.type('text/plain');
  res.sendFile(path.join(__dirname, 'robots.txt'));
});

app.get('/sitemap.xml', (req, res) => {
  res.type('application/xml');
  res.sendFile(path.join(__dirname, 'sitemap.xml'));
});

// Serve static files including index.html and /blog/index.html
app.use(express.static(__dirname));

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});

