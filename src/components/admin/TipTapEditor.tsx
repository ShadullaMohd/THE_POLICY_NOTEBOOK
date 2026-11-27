'use client';

import { useEffect, useState, useRef } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import { Node, mergeAttributes } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import Placeholder from '@tiptap/extension-placeholder';
import Underline from '@tiptap/extension-underline';
import toast from 'react-hot-toast';
import { Upload, X } from 'lucide-react';
import { apiUploadImage } from '@/lib/api';
import { EditorToolbar } from './EditorToolbar';

const DataChartNode = Node.create({
  name: 'dataChart',
  group: 'block',
  atom: true,

  addAttributes() {
    return {
      'data-chart': { default: 'true' },
      'data-chart-title': { default: 'Data Visualisation' },
      'data-chart-type': { default: 'bar' },
      'data-chart-unit': { default: '' },
      'data-chart-source': { default: '' },
      'data-chart-data': { default: '[]' },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-chart="true"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    const title = HTMLAttributes['data-chart-title'] || 'Data Chart';
    const type = HTMLAttributes['data-chart-type'] || 'bar';
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        class:
          'my-4 p-4 bg-navy-50 border border-navy-200 text-navy-700 text-sm font-sans select-none',
      }),
      `[Embedded ${String(type).toUpperCase()} Chart: ${String(title)}]`,
    ];
  },
});

interface TipTapEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeightClass?: string;
}

export function TipTapEditor({
  value,
  onChange,
  placeholder = 'Begin writing your article, research brief, or policy analysis...',
  minHeightClass = 'min-h-[420px]',
}: TipTapEditorProps) {
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');

  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [imageAlt, setImageAlt] = useState('');
  const [uploadingImg, setUploadingImg] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [chartModalOpen, setChartModalOpen] = useState(false);
  const [chartTitle, setChartTitle] = useState('');
  const [chartType, setChartType] = useState<'bar' | 'line'>('bar');
  const [chartUnit, setChartUnit] = useState('%');
  const [chartSource, setChartSource] = useState('');
  const [chartRows, setChartRows] = useState(
    'FY 2021: 42\nFY 2022: 48\nFY 2023: 55\nFY 2024: 61'
  );

  const [footnoteModalOpen, setFootnoteModalOpen] = useState(false);
  const [footnoteNum, setFootnoteNum] = useState('1');

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Underline,
      Image.configure({ inline: false, allowBase64: false }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: { class: 'text-navy-500 underline' },
      }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({
        placeholder,
      }),
      DataChartNode,
    ],
    content: value,
    editorProps: {
      attributes: {
        class:
          `article-content p-5 sm:p-7 ${minHeightClass} focus:outline-none max-w-none bg-white`,
      },
    },
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getHTML());
    },
  });

  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value || '', false);
    }
  }, [editor, value]);

  const handleApplyLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editor) return;
    if (!linkUrl.trim()) {
      editor.chain().focus().unsetLink().run();
    } else {
      editor
        .chain()
        .focus()
        .extendMarkRange('link')
        .setLink({ href: linkUrl.trim() })
        .run();
    }
    setLinkUrl('');
    setLinkModalOpen(false);
  };

  const handleFileUpload = async (file: File) => {
    setUploadingImg(true);
    try {
      const res = await apiUploadImage(file, imageAlt || file.name);
      setImageUrl(res.url);
      toast.success('Image uploaded successfully.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleInsertImageConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editor || !imageUrl.trim()) return;
    editor
      .chain()
      .focus()
      .setImage({ src: imageUrl.trim(), alt: imageAlt.trim() || 'Editorial figure' })
      .run();
    setImageUrl('');
    setImageAlt('');
    setImageModalOpen(false);
  };

  const handleInsertChartConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editor) return;

    const parsedData = chartRows
      .split('\n')
      .map((line) => {
        const idx = line.lastIndexOf(':');
        if (idx === -1) return null;
        const label = line.slice(0, idx).trim();
        const num = parseFloat(line.slice(idx + 1).trim());
        if (!label || Number.isNaN(num)) return null;
        return { label, value: num };
      })
      .filter((x): x is { label: string; value: number } => Boolean(x));

    if (parsedData.length === 0) {
      toast.error('Provide at least one "Label: Number" row.');
      return;
    }

    editor
      .chain()
      .focus()
      .insertContent({
        type: 'dataChart',
        attrs: {
          'data-chart': 'true',
          'data-chart-title': chartTitle.trim() || 'Policy Indicator Trend',
          'data-chart-type': chartType,
          'data-chart-unit': chartUnit.trim(),
          'data-chart-source': chartSource.trim(),
          'data-chart-data': JSON.stringify(parsedData),
        },
      })
      .run();

    setChartModalOpen(false);
  };

  const handleInsertFootnoteConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editor) return;
    const clean = footnoteNum.trim() || '1';
    editor.chain().focus().insertContent(`<sup>[${clean}]</sup>`).run();
    setFootnoteModalOpen(false);
  };

  return (
    <div className="border border-charcoal-200 bg-white">
      <EditorToolbar
        editor={editor}
        onInsertLink={() => {
          setLinkUrl(editor?.getAttributes('link').href || '');
          setLinkModalOpen(true);
        }}
        onInsertImage={() => setImageModalOpen(true)}
        onInsertChart={() => setChartModalOpen(true)}
        onInsertFootnote={() => setFootnoteModalOpen(true)}
      />

      <EditorContent editor={editor} />

      {linkModalOpen && (
        <div className="fixed inset-0 z-50 bg-charcoal-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleApplyLink}
            className="bg-white border border-charcoal-200 max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold text-charcoal-700">Insert Link</h3>
              <button type="button" onClick={() => setLinkModalOpen(false)}>
                <X className="w-4 h-4 text-charcoal-400" />
              </button>
            </div>
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-2 border border-charcoal-200 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLinkModalOpen(false)}
                className="btn-outline"
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                Apply Link
              </button>
            </div>
          </form>
        </div>
      )}

      {imageModalOpen && (
        <div className="fixed inset-0 z-50 bg-charcoal-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleInsertImageConfirm}
            className="bg-white border border-charcoal-200 max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold text-charcoal-700">Insert Image</h3>
              <button type="button" onClick={() => setImageModalOpen(false)}>
                <X className="w-4 h-4 text-charcoal-400" />
              </button>
            </div>

            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/gif,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileUpload(file);
                }}
              />
              <button
                type="button"
                disabled={uploadingImg}
                onClick={() => fileInputRef.current?.click()}
                className="w-full border-2 border-dashed border-charcoal-200 hover:border-navy-400 p-4 text-center text-xs text-charcoal-500 flex items-center justify-center gap-2"
              >
                <Upload className="w-4 h-4" />
                {uploadingImg ? 'Uploading...' : 'Upload Image File (JPG/PNG/GIF/WebP, max 5MB)'}
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-500 mb-1">
                Or Image URL
              </label>
              <input
                type="text"
                required
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://... or /uploads/..."
                className="w-full px-3 py-2 border border-charcoal-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-500 mb-1">
                Alt Description
              </label>
              <input
                type="text"
                value={imageAlt}
                onChange={(e) => setImageAlt(e.target.value)}
                placeholder="Concise description of the chart or photograph"
                className="w-full px-3 py-2 border border-charcoal-200 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setImageModalOpen(false)}
                className="btn-outline"
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                Insert Image
              </button>
            </div>
          </form>
        </div>
      )}

      {chartModalOpen && (
        <div className="fixed inset-0 z-50 bg-charcoal-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleInsertChartConfirm}
            className="bg-white border border-charcoal-200 max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold text-charcoal-700">
                Insert Data Visualisation
              </h3>
              <button type="button" onClick={() => setChartModalOpen(false)}>
                <X className="w-4 h-4 text-charcoal-400" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-charcoal-500 mb-1">
                  Chart Title
                </label>
                <input
                  type="text"
                  required
                  value={chartTitle}
                  onChange={(e) => setChartTitle(e.target.value)}
                  placeholder="Capital Expenditure Share"
                  className="w-full px-3 py-2 border border-charcoal-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-charcoal-500 mb-1">Type</label>
                <select
                  value={chartType}
                  onChange={(e) => setChartType(e.target.value as 'bar' | 'line')}
                  className="w-full px-3 py-2 border border-charcoal-200 text-sm bg-white"
                >
                  <option value="bar">Bar Chart</option>
                  <option value="line">Line Trend</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-charcoal-500 mb-1">Unit</label>
                <input
                  type="text"
                  value={chartUnit}
                  onChange={(e) => setChartUnit(e.target.value)}
                  placeholder="%, ₹ Cr, GW..."
                  className="w-full px-3 py-2 border border-charcoal-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-charcoal-500 mb-1">
                  Source Attribution
                </label>
                <input
                  type="text"
                  value={chartSource}
                  onChange={(e) => setChartSource(e.target.value)}
                  placeholder="RBI / MOSPI 2025"
                  className="w-full px-3 py-2 border border-charcoal-200 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-500 mb-1">
                Data Series (one `Label: Value` per line)
              </label>
              <textarea
                rows={4}
                value={chartRows}
                onChange={(e) => setChartRows(e.target.value)}
                className="w-full px-3 py-2 border border-charcoal-200 text-xs font-mono"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setChartModalOpen(false)}
                className="btn-outline"
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                Embed Chart
              </button>
            </div>
          </form>
        </div>
      )}

      {footnoteModalOpen && (
        <div className="fixed inset-0 z-50 bg-charcoal-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleInsertFootnoteConfirm}
            className="bg-white border border-charcoal-200 max-w-xs w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold text-charcoal-700">Citation Marker</h3>
              <button type="button" onClick={() => setFootnoteModalOpen(false)}>
                <X className="w-4 h-4 text-charcoal-400" />
              </button>
            </div>
            <input
              type="text"
              value={footnoteNum}
              onChange={(e) => setFootnoteNum(e.target.value)}
              placeholder="1"
              className="w-full px-3 py-2 border border-charcoal-200 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFootnoteModalOpen(false)}
                className="btn-outline"
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                Insert [{footnoteNum || '1'}]
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
