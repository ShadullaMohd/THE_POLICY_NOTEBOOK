'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { X, Eye, BookOpen, FlaskConical, ExternalLink } from 'lucide-react';
import { ArticleHeader } from '@/components/article/ArticleHeader';
import { ArticleContentRenderer } from '@/components/article/ArticleContentRenderer';
import { TableOfContents } from '@/components/article/TableOfContents';
import { AuthorCard } from '@/components/article/AuthorCard';
import { EditorialImage } from '@/components/ui/EditorialImage';
import {
  calculateReadingTime,
  calculateWordCount,
  extractHeadingsFromHtml,
} from '@/lib/helpers';
import type { Article, ArticleFormat, ArticleReference, ArticleStatus, Author, Category, Tag } from '@/types';

interface ArticlePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  isEditing: boolean;
  title: string;
  subtitle: string;
  slug: string;
  content: string;
  excerpt: string;
  featuredImage: string;
  imageCaption: string;
  format: ArticleFormat;
  status: ArticleStatus;
  abstract: string;
  researchQuestion: string;
  methodology: string;
  policyImplications: string;
  category?: Category;
  author?: Author;
  tags: Tag[];
  references: ArticleReference[];
}

export function ArticlePreviewModal({
  isOpen,
  onClose,
  isEditing,
  title,
  subtitle,
  slug,
  content,
  excerpt,
  featuredImage,
  imageCaption,
  format,
  status,
  abstract,
  researchQuestion,
  methodology,
  policyImplications,
  category,
  author,
  tags,
  references,
}: ArticlePreviewModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const cleanContent = content || '<p></p>';
  const wordCount = calculateWordCount(cleanContent);
  const readingTime = calculateReadingTime(cleanContent);
  const headings = extractHeadingsFromHtml(cleanContent);
  const nowIso = new Date().toISOString();

  const fallbackAuthor: Author = author || {
    id: 'preview-author',
    name: 'Editorial Staff',
    slug: 'editorial-staff',
    designation: 'The Policy Notebook',
    isActive: true,
  };

  const fallbackCategory: Category = category || {
    id: 'preview-category',
    name: 'Policy Dispatch',
    slug: 'policy-dispatch',
    sortOrder: 0,
  };

  const previewArticle: Article = {
    id: 'live-preview',
    title: title.trim() || 'Untitled Policy Dispatch',
    subtitle: subtitle.trim() || null,
    slug: slug.trim() || 'untitled-preview',
    content: cleanContent,
    excerpt: excerpt.trim() || null,
    featuredImage: featuredImage.trim() || null,
    imageCaption: imageCaption.trim() || null,
    format,
    status,
    abstract: abstract.trim() || null,
    researchQuestion: researchQuestion.trim() || null,
    methodology: methodology.trim() || null,
    policyImplications: policyImplications.trim() || null,
    readingTime,
    wordCount,
    viewCount: 0,
    isFeatured: false,
    isTrending: false,
    publishedAt: nowIso,
    createdAt: nowIso,
    updatedAt: nowIso,
    author: fallbackAuthor,
    category: fallbackCategory,
    tags: tags.map((t) => ({ tag: t })),
    references: references
      .filter((r) => r.title.trim() || r.url?.trim())
      .map((r) => ({
        ...r,
        title: r.title.trim() || r.source?.trim() || r.url?.trim() || 'Source',
      })),
  };

  const hasResearchNotes = Boolean(
    previewArticle.abstract ||
      previewArticle.researchQuestion ||
      previewArticle.methodology ||
      previewArticle.policyImplications
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-cream-50 overflow-y-auto flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label="Live Article Preview"
    >
      <div className="sticky top-0 z-30 bg-charcoal-800 text-white border-b border-charcoal-700 px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-500 text-charcoal-900 text-[11px] font-bold uppercase tracking-wider shrink-0">
            <Eye className="w-3.5 h-3.5" /> Live Preview
          </span>
          <span className="text-xs text-charcoal-200 truncate hidden sm:inline">
            {wordCount} words • {readingTime} min read • Showing your current unsaved edits
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isEditing && slug && (
            <Link
              href={`/article/${slug}`}
              target="_blank"
              className="px-3 py-1.5 bg-charcoal-700 hover:bg-charcoal-600 text-xs text-cream-100 inline-flex items-center gap-1.5"
            >
              Open Saved URL <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 bg-navy-500 hover:bg-navy-600 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <X className="w-3.5 h-3.5" /> Back to Editor
          </button>
        </div>
      </div>

      <article className="pb-16 flex-1 bg-cream-50">
        <div className="max-w-wide mx-auto px-4 sm:px-6 lg:px-8">
          <ArticleHeader article={previewArticle} />

          {previewArticle.featuredImage && (
            <figure className="max-w-4xl mx-auto mb-10">
              <div className="overflow-hidden bg-charcoal-100 border border-charcoal-200">
                <EditorialImage
                  src={previewArticle.featuredImage}
                  alt={previewArticle.title}
                  className="w-full max-h-[540px] object-cover"
                />
              </div>
              {previewArticle.imageCaption && (
                <figcaption className="mt-2.5 text-xs text-charcoal-400 italic border-l-2 border-charcoal-200 pl-3">
                  {previewArticle.imageCaption}
                </figcaption>
              )}
            </figure>
          )}

          {hasResearchNotes && (
            <section
              aria-label="Research Summary"
              className="max-w-4xl mx-auto mb-10 bg-white border border-charcoal-200 border-t-4 border-t-navy-500 p-6 sm:p-8"
            >
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-navy-500 mb-4">
                <FlaskConical className="w-4 h-4" />
                <span>Research &amp; Policy Brief Summary</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-charcoal-600">
                {previewArticle.abstract && (
                  <div className="md:col-span-2">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-charcoal-400 mb-1.5">
                      Abstract
                    </h2>
                    <p className="leading-relaxed">{previewArticle.abstract}</p>
                  </div>
                )}
                {previewArticle.researchQuestion && (
                  <div>
                    <h2 className="text-xs font-bold uppercase tracking-wider text-charcoal-400 mb-1.5">
                      Core Question
                    </h2>
                    <p className="leading-relaxed">{previewArticle.researchQuestion}</p>
                  </div>
                )}
                {previewArticle.methodology && (
                  <div>
                    <h2 className="text-xs font-bold uppercase tracking-wider text-charcoal-400 mb-1.5">
                      Methodology &amp; Sources
                    </h2>
                    <p className="leading-relaxed">{previewArticle.methodology}</p>
                  </div>
                )}
                {previewArticle.policyImplications && (
                  <div className="md:col-span-2 bg-cream-50 p-4 border-l-2 border-burgundy-500">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-burgundy-600 mb-1.5">
                      Key Policy Implications
                    </h2>
                    <p className="leading-relaxed text-charcoal-700">
                      {previewArticle.policyImplications}
                    </p>
                  </div>
                )}
              </div>
            </section>
          )}

          <div className="max-w-wide mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              {headings.length > 0 && (
                <aside className="lg:col-span-3">
                  <TableOfContents headings={headings} />
                </aside>
              )}

              <div
                className={
                  headings.length > 0 ? 'lg:col-span-8' : 'lg:col-span-8 lg:col-start-3'
                }
              >
                <ArticleContentRenderer html={previewArticle.content} />

                {previewArticle.tags.length > 0 && (
                  <div className="mt-10 pt-6 border-t border-charcoal-200 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-charcoal-400 mr-1">
                      Topics:
                    </span>
                    {previewArticle.tags.map(({ tag }) => (
                      <span
                        key={tag.id}
                        className="px-3 py-1 bg-white border border-charcoal-200 text-xs font-medium text-charcoal-600"
                      >
                        {tag.name}
                      </span>
                    ))}
                  </div>
                )}

                {previewArticle.references.length > 0 && (
                  <section
                    aria-label="Citations and References"
                    className="mt-10 bg-white border border-charcoal-200 p-6"
                  >
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-navy-500 mb-4">
                      <BookOpen className="w-4 h-4" />
                      <span>Notes, Data Sources &amp; References</span>
                    </div>
                    <ol className="space-y-3 list-decimal list-inside text-sm text-charcoal-600">
                      {previewArticle.references.map((ref, idx) => (
                        <li key={idx} className="leading-relaxed">
                          <span className="font-medium text-charcoal-700">{ref.title}</span>
                          {ref.source && <span className="text-charcoal-400"> — {ref.source}</span>}
                          {ref.url && (
                            <a
                              href={ref.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-navy-500 hover:text-burgundy-500 ml-2 text-xs font-medium"
                            >
                              Source <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </li>
                      ))}
                    </ol>
                  </section>
                )}

                <AuthorCard author={previewArticle.author} />
              </div>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
