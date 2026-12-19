import { useSave } from '@/hooks/queries';
import { useConfirm } from '@/components/ui/dialog';
import { templateService } from '@/services';
import type { Template } from '@/types';

export function useTemplateActions() {
  const confirm = useConfirm();
  const duplicate = useSave((id: string) => templateService.duplicate(id), 'Template duplicated');
  const remove = useSave((id: string) => templateService.delete(id), 'Template deleted');
  return {
    duplicate: (t: Template) => duplicate.mutateAsync(t.id),
    remove: async (t: Template) => {
      const ok = await confirm({
        title: `Delete “${t.name}”?`,
        description: 'Applications already created from it are kept, with all their fields and values.',
        confirmLabel: 'Delete template',
        danger: true,
      });
      if (ok) await remove.mutateAsync(t.id);
      return ok;
    },
  };
}
