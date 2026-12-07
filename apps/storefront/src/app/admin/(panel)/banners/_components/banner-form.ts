import type { BannerDTO, ImageDTO } from '@jan/shared';

export interface Form {
  eyebrow: string;
  headline: string;
  accent: string;
  description: string;
  image: ImageDTO[];
  mobileImage: ImageDTO[];
  ctaLabel: string;
  ctaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  sortOrder: string;
  isActive: boolean;
}

export const blank: Form = { eyebrow: '', headline: '', accent: '', description: '', image: [], mobileImage: [], ctaLabel: 'Shop now', ctaHref: '/products', secondaryCtaLabel: '', secondaryCtaHref: '', sortOrder: '0', isActive: true };

export function toForm(b: BannerDTO | 'new', count: number): Form {
  return b === 'new'
    ? { ...blank, sortOrder: String(count) }
    : { eyebrow: b.eyebrow ?? '', headline: b.headline, accent: b.accent ?? '', description: b.description, image: [b.image], mobileImage: b.mobileImage ? [b.mobileImage] : [], ctaLabel: b.ctaLabel, ctaHref: b.ctaHref, secondaryCtaLabel: b.secondaryCtaLabel ?? '', secondaryCtaHref: b.secondaryCtaHref ?? '', sortOrder: String(b.sortOrder), isActive: b.isActive };
}

export function toBody(form: Form) {
  return {
    eyebrow: form.eyebrow.trim() || undefined,
    headline: form.headline.trim(),
    accent: form.accent.trim() || undefined,
    description: form.description.trim(),
    image: form.image[0],
    mobileImage: form.mobileImage[0] ?? null,
    ctaLabel: form.ctaLabel.trim(),
    ctaHref: form.ctaHref.trim(),
    secondaryCtaLabel: form.secondaryCtaLabel.trim() || undefined,
    secondaryCtaHref: form.secondaryCtaHref.trim() || undefined,
    sortOrder: Number(form.sortOrder) || 0,
    isActive: form.isActive,
  };
}
