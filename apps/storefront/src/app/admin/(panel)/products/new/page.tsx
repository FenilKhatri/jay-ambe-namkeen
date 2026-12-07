'use client';

import { useTranslations } from 'next-intl';
import { PageHeader } from '@/components/admin/kit';
import { ProductForm } from '@/components/admin/product-form';

export default function NewProductPage() {
  const t = useTranslations('app.admin.panel.products.new.page');
  return (
    <>
      <PageHeader title={t('new')} accent="product" description={t('fillInTheBasicsAdd')} />
      <ProductForm />
    </>
  );
}
