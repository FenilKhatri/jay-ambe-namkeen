import { createHash } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { model, Schema } from 'mongoose';
import { env } from '../../config/env';
import { logger } from '../../lib/logger';

export const CONTENT_LANGS = ['gu', 'hi'] as const;
export type ContentLang = (typeof CONTENT_LANGS)[number];

/** Machine translations, cached forever: the same English text is only sent to Google once per language. */
interface ITranslation {
  _id: string;
  text: string;
}
const Translation = model<ITranslation>('Translation', new Schema<ITranslation>({ _id: String, text: { type: String, required: true } }, { versionKey: false }));

const memory = new Map<string, string>();
const MEMORY_MAX = 20_000;
const BATCH = 100;
const MAX_NEW_PER_RESPONSE = 400;

const cacheId = (lang: ContentLang, text: string) => `${lang}:${createHash('sha1').update(text).digest('base64url')}`;
const translatable = (s: string) => s.length <= 5000 && /[A-Za-z]{2,}/.test(s) && !/^(https?:|\/|[\w.+-]+@[\w-]+\.)/.test(s);

async function callGoogle(texts: string[], lang: ContentLang): Promise<string[]> {
  const res = await fetch(`https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(env.GOOGLE_TRANSLATE_API_KEY!)}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ q: texts, source: 'en', target: lang, format: 'text' }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Translate API ${res.status}`);
  const json = (await res.json()) as { data: { translations: { translatedText: string }[] } };
  return json.data.translations.map((t) => t.translatedText);
}

/** English -> lang for every string; anything that fails stays English. */
export async function translateTexts(texts: string[], lang: ContentLang): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const unique = [...new Set(texts.filter(translatable))];
  if (!unique.length) return out;

  const missing: string[] = [];
  for (const t of unique) {
    const hit = memory.get(cacheId(lang, t));
    if (hit !== undefined) out.set(t, hit);
    else missing.push(t);
  }
  if (!missing.length) return out;

  const stored = await Translation.find({ _id: { $in: missing.map((t) => cacheId(lang, t)) } }).lean();
  const byId = new Map(stored.map((d) => [d._id, d.text]));
  const fresh: string[] = [];
  for (const t of missing) {
    const hit = byId.get(cacheId(lang, t));
    if (hit !== undefined) remember(lang, t, hit, out);
    else fresh.push(t);
  }
  if (!fresh.length || !env.GOOGLE_TRANSLATE_API_KEY) return out;

  try {
    const todo = fresh.slice(0, MAX_NEW_PER_RESPONSE);
    for (let i = 0; i < todo.length; i += BATCH) {
      const chunk = todo.slice(i, i + BATCH);
      const translated = await callGoogle(chunk, lang);
      chunk.forEach((t, j) => remember(lang, t, translated[j] ?? t, out));
      await Translation.bulkWrite(
        chunk.map((t, j) => ({ updateOne: { filter: { _id: cacheId(lang, t) }, update: { $set: { text: translated[j] ?? t } }, upsert: true } })),
        { ordered: false },
      );
    }
  } catch (err) {
    logger.warn({ err }, 'Content translation failed; serving English');
  }
  return out;
}

function remember(lang: ContentLang, text: string, translated: string, out: Map<string, string>) {
  if (memory.size >= MEMORY_MAX) memory.delete(memory.keys().next().value!);
  memory.set(cacheId(lang, text), translated);
  out.set(text, translated);
}

/** Fields holding shop copy written in admin. People's names, addresses, codes and enum values are never listed. */
const CONTENT_KEY = /^(name|title|description|shortDescription|headline|accent|eyebrow|subtitle|heading|body|comment|reply|tagline|alt|text|label|ctaLabel|secondaryCtaLabel|summary|story|answer|question|categoryName|productName|[a-z]+(Text|Note|Description|Title|Message))$/;
/** Subtrees about people or places: left exactly as entered. */
const SKIP_SUBTREE = new Set(['user', 'customer', 'author', 'admin', 'actor', 'assignee', 'address', 'addresses', 'shippingAddress', 'deliveryAddress', 'contact', 'seller', 'recipient', 'createdBy', 'updatedBy']);
/** Responses whose content is translated. Admin, auth, addresses, profile and support threads are not. */
const CONTENT_PATHS = [/^\/api\/catalog\//, /^\/api\/storefront\//, /^\/api\/account\/(cart|wishlist|orders|returns|checkout)\b/, /^\/api\/notifications\b/];

function collect(node: unknown, key: string, found: string[], contentMode: boolean) {
  if (typeof node === 'string') {
    if (contentMode && CONTENT_KEY.test(key)) found.push(node);
    return;
  }
  if (!node || typeof node !== 'object') return;
  if (SKIP_SUBTREE.has(key)) return;
  if (Array.isArray(node)) return node.forEach((v) => collect(v, key, found, contentMode));
  for (const [k, v] of Object.entries(node)) collect(v, k, found, contentMode);
}

function apply(node: unknown, key: string, map: Map<string, string>, contentMode: boolean): unknown {
  if (typeof node === 'string') return contentMode && CONTENT_KEY.test(key) ? (map.get(node) ?? node) : node;
  if (!node || typeof node !== 'object' || SKIP_SUBTREE.has(key)) return node;
  if (Array.isArray(node)) return node.map((v) => apply(v, key, map, contentMode));
  return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, apply(v, k, map, contentMode)]));
}

export function requestLang(req: Request): ContentLang | null {
  const v = (req.get('x-lang') ?? (req.cookies as Record<string, string> | undefined)?.lang ?? '').toLowerCase();
  return (CONTENT_LANGS as readonly string[]).includes(v) ? (v as ContentLang) : null;
}

/**
 * Translates JSON responses for visitors browsing in Gujarati/Hindi (`lang` cookie or `x-lang`
 * header). Admin responses are never translated, so editing forms always load and save English.
 */
export function translateResponses(req: Request, res: Response, next: NextFunction) {
  const lang = requestLang(req);
  if (!lang || req.method === 'OPTIONS') return next();
  const contentMode = CONTENT_PATHS.some((r) => r.test(req.originalUrl.split('?')[0]!));
  const json = res.json.bind(res);
  res.setHeader('Vary', 'Cookie, X-Lang');
  res.json = (body: unknown) => {
    const found: string[] = [];
    if (res.statusCode >= 400) {
      const msg = (body as { error?: { message?: unknown } })?.error?.message;
      if (typeof msg === 'string') found.push(msg);
    } else collect(body, '', found, contentMode);
    if (!found.length) return json(body);
    void translateTexts(found, lang)
      .then((map) => {
        if (res.statusCode >= 400) {
          const b = body as { error: { message: string } };
          return json({ ...b, error: { ...b.error, message: map.get(b.error.message) ?? b.error.message } });
        }
        return json(apply(body, '', map, contentMode));
      })
      .catch(() => json(body));
    return res;
  };
  next();
}
