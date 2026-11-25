'use client';

import { useEffect, useState, useRef } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import {
  Save,
  Send,
  CheckCircle2,
  Clock,
  Globe,
  Archive,
  Eye,
  Plus,
  Trash2,
  Upload,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { apiGet, apiPost, apiPut, apiUploadImage, ApiError } from '@/lib/api';
import { generateSlug } from '@/lib/helpers';
import { StatusBadge } from './StatusBadge';

const TipTapEditor = dynamic(
  () => import('./TipTapEditor').then((mod) => mod.TipTapEditor),
  {
    ssr: false,
    loading: () => (
      <div className="border border-charcoal-200 bg-white min-h-[420px] p-6 animate-pulse text-xs text-charcoal-400">
        Loading rich-text editor...
      </div>
    ),
  }
);
import type {
  Article,
  ArticleFormat,
  ArticleReference,
  ArticleStatus,
  Author,
  Category,
  Tag,
} from '@/types';

const ARTICLE_TEMPLATES: Record<
  ArticleFormat,
  { label: string; content: string; abstract?: string }
> = {
  NEWS: {
    label: 'News Dispatch',
    content:
      '<p>Lead paragraph summarizing the regulatory development, announcement, or policy milestone.</p><h2>Key Context</h2><p>Background context and institutional stakeholders involved.</p><h2>What Changes</h2><p>Specific provisions, timelines, and operational impact.</p>',
  },
  ANALYSIS: {
    label: 'Policy Analysis',
    content:
      '<p>Opening thesis framing why this policy decision matters now.</p><h2>Institutional Mechanics</h2><p>Detailed examination of statutory, fiscal, or administrative incentives.</p><h2>Trade-offs and Constraints</h2><p>Assessment of competing objectives and implementation risks.</p>',
  },
  EXPLAINER: {
    label: 'Explainer',
    content:
      '<p>A clear, plain-language overview of the topic for readers encountering it for the first time.</p><h2>1. How the System Currently Works</h2><p>Explain the existing framework or statute.</p><h2>2. Why Reform Is Being Debated</h2><p>Outline key arguments from parliamentary panels or expert committees.</p><h2>3. What Happens Next</h2><p>Upcoming legislative or regulatory checkpoints.</p>',
  },
  RESEARCH: {
    label: 'Research Brief',
    abstract:
      'Summarize the core empirical finding, time window covered, and primary institutional datasets examined in this research brief.',
    content:
      '<h2>Introduction</h2><p>State the policy problem and why existing data leaves open questions.</p><h2>Data &amp; Findings</h2><p>Present empirical evidence, charts, or comparative tables.</p><h2>Conclusion</h2><p>Synthesize actionable recommendations for regulators or legislators.</p>',
  },
  OPINION: {
    label: 'Opinion Essay',
    content:
      '<p>Open with a direct, compelling premise on the civic, constitutional, or economic question at stake.</p><h2>The Core Argument</h2><p>Advance supporting evidence and historical parallels.</p><h2>Addressing Counterarguments</h2><p>Engage directly with the strongest opposing critique before concluding.</p>',
  },
};

export function ArticleEditorClient({ articleId }: { articleId?: string }) {
  const router = useRouter();
  const { user, features } = useAuth();
  const isEditing = Boolean(articleId);
  const isPrivileged = user?.role === 'ADMIN' || user?.role === 'EDITOR';

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [authors, setAuthors] = useState<Author[]>([]);
  const [newTagName, setNewTagName] = useState('');

  const [slugLocked, setSlugLocked] = useState(isEditing);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [slug, setSlug] = useState('');
  const [content, setContent] = useState('<p></p>');
  const [excerpt, setExcerpt] = useState('');
  const [featuredImage, setFeaturedImage] = useState('');
  const [imageCaption, setImageCaption] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [authorId, setAuthorId] = useState('');
  const [format, setFormat] = useState<ArticleFormat>('ANALYSIS');
  const [status, setStatus] = useState<ArticleStatus>('DRAFT');

  const [abstract, setAbstract] = useState('');
  const [researchQuestion, setResearchQuestion] = useState('');
  const [methodology, setMethodology] = useState('');
  const [policyImplications, setPolicyImplications] = useState('');

  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [canonicalUrl, setCanonicalUrl] = useState('');

  const [tagIds, setTagIds] = useState<string[]>([]);
  const [references, setReferences] = useState<ArticleReference[]>([]);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isTrending, setIsTrending] = useState(false);
  const [scheduledAt, setScheduledAt] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [cats, allTags, authList, existingArticle] = await Promise.all([
          apiGet<Category[]>('/api/categories'),
          apiGet<Tag[]>('/api/tags'),
          features.multiRoleWorkflow && isPrivileged
            ? apiGet<Author[]>('/api/authors?includeAll=true')
            : Promise.resolve([]),
          articleId ? apiGet<Article>(`/api/articles/id/${articleId}`) : Promise.resolve(null),
        ]);

        if (!active) return;
        setCategories(cats);
        setTags(allTags);
        setAuthors(authList);

        if (existingArticle) {
          setTitle(existingArticle.title);
          setSubtitle(existingArticle.subtitle || '');
          setSlug(existingArticle.slug);
          setContent(existingArticle.content || '<p></p>');
          setExcerpt(existingArticle.excerpt || '');
          setFeaturedImage(existingArticle.featuredImage || '');
          setImageCaption(existingArticle.imageCaption || '');
          setCategoryId(existingArticle.categoryId || existingArticle.category?.id || '');
          setAuthorId(existingArticle.authorId || existingArticle.author?.id || '');
          setFormat(existingArticle.format);
          setStatus(existingArticle.status);
          setAbstract(existingArticle.abstract || '');
          setResearchQuestion(existingArticle.researchQuestion || '');
          setMethodology(existingArticle.methodology || '');
          setPolicyImplications(existingArticle.policyImplications || '');
          setSeoTitle(existingArticle.seoTitle || '');
          setSeoDescription(existingArticle.seoDescription || '');
          setCanonicalUrl(existingArticle.canonicalUrl || '');
          setTagIds(existingArticle.tags.map((t) => t.tag.id));
          setReferences(existingArticle.references || []);
          setIsFeatured(existingArticle.isFeatured);
          setIsTrending(existingArticle.isTrending);
          setScheduledAt(
            existingArticle.scheduledAt
              ? new Date(existingArticle.scheduledAt).toISOString().slice(0, 16)
              : ''
          );
          setSlugLocked(true);
        } else if (cats.length > 0) {
          setCategoryId(cats[0].id);
        }
      } catch (err) {
        toast.error(err instanceof ApiError ? err.message : 'Failed to load editor data.');
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [articleId, features.multiRoleWorkflow, isPrivileged]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugLocked && !isEditing) {
      setSlug(generateSlug(val));
    }
  };

  const applyTemplate = (fmt: ArticleFormat) => {
    const tpl = ARTICLE_TEMPLATES[fmt];
    setFormat(fmt);
    setContent(tpl.content);
    if (tpl.abstract) setAbstract(tpl.abstract);
    toast.success(`${tpl.label} template applied.`);
  };

  const handleCoverUpload = async (file: File) => {
    setUploadingCover(true);
    try {
      const res = await apiUploadImage(file, title || file.name);
      setFeaturedImage(res.url);
      toast.success('Featured image uploaded.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to upload image.');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleCreateTag = async () => {
    const trimmed = newTagName.trim();
    if (!trimmed) return;
    try {
      const created = await apiPost<Tag>('/api/tags', { name: trimmed });
      setTags((prev) => [...prev, created]);
      setTagIds((prev) => [...prev, created.id]);
      setNewTagName('');
      toast.success(`Tag "${created.name}" created.`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to create tag.');
    }
  };

  const handleToggleTag = (id: string) => {
    setTagIds((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]));
  };

  const handleAddReference = () => {
    setReferences((prev) => [...prev, { title: '', source: '', url: '' }]);
  };

  const handleSave = async (targetStatus?: ArticleStatus) => {
    if (!title.trim() || title.trim().length < 3) {
      toast.error('Headline must be at least 3 characters.');
      return;
    }
    if (!categoryId) {
      toast.error('Please select a category.');
      return;
    }

    const nextStatus = targetStatus ?? status;
    if (nextStatus === 'SCHEDULED' && !scheduledAt) {
      toast.error('Please choose a scheduled publish date and time.');
      return;
    }

    setSaving(true);
    try {
      const cleanReferences = references
        .filter((r) => r.title.trim())
        .map((r) => ({
          title: r.title.trim(),
          source: r.source?.trim() || '',
          url: r.url?.trim() || '',
        }));

      const payload = {
        title: title.trim(),
        subtitle: subtitle.trim() || null,
        slug: slug.trim() || generateSlug(title),
        content,
        excerpt: excerpt.trim() || null,
        featuredImage: featuredImage.trim() || null,
        imageCaption: imageCaption.trim() || null,
        categoryId,
        ...(features.multiRoleWorkflow && isPrivileged && authorId ? { authorId } : {}),
        format,
        status: nextStatus,
        abstract: abstract.trim() || null,
        researchQuestion: researchQuestion.trim() || null,
        methodology: methodology.trim() || null,
        policyImplications: policyImplications.trim() || null,
        seoTitle: seoTitle.trim() || null,
        seoDescription: seoDescription.trim() || null,
        canonicalUrl: canonicalUrl.trim() || null,
        tagIds,
        references: cleanReferences,
        isFeatured,
        isTrending,
        scheduledAt: nextStatus === 'SCHEDULED' && scheduledAt ? new Date(scheduledAt).toISOString() : null,
      };

      if (articleId) {
        const updated = await apiPut<Article>(`/api/articles/${articleId}`, payload);
        setStatus(updated.status);
        setSlug(updated.slug);
        toast.success(`Article saved (${updated.status.replace('_', ' ')}).`);
      } else {
        const created = await apiPost<Article>('/api/articles', payload);
        toast.success(`Article created (${created.status.replace('_', ' ')}).`);
        router.replace(`/admin/articles/edit/${created.id}`);
      }
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to save article.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="py-16 text-center text-sm text-charcoal-400">Loading editor...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-charcoal-200 pb-4">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/articles"
            className="p-2 bg-white border border-charcoal-200 text-charcoal-600 hover:border-navy-500"
            title="Back to Articles"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-serif text-2xl font-bold text-charcoal-700">
                {isEditing ? 'Edit Dispatch' : 'Compose New Dispatch'}
              </h1>
              <StatusBadge status={status} />
            </div>
            <p className="text-xs text-charcoal-400 mt-0.5">
              {features.multiRoleWorkflow
                ? '4-Role Newsroom Workflow Active'
                : 'Solo Publisher Mode — Draft, Schedule, or Publish directly'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {slug && isEditing && (
            <Link
              href={`/article/${slug}`}
              target="_blank"
              className="btn-outline inline-flex items-center gap-1.5 text-xs"
            >
              <Eye className="w-3.5 h-3.5" /> Preview
            </Link>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave('DRAFT')}
            className="btn-outline inline-flex items-center gap-1.5 text-xs"
          >
            <Save className="w-3.5 h-3.5" /> Save Draft
          </button>

          {features.multiRoleWorkflow && !isPrivileged && (
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('UNDER_REVIEW')}
              className="btn-primary inline-flex items-center gap-1.5 text-xs"
            >
              <Send className="w-3.5 h-3.5" /> Submit for Review
            </button>
          )}

          {isPrivileged && (
            <>
              {features.multiRoleWorkflow && status === 'UNDER_REVIEW' && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSave('APPROVED')}
                  className="px-3 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                </button>
              )}
              {scheduledAt && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSave('SCHEDULED')}
                  className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <Clock className="w-3.5 h-3.5" /> Schedule
                </button>
              )}
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('PUBLISHED')}
                className="btn-primary inline-flex items-center gap-1.5 text-xs"
              >
                <Globe className="w-3.5 h-3.5" />{' '}
                {status === 'PUBLISHED' ? 'Update Published' : 'Publish Now'}
              </button>
            </>
          )}
        </div>
      </div>

      {!isEditing && (
        <div className="bg-white border border-charcoal-200 p-4 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-charcoal-400 mr-2">
            Start from Template:
          </span>
          {(Object.keys(ARTICLE_TEMPLATES) as ArticleFormat[]).map((fmt) => (
            <button
              key={fmt}
              type="button"
              onClick={() => applyTemplate(fmt)}
              className="px-2.5 py-1 text-xs border border-charcoal-200 bg-cream-50 hover:border-navy-500 text-charcoal-600"
            >
              {ARTICLE_TEMPLATES[fmt].label}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-charcoal-200 p-6 space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-500 mb-1.5">
                Headline *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="Clear, authoritative headline..."
                className="w-full px-3.5 py-2.5 border border-charcoal-200 font-serif text-xl font-bold text-charcoal-700 focus:outline-none focus:border-navy-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-500 mb-1.5">
                Subtitle / Standfirst
              </label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="One-sentence deck contextualising the story"
                className="w-full px-3.5 py-2 border border-charcoal-200 text-sm text-charcoal-600 focus:outline-none focus:border-navy-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold uppercase tracking-wider text-charcoal-500">
                  URL Slug
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setSlugLocked(false);
                    setSlug(generateSlug(title));
                  }}
                  className="text-[11px] text-navy-500 hover:underline"
                >
                  Regenerate from title
                </button>
              </div>
              <input
                type="text"
                value={slug}
                onChange={(e) => {
                  setSlugLocked(true);
                  setSlug(e.target.value);
                }}
                placeholder="url-slug"
                className="w-full px-3.5 py-2 border border-charcoal-200 text-xs font-mono text-charcoal-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-500 mb-2">
              Body Content
            </label>
            <TipTapEditor value={content} onChange={setContent} />
          </div>

          <div className="bg-white border border-charcoal-200 p-6 space-y-4">
            <h2 className="font-serif text-lg font-bold text-charcoal-700">
              Research &amp; Policy Dossier (Optional)
            </h2>
            <p className="text-xs text-charcoal-400">
              Displayed as a structured executive summary box above Research &amp; Policy Briefs.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-charcoal-500 mb-1">
                  Abstract
                </label>
                <textarea
                  rows={2}
                  value={abstract}
                  onChange={(e) => setAbstract(e.target.value)}
                  className="w-full px-3 py-2 border border-charcoal-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-charcoal-500 mb-1">
                  Research Question
                </label>
                <textarea
                  rows={2}
                  value={researchQuestion}
                  onChange={(e) => setResearchQuestion(e.target.value)}
                  className="w-full px-3 py-2 border border-charcoal-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-charcoal-500 mb-1">
                  Methodology / Datasets
                </label>
                <textarea
                  rows={2}
                  value={methodology}
                  onChange={(e) => setMethodology(e.target.value)}
                  className="w-full px-3 py-2 border border-charcoal-200 text-sm"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-charcoal-500 mb-1">
                  Key Policy Implications
                </label>
                <textarea
                  rows={2}
                  value={policyImplications}
                  onChange={(e) => setPolicyImplications(e.target.value)}
                  className="w-full px-3 py-2 border border-charcoal-200 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="bg-white border border-charcoal-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-bold text-charcoal-700">
                Sources &amp; Citations
              </h2>
              <button
                type="button"
                onClick={handleAddReference}
                className="inline-flex items-center gap-1 text-xs font-semibold text-navy-500 hover:underline"
              >
                <Plus className="w-3.5 h-3.5" /> Add Reference
              </button>
            </div>

            {references.length === 0 ? (
              <p className="text-xs text-charcoal-400">
                No citations added yet. Add statutes, committee reports, or datasets referenced.
              </p>
            ) : (
              <div className="space-y-3">
                {references.map((ref, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-3 bg-cream-50 border border-charcoal-100"
                  >
                    <input
                      type="text"
                      placeholder="Citation title *"
                      value={ref.title}
                      onChange={(e) => {
                        const next = [...references];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setReferences(next);
                      }}
                      className="sm:col-span-5 px-2.5 py-1.5 border border-charcoal-200 text-xs bg-white"
                    />
                    <input
                      type="text"
                      placeholder="Source / Year"
                      value={ref.source || ''}
                      onChange={(e) => {
                        const next = [...references];
                        next[idx] = { ...next[idx], source: e.target.value };
                        setReferences(next);
                      }}
                      className="sm:col-span-3 px-2.5 py-1.5 border border-charcoal-200 text-xs bg-white"
                    />
                    <input
                      type="url"
                      placeholder="https://..."
                      value={ref.url || ''}
                      onChange={(e) => {
                        const next = [...references];
                        next[idx] = { ...next[idx], url: e.target.value };
                        setReferences(next);
                      }}
                      className="sm:col-span-3 px-2.5 py-1.5 border border-charcoal-200 text-xs bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setReferences(references.filter((_, i) => i !== idx))}
                      className="sm:col-span-1 flex items-center justify-center text-burgundy-500 hover:bg-burgundy-50"
                      title="Remove"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-charcoal-200 p-5 space-y-4">
            <h2 className="font-serif text-base font-bold text-charcoal-700 border-b border-charcoal-100 pb-2">
              Classification &amp; Placement
            </h2>

            <div>
              <label className="block text-xs font-semibold text-charcoal-500 mb-1">
                Policy Vertical (Category) *
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2 border border-charcoal-200 text-sm bg-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-500 mb-1">Format</label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as ArticleFormat)}
                className="w-full px-3 py-2 border border-charcoal-200 text-sm bg-white"
              >
                <option value="NEWS">News Dispatch</option>
                <option value="ANALYSIS">Analysis</option>
                <option value="EXPLAINER">Explainer</option>
                <option value="RESEARCH">Research Brief</option>
                <option value="OPINION">Opinion</option>
              </select>
            </div>

            {features.multiRoleWorkflow && isPrivileged && authors.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-charcoal-500 mb-1">
                  Byline Author
                </label>
                <select
                  value={authorId}
                  onChange={(e) => setAuthorId(e.target.value)}
                  className="w-full px-3 py-2 border border-charcoal-200 text-sm bg-white"
                >
                  {authors.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-2 pt-1">
              <label className="flex items-center gap-2 text-sm text-charcoal-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                />
                <span>Lead / Featured Story on Homepage</span>
              </label>
              <label className="flex items-center gap-2 text-sm text-charcoal-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isTrending}
                  onChange={(e) => setIsTrending(e.target.checked)}
                />
                <span>Show in Most Read / Trending Rail</span>
              </label>
            </div>

            {isPrivileged && (
              <div className="pt-2 border-t border-charcoal-100">
                <label className="block text-xs font-semibold text-charcoal-500 mb-1">
                  Schedule Publication (Optional)
                </label>
                <input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="w-full px-3 py-2 border border-charcoal-200 text-xs"
                />
              </div>
            )}

            {isPrivileged && isEditing && status !== 'ARCHIVED' && (
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('ARCHIVED')}
                className="w-full py-2 text-xs text-charcoal-500 hover:text-burgundy-500 border border-charcoal-200 flex items-center justify-center gap-1.5"
              >
                <Archive className="w-3.5 h-3.5" /> Move to Archive
              </button>
            )}
          </div>

          <div className="bg-white border border-charcoal-200 p-5 space-y-3">
            <h2 className="font-serif text-base font-bold text-charcoal-700 border-b border-charcoal-100 pb-2">
              Featured Cover Image
            </h2>
            <input
              ref={coverInputRef}
              type="file"
              accept="image/jpeg,image/png,image/gif,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleCoverUpload(file);
              }}
            />
            <button
              type="button"
              disabled={uploadingCover}
              onClick={() => coverInputRef.current?.click()}
              className="w-full border border-dashed border-charcoal-300 hover:border-navy-500 py-3 px-3 text-xs text-charcoal-600 flex items-center justify-center gap-2"
            >
              <Upload className="w-4 h-4" />
              {uploadingCover ? 'Uploading...' : 'Upload Image (Supabase Storage)'}
            </button>
            {featuredImage && (
              <img
                src={featuredImage}
                alt="Cover preview"
                className="w-full h-36 object-cover border border-charcoal-200"
              />
            )}
            <input
              type="text"
              value={featuredImage}
              onChange={(e) => setFeaturedImage(e.target.value)}
              placeholder="Image URL..."
              className="w-full px-3 py-2 border border-charcoal-200 text-xs"
            />
            <input
              type="text"
              value={imageCaption}
              onChange={(e) => setImageCaption(e.target.value)}
              placeholder="Photo credit / caption"
              className="w-full px-3 py-2 border border-charcoal-200 text-xs"
            />
          </div>

          <div className="bg-white border border-charcoal-200 p-5 space-y-3">
            <h2 className="font-serif text-base font-bold text-charcoal-700 border-b border-charcoal-100 pb-2">
              Topic Tags
            </h2>
            <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
              {tags.map((t) => {
                const selected = tagIds.includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleToggleTag(t.id)}
                    className={`px-2.5 py-1 text-xs border transition-colors ${
                      selected
                        ? 'bg-navy-500 text-white border-navy-500'
                        : 'bg-cream-50 text-charcoal-600 border-charcoal-200 hover:border-navy-400'
                    }`}
                  >
                    {t.name}
                  </button>
                );
              })}
            </div>
            {isPrivileged && (
              <div className="flex gap-1.5 pt-2 border-t border-charcoal-100">
                <input
                  type="text"
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  placeholder="New tag..."
                  className="flex-1 px-2.5 py-1.5 border border-charcoal-200 text-xs"
                />
                <button
                  type="button"
                  onClick={handleCreateTag}
                  className="px-3 py-1.5 bg-charcoal-700 text-white text-xs"
                >
                  Add
                </button>
              </div>
            )}
          </div>

          <div className="bg-white border border-charcoal-200 p-5 space-y-3">
            <h2 className="font-serif text-base font-bold text-charcoal-700 border-b border-charcoal-100 pb-2">
              Summary &amp; SEO
            </h2>
            <div>
              <label className="block text-xs font-semibold text-charcoal-500 mb-1">
                Custom Excerpt (auto-generated if empty)
              </label>
              <textarea
                rows={2}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                className="w-full px-3 py-2 border border-charcoal-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-charcoal-500 mb-1">
                SEO Title Override
              </label>
              <input
                type="text"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                className="w-full px-3 py-2 border border-charcoal-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-charcoal-500 mb-1">
                Meta Description
              </label>
              <textarea
                rows={2}
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                className="w-full px-3 py-2 border border-charcoal-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-charcoal-500 mb-1">
                Canonical URL
              </label>
              <input
                type="url"
                value={canonicalUrl}
                onChange={(e) => setCanonicalUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 border border-charcoal-200 text-xs"
              />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
