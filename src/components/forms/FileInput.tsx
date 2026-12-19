import { useState } from 'react';
import { Download, Eye, FileText, Paperclip, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import type { ApplicationFile } from '@/types';
import { formatBytes, readAsDataUrl, uid } from '@/lib/utils';

export const MAX_FILE = 1024 * 1024;
const ACCEPT = '.pdf,.doc,.docx,.txt,.png,.jpg,.jpeg,.webp';

export function FileCard({ file, onRemove }: { file: ApplicationFile; onRemove?: () => void }) {
  const [preview, setPreview] = useState(false);
  const image = /^image\/(png|jpeg|webp)$/.test(file.mimeType);
  const previewable = image || file.mimeType === 'application/pdf' || file.mimeType === 'text/plain';
  return (
    <div className="flex items-center gap-3 rounded-md border border-line bg-surface p-3">
      {image ? (
        <img src={file.url} alt="" className="size-10 rounded object-cover" />
      ) : (
        <FileText className="size-6 shrink-0 text-secondary" />
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{file.name}</span>
        <span className="text-xs text-secondary">{formatBytes(file.size)}</span>
      </span>
      {previewable && (
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Preview ${file.name}`}
          onClick={() => setPreview(true)}
        >
          <Eye />
        </Button>
      )}
      <Button variant="ghost" size="icon" asChild>
        <a href={file.url} download={file.name} aria-label={`Download ${file.name}`}>
          <Download />
        </a>
      </Button>
      {onRemove && (
        <Button variant="ghost" size="icon" aria-label={`Remove ${file.name}`} onClick={onRemove}>
          <Trash2 />
        </Button>
      )}
      <Dialog open={preview} onClose={() => setPreview(false)} title={file.name} className="max-w-3xl">
        <div className="mt-4">
          {image ? (
            <img src={file.url} alt={file.name} className="mx-auto max-h-[70dvh]" />
          ) : (
            preview && <BlobFrame file={file} />
          )}
        </div>
      </Dialog>
    </div>
  );
}

/** Frames cannot reliably show data URLs, so convert to a blob URL first. */
function BlobFrame({ file }: { file: ApplicationFile }) {
  const [url] = useState(() => {
    const bytes = Uint8Array.from(atob(file.url.split(',')[1] ?? ''), (c) => c.charCodeAt(0));
    return URL.createObjectURL(new Blob([bytes], { type: file.mimeType }));
  });
  return <iframe title={file.name} src={url} className="h-[70dvh] w-full border border-line" />;
}

export function FileInput({
  value,
  onChange,
  id,
  ...aria
}: {
  value: ApplicationFile | null;
  onChange: (f: ApplicationFile | null) => void;
  id?: string;
  'aria-invalid'?: boolean;
}) {
  const [error, setError] = useState('');
  if (value) return <FileCard file={value} onRemove={() => onChange(null)} />;
  return (
    <div>
      <label className="flex cursor-pointer flex-col items-center gap-1 rounded-md border border-dashed border-line bg-bg px-4 py-6 text-center focus-within:border-primary hover:border-primary">
        <Paperclip className="size-4 text-secondary" />
        <span className="font-medium">Choose a file</span>
        <span className="text-xs text-secondary">PDF, Word, text or image, up to 1 MB in this demo</span>
        <input
          id={id}
          {...aria}
          type="file"
          accept={ACCEPT}
          className="sr-only"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file) return;
            if (file.size > MAX_FILE)
              return setError(`That file is ${formatBytes(file.size)}. The limit is 1 MB.`);
            setError('');
            onChange({
              id: uid('file'),
              name: file.name,
              size: file.size,
              mimeType: file.type || 'application/octet-stream',
              url: await readAsDataUrl(file),
            });
          }}
        />
      </label>
      {error && (
        <p role="alert" className="mt-1.5 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
