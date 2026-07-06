import { Extension, mergeAttributes, Node } from '@tiptap/core';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import Underline from '@tiptap/extension-underline';
import {
  EditorContent,
  type NodeViewProps,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  useEditor,
} from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import DOMPurify from 'dompurify';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  ChevronDown,
  Heading,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Loader2,
  type LucideIcon,
  Type,
  Underline as UnderlineIcon,
  Unlink as UnlinkIcon,
  X,
} from 'lucide-react';
import * as React from 'react';

import { Button } from '@/shared/components/ui/Button';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/components/ui/Popover';
import { cn } from '@/shared/utils/cn';

const MAX_EDITOR_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_EDITOR_VIDEO_SIZE_BYTES = 50 * 1024 * 1024;
const SUPPORTED_EDITOR_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const SUPPORTED_EDITOR_VIDEO_TYPES = [
  'video/mp4',
  'video/quicktime',
  'video/x-msvideo',
  'video/webm',
];
const TEXT_ALIGNMENTS = ['left', 'center', 'right', 'justify'] as const;

type TextAlignment = (typeof TEXT_ALIGNMENTS)[number];

type ToolbarMenuItem = {
  label: string;
  icon: LucideIcon;
  isActive: boolean;
  onSelect: () => void;
};

function MediaNodeView({ node, deleteNode }: NodeViewProps) {
  const { src, alt, title } = node.attrs as { src?: string; alt?: string; title?: string };
  const isVideo = node.type.name === 'video';

  return (
    <NodeViewWrapper className="editor-media-node" data-drag-handle>
      <div className="editor-media-node__inner">
        <button
          type="button"
          className="editor-media-node__remove"
          onClick={deleteNode}
          title={isVideo ? 'Remove video' : 'Remove image'}
        >
          <X className="h-3.5 w-3.5" />
        </button>
        {isVideo ? (
          // biome-ignore lint/a11y/useMediaCaption: Uploaded campaign videos do not have separate caption files yet.
          <video src={src} title={title || alt || ''} controls preload="metadata" />
        ) : (
          <img src={src} alt={alt || ''} title={title || alt || ''} />
        )}
      </div>
    </NodeViewWrapper>
  );
}

const ImageBlock = Node.create({
  name: 'image',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      src: {
        default: null,
      },
      alt: {
        default: null,
      },
      title: {
        default: null,
      },
    };
  },

  parseHTML() {
    return [{ tag: 'img[src]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['img', mergeAttributes(HTMLAttributes)];
  },

  addNodeView() {
    return ReactNodeViewRenderer(MediaNodeView);
  },
});

const VideoBlock = Node.create({
  name: 'video',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      src: {
        default: null,
      },
      title: {
        default: null,
      },
    };
  },

  parseHTML() {
    return [{ tag: 'video[src]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['video', mergeAttributes({ controls: '', preload: 'metadata' }, HTMLAttributes)];
  },

  addNodeView() {
    return ReactNodeViewRenderer(MediaNodeView);
  },
});

const TextAlign = Extension.create({
  name: 'textAlign',

  addGlobalAttributes() {
    return [
      {
        types: ['heading', 'paragraph'],
        attributes: {
          textAlign: {
            default: null,
            parseHTML: (element) => {
              const value = element.getAttribute('data-text-align') || element.style.textAlign;
              return TEXT_ALIGNMENTS.includes(value as TextAlignment) ? value : null;
            },
            renderHTML: (attributes) => {
              if (!attributes.textAlign || attributes.textAlign === 'left') return {};
              return { 'data-text-align': attributes.textAlign };
            },
          },
        },
      },
    ];
  },
});

export interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  onImageUpload?: (file: File) => Promise<string>;
  disabled?: boolean;
  error?: boolean;
}

function ToolbarDropdown({
  label,
  icon: Icon,
  active,
  disabled,
  items,
}: {
  label: string;
  icon: LucideIcon;
  active?: boolean;
  disabled?: boolean;
  items: ToolbarMenuItem[];
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant={active ? 'secondary' : 'ghost'}
          size="sm"
          className="h-8 px-2"
          onMouseDown={(event) => event.preventDefault()}
          title={label}
          disabled={disabled}
        >
          <Icon className="h-4 w-4" />
          <ChevronDown className="h-3.5 w-3.5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-56 p-1">
        <div className="flex flex-col gap-1">
          {items.map((item) => {
            const ItemIcon = item.icon;
            return (
              <Button
                key={item.label}
                type="button"
                variant={item.isActive ? 'secondary' : 'ghost'}
                size="sm"
                className={cn(
                  'h-11 w-full justify-start gap-3 px-3 text-sm',
                  item.isActive && 'text-primary',
                )}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  if (disabled) return;
                  item.onSelect();
                  setOpen(false);
                }}
                title={item.label}
                disabled={disabled}
              >
                <ItemIcon className="h-4 w-4" />
                <span>{item.label}</span>
              </Button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = 'Write campaign description...',
  onImageUpload,
  disabled = false,
  error = false,
}: RichTextEditorProps) {
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [isUploadingImage, setIsUploadingImage] = React.useState(false);
  const [imageError, setImageError] = React.useState<string | null>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [2, 3],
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
      ImageBlock,
      VideoBlock,
      TextAlign,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          rel: 'noopener noreferrer',
          target: '_blank',
        },
      }),
    ],
    content: value,
    editable: !disabled,
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      const sanitized = DOMPurify.sanitize(html, {
        ALLOWED_TAGS: [
          'h2',
          'h3',
          'p',
          'ul',
          'ol',
          'li',
          'strong',
          'em',
          'br',
          'b',
          'i',
          'u',
          'a',
          'img',
          'video',
        ],
        ALLOWED_ATTR: [
          'href',
          'target',
          'rel',
          'src',
          'alt',
          'title',
          'data-text-align',
          'controls',
          'preload',
        ],
      });
      onChange(sanitized);
    },
  });

  React.useEffect(() => {
    if (!editor || editor.isFocused) return;

    const currentHtml = editor.getHTML();
    if (value !== currentHtml && !(value === '' && currentHtml === '<p></p>')) {
      editor.commands.setContent(value);
    }
  }, [value, editor]);

  React.useEffect(() => {
    editor?.setEditable(!disabled);
  }, [disabled, editor]);

  if (!editor) {
    return null;
  }

  const setLink = () => {
    const previousUrl = editor.getAttributes('link').href;
    const url = window.prompt('Enter Link URL:', previousUrl);

    if (url === null) {
      return;
    }

    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }

    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };

  const currentTextAlign =
    editor.getAttributes('heading').textAlign ||
    editor.getAttributes('paragraph').textAlign ||
    'left';

  const setTextAlign = (alignment: TextAlignment) => {
    const textAlign = alignment === 'left' ? null : alignment;
    const nodeType = editor.isActive('heading') ? 'heading' : 'paragraph';
    editor.chain().focus().updateAttributes(nodeType, { textAlign }).run();
  };

  const activeListIcon = editor.isActive('orderedList') ? ListOrdered : List;

  const activeAlignIcon =
    currentTextAlign === 'center'
      ? AlignCenter
      : currentTextAlign === 'right'
        ? AlignRight
        : currentTextAlign === 'justify'
          ? AlignJustify
          : AlignLeft;

  const activeHeadingIcon = editor.isActive('heading', { level: 2 })
    ? Heading2
    : editor.isActive('heading', { level: 3 })
      ? Heading3
      : Heading;

  const insertMedia = (url: string, file: File) => {
    const trimmedUrl = url.trim();
    if (!trimmedUrl) return;

    const isAllowedUrl =
      trimmedUrl.startsWith('/') ||
      trimmedUrl.startsWith('http://') ||
      trimmedUrl.startsWith('https://');

    if (!isAllowedUrl) {
      setImageError('Use an http(s) URL or an app-relative image path.');
      return;
    }

    const { from } = editor.state.selection;
    const isVideo = SUPPORTED_EDITOR_VIDEO_TYPES.includes(file.type);
    editor
      .chain()
      .focus()
      .insertContentAt(from, [
        {
          type: isVideo ? 'video' : 'image',
          attrs: isVideo
            ? {
                src: trimmedUrl,
                title: file.name,
              }
            : {
                src: trimmedUrl,
                alt: file.name,
                title: file.name,
              },
        },
        { type: 'paragraph' },
      ])
      .run();
  };

  const handleImageFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    setImageError(null);

    if (!file || !onImageUpload) return;
    const isSupportedImage = SUPPORTED_EDITOR_IMAGE_TYPES.includes(file.type);
    const isSupportedVideo = SUPPORTED_EDITOR_VIDEO_TYPES.includes(file.type);
    if (!isSupportedImage && !isSupportedVideo) {
      setImageError('Only JPEG, PNG, WebP, MP4, MOV, AVI, and WebM files can be inserted.');
      return;
    }
    if (isSupportedImage && file.size > MAX_EDITOR_IMAGE_SIZE_BYTES) {
      setImageError('Image is too large. Please upload an image 5MB or smaller.');
      return;
    }
    if (isSupportedVideo && file.size > MAX_EDITOR_VIDEO_SIZE_BYTES) {
      setImageError('Video is too large. Please upload a video 50MB or smaller.');
      return;
    }

    setIsUploadingImage(true);
    try {
      const imageUrl = await onImageUpload(file);
      if (!imageUrl) {
        throw new Error('Upload completed, but no media URL was returned.');
      }
      insertMedia(imageUrl, file);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : typeof error === 'object' && error !== null && 'message' in error
            ? String((error as { message?: unknown }).message)
            : 'Failed to upload image.';
      setImageError(message || 'Failed to upload image.');
    } finally {
      setIsUploadingImage(false);
    }
  };

  return (
    <div
      className={cn(
        'flex flex-col rounded-md border border-input bg-background focus-within:ring-1 focus-within:ring-ring',
        error && 'border-red-500 focus-within:ring-red-500/30',
        disabled && 'opacity-70',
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
        .tiptap p {
          margin-top: 0.35em;
          margin-bottom: 0.35em;
        }
        .tiptap h1 {
          font-size: 1.8em;
          font-weight: bold;
          margin-top: 0.55em;
          margin-bottom: 0.25em;
        }
        .tiptap h2 {
          font-size: 1.5em;
          font-weight: bold;
          margin-top: 0.55em;
          margin-bottom: 0.25em;
        }
        .tiptap h3 {
          font-size: 1.25em;
          font-weight: bold;
          margin-top: 0.55em;
          margin-bottom: 0.25em;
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
        .tiptap [data-text-align='center'] {
          text-align: center;
        }
        .tiptap [data-text-align='right'] {
          text-align: right;
        }
        .tiptap [data-text-align='justify'] {
          text-align: justify;
        }
        .tiptap img {
          display: block;
          width: auto;
          max-width: 100%;
          max-height: 300px;
          height: auto;
          margin: 1rem auto;
          object-fit: contain;
          border-radius: 0.5rem;
          box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
        }
        .tiptap video {
          display: block;
          width: auto;
          max-width: 100%;
          max-height: 300px;
          height: auto;
          margin: 1rem auto;
          object-fit: contain;
          border-radius: 0.5rem;
          box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
        }
        .editor-media-node {
          display: block;
          margin: 1rem auto;
          max-width: 100%;
        }
        .editor-media-node__inner {
          position: relative;
          width: fit-content;
          max-width: 100%;
          margin: 0 auto;
        }
        .editor-media-node__inner img,
        .editor-media-node__inner video {
          margin: 0 auto;
        }
        .editor-media-node__remove {
          position: absolute;
          top: 0.375rem;
          right: 0.375rem;
          z-index: 1;
          display: inline-flex;
          height: 1.75rem;
          width: 1.75rem;
          align-items: center;
          justify-content: center;
          border-radius: 9999px;
          border: 1px solid rgba(17, 24, 39, 0.12);
          background: rgba(255, 255, 255, 0.92);
          color: #111827;
          box-shadow: 0 8px 20px rgba(15, 23, 42, 0.14);
          cursor: pointer;
        }
        .editor-media-node__remove:hover {
          background: #fee2e2;
          color: #dc2626;
        }
        .tiptap u {
          text-decoration: underline;
        }
      `}</style>

      {/* Toolbar — onMouseDown preventDefault keeps editor focus so commands always apply */}
      <div className="flex flex-wrap items-center gap-1 border-b border-input bg-muted/50 p-1.5 rounded-t-md">
        <Button
          type="button"
          variant={editor.isActive('bold') ? 'secondary' : 'ghost'}
          size="sm"
          className="h-8 w-8 p-0"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().toggleBold().run()}
          title="Bold"
          disabled={disabled}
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
          disabled={disabled}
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
          disabled={disabled}
        >
          <UnderlineIcon className="h-4 w-4" />
        </Button>
        <ToolbarDropdown
          label="Heading"
          icon={activeHeadingIcon}
          active={editor.isActive('heading')}
          disabled={disabled}
          items={[
            {
              label: 'Normal Text',
              icon: Type,
              isActive: editor.isActive('paragraph'),
              onSelect: () => editor.chain().focus().setParagraph().run(),
            },
            {
              label: 'Heading 2',
              icon: Heading2,
              isActive: editor.isActive('heading', { level: 2 }),
              onSelect: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
            },
            {
              label: 'Heading 3',
              icon: Heading3,
              isActive: editor.isActive('heading', { level: 3 }),
              onSelect: () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
            },
          ]}
        />
        <ToolbarDropdown
          label="List"
          icon={activeListIcon}
          active={editor.isActive('bulletList') || editor.isActive('orderedList')}
          disabled={disabled}
          items={[
            {
              label: 'Ordered list',
              icon: ListOrdered,
              isActive: editor.isActive('orderedList'),
              onSelect: () => editor.chain().focus().toggleOrderedList().run(),
            },
            {
              label: 'Unordered list',
              icon: List,
              isActive: editor.isActive('bulletList'),
              onSelect: () => editor.chain().focus().toggleBulletList().run(),
            },
          ]}
        />
        <div className="w-[1px] h-6 bg-border mx-1" />
        <ToolbarDropdown
          label="Align"
          icon={activeAlignIcon}
          active={currentTextAlign !== 'left'}
          disabled={disabled}
          items={[
            {
              label: 'Align Left',
              icon: AlignLeft,
              isActive: currentTextAlign === 'left',
              onSelect: () => setTextAlign('left'),
            },
            {
              label: 'Align Center',
              icon: AlignCenter,
              isActive: currentTextAlign === 'center',
              onSelect: () => setTextAlign('center'),
            },
            {
              label: 'Align Right',
              icon: AlignRight,
              isActive: currentTextAlign === 'right',
              onSelect: () => setTextAlign('right'),
            },
            {
              label: 'Justify',
              icon: AlignJustify,
              isActive: currentTextAlign === 'justify',
              onSelect: () => setTextAlign('justify'),
            },
          ]}
        />
        <div className="w-[1px] h-6 bg-border mx-1" />
        {onImageUpload && (
          <>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => fileInputRef.current?.click()}
              disabled={disabled || isUploadingImage}
              title="Upload image or video"
            >
              {isUploadingImage ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ImageIcon className="h-4 w-4" />
              )}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/x-msvideo,video/webm"
              className="hidden"
              onChange={handleImageFileChange}
            />
          </>
        )}
        <Button
          type="button"
          variant={editor.isActive('link') ? 'secondary' : 'ghost'}
          size="sm"
          className="h-8 w-8 p-0"
          onMouseDown={(e) => e.preventDefault()}
          onClick={setLink}
          title="Link"
          disabled={disabled}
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
            disabled={disabled}
          >
            <UnlinkIcon className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Editor Content Area */}
      <div className="min-h-[150px] px-3 py-2 text-sm leading-relaxed prose prose-sm max-w-none">
        <EditorContent editor={editor} className="min-h-[140px]" />
      </div>
      {imageError && (
        <div className="border-t border-input bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
          {imageError}
        </div>
      )}
    </div>
  );
}
