'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';
import { uploadImage } from '@/lib/uploads';

type Props = {
  label: string;
  token: string | null;
  value: string;
  onChange: (url: string) => void;
};

export default function ImageUploadField({
  label,
  token,
  value,
  onChange,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function onFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      onChange(await uploadImage(file, token));
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : 'Não foi possível enviar a imagem.',
      );
    } finally {
      setBusy(false);
      event.target.value = '';
    }
  }

  return (
    <div className="grid gap-2">
      <span className="text-sm font-semibold">{label}</span>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        onChange={(event) => void onFileChange(event)}
        className="sr-only"
        aria-label={`Selecionar ${label.toLowerCase()}`}
      />
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="btn"
        >
          {busy ? 'Enviando imagem…' : value ? 'Trocar imagem' : 'Enviar imagem'}
        </button>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="cursor-pointer text-sm underline"
          >
            Remover
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-sm text-rose-300">
          {error}
        </p>
      )}
      {value && (
        <Image
          src={value}
          alt={`Prévia: ${label}`}
          width={1200}
          height={675}
          className="max-h-64 w-full rounded-lg border border-ink/15 object-cover"
        />
      )}
    </div>
  );
}
