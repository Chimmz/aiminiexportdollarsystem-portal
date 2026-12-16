// Thin fetch wrapper for Brevo's REST API (v3). Needs BREVO_API_KEY -- the
// key from Settings > SMTP & API > API Keys, not BREVO_SMTP_KEY (that's the
// separate SMTP-send credential and won't authenticate these calls).
const BREVO_API_BASE = 'https://api.brevo.com/v3';

function getApiKey(): string {
  const key = process.env.BREVO_API_KEY;
  if (!key) throw new Error('BREVO_API_KEY is not set');
  return key;
}

export async function brevoFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const res = await fetch(`${BREVO_API_BASE}${path}`, {
    ...init,
    headers: {
      'api-key': getApiKey(),
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...init.headers,
    },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Brevo API error ${res.status}: ${body}`);
  }

  return res;
}
