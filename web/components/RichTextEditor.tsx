'use client';

import ImageExtension from '@tiptap/extension-image';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useRef, useState } from 'react';
import { uploadImage } from '@/lib/uploads';

type Props = {
  value: string;
  token: string | null;
  onChange: (content: string) => void;
};

export default function RichTextEditor({ value, token, onChange }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        link: {
          openOnClick: false,
          HTMLAttributes: { rel: 'noopener noreferrer' },
        },
      }),
      ImageExtension.configure({ allowBase64: false }),
    ],
    content: value || '<p></p>',
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: 'tiptap min-h-72 px-4 py-3 focus:outline-none',
        'aria-label': 'Conteúdo da publicação',
      },
    },
    onUpdate: ({ editor: currentEditor }) => {
      onChange(currentEditor.getHTML());
    },
  });

  function setLink() {
    if (!editor) return;
    const previousUrl = editor.getAttributes('link').href as string | undefined;
    const url = window.prompt('Endereço do link', previousUrl ?? 'https://');
    if (url === null) return;
    if (!url.trim()) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    editor
      .chain()
      .focus()
      .extendMarkRange('link')
      .setLink({ href: url.trim() })
      .run();
  }

  async function insertImage(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !editor) return;
    setUploading(true);
    setError('');
    try {
      const src = await uploadImage(file, token);
      editor.chain().focus().setImage({ src, alt: file.name }).run();
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : 'Não foi possível enviar a imagem.',
      );
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  }

  const buttonClass = (active = false) =>
    `rounded-md border px-3 py-1.5 text-sm font-semibold transition-colors ${
      active
        ? 'border-cobalt bg-cobalt/15 text-ink'
        : 'border-ink/15 text-ink/80 hover:border-cobalt/60 hover:text-ink'
    }`;

  return (
    <div className="grid gap-2">
      <div
        className="flex flex-wrap gap-2 rounded-t-lg border border-ink/15 bg-surface p-3"
        role="toolbar"
        aria-label="Formatação do texto"
      >
        <button
          type="button"
          disabled={!editor}
          aria-pressed={editor?.isActive('bold') ?? false}
          onClick={() => editor?.chain().focus().toggleBold().run()}
          className={buttonClass(editor?.isActive('bold'))}
        >
          Negrito
        </button>
        <button
          type="button"
          disabled={!editor}
          aria-pressed={editor?.isActive('italic') ?? false}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
          className={buttonClass(editor?.isActive('italic'))}
        >
          Itálico
        </button>
        <button
          type="button"
          disabled={!editor}
          aria-pressed={editor?.isActive('underline') ?? false}
          onClick={() => editor?.chain().focus().toggleUnderline().run()}
          className={buttonClass(editor?.isActive('underline'))}
        >
          Sublinhado
        </button>
        <button
          type="button"
          disabled={!editor}
          aria-pressed={editor?.isActive('heading', { level: 2 }) ?? false}
          onClick={() =>
            editor?.chain().focus().toggleHeading({ level: 2 }).run()
          }
          className={buttonClass(editor?.isActive('heading', { level: 2 }))}
        >
          Título
        </button>
        <button
          type="button"
          disabled={!editor}
          aria-pressed={editor?.isActive('bulletList') ?? false}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
          className={buttonClass(editor?.isActive('bulletList'))}
        >
          Lista
        </button>
        <button
          type="button"
          disabled={!editor}
          onClick={setLink}
          className={buttonClass(editor?.isActive('link'))}
        >
          Link
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={(event) => void insertImage(event)}
          className="sr-only"
          aria-label="Selecionar imagem para inserir no texto"
        />
        <button
          type="button"
          disabled={!editor || uploading}
          onClick={() => fileInput.current?.click()}
          className={buttonClass()}
        >
          {uploading ? 'Enviando…' : 'Inserir imagem'}
        </button>
      </div>
      <div className="rich-editor rounded-b-lg border border-t-0 border-ink/15 bg-paper/50">
        <EditorContent editor={editor} />
      </div>
      {error && (
        <p role="alert" className="text-sm text-rose-300">
          {error}
        </p>
      )}
    </div>
  );
}
