import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { adminApi } from '../../services/adminApi';
import { kienApi } from '../../services/api';
import type { AdminProduct, AdminProductCreateInput, AdminProductImageInput, AdminProductStatus, AdminProductUpdateInput } from '../types';
import type { Category, Collection } from '../../types';

import { Card, CardHeader, ErrorBlock, LoadingBlock, StatusBadge, cn, errorMessage } from '../ui';
import { MediaManager, mediaEntry, type MediaEntry } from '../MediaManager';
import { TaxonomyCreator, type CreatedTaxonomy, type TaxonomyKind } from '../TaxonomyCreator';

/**
 * Product create/edit.
 *
 * - Prices are rupee integers, matching the backend contract (money is stored
 *   as paise server-side; the API boundary converts).
 * - Media (images AND videos) are uploaded straight from the admin's computer
 *   via the media manager (POST /admin/media) or added by existing https URL.
 * - The first image in the list is the primary image used on product cards;
 *   videos show a VIDEO badge and are playable on the storefront.
 * - On edit, media and features are updated atomically via PATCH: entries
 *   with an id are updated and re-ordered by array position; entries without
 *   an id are created; rows whose ids are missing are deleted.
 * - Variants are created here but edited via the Inventory section; stock
 *   always flows through the audited inventory-adjust workflow.
 */

const inputCls = 'mt-1.5 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900';
const labelCls = 'block text-xs font-medium uppercase tracking-wider text-neutral-500';

const intFromInput = (v: string): number | undefined => {
  if (v === '') return undefined;
  const n = Number(v);
  return Number.isInteger(n) ? n : undefined;
};

interface VariantDraft {
  sku: string;
  colorName: string;
  colorHex: string;
  size: string;
  price: string;
  inventoryQty: string;
}

interface FeatureDraft {
  id?: string;
  title: string;
  description: string;
  icon: string;
}

export function AdminProductEditPage() {
  const { productId } = useParams<{ productId: string }>();
  const navigate = useNavigate();
  const isEdit = productId !== undefined;
  const isNew = !isEdit;

  const [product, setProduct] = useState<AdminProduct | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [taxonomyError, setTaxonomyError] = useState<string | null>(null);
  const [taxonomyLoading, setTaxonomyLoading] = useState(true);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const [collectionsError, setCollectionsError] = useState(false);
  const [collectionsLoading, setCollectionsLoading] = useState(true);
  const [taxonomyCreator, setTaxonomyCreator] = useState<TaxonomyKind | null>(null);
  const [taxonomyRetry, setTaxonomyRetry] = useState(0);
  const [loading, setLoading] = useState(isEdit);
  const [error, setError] = useState<unknown>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [categorySlug, setCategorySlug] = useState('');
  const [collectionSlug, setCollectionSlug] = useState('');
  const [status, setStatus] = useState<AdminProductStatus>('DRAFT');
  const [price, setPrice] = useState('');
  const [compareAtPrice, setCompareAtPrice] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(false);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [dimensions, setDimensions] = useState('');
  const [weightGrams, setWeightGrams] = useState('');
  const [hsnCode, setHsnCode] = useState('');
  const [gstRate, setGstRate] = useState('');
  const [capacity, setCapacity] = useState('');
  const [materials, setMaterials] = useState('');
  const [tags, setTags] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [media, setMedia] = useState<MediaEntry[]>([]);
  const [features, setFeatures] = useState<FeatureDraft[]>([{ title: '', description: '', icon: '' }]);
  const [variants, setVariants] = useState<VariantDraft[]>([{ sku: '', colorName: '', colorHex: '#000000', size: '', price: '', inventoryQty: '0' }]);

  useEffect(() => {
    const controller = new AbortController();
    setTaxonomyError(null);
    setTaxonomyLoading(true);
    setCollectionsError(false);
    setCollectionsLoading(true);
    kienApi
      .categories(undefined, controller.signal)
      .then((list) => {
        setCategories(list);
        setCategoriesLoaded(true);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setTaxonomyError('Could not load categories from the server. A category is required to save a product.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setTaxonomyLoading(false);
      });
    kienApi
      .collections(controller.signal)
      .then(setCollections)
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setCollectionsError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setCollectionsLoading(false);
      });
    return () => controller.abort();
  }, [taxonomyRetry]);

  useEffect(() => {
    const controller = new AbortController();
    if (isEdit && productId) {
      setLoading(true);
      // Load the full product by id or slug (the product list links by slug).
      adminApi.products
        .detail(productId, controller.signal)
        .then((found) => {
          setProduct(found);
          setName(found.name);
          setSlug(found.slug);
          setShortDescription(found.shortDescription);
          setDescription(found.description);
          setCategorySlug(found.categorySlug);
          setCollectionSlug(found.collectionSlug ?? '');
          setStatus(found.status);
          setPrice(String(found.price));
          setCompareAtPrice(found.compareAtPrice !== null ? String(found.compareAtPrice) : '');
          setIsFeatured(found.isFeatured);
          setIsNewArrival(found.isNewArrival);
          setIsBestSeller(found.isBestSeller);
          setDimensions(found.dimensions ?? '');
          setWeightGrams(found.weightGrams !== null ? String(found.weightGrams) : '');
          setCapacity(found.capacity ?? '');
          setHsnCode(found.hsnCode ?? '');
          setGstRate(found.gstRateBps == null ? '' : String(found.gstRateBps / 100));
          setMaterials(found.materials.join(', '));
          setTags(found.tags.join(', '));
          setSeoTitle(found.seoTitle ?? '');
          setSeoDescription(found.seoDescription ?? '');
          setMedia(
            found.images.map((img) =>
              mediaEntry({
                id: img.id,
                url: img.url,
                alt: img.alt ?? '',
                colorName: img.colorName ?? '',
                mediaType: img.mediaType,
                publicId: img.publicId,
                resourceType: img.resourceType,
                format: img.format,
              }),
            ),
          );
          setFeatures(
            found.features.length > 0
              ? found.features.map((f) => ({ id: f.id, title: f.title, description: f.description, icon: f.icon ?? '' }))
              : [{ title: '', description: '', icon: '' }],
          );
        })
        .catch((err) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          setError(err);
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }
    return () => controller.abort();
  }, [productId, isEdit]);

  const onTaxonomyCreated = (created: CreatedTaxonomy) => {
    if (created.kind === 'category') {
      setCategories((list) => [...list.filter((item) => item.slug !== created.value.slug), created.value]);
      setCategorySlug(created.value.slug);
    } else {
      setCollections((list) => [...list.filter((item) => item.slug !== created.value.slug), created.value]
        .sort((a, b) => a.name.localeCompare(b.name)));
      setCollectionSlug(created.value.slug);
    }
    setTaxonomyCreator(null);
  };

  const splitList = (v: string) => v.split(',').map((s) => s.trim()).filter(Boolean);

  const validate = (): string | null => {
    if (!name.trim()) return 'Name is required.';
    if (!/^[a-z0-9-]+$/.test(slug.trim()) || slug.trim().length < 2) return 'Slug must be lowercase letters, numbers and hyphens only.';
    if (description.trim().length < 10) return 'Description must be at least 10 characters.';
    if (!categorySlug) return taxonomyLoading ? 'Categories are still loading - please wait.' : 'Category is required.';
    const p = intFromInput(price);
    if (p === undefined || p <= 0) return 'Price must be a positive whole number of rupees.';
    if (compareAtPrice !== '') {
      const c = intFromInput(compareAtPrice);
      if (c === undefined || c <= 0) return 'Compare-at price must be a positive whole number of rupees.';
      if (c <= p) return 'Compare-at price must be greater than the selling price.';
    }
    if (Boolean(hsnCode.trim()) !== Boolean(gstRate.trim())) return 'Enter both HSN and GST rate, or leave both blank until verified.';
    if (hsnCode && !/^(?:\d{4}|\d{6}|\d{8})$/.test(hsnCode.trim())) return 'HSN must have 4, 6 or 8 digits.';
    if (gstRate && (!/^\d{1,3}(?:\.\d{1,2})?$/.test(gstRate) || Number(gstRate) <= 0 || Number(gstRate) > 100)) return 'Enter a positive GST percentage with up to two decimal places.';
    if (weightGrams !== '' && intFromInput(weightGrams) === undefined) return 'Weight must be a whole number of grams.';
    if (media.some((m) => m.uploading)) return 'Media uploads are still in progress - please wait for them to finish.';
    if (media.some((m) => !m.uploading && m.url.trim() && !/^https:\/\//.test(m.url.trim()))) return 'Media URLs must be valid https URLs.';
    if (media.some((m) => !m.uploading && m.error)) return 'At least one media file failed to upload - remove or retry it before saving.';
    if (isNew) {
      const active = variants.filter((v) => v.sku.trim() || v.colorName.trim());
      if (active.length === 0) return 'At least one variant is required.';
      const skus = active.map((v) => v.sku.trim());
      if (skus.some((s) => !/^[A-Z0-9-]+$/.test(s))) return 'SKUs must be uppercase letters, numbers and hyphens.';
      if (new Set(skus).size !== skus.length) return 'SKU values must be unique.';
      if (active.some((v) => !v.colorName.trim() || !/^#[0-9a-fA-F]{6}$/.test(v.colorHex))) return 'Each variant needs a colour name and a valid hex code.';
      if (active.some((v) => v.inventoryQty !== '' && intFromInput(v.inventoryQty) === undefined)) return 'Inventory quantities must be whole numbers.';
    }
    return null;
  };

  const mediaPayload = (): AdminProductImageInput[] =>
    media
      .filter((m) => !m.uploading && m.url.trim())
      .map((m) => ({
        ...(m.id ? { id: m.id } : {}),
        url: m.url.trim(),
        alt: m.alt.trim() || null,
        ...(m.mediaType === 'IMAGE' ? { colorName: m.colorName.trim() || null } : {}),
        mediaType: m.mediaType,
        ...(m.publicId ? { publicId: m.publicId } : {}),
        ...(m.resourceType ? { resourceType: m.resourceType } : {}),
        ...(m.format ? { format: m.format } : {}),
      }));

  const featuresPayload = () =>
    features
      .filter((f) => f.title.trim())
      .map((f) => ({
        ...(f.id ? { id: f.id } : {}),
        title: f.title.trim(),
        description: f.description.trim(),
        icon: f.icon.trim() || null,
      }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (taxonomyCreator || saving) return;
    setFormError(null);
    setNotice(null);
    const validation = validate();
    if (validation) {
      setFormError(validation);
      return;
    }
    setSaving(true);
    try {
      if (isNew) {
        const body: AdminProductCreateInput = {
          slug: slug.trim(),
          name: name.trim(),
          shortDescription: shortDescription.trim(),
          description: description.trim(),
          categorySlug,
          collectionSlug: collectionSlug || null,
          status,
          price: intFromInput(price)!,
          compareAtPrice: compareAtPrice === '' ? null : intFromInput(compareAtPrice)!,
          isFeatured,
          isNewArrival,
          isBestSeller,
          dimensions: dimensions.trim() || null,
          weightGrams: weightGrams === '' ? null : intFromInput(weightGrams)!,
          hsnCode: hsnCode.trim() || null,
          gstRateBps: gstRate ? Math.round(Number(gstRate) * 100) : null,
          capacity: capacity.trim() || null,
          materials: splitList(materials),
          tags: splitList(tags),
          seoTitle: seoTitle.trim() || null,
          seoDescription: seoDescription.trim() || null,
          images: mediaPayload().map((m) => {
            const { alt, colorName, ...rest } = m;
            return {
              ...rest,
              ...(alt ? { alt } : {}),
              ...(colorName ? { colorName } : {}),
            };
          }),
          features: featuresPayload().map((f) => ({
            title: f.title,
            description: f.description,
            ...(f.icon ? { icon: f.icon } : {}),
          })),
          variants: variants.filter((v) => v.sku.trim()).map((v) => ({
            sku: v.sku.trim(),
            colorName: v.colorName.trim(),
            colorHex: v.colorHex,
            size: v.size.trim() || null,
            ...(v.price !== '' ? { price: intFromInput(v.price)! } : {}),
            inventoryQty: v.inventoryQty === '' ? 0 : intFromInput(v.inventoryQty)!,
          })),
        };
        const created = await adminApi.products.create(body);
        navigate(`/studio/products/${encodeURIComponent(created.slug)}`, { replace: true });
      } else if (product) {
        const body: AdminProductUpdateInput = {
          slug: slug.trim(),
          name: name.trim(),
          shortDescription: shortDescription.trim(),
          description: description.trim(),
          categorySlug,
          ...(collectionSlug ? { collectionSlug } : { collectionSlug: null }),
          status,
          price: intFromInput(price)!,
          compareAtPrice: compareAtPrice === '' ? null : intFromInput(compareAtPrice)!,
          isFeatured,
          isNewArrival,
          isBestSeller,
          dimensions: dimensions.trim() || null,
          weightGrams: weightGrams === '' ? null : intFromInput(weightGrams)!,
          hsnCode: hsnCode.trim() || null,
          gstRateBps: gstRate ? Math.round(Number(gstRate) * 100) : null,
          capacity: capacity.trim() || null,
          materials: splitList(materials),
          tags: splitList(tags),
          seoTitle: seoTitle.trim() || null,
          seoDescription: seoDescription.trim() || null,
          images: mediaPayload(),
          features: featuresPayload(),
        };
        const saved = await adminApi.products.update(product.id, body);
        setProduct({ ...product, slug: saved.slug, status });
        setNotice('Product saved. Changes are audit-logged.');
      }
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const deleteRow = <T,>(list: T[], setList: (l: T[]) => void, index: number) => {
    const next = [...list];
    next.splice(index, 1);
    setList(next);
  };

  const modeLabel = useMemo(() => (isNew ? 'New Product' : 'Edit Product'), [isNew]);

  if (loading) return <LoadingBlock label="Loading product…" />;
  if (error) return <ErrorBlock err={error} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-semibold text-neutral-900">{modeLabel}</h1>
            {product && <StatusBadge status={product.status} />}
          </div>
          <p className="mt-1 text-sm text-neutral-500">
            {product ? product.slug : 'All changes are validated and audit-logged by the backend.'}
          </p>
        </div>
        <Link to="/studio/products" className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium hover:bg-neutral-50">
          ← Back to products
        </Link>
      </div>

      {product && product.variants.length > 0 && (
        <Card className="p-4">
          <p className="text-xs text-neutral-500">
            Variants and their stock are managed through the Inventory section (audited stock movements). Edit prices and
            details of a variant there.
          </p>
          <div className="mt-3">
            <div className="text-xs font-medium uppercase tracking-wider text-neutral-400">Variants</div>
            <ul className="mt-1 space-y-1 text-sm">
              {product.variants.map((v) => (
                <li key={v.id} className="flex items-center gap-2">
                  <span className="inline-block h-3 w-3 rounded-full border border-neutral-300" style={{ background: v.colorHex }} />
                  {v.sku} · {v.colorName}{v.size ? ` · ${v.size}` : ''} · {v.inventory?.availableQty ?? 0} in stock
                </li>
              ))}
            </ul>
          </div>
        </Card>
      )}

      <form onSubmit={onSubmit} className="space-y-6">
        <Card className="p-5">
          <CardHeader title="Basics" />
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className={labelCls}>
              Name
              <input value={name} onChange={(e) => setName(e.target.value)} required className={inputCls} />
            </label>
            <label className={labelCls}>
              Slug
              <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="athlete-40l-backpack" className={inputCls} />
            </label>
            <div>
              <label className={labelCls}>
                Category
                <select
                  value={categorySlug}
                  onChange={(e) => setCategorySlug(e.target.value)}
                  required
                  disabled={taxonomyLoading || taxonomyError !== null}
                  className={cn(inputCls, (taxonomyLoading || taxonomyError !== null) && 'bg-neutral-100')}
                >
                  <option value="">
                    {taxonomyLoading ? 'Loading categories…' : taxonomyError ? 'Categories unavailable' : 'Select a category…'}
                  </option>
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug}>{c.name} ({c.world})</option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                onClick={() => setTaxonomyCreator('category')}
                aria-expanded={taxonomyCreator === 'category'}
                disabled={saving || taxonomyCreator !== null || taxonomyLoading || taxonomyError !== null}
                className="mt-2 text-xs font-medium text-neutral-700 hover:text-neutral-900 hover:underline disabled:opacity-50"
              >
                + Add category
              </button>
              {taxonomyCreator === 'category' && (
                <TaxonomyCreator kind="category" onCreated={onTaxonomyCreated} onCancel={() => setTaxonomyCreator(null)} />
              )}
            </div>
            <div>
              <label className={labelCls}>
                Collection
                <select
                  value={collectionSlug}
                  onChange={(e) => setCollectionSlug(e.target.value)}
                  disabled={collectionsLoading || collectionsError}
                  className={cn(inputCls, (collectionsLoading || collectionsError) && 'bg-neutral-100')}
                >
                  <option value="">{collectionsLoading ? 'Loading collections…' : collectionsError ? 'Collections unavailable' : 'None'}</option>
                  {collections.map((c) => (
                    <option key={c.slug} value={c.slug}>{c.name}</option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                onClick={() => setTaxonomyCreator('collection')}
                aria-expanded={taxonomyCreator === 'collection'}
                disabled={saving || taxonomyCreator !== null || collectionsLoading || collectionsError}
                className="mt-2 text-xs font-medium text-neutral-700 hover:text-neutral-900 hover:underline disabled:opacity-50"
              >
                + Add collection
              </button>
              {taxonomyCreator === 'collection' && (
                <TaxonomyCreator kind="collection" onCreated={onTaxonomyCreated} onCancel={() => setTaxonomyCreator(null)} />
              )}
            </div>
            <label className={labelCls}>
              Short description
              <input value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} maxLength={500} className={inputCls} />
            </label>
            <label className={labelCls}>
              Status
              <select value={status} onChange={(e) => setStatus(e.target.value as AdminProductStatus)} className={inputCls}>
                <option value="DRAFT">Draft (hidden from store)</option>
                <option value="ACTIVE">Active (live)</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </label>
            <label className={cn(labelCls, 'sm:col-span-2')}>
              Description
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={5} required className={inputCls} />
            </label>
          </div>
        </Card>

        <Card className="p-5">
          <CardHeader title="Pricing & Flags" />
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className={labelCls}>
              Price (₹, whole rupees)
              <input type="number" min={1} step={1} value={price} onChange={(e) => setPrice(e.target.value)} required className={inputCls} />
            </label>
            <label className={labelCls}>
              Compare-at price (₹, optional)
              <input type="number" min={1} step={1} value={compareAtPrice} onChange={(e) => setCompareAtPrice(e.target.value)} className={inputCls} />
            </label>
            <div className="flex flex-col justify-center gap-2 pt-4">
              {([['Featured', isFeatured, setIsFeatured], ['New arrival', isNewArrival, setIsNewArrival], ['Best seller', isBestSeller, setIsBestSeller]] as const).map(([label, val, set]) => (
                <label key={label} className="flex items-center gap-2 text-sm text-neutral-700">
                  <input type="checkbox" checked={val} onChange={(e) => set(e.target.checked)} />
                  {label}
                </label>
              ))}
            </div>
          </div>
        </Card>

        <MediaManager entries={media} setEntries={setMedia} />

        <Card className="p-5">
          <CardHeader
            title="Features"
            action={
              <button type="button" onClick={() => setFeatures([...features, { title: '', description: '', icon: '' }])} className="text-xs font-medium text-neutral-600 hover:text-neutral-900">
                + Add feature
              </button>
            }
          />
          <div className="mt-3 space-y-3">
            {features.map((f, idx) => (
              <div key={idx} className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_2fr_1fr_auto]">
                <input value={f.title} onChange={(e) => setFeatures(features.map((m, i) => (i === idx ? { ...m, title: e.target.value } : m)))} placeholder="Title" className={inputCls} />
                <input value={f.description} onChange={(e) => setFeatures(features.map((m, i) => (i === idx ? { ...m, description: e.target.value } : m)))} placeholder="Description" className={inputCls} />
                <input value={f.icon} onChange={(e) => setFeatures(features.map((m, i) => (i === idx ? { ...m, icon: e.target.value } : m)))} placeholder="Icon (optional)" className={inputCls} />
                <button type="button" onClick={() => deleteRow(features, setFeatures, idx)} className="mt-1.5 rounded-md border border-neutral-300 px-3 text-sm text-red-600 hover:bg-red-50">Remove</button>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <CardHeader title="GST classification" />
          <p className="mt-2 text-sm text-neutral-600">Use only accountant-approved HSN and GST rates. Storefront prices remain GST-inclusive; these fields are used for invoices, not an extra checkout charge. Leave blank until verified.</p>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className={labelCls}>HSN code<input value={hsnCode} onChange={e => setHsnCode(e.target.value)} inputMode="numeric" maxLength={8} className={inputCls} /></label>
            <label className={labelCls}>GST rate (%)<input value={gstRate} onChange={e => setGstRate(e.target.value)} type="number" min={0.01} max={100} step={0.01} className={inputCls} /></label>
          </div>
        </Card>

        <Card className="p-5">
          <CardHeader title="Specifications" />
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className={labelCls}>
              Dimensions
              <input value={dimensions} onChange={(e) => setDimensions(e.target.value)} placeholder="32 × 21 × 48 cm" maxLength={120} className={inputCls} />
            </label>
            <label className={labelCls}>
              Weight (grams)
              <input type="number" min={1} step={1} value={weightGrams} onChange={(e) => setWeightGrams(e.target.value)} className={inputCls} />
            </label>
            <label className={labelCls}>
              Capacity
              <input value={capacity} onChange={(e) => setCapacity(e.target.value)} placeholder="40 L" maxLength={60} className={inputCls} />
            </label>
            <label className={labelCls}>
              Materials (comma separated)
              <input value={materials} onChange={(e) => setMaterials(e.target.value)} placeholder="900D polyester, YKK zips" className={inputCls} />
            </label>
            <label className={labelCls}>
              Tags (comma separated)
              <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="gym, travel" className={inputCls} />
            </label>
          </div>
        </Card>

        <Card className="p-5">
          <CardHeader title="SEO" />
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className={labelCls}>
              SEO title
              <input value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} maxLength={200} className={inputCls} />
            </label>
            <label className={labelCls}>
              SEO description
              <input value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} maxLength={500} className={inputCls} />
            </label>
          </div>
        </Card>

        {isNew && (
          <Card className="p-5">
            <CardHeader
              title="Variants & SKUs"
              action={
                <button type="button" onClick={() => setVariants([...variants, { sku: '', colorName: '', colorHex: '#000000', size: '', price: '', inventoryQty: '0' }])} className="text-xs font-medium text-neutral-600 hover:text-neutral-900">
                  + Add variant
                </button>
              }
            />
            <p className="mt-3 text-xs text-neutral-500">
              At least one variant is required. Sizes are optional (not every product has sizes). Stock set here is
              recorded as the initial inventory movement.
            </p>
            <div className="mt-3 space-y-3">
              {variants.map((v, idx) => (
                <div key={idx} className="grid grid-cols-2 gap-3 sm:grid-cols-[1fr_1fr_auto_1fr_1fr_1fr_auto]">
                  <input value={v.sku} onChange={(e) => setVariants(variants.map((m, i) => (i === idx ? { ...m, sku: e.target.value.toUpperCase() } : m)))} placeholder="SKU (e.g. KIEN-ATH-BLK)" className={inputCls} />
                  <input value={v.colorName} onChange={(e) => setVariants(variants.map((m, i) => (i === idx ? { ...m, colorName: e.target.value } : m)))} placeholder="Colour name" className={inputCls} />
                  <input type="color" value={v.colorHex} onChange={(e) => setVariants(variants.map((m, i) => (i === idx ? { ...m, colorHex: e.target.value } : m)))} title="Colour" className="mt-1.5 h-9 w-12 rounded border border-neutral-300" />
                  <input value={v.size} onChange={(e) => setVariants(variants.map((m, i) => (i === idx ? { ...m, size: e.target.value } : m)))} placeholder="Size (optional)" className={inputCls} />
                  <input type="number" min={1} step={1} value={v.price} onChange={(e) => setVariants(variants.map((m, i) => (i === idx ? { ...m, price: e.target.value } : m)))} placeholder="Price override ₹" className={inputCls} />
                  <input type="number" min={0} step={1} value={v.inventoryQty} onChange={(e) => setVariants(variants.map((m, i) => (i === idx ? { ...m, inventoryQty: e.target.value } : m)))} placeholder="Stock qty" className={inputCls} />
                  <button type="button" onClick={() => deleteRow(variants, setVariants, idx)} className="mt-1.5 rounded-md border border-neutral-300 px-3 text-sm text-red-600 hover:bg-red-50">Remove</button>
                </div>
              ))}
            </div>
          </Card>
        )}

        {taxonomyError && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <span>{taxonomyError}</span>
            <button
              type="button"
              onClick={() => setTaxonomyRetry((r) => r + 1)}
              disabled={taxonomyCreator !== null || collectionsLoading}
              className="rounded-md border border-amber-300 px-3 py-1.5 text-xs font-medium hover:bg-amber-100"
            >
              Retry loading categories
            </button>
          </div>
        )}
        {collectionsError && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <span>Could not load collections from the server. Retry without losing your product details.</span>
            <button type="button" onClick={() => setTaxonomyRetry((r) => r + 1)} disabled={taxonomyCreator !== null || taxonomyLoading} className="rounded-md border border-amber-300 px-3 py-1.5 text-xs font-medium hover:bg-amber-100 disabled:opacity-50">
              Retry loading collections
            </button>
          </div>
        )}
        {!taxonomyLoading && !taxonomyError && categoriesLoaded && categories.length === 0 && (
          <div className="rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-800">
            No categories exist yet. Every product requires one - choose Add category above to create one.
          </div>
        )}
        {formError && <div className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{formError}</div>}
        {notice && <div className="rounded-md bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}

        <div className="flex justify-end gap-3">
          <Link to="/studio/products" className="rounded-md border border-neutral-300 px-5 py-2.5 text-sm font-medium hover:bg-neutral-50">
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving || taxonomyCreator !== null || taxonomyLoading || taxonomyError !== null}
            title={taxonomyCreator ? 'Finish or cancel the new category or collection first' : taxonomyLoading || taxonomyError !== null ? 'Categories must load before saving' : undefined}
            className="rounded-md bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
          >
            {saving ? 'Saving…' : isNew ? 'Create Product' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
