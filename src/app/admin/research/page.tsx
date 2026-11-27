'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import toast from 'react-hot-toast';
import {
  FlaskConical,
  Plus,
  Search,
  ExternalLink,
  Edit3,
  Trash2,
  PenSquare,
  Check,
  X,
  BookOpen,
} from 'lucide-react';
import { apiDelete, apiGet, apiPost, apiPut, peekApiCache, ApiError } from '@/lib/api';
import { formatIndianDate } from '@/lib/helpers';
import { ArticleContentRenderer } from '@/components/article/ArticleContentRenderer';
import type { ResearchNote, ResearchTopic } from '@/types';

const TipTapEditor = dynamic(
  () => import('@/components/admin/TipTapEditor').then((m) => m.TipTapEditor),
  {
    ssr: false,
    loading: () => (
      <div className="border border-charcoal-200 bg-white min-h-[200px] p-4 animate-pulse text-xs text-charcoal-400">
        Loading rich-text editor...
      </div>
    ),
  }
);

function stripHtmlTags(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function hasRichContent(html: string): boolean {
  return Boolean(
    stripHtmlTags(html) || html.includes('<img') || html.includes('data-chart')
  );
}

const STATUS_BADGES: Record<string, string> = {
  IN_PROGRESS: 'bg-amber-50 text-amber-800 border-amber-200',
  READY: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  ARCHIVED: 'bg-zinc-100 text-zinc-500 border-zinc-200',
};

export default function AdminResearchPage() {
  const initialTopics = peekApiCache<ResearchTopic[]>('/api/research');
  const [topics, setTopics] = useState<ResearchTopic[]>(() => initialTopics || []);
  const [loading, setLoading] = useState(() => !initialTopics);
  const [selectedId, setSelectedId] = useState<string | null>(() => initialTopics?.[0]?.id ?? null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'IN_PROGRESS' | 'READY' | 'ARCHIVED'>(
    'ALL'
  );

  // Create new research modal/form
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSummary, setNewSummary] = useState('');
  const [newFirstNoteTitle, setNewFirstNoteTitle] = useState('');
  const [newFirstNoteContent, setNewFirstNoteContent] = useState('');
  const [newFirstNoteUrl, setNewFirstNoteUrl] = useState('');
  const [newFirstNoteSource, setNewFirstNoteSource] = useState('');
  const [creatingTopic, setCreatingTopic] = useState(false);

  // Edit selected topic metadata
  const [editingTopicMeta, setEditingTopicMeta] = useState(false);
  const [topicTitleDraft, setTopicTitleDraft] = useState('');
  const [topicSummaryDraft, setTopicSummaryDraft] = useState('');
  const [topicStatusDraft, setTopicStatusDraft] = useState<'IN_PROGRESS' | 'READY' | 'ARCHIVED'>(
    'IN_PROGRESS'
  );
  const [savingTopicMeta, setSavingTopicMeta] = useState(false);
  const [confirmDeleteTopic, setConfirmDeleteTopic] = useState(false);

  // Add new note to selected topic
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteSourceUrl, setNoteSourceUrl] = useState('');
  const [noteSourceName, setNoteSourceName] = useState('');
  const [addingNote, setAddingNote] = useState(false);
  const [createEditorKey, setCreateEditorKey] = useState(0);
  const [addNoteEditorKey, setAddNoteEditorKey] = useState(0);

  // Edit an existing note inline
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editNoteTitle, setEditNoteTitle] = useState('');
  const [editNoteContent, setEditNoteContent] = useState('');
  const [editNoteUrl, setEditNoteUrl] = useState('');
  const [editNoteSourceName, setEditNoteSourceName] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const loadTopics = useCallback(async (preferredId?: string) => {
    if (!peekApiCache<ResearchTopic[]>('/api/research')) setLoading(true);
    try {
      const list = await apiGet<ResearchTopic[]>('/api/research');
      setTopics(list);
      setSelectedId((prev) => {
        if (preferredId && list.some((t) => t.id === preferredId)) return preferredId;
        if (prev && list.some((t) => t.id === prev)) return prev;
        return list[0]?.id ?? null;
      });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to load research notebooks.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTopics();
  }, [loadTopics]);

  const selectedTopic = topics.find((t) => t.id === selectedId) || null;

  useEffect(() => {
    if (selectedTopic) {
      setTopicTitleDraft(selectedTopic.title);
      setTopicSummaryDraft(selectedTopic.summary || '');
      setTopicStatusDraft(
        (selectedTopic.status as 'IN_PROGRESS' | 'READY' | 'ARCHIVED') || 'IN_PROGRESS'
      );
      setEditingTopicMeta(false);
      setConfirmDeleteTopic(false);
      setEditingNoteId(null);
    }
  }, [selectedTopic?.id]);

  const filteredTopics = topics.filter((t) => {
    if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const inTitle = t.title.toLowerCase().includes(q);
      const inSummary = (t.summary || '').toLowerCase().includes(q);
      const inNotes = t.notes.some(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          stripHtmlTags(n.content).toLowerCase().includes(q)
      );
      return inTitle || inSummary || inNotes;
    }
    return true;
  });

  const handleCreateTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || newTitle.trim().length < 2) {
      toast.error('Please enter an article / research topic name.');
      return;
    }
    setCreatingTopic(true);
    try {
      const hasFirstNote = hasRichContent(newFirstNoteContent);
      const created = await apiPost<ResearchTopic>('/api/research', {
        title: newTitle.trim(),
        summary: newSummary.trim() || null,
        initialNote: hasFirstNote
          ? {
              title: newFirstNoteTitle.trim() || 'Initial Research Notes',
              content: newFirstNoteContent,
              sourceUrl: newFirstNoteUrl.trim() || null,
              sourceName: newFirstNoteSource.trim() || null,
            }
          : null,
      });
      toast.success('Research notebook created.');
      setNewTitle('');
      setNewSummary('');
      setNewFirstNoteTitle('');
      setNewFirstNoteContent('');
      setCreateEditorKey((k) => k + 1);
      setNewFirstNoteUrl('');
      setNewFirstNoteSource('');
      setShowCreateForm(false);
      await loadTopics(created.id);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to create research notebook.');
    } finally {
      setCreatingTopic(false);
    }
  };

  const handleSaveTopicMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTopic) return;
    setSavingTopicMeta(true);
    try {
      const updated = await apiPut<ResearchTopic>(`/api/research/${selectedTopic.id}`, {
        title: topicTitleDraft.trim(),
        summary: topicSummaryDraft.trim() || null,
        status: topicStatusDraft,
      });
      setTopics((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setEditingTopicMeta(false);
      toast.success('Research details saved.');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to update research.');
    } finally {
      setSavingTopicMeta(false);
    }
  };

  const handleDeleteTopic = async () => {
    if (!selectedTopic) return;
    try {
      await apiDelete(`/api/research/${selectedTopic.id}`);
      toast.success('Research notebook deleted.');
      setConfirmDeleteTopic(false);
      await loadTopics();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to delete research.');
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTopic) return;
    if (!noteTitle.trim() || !hasRichContent(noteContent)) {
      toast.error('Please enter both a note heading and details.');
      return;
    }
    setAddingNote(true);
    try {
      await apiPost<ResearchNote>(`/api/research/${selectedTopic.id}/notes`, {
        title: noteTitle.trim(),
        content: noteContent.trim(),
        sourceUrl: noteSourceUrl.trim() || null,
        sourceName: noteSourceName.trim() || null,
      });
      toast.success('Research note saved.');
      setNoteTitle('');
      setNoteContent('');
      setAddNoteEditorKey((k) => k + 1);
      setNoteSourceUrl('');
      setNoteSourceName('');
      await loadTopics(selectedTopic.id);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to save note.');
    } finally {
      setAddingNote(false);
    }
  };

  const startEditNote = (note: ResearchNote) => {
    setEditingNoteId(note.id);
    setEditNoteTitle(note.title);
    setEditNoteContent(note.content);
    setEditNoteUrl(note.sourceUrl || '');
    setEditNoteSourceName(note.sourceName || '');
  };

  const handleSaveEditedNote = async (noteId: string) => {
    if (!selectedTopic) return;
    if (!editNoteTitle.trim() || !hasRichContent(editNoteContent)) {
      toast.error('Note heading and content are required.');
      return;
    }
    setSavingNote(true);
    try {
      await apiPut(`/api/research/${selectedTopic.id}/notes/${noteId}`, {
        title: editNoteTitle.trim(),
        content: editNoteContent.trim(),
        sourceUrl: editNoteUrl.trim() || null,
        sourceName: editNoteSourceName.trim() || null,
      });
      toast.success('Note updated.');
      setEditingNoteId(null);
      await loadTopics(selectedTopic.id);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to update note.');
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!selectedTopic) return;
    try {
      await apiDelete(`/api/research/${selectedTopic.id}/notes/${noteId}`);
      toast.success('Note removed.');
      await loadTopics(selectedTopic.id);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to remove note.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-charcoal-200 pb-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-burgundy-500">
            Pre-Writing Notebook
          </p>
          <h1 className="font-serif text-3xl font-bold text-charcoal-700 mt-0.5">
            Editorial Research Workspace
          </h1>
          <p className="text-xs text-charcoal-400 mt-1">
            Collect research notes and reference website links by article topic, then open them
            side-by-side while drafting.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateForm((v) => !v)}
          className="btn-primary inline-flex items-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" /> New Research Topic
        </button>
      </div>

      {showCreateForm && (
        <form
          onSubmit={handleCreateTopic}
          className="bg-white border border-charcoal-200 border-t-4 border-t-navy-500 p-6 space-y-4 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-charcoal-100 pb-2">
            <h2 className="font-serif text-lg font-bold text-charcoal-700">
              Create New Research Topic
            </h2>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="text-charcoal-400 hover:text-charcoal-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-500 mb-1">
                Article / Topic Name *
              </label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Digital Public Infrastructure in Municipal Taxation"
                className="w-full px-3.5 py-2 border border-charcoal-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-500 mb-1">
                Core Angle / Overview (Optional)
              </label>
              <input
                type="text"
                value={newSummary}
                onChange={(e) => setNewSummary(e.target.value)}
                placeholder="One-line research thesis or scope"
                className="w-full px-3.5 py-2 border border-charcoal-200 text-sm"
              />
            </div>
          </div>

          <div className="bg-cream-50 border border-charcoal-200 p-4 space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-navy-500">
              Research Notes / Description (Optional)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={newFirstNoteTitle}
                onChange={(e) => setNewFirstNoteTitle(e.target.value)}
                placeholder="Note heading (e.g. Budget Allocation Figures)"
                className="px-3 py-2 border border-charcoal-200 text-xs bg-white"
              />
              <input
                type="text"
                value={newFirstNoteSource}
                onChange={(e) => setNewFirstNoteSource(e.target.value)}
                placeholder="Source name (e.g. PRS India / RBI)"
                className="px-3 py-2 border border-charcoal-200 text-xs bg-white"
              />
              <input
                type="text"
                value={newFirstNoteUrl}
                onChange={(e) => setNewFirstNoteUrl(e.target.value)}
                placeholder="Source website link (https://...)"
                className="px-3 py-2 border border-charcoal-200 text-xs bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-charcoal-400 mb-1.5">
                Description / Research Notes Body
              </label>
              <TipTapEditor
                key={`create-note-${createEditorKey}`}
                value={newFirstNoteContent}
                onChange={setNewFirstNoteContent}
                minHeightClass="min-h-[220px]"
                placeholder="Write detailed research notes, formatted bullet points, tables, quotes, charts, or policy observations..."
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="btn-outline text-xs"
            >
              Cancel
            </button>
            <button type="submit" disabled={creatingTopic} className="btn-primary text-xs">
              {creatingTopic ? 'Saving...' : 'Create Research Topic'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left List of Saved Research Notebooks */}
        <aside className="lg:col-span-4 bg-white border border-charcoal-200">
          <div className="p-4 border-b border-charcoal-200 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-charcoal-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search research topics or notes..."
                className="w-full pl-9 pr-3 py-2 border border-charcoal-200 text-xs"
              />
            </div>
            <div className="flex flex-wrap gap-1">
              {(['ALL', 'IN_PROGRESS', 'READY', 'ARCHIVED'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2 py-1 text-[10px] font-bold uppercase tracking-wider border ${
                    statusFilter === st
                      ? 'bg-navy-500 text-white border-navy-500'
                      : 'bg-cream-50 text-charcoal-600 border-charcoal-200'
                  }`}
                >
                  {st.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="p-6 text-center text-xs text-charcoal-400">
              Loading research notebooks...
            </div>
          ) : filteredTopics.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <FlaskConical className="w-8 h-8 text-charcoal-300 mx-auto" />
              <p className="text-sm text-charcoal-500 font-medium">No research topics yet</p>
              <p className="text-xs text-charcoal-400">
                Click &ldquo;New Research Topic&rdquo; to start collecting notes and source URLs.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-charcoal-100 max-h-[68vh] overflow-y-auto">
              {filteredTopics.map((topic) => {
                const active = topic.id === selectedId;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => setSelectedId(topic.id)}
                    className={`w-full text-left p-4 transition-colors ${
                      active
                        ? 'bg-navy-50/70 border-l-4 border-l-navy-500'
                        : 'hover:bg-cream-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <span className="font-serif font-bold text-sm text-charcoal-700 leading-snug line-clamp-2">
                        {topic.title}
                      </span>
                      <span
                        className={`shrink-0 text-[9px] font-bold uppercase px-1.5 py-0.5 border ${
                          STATUS_BADGES[topic.status] || STATUS_BADGES.IN_PROGRESS
                        }`}
                      >
                        {topic.status.replace('_', ' ')}
                      </span>
                    </div>
                    {topic.summary && (
                      <p className="text-xs text-charcoal-400 line-clamp-1 mb-1.5">
                        {topic.summary}
                      </p>
                    )}
                    <div className="flex items-center justify-between text-[11px] text-charcoal-400">
                      <span>
                        {topic._count?.notes ?? topic.notes.length} note
                        {(topic._count?.notes ?? topic.notes.length) === 1 ? '' : 's'}
                      </span>
                      <span>{formatIndianDate(topic.updatedAt)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Right Workspace for Selected Research Topic */}
        <section className="lg:col-span-8 space-y-6">
          {!selectedTopic ? (
            <div className="bg-white border border-charcoal-200 p-12 text-center space-y-3">
              <BookOpen className="w-10 h-10 text-navy-300 mx-auto" />
              <h2 className="font-serif text-xl font-bold text-charcoal-700">
                Select or Create a Research Topic
              </h2>
              <p className="text-sm text-charcoal-400 max-w-md mx-auto">
                Organize background reading, data quotes, and reference website URLs by article
                topic before drafting live.
              </p>
            </div>
          ) : (
            <>
              <div className="bg-white border border-charcoal-200 p-6 space-y-4">
                {editingTopicMeta ? (
                  <form onSubmit={handleSaveTopicMeta} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <input
                        type="text"
                        required
                        value={topicTitleDraft}
                        onChange={(e) => setTopicTitleDraft(e.target.value)}
                        className="sm:col-span-3 px-3 py-2 border border-charcoal-200 font-serif text-lg font-bold"
                      />
                      <select
                        value={topicStatusDraft}
                        onChange={(e) =>
                          setTopicStatusDraft(
                            e.target.value as 'IN_PROGRESS' | 'READY' | 'ARCHIVED'
                          )
                        }
                        className="px-3 py-2 border border-charcoal-200 text-xs bg-white font-semibold"
                      >
                        <option value="IN_PROGRESS">IN PROGRESS</option>
                        <option value="READY">READY TO WRITE</option>
                        <option value="ARCHIVED">ARCHIVED</option>
                      </select>
                    </div>
                    <textarea
                      rows={2}
                      value={topicSummaryDraft}
                      onChange={(e) => setTopicSummaryDraft(e.target.value)}
                      placeholder="Brief research overview / working thesis..."
                      className="w-full px-3 py-2 border border-charcoal-200 text-xs"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingTopicMeta(false)}
                        className="btn-outline text-xs"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingTopicMeta}
                        className="btn-primary text-xs"
                      >
                        {savingTopicMeta ? 'Saving...' : 'Save Changes'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 border ${
                            STATUS_BADGES[selectedTopic.status] || STATUS_BADGES.IN_PROGRESS
                          }`}
                        >
                          {selectedTopic.status.replace('_', ' ')}
                        </span>
                        <span className="text-xs text-charcoal-400">
                          Updated {formatIndianDate(selectedTopic.updatedAt)}
                        </span>
                      </div>
                      <h2 className="font-serif text-2xl font-bold text-charcoal-700 leading-tight">
                        {selectedTopic.title}
                      </h2>
                      {selectedTopic.summary && (
                        <p className="text-sm text-charcoal-500 leading-relaxed">
                          {selectedTopic.summary}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Link
                        href={`/admin/articles/new?researchId=${selectedTopic.id}`}
                        className="btn-primary text-xs inline-flex items-center gap-1.5"
                      >
                        <PenSquare className="w-3.5 h-3.5" /> Write Article
                      </Link>
                      <button
                        type="button"
                        onClick={() => setEditingTopicMeta(true)}
                        className="btn-outline text-xs inline-flex items-center gap-1"
                        title="Edit topic title or status"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Edit
                      </button>
                      {confirmDeleteTopic ? (
                        <span className="inline-flex items-center gap-1 text-xs">
                          <button
                            type="button"
                            onClick={handleDeleteTopic}
                            className="px-2.5 py-2 bg-burgundy-500 text-white font-medium"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteTopic(false)}
                            className="px-2 py-2 border border-charcoal-200"
                          >
                            Cancel
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteTopic(true)}
                          className="p-2 border border-charcoal-200 text-burgundy-500 hover:bg-burgundy-50"
                          title="Delete research topic"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {selectedTopic.articles && selectedTopic.articles.length > 0 && (
                  <div className="pt-3 border-t border-charcoal-100 flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold uppercase tracking-wider text-charcoal-400 text-[10px]">
                      Linked Articles:
                    </span>
                    {selectedTopic.articles.map((art) => (
                      <Link
                        key={art.id}
                        href={`/admin/articles/edit/${art.id}`}
                        className="px-2.5 py-1 bg-cream-50 border border-charcoal-200 text-navy-500 hover:border-navy-500 font-medium"
                      >
                        {art.title} ({art.status})
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Add Note Card */}
              <form
                onSubmit={handleAddNote}
                className="bg-white border border-charcoal-200 p-6 space-y-4"
              >
                <h3 className="font-serif text-lg font-bold text-charcoal-700 border-b border-charcoal-100 pb-2">
                  Add Research Note
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    value={noteTitle}
                    onChange={(e) => setNoteTitle(e.target.value)}
                    placeholder="Note heading * (e.g. Supreme Court Observation)"
                    className="px-3 py-2 border border-charcoal-200 text-sm"
                  />
                  <input
                    type="text"
                    value={noteSourceName}
                    onChange={(e) => setNoteSourceName(e.target.value)}
                    placeholder="Source / Organisation (optional)"
                    className="px-3 py-2 border border-charcoal-200 text-sm"
                  />
                  <input
                    type="text"
                    value={noteSourceUrl}
                    onChange={(e) => setNoteSourceUrl(e.target.value)}
                    placeholder="Website link (https://...)"
                    className="px-3 py-2 border border-charcoal-200 text-sm"
                  />
                </div>

                <TipTapEditor
                  key={`add-note-${addNoteEditorKey}`}
                  value={noteContent}
                  onChange={setNoteContent}
                  minHeightClass="min-h-[220px]"
                  placeholder="Write detailed findings, statistics, formatted bullet points, tables, excerpts, or points you want to refer to while writing the article..."
                />

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={addingNote}
                    className="btn-primary text-xs inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {addingNote ? 'Saving Note...' : 'Save Note to Topic'}
                  </button>
                </div>
              </form>

              {/* Saved Notes List */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-lg font-bold text-charcoal-700">
                    Saved Notes ({selectedTopic.notes.length})
                  </h3>
                </div>

                {selectedTopic.notes.length === 0 ? (
                  <div className="bg-white border border-charcoal-200 p-8 text-center text-sm text-charcoal-400">
                    No notes recorded inside this research topic yet. Add your first note above!
                  </div>
                ) : (
                  selectedTopic.notes.map((note, idx) => (
                    <div
                      key={note.id}
                      className="bg-white border border-charcoal-200 p-5 space-y-3"
                    >
                      {editingNoteId === note.id ? (
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <input
                              type="text"
                              value={editNoteTitle}
                              onChange={(e) => setEditNoteTitle(e.target.value)}
                              className="px-3 py-1.5 border border-charcoal-200 text-sm font-semibold"
                            />
                            <input
                              type="text"
                              value={editNoteSourceName}
                              onChange={(e) => setEditNoteSourceName(e.target.value)}
                              placeholder="Source name"
                              className="px-3 py-1.5 border border-charcoal-200 text-xs"
                            />
                            <input
                              type="text"
                              value={editNoteUrl}
                              onChange={(e) => setEditNoteUrl(e.target.value)}
                              placeholder="Website link (https://...)"
                              className="px-3 py-1.5 border border-charcoal-200 text-xs"
                            />
                          </div>
                          <TipTapEditor
                            key={editingNoteId || 'edit-note'}
                            value={editNoteContent}
                            onChange={setEditNoteContent}
                            minHeightClass="min-h-[220px]"
                            placeholder="Edit research note details..."
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingNoteId(null)}
                              className="btn-outline text-xs"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={savingNote}
                              onClick={() => handleSaveEditedNote(note.id)}
                              className="btn-primary text-xs inline-flex items-center gap-1"
                            >
                              <Check className="w-3.5 h-3.5" />
                              {savingNote ? 'Saving...' : 'Save Note'}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <span className="inline-block text-[10px] font-bold uppercase tracking-widest text-navy-500 mr-2">
                                Note #{idx + 1}
                              </span>
                              <h4 className="font-serif text-lg font-bold text-charcoal-700 inline">
                                {note.title}
                              </h4>
                              <p className="text-[11px] text-charcoal-400 mt-0.5">
                                Saved {formatIndianDate(note.updatedAt)}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => startEditNote(note)}
                                className="p-1.5 text-navy-500 hover:bg-navy-50 border border-charcoal-200"
                                title="Edit note"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteNote(note.id)}
                                className="p-1.5 text-burgundy-500 hover:bg-burgundy-50 border border-charcoal-200"
                                title="Delete note"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="research-note-body bg-cream-50/70 p-4 border-l-2 border-navy-200">
                            <ArticleContentRenderer
                              html={
                                /<\/?[a-z][\s\S]*>/i.test(note.content)
                                  ? note.content
                                  : note.content.replace(/\n/g, '<br />')
                              }
                            />
                          </div>

                          {(note.sourceUrl || note.sourceName) && (
                            <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
                              <span className="font-semibold text-charcoal-400">Source:</span>
                              {note.sourceName && (
                                <span className="text-charcoal-600 font-medium">
                                  {note.sourceName}
                                </span>
                              )}
                              {note.sourceUrl && (
                                <a
                                  href={note.sourceUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-navy-500 hover:text-burgundy-500 underline break-all"
                                >
                                  {note.sourceUrl}
                                  <ExternalLink className="w-3 h-3 shrink-0" />
                                </a>
                              )}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
