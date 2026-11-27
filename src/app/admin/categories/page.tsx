'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Trash2 } from 'lucide-react';
import { apiDelete, apiGet, apiPost, peekApiCache, ApiError } from '@/lib/api';
import type { Category, Tag } from '@/types';

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>(
    () => peekApiCache<Category[]>('/api/categories') || []
  );
  const [tags, setTags] = useState<Tag[]>(() => peekApiCache<Tag[]>('/api/tags') || []);
  const [loading, setLoading] = useState(
    () => !peekApiCache<Category[]>('/api/categories') || !peekApiCache<Tag[]>('/api/tags')
  );

  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catSort, setCatSort] = useState(0);
  const [tagName, setTagName] = useState('');

  const loadData = () => {
    if (!peekApiCache<Category[]>('/api/categories')) setLoading(true);
    Promise.all([apiGet<Category[]>('/api/categories'), apiGet<Tag[]>('/api/tags')])
      .then(([cats, t]) => {
        setCategories(cats);
        setTags(t);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiPost('/api/categories', {
        name: catName.trim(),
        description: catDesc.trim() || null,
        sortOrder: Number(catSort) || 0,
      });
      toast.success('Category added.');
      setCatName('');
      setCatDesc('');
      loadData();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to create category.');
    }
  };

  const handleDeleteCategory = async (id: string) => {
    try {
      await apiDelete(`/api/categories/${id}`);
      toast.success('Category deleted.');
      loadData();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Cannot delete category.');
    }
  };

  const handleAddTag = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiPost('/api/tags', { name: tagName.trim() });
      toast.success('Tag created.');
      setTagName('');
      loadData();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to create tag.');
    }
  };

  const handleDeleteTag = async (id: string) => {
    try {
      await apiDelete(`/api/tags/${id}`);
      toast.success('Tag removed.');
      loadData();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to remove tag.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="border-b border-charcoal-200 pb-4">
        <h1 className="font-serif text-3xl font-bold text-charcoal-700">
          Categories &amp; Topic Tags
        </h1>
        <p className="text-xs text-charcoal-400 mt-1">
          Organise policy verticals and cross-cutting editorial topics.
        </p>
      </div>

      {loading ? (
        <div className="p-8 text-center text-sm text-charcoal-400">Loading taxonomy...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-5">
            <form
              onSubmit={handleAddCategory}
              className="bg-white border border-charcoal-200 p-5 space-y-3"
            >
              <h2 className="font-serif text-lg font-bold text-charcoal-700">
                Add Policy Vertical
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="Vertical Name *"
                  className="sm:col-span-3 px-3 py-2 border border-charcoal-200 text-sm"
                />
                <input
                  type="number"
                  value={catSort}
                  onChange={(e) => setCatSort(parseInt(e.target.value, 10) || 0)}
                  placeholder="Order"
                  className="px-3 py-2 border border-charcoal-200 text-sm"
                />
              </div>
              <input
                type="text"
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                placeholder="Short description..."
                className="w-full px-3 py-2 border border-charcoal-200 text-sm"
              />
              <button type="submit" className="btn-primary text-xs inline-flex items-center gap-1.5">
                <Plus className="w-3.5 h-3.5" /> Add Category
              </button>
            </form>

            <div className="bg-white border border-charcoal-200 divide-y divide-charcoal-100">
              {categories.map((c) => (
                <div key={c.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-serif font-bold text-charcoal-700">{c.name}</div>
                    <div className="text-xs text-charcoal-400">
                      /{c.slug} • {c._count?.articles ?? 0} articles
                    </div>
                    {c.description && (
                      <p className="text-xs text-charcoal-500 mt-1">{c.description}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(c.id)}
                    className="p-1.5 text-burgundy-500 hover:bg-burgundy-50 shrink-0"
                    title="Delete category"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <form
              onSubmit={handleAddTag}
              className="bg-white border border-charcoal-200 p-5 space-y-3"
            >
              <h2 className="font-serif text-lg font-bold text-charcoal-700">Add Topic Tag</h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={tagName}
                  onChange={(e) => setTagName(e.target.value)}
                  placeholder="e.g. Digital Public Infrastructure"
                  className="flex-1 px-3 py-2 border border-charcoal-200 text-sm"
                />
                <button type="submit" className="btn-primary text-xs">
                  Add
                </button>
              </div>
            </form>

            <div className="bg-white border border-charcoal-200 p-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-charcoal-400 mb-3">
                All Tags ({tags.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {tags.map((t) => (
                  <span
                    key={t.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-cream-50 border border-charcoal-200 text-xs text-charcoal-600"
                  >
                    <span>
                      {t.name} ({t._count?.articles ?? 0})
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteTag(t.id)}
                      className="text-burgundy-500 hover:text-burgundy-700"
                      title="Remove tag"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
