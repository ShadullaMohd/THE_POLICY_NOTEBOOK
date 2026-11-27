'use client';

import { useEffect, useState, useRef } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import {
  Save,
  Send,
  CheckCircle2,
  Clock,
  Globe,
  Archive,
  Eye,
  Upload,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  ExternalLink,
  FlaskConical,
  Copy,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { apiGet, apiPost, apiPut, apiUploadImage, peekApiCache, ApiError } from '@/lib/api';
import { generateSlug } from '@/lib/helpers';
import { StatusBadge } from './StatusBadge';
import { ArticlePreviewModal } from './ArticlePreviewModal';
import { ArticleContentRenderer } from '@/components/article/ArticleContentRenderer';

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
  ResearchTopic,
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
  const searchParams = useSearchParams();
  const initialResearchId = searchParams.get('researchId') || '';
  const { user, features, refreshNavCategories } = useAuth();
  const isEditing = Boolean(articleId);
  const isPrivileged = user?.role === 'ADMIN' || user?.role === 'EDITOR';

  const cachedCats = !articleId ? peekApiCache<Category[]>('/api/categories') : null;
  const cachedTags = !articleId ? peekApiCache<Tag[]>('/api/tags') : null;
  const cachedTopics = !articleId ? peekApiCache<ResearchTopic[]>('/api/research') : null;
  const needsAuthorsFetch = Boolean(features.multiRoleWorkflow && isPrivileged);
  const cachedAuthors =
    !articleId && needsAuthorsFetch
      ? peekApiCache<Author[]>('/api/authors?includeAll=true')
      : null;
  const isPreloadedNew = Boolean(
    !articleId && cachedCats && cachedTags && cachedTopics && (!needsAuthorsFetch || cachedAuthors)
  );

  const [loading, setLoading] = useState(!isPreloadedNew);
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const [categories, setCategories] = useState<Category[]>(() => cachedCats || []);
  const [tags, setTags] = useState<Tag[]>(() => cachedTags || []);
  const [authors, setAuthors] = useState<Author[]>(() => cachedAuthors || []);
  const [researchTopics, setResearchTopics] = useState<ResearchTopic[]>(() => cachedTopics || []);
  const [selectedResearchId, setSelectedResearchId] = useState(() =>
    !articleId && initialResearchId && cachedTopics?.some((t) => t.id === initialResearchId)
      ? initialResearchId
      : ''
  );
  const [expandedNoteIds, setExpandedNoteIds] = useState<string[]>([]);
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
        const [cats, allTags, authList, topicsList, existingArticle] = await Promise.all([
          apiGet<Category[]>('/api/categories'),
          apiGet<Tag[]>('/api/tags'),
          features.multiRoleWorkflow && isPrivileged
            ? apiGet<Author[]>('/api/authors?includeAll=true')
            : Promise.resolve([]),
          apiGet<ResearchTopic[]>('/api/research').catch(() => [] as ResearchTopic[]),
          articleId ? apiGet<Article>(`/api/articles/id/${articleId}`) : Promise.resolve(null),
        ]);

        if (!active) return;
        setCategories(cats);
        setTags(allTags);
        setAuthors(authList);
        setResearchTopics(topicsList);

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
          setSelectedResearchId(existingArticle.researchTopicId || '');
          setScheduledAt(
            existingArticle.scheduledAt
              ? new Date(existingArticle.scheduledAt).toISOString().slice(0, 16)
              : ''
          );
          setSlugLocked(true);
        } else {
          if (cats.length > 0) setCategoryId(cats[0].id);
          if (initialResearchId && topicsList.some((t) => t.id === initialResearchId)) {
            setSelectedResearchId(initialResearchId);
          }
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
  }, [articleId, initialResearchId, features.multiRoleWorkflow, isPrivileged]);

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
        .map((r) => {
          const rawUrl = (r.url || '').trim();
          const normalizedUrl =
            rawUrl && !/^https?:\/\//i.test(rawUrl) ? `https://${rawUrl}` : rawUrl;
          let fallbackTitle = r.title.trim() || (r.source || '').trim();
          if (!fallbackTitle && normalizedUrl) {
            try {
              fallbackTitle = new URL(normalizedUrl).hostname.replace(/^www\./, '');
            } catch {
              fallbackTitle = normalizedUrl;
            }
          }
          return {
            title: fallbackTitle,
            source: (r.source || '').trim(),
            url: normalizedUrl,
          };
        })
        .filter((r) => r.title || r.url);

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
        researchTopicId: selectedResearchId || null,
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
      refreshNavCategories();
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
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="btn-outline inline-flex items-center gap-1.5 text-xs"
          >
            <Eye className="w-3.5 h-3.5" /> Preview
          </button>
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

      {/* Collapsible Top Section (above Headline): Classification, Cover Image, Tags & SEO */}
      <div className="bg-white border border-charcoal-200">
        <button
          type="button"
          onClick={() => setSettingsOpen((prev) => !prev)}
          aria-expanded={settingsOpen}
          className="w-full px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-cream-50/70 transition-colors"
        >
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <SlidersHorizontal className="w-4 h-4 text-navy-500 shrink-0" />
            <span className="font-serif text-base font-bold text-charcoal-700">
              Article Settings, Cover Image, Tags &amp; SEO
            </span>
            <span className="text-[11px] px-2 py-0.5 bg-cream-100 border border-charcoal-200 text-charcoal-600 font-medium">
              {categories.find((c) => c.id === categoryId)?.name || 'Category'} • {format}
            </span>
            {tagIds.length > 0 && (
              <span className="text-[11px] px-2 py-0.5 bg-navy-50 border border-navy-100 text-navy-600 font-medium">
                {tagIds.length} Tag{tagIds.length === 1 ? '' : 's'}
              </span>
            )}
            {featuredImage && (
              <span className="text-[11px] px-2 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-700 font-medium">
                Cover Attached
              </span>
            )}
            {isFeatured && (
              <span className="text-[11px] px-2 py-0.5 bg-burgundy-50 border border-burgundy-100 text-burgundy-600 font-medium">
                Lead Story
              </span>
            )}
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-500 shrink-0">
            {settingsOpen ? 'Hide Details' : 'Open Details'}
            {settingsOpen ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </span>
        </button>

        {settingsOpen && (
          <div className="border-t border-charcoal-200 p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-6 bg-cream-50/40">
            <div className="bg-white border border-charcoal-200 p-5 space-y-4">
              <h2 className="font-serif text-base font-bold text-charcoal-700 border-b border-charcoal-100 pb-2">
                Classification &amp; Placement
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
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
        </div>

        {/* Right Section: Mapped Research Notes Accordion */}
        <aside className="lg:col-span-4 lg:sticky lg:top-6 space-y-4">
          <div className="bg-white border border-charcoal-200 border-t-4 border-t-navy-500 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-charcoal-100 pb-2">
              <div className="flex items-center gap-1.5">
                <FlaskConical className="w-4 h-4 text-navy-500" />
                <h2 className="font-serif text-lg font-bold text-charcoal-700">
                  Research Notes
                </h2>
              </div>
              <Link
                href="/admin/research"
                target="_blank"
                className="text-[11px] font-semibold text-navy-500 hover:underline inline-flex items-center gap-0.5"
              >
                Research Studio <ExternalLink className="w-3 h-3" />
              </Link>
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-500 mb-1.5">
                Select Article / Research Topic
              </label>
              <select
                value={selectedResearchId}
                onChange={(e) => {
                  setSelectedResearchId(e.target.value);
                  setExpandedNoteIds([]);
                }}
                className="w-full px-3 py-2 border border-charcoal-200 text-xs bg-white font-medium text-charcoal-700"
              >
                <option value="">-- Select Research Topic to View Notes --</option>
                {researchTopics.map((topic) => (
                  <option key={topic.id} value={topic.id}>
                    {topic.title} ({topic.notes.length} note
                    {topic.notes.length === 1 ? '' : 's'})
                  </option>
                ))}
              </select>
            </div>

            {(() => {
              const selectedTopic = researchTopics.find((t) => t.id === selectedResearchId);
              if (!selectedTopic) {
                return (
                  <div className="bg-cream-50 border border-charcoal-100 p-4 text-xs text-charcoal-400 space-y-2">
                    <p>
                      Select a Research Topic above to see all its note headings here. Click any
                      heading to expand its full details while writing.
                    </p>
                    {researchTopics.length === 0 && (
                      <Link
                        href="/admin/research"
                        className="inline-block text-navy-500 font-semibold hover:underline"
                      >
                        Go to Research section to create notes →
                      </Link>
                    )}
                  </div>
                );
              }

              const allExpanded =
                selectedTopic.notes.length > 0 &&
                selectedTopic.notes.every((n) => expandedNoteIds.includes(n.id));

              return (
                <div className="space-y-3">
                  {selectedTopic.summary && (
                    <div className="bg-navy-50/50 border-l-2 border-navy-500 px-3 py-2 text-xs text-charcoal-600 leading-relaxed">
                      {selectedTopic.summary}
                    </div>
                  )}

                  {selectedTopic.notes.length > 0 && (
                    <div className="flex items-center justify-between text-[11px] pt-1">
                      <span className="font-bold uppercase tracking-wider text-charcoal-400">
                        Notes ({selectedTopic.notes.length})
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedNoteIds(
                            allExpanded ? [] : selectedTopic.notes.map((n) => n.id)
                          )
                        }
                        className="text-navy-500 font-semibold hover:underline"
                      >
                        {allExpanded ? 'Collapse All' : 'Expand All'}
                      </button>
                    </div>
                  )}

                  {selectedTopic.notes.length === 0 ? (
                    <p className="text-xs text-charcoal-400 italic py-2">
                      No notes added to &ldquo;{selectedTopic.title}&rdquo; yet.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-[70vh] overflow-y-auto pr-0.5">
                      {selectedTopic.notes.map((note, idx) => {
                        const isExpanded = expandedNoteIds.includes(note.id);
                        return (
                          <div
                            key={note.id}
                            className="bg-cream-50/80 border border-charcoal-200 overflow-hidden"
                          >
                            <button
                              type="button"
                              aria-expanded={isExpanded}
                              onClick={() =>
                                setExpandedNoteIds((prev) =>
                                  isExpanded
                                    ? prev.filter((id) => id !== note.id)
                                    : [...prev, note.id]
                                )
                              }
                              className="w-full p-3.5 text-left flex items-start justify-between gap-3 hover:bg-cream-100/70 transition-colors"
                            >
                              <div className="min-w-0">
                                <span className="text-[10px] font-bold uppercase tracking-widest text-burgundy-500 block">
                                  Note #{idx + 1}
                                  {note.sourceName ? ` • ${note.sourceName}` : ''}
                                </span>
                                <h3 className="font-serif text-sm font-bold text-charcoal-700 leading-snug mt-0.5">
                                  {note.title}
                                </h3>
                              </div>
                              <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-navy-500 pt-0.5">
                                {isExpanded ? (
                                  <>
                                    Hide <ChevronUp className="w-3.5 h-3.5" />
                                  </>
                                ) : (
                                  <>
                                    Expand <ChevronDown className="w-3.5 h-3.5" />
                                  </>
                                )}
                              </span>
                            </button>

                            {isExpanded && (
                              <div className="border-t border-charcoal-200 bg-white p-3.5 space-y-3">
                                <div className="research-note-body text-xs">
                                  <ArticleContentRenderer
                                    html={
                                      /<\/?[a-z][\s\S]*>/i.test(note.content)
                                        ? note.content
                                        : note.content.replace(/\n/g, '<br />')
                                    }
                                  />
                                </div>

                                {note.sourceUrl && (
                                  <div className="bg-cream-50 border border-charcoal-200 p-2 text-[11px] space-y-1">
                                    <span className="font-bold uppercase tracking-wider text-charcoal-400 block text-[10px]">
                                      Reference Link
                                    </span>
                                    <a
                                      href={note.sourceUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-navy-500 hover:text-burgundy-500 underline break-all inline-flex items-center gap-1"
                                    >
                                      {note.sourceUrl}
                                      <ExternalLink className="w-3 h-3 shrink-0" />
                                    </a>
                                  </div>
                                )}

                                <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-charcoal-100">
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      try {
                                        const plain = note.content
                                          .replace(/<[^>]+>/g, ' ')
                                          .replace(/\s+/g, ' ')
                                          .trim();
                                        await navigator.clipboard.writeText(plain);
                                        toast.success('Note copied to clipboard.');
                                      } catch {
                                        toast.error('Unable to copy text.');
                                      }
                                    }}
                                    className="inline-flex items-center gap-1 text-[11px] text-charcoal-600 hover:text-navy-500 font-medium"
                                    title="Copy note text"
                                  >
                                    <Copy className="w-3 h-3" /> Copy
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const htmlToInsert = /<\/?[a-z][\s\S]*>/i.test(note.content)
                                        ? note.content
                                        : `<p>${note.content}</p>`;
                                      setContent((prev) =>
                                        !prev || prev === '<p></p>'
                                          ? htmlToInsert
                                          : `${prev}${htmlToInsert}`
                                      );
                                      toast.success('Inserted note into article body.');
                                    }}
                                    className="inline-flex items-center gap-1 text-[11px] text-navy-500 hover:underline font-semibold"
                                    title="Append note directly into body editor"
                                  >
                                    + Insert into Body
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </aside>
      </div>

      <ArticlePreviewModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        isEditing={isEditing}
        title={title}
        subtitle={subtitle}
        slug={slug}
        content={content}
        excerpt={excerpt}
        featuredImage={featuredImage}
        imageCaption={imageCaption}
        format={format}
        status={status}
        abstract={abstract}
        researchQuestion={researchQuestion}
        methodology={methodology}
        policyImplications={policyImplications}
        category={categories.find((c) => c.id === categoryId)}
        author={authors.find((a) => a.id === authorId) || user?.author || undefined}
        tags={tags.filter((t) => tagIds.includes(t.id))}
        references={references}
      />
    </div>
  );
}
