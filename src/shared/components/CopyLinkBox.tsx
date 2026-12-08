import { Button, Input, TextField } from '@heroui/react';
import { useState } from 'react';

interface CopyLinkBoxProps {
  title: string;
  description: string;
  link: string;
}

export function CopyLinkBox({ title, description, link }: CopyLinkBoxProps) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(link);
    setCopied(true);
  }

  return (
    <div className="space-y-3 rounded-lg border border-blue-200 bg-blue-50 p-4">
      <p className="text-sm font-semibold text-blue-900">{title}</p>
      <p className="text-sm text-blue-900">{description}</p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <TextField isReadOnly aria-label={title} value={link} className="flex-1">
          <Input />
        </TextField>
        <Button variant="secondary" onPress={copy}>
          {copied ? 'Copiado' : 'Copiar link'}
        </Button>
      </div>
    </div>
  );
}
