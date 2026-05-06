export interface OCRResult {
  raw_name: string;
  raw_company: string;
  email: string;
  phone: string;
  job_title: string;
}

export async function extractFromBusinessCard(imageBase64: string): Promise<OCRResult> {
  const apiKey = process.env.EXPO_PUBLIC_GOOGLE_CLOUD_VISION_API_KEY;
  if (!apiKey) {
    return emptyResult();
  }

  const body = {
    requests: [
      {
        image: { content: imageBase64 },
        features: [{ type: 'TEXT_DETECTION', maxResults: 1 }],
      },
    ],
  };

  try {
    const res = await fetch(
      `https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
    );
    if (!res.ok) throw new Error(`Vision API error ${res.status}`);
    const json = await res.json();
    const text: string = json.responses?.[0]?.fullTextAnnotation?.text ?? '';
    return parseCardText(text);
  } catch {
    return emptyResult();
  }
}

function emptyResult(): OCRResult {
  return { raw_name: '', raw_company: '', email: '', phone: '', job_title: '' };
}

function parseCardText(text: string): OCRResult {
  const lines = text.split('\n').map((l: string) => l.trim()).filter(Boolean);

  const emailMatch = text.match(/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = text.match(/(?:\+91[\s\-]?)?[6-9]\d{9}|(?:\+\d{1,3}[\s\-]?)?\(?\d{2,4}\)?[\s\-]?\d{3,4}[\s\-]?\d{4}/);

  const titleKeywords = ['ceo', 'cto', 'coo', 'founder', 'co-founder', 'director', 'manager',
    'vp', 'vice president', 'head of', 'engineer', 'developer', 'analyst', 'consultant',
    'sales', 'marketing', 'president', 'partner', 'associate', 'executive'];

  let job_title = '';
  let raw_company = '';
  let raw_name = '';

  for (const line of lines) {
    const lower = line.toLowerCase();
    if (!job_title && titleKeywords.some((kw) => lower.includes(kw))) {
      job_title = line;
      continue;
    }
    if (!raw_name && /^[A-Z][a-z]+ [A-Z][a-z]+/.test(line)) {
      raw_name = line;
      continue;
    }
    if (!raw_company && line.length > 3 && !/^[\d+]/.test(line) && !emailMatch?.[0]?.includes(line)) {
      raw_company = line;
    }
  }

  return {
    raw_name,
    raw_company,
    email: emailMatch?.[0] ?? '',
    phone: phoneMatch?.[0] ?? '',
    job_title,
  };
}
