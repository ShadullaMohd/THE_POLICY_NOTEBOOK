'use client';

import type { Editor } from '@tiptap/react';
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Link as LinkIcon,
  Image as ImageIcon,
  Table as TableIcon,
  Minus,
  BarChart3,
  Undo,
  Redo,
  Bookmark,
} from 'lucide-react';

interface EditorToolbarProps {
  editor: Editor | null;
  onInsertLink: () => void;
  onInsertImage: () => void;
  onInsertChart: () => void;
  onInsertFootnote: () => void;
}

export function EditorToolbar({
  editor,
  onInsertLink,
  onInsertImage,
  onInsertChart,
  onInsertFootnote,
}: EditorToolbarProps) {
  if (!editor) return null;

  const Btn = ({
    onClick,
    active = false,
    title,
    disabled = false,
    children,
  }: {
    onClick: () => void;
    active?: boolean;
    title: string;
    disabled?: boolean;
    children: React.ReactNode;
  }) => (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`p-1.5 rounded-sm transition-colors ${
        active
          ? 'bg-navy-500 text-white'
          : 'text-charcoal-600 hover:bg-charcoal-100 disabled:opacity-40'
      }`}
    >
      {children}
    </button>
  );

  const Divider = () => <div className="w-px h-5 bg-charcoal-200 mx-1" />;

  return (
    <div className="bg-charcoal-50 border-b border-charcoal-200 px-3 py-2 flex flex-wrap items-center gap-0.5 sticky top-0 z-20">
      <Btn
        onClick={() => editor.chain().focus().toggleBold().run()}
        active={editor.isActive('bold')}
        title="Bold"
      >
        <Bold className="w-4 h-4" />
      </Btn>
      <Btn
        onClick={() => editor.chain().focus().toggleItalic().run()}
        active={editor.isActive('italic')}
        title="Italic"
      >
        <Italic className="w-4 h-4" />
      </Btn>
      <Btn
        onClick={() => editor.chain().focus().toggleUnderline().run()}
        active={editor.isActive('underline')}
        title="Underline"
      >
        <Underline className="w-4 h-4" />
      </Btn>
      <Btn
        onClick={() => editor.chain().focus().toggleStrike().run()}
        active={editor.isActive('strike')}
        title="Strikethrough"
      >
        <Strikethrough className="w-4 h-4" />
      </Btn>

      <Divider />

      <Btn
        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        active={editor.isActive('heading', { level: 1 })}
        title="Heading 1"
      >
        <Heading1 className="w-4 h-4" />
      </Btn>
      <Btn
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        active={editor.isActive('heading', { level: 2 })}
        title="Heading 2 (shows in Table of Contents)"
      >
        <Heading2 className="w-4 h-4" />
      </Btn>
      <Btn
        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        active={editor.isActive('heading', { level: 3 })}
        title="Heading 3 (shows in Table of Contents)"
      >
        <Heading3 className="w-4 h-4" />
      </Btn>

      <Divider />

      <Btn
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        active={editor.isActive('bulletList')}
        title="Bullet List"
      >
        <List className="w-4 h-4" />
      </Btn>
      <Btn
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        active={editor.isActive('orderedList')}
        title="Numbered List"
      >
        <ListOrdered className="w-4 h-4" />
      </Btn>
      <Btn
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
        active={editor.isActive('blockquote')}
        title="Pull Quote / Blockquote"
      >
        <Quote className="w-4 h-4" />
      </Btn>
      <Btn
        onClick={() => editor.chain().focus().setHorizontalRule().run()}
        title="Section Divider"
      >
        <Minus className="w-4 h-4" />
      </Btn>

      <Divider />

      <Btn onClick={onInsertLink} active={editor.isActive('link')} title="Insert / Edit Link">
        <LinkIcon className="w-4 h-4" />
      </Btn>
      <Btn onClick={onInsertImage} title="Upload or Insert Image">
        <ImageIcon className="w-4 h-4" />
      </Btn>
      <Btn
        onClick={() =>
          editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
        }
        title="Insert Data Table"
      >
        <TableIcon className="w-4 h-4" />
      </Btn>
      <Btn onClick={onInsertChart} title="Insert Data Chart">
        <BarChart3 className="w-4 h-4" />
      </Btn>
      <Btn onClick={onInsertFootnote} title="Insert Citation Marker">
        <Bookmark className="w-4 h-4" />
      </Btn>

      <Divider />

      <Btn
        onClick={() => editor.chain().focus().undo().run()}
        disabled={!editor.can().undo()}
        title="Undo"
      >
        <Undo className="w-4 h-4" />
      </Btn>
      <Btn
        onClick={() => editor.chain().focus().redo().run()}
        disabled={!editor.can().redo()}
        title="Redo"
      >
        <Redo className="w-4 h-4" />
      </Btn>
    </div>
  );
}
