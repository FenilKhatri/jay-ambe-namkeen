export interface Coupon {
  id: string;
  code: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  value: number;
  maxDiscount: number | null;
  minOrderAmount: number;
  startsAt: string | null;
  expiresAt: string | null;
  usageLimit: number | null;
  perUserLimit: number;
  usedCount: number;
  isActive: boolean;
}

export interface Form {
  code: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  value: string;
  maxDiscount: string;
  minOrder: string;
  expires: string;
  usageLimit: string;
  perUser: string;
  isActive: boolean;
}

export const blank: Form = { code: '', description: '', discountType: 'percentage', value: '10', maxDiscount: '', minOrder: '0', expires: '', usageLimit: '', perUser: '1', isActive: true };
const paise = (s: string) => Math.round(Number(s) * 100);

export function toForm(c: Coupon | 'new'): Form {
  return c === 'new'
    ? blank
    : {
        code: c.code,
        description: c.description,
        discountType: c.discountType,
        value: String(c.discountType === 'fixed' ? c.value / 100 : c.value),
        maxDiscount: c.maxDiscount !== null ? String(c.maxDiscount / 100) : '',
        minOrder: String(c.minOrderAmount / 100),
        expires: c.expiresAt ? c.expiresAt.slice(0, 10) : '',
        usageLimit: c.usageLimit !== null ? String(c.usageLimit) : '',
        perUser: String(c.perUserLimit),
        isActive: c.isActive,
      };
}

export function toBody(form: Form) {
  return {
    code: form.code.trim(),
    description: form.description.trim(),
    discountType: form.discountType,
    value: form.discountType === 'fixed' ? paise(form.value) : Math.round(Number(form.value)),
    maxDiscount: form.discountType === 'percentage' && form.maxDiscount.trim() ? paise(form.maxDiscount) : null,
    minOrderAmount: paise(form.minOrder || '0'),
    startsAt: null,
    expiresAt: form.expires ? new Date(`${form.expires}T23:59:59+05:30`).toISOString() : null,
    usageLimit: form.usageLimit.trim() ? Number(form.usageLimit) : null,
    perUserLimit: Number(form.perUser) || 1,
    isActive: form.isActive,
  };
}
