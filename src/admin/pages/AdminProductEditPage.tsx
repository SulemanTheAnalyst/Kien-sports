import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { adminApi } from '../../services/adminApi';
import { kienApi } from '../../services/api';
import type { AdminProduct, AdminProductCreateInput, AdminProductStatus } from '../types';
import type { Category, Collection } from '../../types';
import { ApiError } from '../../services/api';
import { Card, CardHeader, ErrorBlock, LoadingBlock, StatusBadge, cn, errorMessage } from '../ui';

/**
 * Product create/edit.
 *
 * - Prices are rupee integers, matching the backend contract (money is stored
 *   as paise server-side; the API boundary converts).
 * - On edit, only fields supported by PATCH /admin/products/:id are editable.
 *   Images, features and variants are managed at creation time; editing them
 *   on existing products is not yet supported by the backend API.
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

interface ImageDraft {
  url: string;
  alt: string;
  colorName: string;
}

interface FeatureDraft {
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
  const [capacity, setCapacity] = useState('');
  const [materials, setMaterials] = useState('');
  const [tags, setTags] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [images, setImages] = useState<ImageDraft[]>([{ url: '', alt: '', colorName: '' }]);
  const [features, setFeatures] = useState<FeatureDraft[]>([{ title: '', description: '', icon: '' }]);
  const [variants, setVariants] = useState<VariantDraft[]>([{ sku: '', colorName: '', colorHex: '#000000', size: '', price: '', inventoryQty: '0' }]);

  useEffect(() => {
    const controller = new AbortController();
    setTaxonomyError(null);
    setTaxonomyLoading(true);
    setCollectionsError(false);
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
      });
    if (isEdit && productId) {
      setLoading(true);
      // Load the full product via the admin catalog endpoint (search by slug,
      // then exact-match by slug or id).
      adminApi.products
        .list({ search: productId, limit: 60 }, controller.signal)
        .then((res) => {
          const found = res.data.find((p) => p.slug === productId || p.id === productId) ?? null;
          if (!found) throw new ApiError(404, 'NOT_FOUND', 'Product not found.');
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
          setMaterials(found.materials.join(', '));
          setTags(found.tags.join(', '));
          setSeoTitle(found.seoTitle ?? '');
          setSeoDescription(found.seoDescription ?? '');
        })
        .catch((err) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          setError(err);
        })
        .finally(() => setLoading(false));
    }
    return () => controller.abort();
  }, [productId, isEdit, taxonomyRetry]);

  const splitList = (v: string) => v.split(',').map((s) => s.trim()).filter(Boolean);

  const validate = (): string | null => {
    if (!name.trim()) return 'Name is required.';
    if (isNew && !/^[a-z0-9-]+$/.test(slug.trim())) return 'Slug must be lowercase letters, numbers and hyphens only.';
    if (description.trim().length < 10) return 'Description must be at least 10 characters.';
    if (!categorySlug) return taxonomyLoading ? 'Categories are still loading - please wait.' : 'Category is required.';
    const p = intFromInput(price);
    if (p === undefined || p <= 0) return 'Price must be a positive whole number of rupees.';
    if (compareAtPrice !== '') {
      const c = intFromInput(compareAtPrice);
      if (c === undefined || c <= 0) return 'Compare-at price must be a positive whole number of rupees.';
      if (c <= p) return 'Compare-at price must be greater than the selling price.';
    }
    if (weightGrams !== '' && intFromInput(weightGrams) === undefined) return 'Weight must be a whole number of grams.';
    if (isNew) {
      const active = variants.filter((v) => v.sku.trim() || v.colorName.trim());
      if (active.length === 0) return 'At least one variant is required.';
      const skus = active.map((v) => v.sku.trim());
      if (skus.some((s) => !/^[A-Z0-9-]+$/.test(s))) return 'SKUs must be uppercase letters, numbers and hyphens.';
      if (new Set(skus).size !== skus.length) return 'SKU values must be unique.';
      if (active.some((v) => !v.colorName.trim() || !/^#[0-9a-fA-F]{6}$/.test(v.colorHex))) return 'Each variant needs a colour name and a valid hex code.';
      if (active.some((v) => v.inventoryQty !== '' && intFromInput(v.inventoryQty) === undefined)) return 'Inventory quantities must be whole numbers.';
      if (images.some((i) => i.url.trim() && !/^https:\/\//.test(i.url.trim()))) return 'Image URLs must be valid https URLs.';
    }
    return null;
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
          capacity: capacity.trim() || null,
          materials: splitList(materials),
          tags: splitList(tags),
          seoTitle: seoTitle.trim() || null,
          seoDescription: seoDescription.trim() || null,
          images: images.filter((i) => i.url.trim()).map((i) => ({
            url: i.url.trim(),
            alt: i.alt.trim() || undefined,
            colorName: i.colorName.trim() || undefined,
          })),
          features: features.filter((f) => f.title.trim()).map((f) => ({
            title: f.title.trim(),
            description: f.description.trim(),
            icon: f.icon.trim() || undefined,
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
        await adminApi.products.update(product.id, {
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
          capacity: capacity.trim() || null,
          materials: splitList(materials),
          tags: splitList(tags),
          seoTitle: seoTitle.trim() || null,
          seoDescription: seoDescription.trim() || null,
        });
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

      {product && (
        <Card className="p-4">
          <p className="text-xs text-neutral-500">
            Variants, images and feature blocks are set at creation and shown below for reference. Editing them on an
            existing product requires new backend endpoints and is not yet available.
          </p>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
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
            <div>
              <div className="text-xs font-medium uppercase tracking-wider text-neutral-400">Images</div>
              <div className="mt-1 flex flex-wrap gap-2">
                {product.images.length === 0 ? (
                  <span className="text-sm text-neutral-500">No images.</span>
                ) : (
                  product.images.map((img) => (
                    <img key={img.id} src={img.url} alt={img.alt ?? product.name} className="h-16 w-16 rounded-md object-cover" />
                  ))
                )}
              </div>
            </div>
            <div>
              <div className="text-xs font-medium uppercase tracking-wider text-neutral-400">Features</div>
              <ul className="mt-1 text-sm text-neutral-600">
                {product.features.length === 0 ? <li>None.</li> : product.features.map((f) => <li key={f.id}>{f.title}</li>)}
              </ul>
            </div>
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
              {isNew ? (
                <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="athlete-40l-backpack" className={inputCls} />
              ) : (
                <input value={slug} disabled className={cn(inputCls, 'bg-neutral-100 text-neutral-500')} />
              )}
            </label>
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
            <label className={labelCls}>
              Collection
              <select value={collectionSlug} onChange={(e) => setCollectionSlug(e.target.value)} className={inputCls}>
                <option value="">None</option>
                {collections.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.name}</option>
                ))}
              </select>
            </label>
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
          <>
            <Card className="p-5">
              <CardHeader
                title="Images"
                action={
                  <button type="button" onClick={() => setImages([...images, { url: '', alt: '', colorName: '' }])} className="text-xs font-medium text-neutral-600 hover:text-neutral-900">
                    + Add image
                  </button>
                }
              />
              <p className="mt-3 text-xs text-neutral-500">
                Provide hosted image URLs (e.g. Cloudinary-delivered URLs). Uploads are stored and served by the existing
                image infrastructure; no upload credentials are exposed to this panel.
              </p>
              <div className="mt-3 space-y-3">
                {images.map((img, idx) => (
                  <div key={idx} className="grid grid-cols-1 gap-3 sm:grid-cols-[2fr_1fr_1fr_auto]">
                    <input value={img.url} onChange={(e) => setImages(images.map((m, i) => (i === idx ? { ...m, url: e.target.value } : m)))} placeholder="https://… (in display order)" className={inputCls} />
                    <input value={img.alt} onChange={(e) => setImages(images.map((m, i) => (i === idx ? { ...m, alt: e.target.value } : m)))} placeholder="Alt text" className={inputCls} />
                    <input value={img.colorName} onChange={(e) => setImages(images.map((m, i) => (i === idx ? { ...m, colorName: e.target.value } : m)))} placeholder="Colour name (optional)" className={inputCls} />
                    <button type="button" onClick={() => deleteRow(images, setImages, idx)} className="mt-1.5 rounded-md border border-neutral-300 px-3 text-sm text-red-600 hover:bg-red-50">Remove</button>
                  </div>
                ))}
              </div>
            </Card>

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
          </>
        )}

        {taxonomyError && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <span>{taxonomyError}</span>
            <button
              type="button"
              onClick={() => setTaxonomyRetry((r) => r + 1)}
              className="rounded-md border border-amber-300 px-3 py-1.5 text-xs font-medium hover:bg-amber-100"
            >
              Retry loading categories
            </button>
          </div>
        )}
        {collectionsError && (
          <div className="rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Could not load collections from the server. You can still save the product without one - retry by reloading the page.
          </div>
        )}
        {!taxonomyLoading && !taxonomyError && categoriesLoaded && categories.length === 0 && (
          <div className="rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-800">
            No categories exist yet, and every product requires one. Categories are reference data managed on the
            server (see prisma/seed.ts in the backend) - ask the site administrator to initialize them, then retry
            loading here.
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
            disabled={saving || taxonomyLoading || taxonomyError !== null}
            title={taxonomyLoading || taxonomyError !== null ? 'Categories must load before saving' : undefined}
            className="rounded-md bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
          >
            {saving ? 'Saving…' : isNew ? 'Create Product' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
