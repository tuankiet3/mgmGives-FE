import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import Underline from '@tiptap/extension-underline';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import DOMPurify from 'dompurify';
import {
  Bold,
  Heading2,
  Heading3,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Underline as UnderlineIcon,
  Unlink as UnlinkIcon,
} from 'lucide-react';
import * as React from 'react';

import { Button } from '@/shared/components/ui/Button';
import { cn } from '@/shared/utils/cn';

export interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  error?: boolean;
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = 'Write campaign description...',
  disabled = false,
  error = false,
}: RichTextEditorProps) {
  const editor = useEditor({
    editable: !disabled,
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [2, 3, 4, 5, 6],
        },
        blockquote: false,
        codeBlock: false,
        code: false,
        horizontalRule: false,
        strike: false,
      }),
      Placeholder.configure({
        placeholder,
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          rel: 'noopener noreferrer',
          target: '_blank',
        },
      }),
    ],
    content: DOMPurify.sanitize(value),
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      // If Tiptap editor is empty, it returns '<p></p>' or '<p><br></p>'.
      // We want to pass empty string to trigger validation correctly.
      const isEmpty =
        html === '<p></p>' || html === '<p><br></p>' || editor.getText().trim() === '';
      onChange(isEmpty ? '' : html);
    },
  });

  // Keep editor content synchronized with form state if it updates externally
  React.useEffect(() => {
    if (!editor) return;
    if (editor.isFocused) return;
    const currentHtml = editor.getHTML();
    const sanitizedValue = DOMPurify.sanitize(value);
    if (sanitizedValue !== currentHtml && !(value === '' && currentHtml === '<p></p>')) {
      editor.commands.setContent(sanitizedValue);
    }
  }, [value, editor]);

  // Keep editability synchronized with disabled prop
  React.useEffect(() => {
    if (editor) {
      editor.setEditable(!disabled);
    }
  }, [disabled, editor]);

  const setLink = React.useCallback(() => {
    if (!editor) return;
    const previousUrl = editor.getAttributes('link').href;
    const url = window.prompt('URL', previousUrl);

    if (url === null) {
      return;
    }

    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }

    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  }, [editor]);

  if (!editor) {
    return null;
  }

  return (
    <div
      className={cn(
        'flex flex-col rounded-md border bg-background focus-within:ring-1 focus-within:ring-ring transition-all duration-200',
        error
          ? 'border-red-500 ring-1 ring-red-500/20 focus-within:ring-red-500'
          : 'border-input focus-within:ring-primary/20',
      )}
    >
      <style>{`
        .tiptap p.is-editor-empty:first-child::before {
          color: #9ca3af;
          content: attr(data-placeholder);
          float: left;
          height: 0;
          pointer-events: none;
        }
        .tiptap:focus {
          outline: none;
        }
        .tiptap h2 {
          font-size: 1.5em;
          font-weight: bold;
          margin-top: 0.8em;
          margin-bottom: 0.4em;
        }
        .tiptap h3 {
          font-size: 1.25em;
          font-weight: bold;
          margin-top: 0.8em;
          margin-bottom: 0.4em;
        }
        .tiptap p {
          margin-top: 0.5em;
          margin-bottom: 0.5em;
        }
        .tiptap ul {
          list-style-type: disc;
          padding-left: 1.5rem;
          margin-top: 0.5em;
          margin-bottom: 0.5em;
        }
        .tiptap ol {
          list-style-type: decimal;
          padding-left: 1.5rem;
          margin-top: 0.5em;
          margin-bottom: 0.5em;
        }
        .tiptap li {
          margin-bottom: 0.25em;
        }
        .tiptap a {
          color: var(--color-primary, #3b82f6);
          text-decoration: underline;
        }
        .tiptap u {
          text-decoration: underline;
        }
      `}</style>

      {/* Toolbar — onMouseDown preventDefault keeps editor focus so commands always apply */}
      <div
        className={cn(
          'flex flex-wrap items-center gap-1 border-b border-input bg-muted/50 p-1.5 rounded-t-md transition-all duration-200',
          disabled && 'opacity-50 pointer-events-none',
        )}
      >
        <Button
          type="button"
          variant={editor.isActive('bold') ? 'secondary' : 'ghost'}
          size="sm"
          className="h-8 w-8 p-0"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().toggleBold().run()}
          title="Bold"
        >
          <Bold className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant={editor.isActive('italic') ? 'secondary' : 'ghost'}
          size="sm"
          className="h-8 w-8 p-0"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          title="Italic"
        >
          <Italic className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant={editor.isActive('underline') ? 'secondary' : 'ghost'}
          size="sm"
          className="h-8 w-8 p-0"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          title="Underline"
        >
          <UnderlineIcon className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant={editor.isActive('heading', { level: 2 }) ? 'secondary' : 'ghost'}
          size="sm"
          className="h-8 px-2"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          title="Heading 2"
        >
          <Heading2 className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant={editor.isActive('heading', { level: 3 }) ? 'secondary' : 'ghost'}
          size="sm"
          className="h-8 px-2"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          title="Heading 3"
        >
          <Heading3 className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant={editor.isActive('bulletList') ? 'secondary' : 'ghost'}
          size="sm"
          className="h-8 w-8 p-0"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          title="Bullet List"
        >
          <List className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant={editor.isActive('orderedList') ? 'secondary' : 'ghost'}
          size="sm"
          className="h-8 w-8 p-0"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          title="Numbered List"
        >
          <ListOrdered className="h-4 w-4" />
        </Button>
        <div className="w-[1px] h-6 bg-border mx-1" />
        <Button
          type="button"
          variant={editor.isActive('link') ? 'secondary' : 'ghost'}
          size="sm"
          className="h-8 w-8 p-0"
          onMouseDown={(e) => e.preventDefault()}
          onClick={setLink}
          title="Link"
        >
          <LinkIcon className="h-4 w-4" />
        </Button>
        {editor.isActive('link') && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0 text-destructive hover:text-destructive"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => editor.chain().focus().unsetLink().run()}
            title="Remove Link"
          >
            <UnlinkIcon className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Editor Content Area */}
      <div className="min-h-[150px] px-3 py-2 text-sm leading-relaxed prose prose-sm max-w-none">
        <EditorContent editor={editor} className="min-h-[140px]" />
      </div>
    </div>
  );
}
