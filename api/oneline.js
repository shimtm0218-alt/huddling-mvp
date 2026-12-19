/* 무료 만들기용 서버 기능. 노트(글, 사진 1장)를 기억 한 줄로 바꾸는 일만 한다.
   키는 Vercel 환경 변수 GEMINI_API_KEY에만 둔다. 노트와 사진은 저장하거나 기록하지 않는다. */
const OneLine = require('../prompt.js');

const BASE = 'https://generativelanguage.googleapis.com/v1beta/models/';
const MODELS = ['gemini-3.1-flash-lite', 'gemini-3.5-flash-lite'];
const MAX_TEXT = 2000;
const MAX_IMAGE = 2000000; // base64 글자 수 (원본 약 1.5MB). 앱은 1280px JPEG로 줄여 보낸다.
// Gemini 약관: 이 지역에 제공하려면 유료 서비스만 허용된다. 지금은 무료 키라 막는다.
// 유럽경제지역(EU 27개국과 해외 영토, 아이슬란드, 리히텐슈타인, 노르웨이), 스위스, 영국
const BLOCKED = new Set(('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE ' +
  'AX GF GP MQ RE YT MF IS LI NO CH GB').split(' '));

const cut = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
const fail = (res, status, code) => res.status(status).json({ error: code });

async function askGemini(key, prompt, image) {
  const content = image ? [{ inline_data: { mime_type: 'image/jpeg', data: image } }, { text: prompt }] : [{ text: prompt }];
  const models = process.env.GEMINI_MODEL ? [process.env.GEMINI_MODEL] : MODELS;
  let status = 502;
  for (const model of models) {
    const r = await fetch(BASE + model + ':generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ parts: content }], generationConfig: { temperature: 0.7, maxOutputTokens: 2048 } })
    });
    if (r.ok) {
      const j = await r.json();
      const parts = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
      return parts.map(p => p.text || '').join('').trim();
    }
    status = r.status;
    console.error('gemini', model, r.status);
    // 모델이 없거나 한도를 넘었을 때만 다음 모델을 시도한다.
    if (![404, 429, 503].includes(r.status)) break;
  }
  const err = new Error('gemini'); err.status = status; throw err;
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return fail(res, 405, 'method');
  const origin = req.headers.origin;
  if (origin && origin.replace(/^https?:\/\//, '') !== req.headers.host) return fail(res, 403, 'origin');
  // Vercel이 접속한 나라를 알려 준다. 값이 없으면(내 컴퓨터 시험 등) 막지 않는다.
  if (BLOCKED.has(String(req.headers['x-vercel-ip-country'] || '').toUpperCase())) return fail(res, 403, 'region');
  const key = process.env.GEMINI_API_KEY || process.env.API; // 'API'는 처음에 저장한 이름
  if (!key) return fail(res, 503, 'no_key');

  const b = req.body && typeof req.body === 'object' ? req.body : null;
  if (!b) return fail(res, 400, 'no_text');
  const text = typeof b.text === 'string' ? b.text : '';
  const image = b.image == null ? '' : b.image;
  // 사진은 JPEG 1장만 받는다.
  if (typeof image !== 'string') return fail(res, 400, 'bad_image');
  if (image.length > MAX_IMAGE) return fail(res, 400, 'too_big');
  if (image && !/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(image)) return fail(res, 400, 'bad_image');
  if (!text.trim() && !image) return fail(res, 400, 'no_text');
  if (text.length > MAX_TEXT) return fail(res, 400, 'too_long');

  const style = b.style && typeof b.style === 'object' ? b.style : {};
  const prompt = OneLine.build({
    genre: b.genre,
    source: cut(b.source, 100),
    text,
    image: !!image,
    lenses: (Array.isArray(b.lenses) ? b.lenses : []).slice(0, 15).map(x => cut(x, 30)).filter(Boolean),
    domains: (Array.isArray(b.domains) ? b.domains : []).filter(d => OneLine.DOMAINS.includes(d)),
    style: { shape: style.shape, ending: style.ending, flavor: style.flavor, tone: style.tone, length: style.length }
  });

  try {
    const r = await OneLine.generate(prompt, p => askGemini(key, p, image));
    // 파싱한 네 가지만 돌려준다. AI의 답 원문은 넘기지 않는다.
    return res.status(200).json({
      oneLine: r.oneLine,
      domain: OneLine.DOMAINS.includes(r.domain) ? r.domain : '',
      lenses: r.lenses.slice(0, 2).map(x => cut(x, 30)),
      keywords: r.keywords.slice(0, 4).map(x => cut(x, 30))
    });
  } catch (e) {
    if (e.code === 'unreadable') return fail(res, 422, 'unreadable');
    if (e.status === 429) return fail(res, 429, 'quota');
    return fail(res, 502, 'ai');
  }
};
