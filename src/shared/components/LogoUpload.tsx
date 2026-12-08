import { Button } from '@heroui/react';
import { PhotoIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { useRef } from 'react';

interface LogoUploadProps {
  label?: string;
  value: File | null;
  onChange: (file: File | null) => void;
}

export function LogoUpload({ label = 'Logo', value, onChange }: LogoUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrl = value ? URL.createObjectURL(value) : null;

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    onChange(e.target.files?.[0] ?? null);
  }

  function handleRemove() {
    onChange(null);
    if (inputRef.current) inputRef.current.value = '';
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-slate-700">{label}</span>

      <div className="relative size-28">
        <Button
          variant="ghost"
          onPress={() => inputRef.current?.click()}
          aria-label={value ? `Substituir ${label}` : `Selecionar ${label}`}
          className="flex h-full w-full items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-0 transition-colors hover:border-blue-400 hover:bg-blue-50"
        >
          {previewUrl ? (
            <img src={previewUrl} alt="Preview" className="h-full w-full object-cover" />
          ) : (
            <div className="flex flex-col items-center gap-1 text-slate-400">
              <PhotoIcon className="size-7" aria-hidden="true" />
              <span className="text-xs">Selecionar</span>
            </div>
          )}
        </Button>

        {previewUrl && (
          <Button
            isIconOnly
            variant="ghost"
            size="sm"
            onPress={handleRemove}
            aria-label="Remover logo"
            className="absolute right-1 top-1 z-10 size-5 min-w-0 rounded-full bg-black/60 text-white hover:bg-black/80"
          >
            <XMarkIcon className="size-3" aria-hidden="true" />
          </Button>
        )}
      </div>

      {/* Exceção: o input de arquivo não tem equivalente no HeroUI. Ele fica oculto e é acionado pelo botão acima. */}
      {/* eslint-disable-next-line no-restricted-syntax -- input type=file sem equivalente no HeroUI */}
      <input ref={inputRef} type="file" accept="image/*" className="sr-only" onChange={handleFileChange} />
    </div>
  );
}
