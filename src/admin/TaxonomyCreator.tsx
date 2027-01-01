import { useState } from 'react';
import { adminApi } from '../services/adminApi';
import type { Category, Collection } from '../types';
import { errorMessage } from './ui';

export type TaxonomyKind = 'category' | 'collection';
export type CreatedTaxonomy =
  | { kind: 'category'; value: Category }
  | { kind: 'collection'; value: Collection };

const inputCls = 'mt-1 block w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 outline-none focus:border-neutral-900';
const labelCls = 'block text-xs font-medium text-neutral-600';

const slugFromName = (name: string) =>
  name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');

export function TaxonomyCreator({
  kind,
  onCreated,
  onCancel,
}: {
  kind: TaxonomyKind;
  onCreated: (created: CreatedTaxonomy) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [description, setDescription] = useState('');
  const [world, setWorld] = useState<Category['world'] | ''>('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    if (saving) return;
    setError(null);
    if (name.trim().length < 2) {
      setError('Enter a name of at least 2 characters.');
      return;
    }
    const cleanSlug = slug.trim();
    if (cleanSlug.length < 2 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cleanSlug)) {
      setError('Use a slug of at least 2 characters with lowercase letters, numbers and single hyphens.');
      return;
    }
    if (kind === 'category' && !world) {
      setError('Select Sport or Lifestyle.');
      return;
    }
    const body = { name: name.trim(), slug: cleanSlug, description: description.trim() };
    setSaving(true);
    try {
      if (kind === 'category' && world) {
        onCreated({ kind: 'category', value: await adminApi.taxonomy.createCategory({ ...body, world }) });
      } else if (kind === 'collection') {
        onCreated({ kind: 'collection', value: await adminApi.taxonomy.createCollection(body) });
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // This fieldset lives inside the product form. Its buttons never submit
  // that outer form, and Enter in an input saves the taxonomy only.
  return (
    <fieldset
      aria-label={`New ${kind}`}
      disabled={saving}
      className="mt-3 min-w-0 space-y-3 rounded-md border border-neutral-200 bg-neutral-50 p-3"
      onKeyDown={(e) => {
        if (e.key === 'Enter' && e.target instanceof HTMLInputElement && !e.nativeEvent.isComposing) {
          e.preventDefault();
          void save();
        }
      }}
    >
      <label className={labelCls}>
        Name
        <input
          value={name}
          maxLength={120}
          onChange={(e) => {
            setName(e.target.value);
            if (!slugEdited) setSlug(slugFromName(e.target.value));
          }}
          placeholder={kind === 'category' ? 'e.g. Training Bags' : 'e.g. Performance Series'}
          className={inputCls}
        />
      </label>
      <label className={labelCls}>
        Slug
        <input
          value={slug}
          maxLength={60}
          onChange={(e) => { setSlugEdited(true); setSlug(e.target.value); }}
          className={inputCls}
        />
      </label>
      {kind === 'category' && (
        <label className={labelCls}>
          World
          <select value={world} onChange={(e) => setWorld(e.target.value as Category['world'] | '')} className={inputCls}>
            <option value="">Select a world…</option>
            <option value="sport">Sport</option>
            <option value="lifestyle">Lifestyle</option>
          </select>
        </label>
      )}
      <label className={labelCls}>
        Description (optional)
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={1000} rows={2} className={inputCls} />
      </label>
      {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onCancel} className="rounded-md border border-neutral-300 px-3 py-1.5 text-xs font-medium hover:bg-white disabled:opacity-50">Cancel</button>
        <button type="button" onClick={() => void save()} className="rounded-md bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-800 disabled:opacity-50">
          {saving ? 'Adding…' : `Add ${kind}`}
        </button>
      </div>
    </fieldset>
  );
}
