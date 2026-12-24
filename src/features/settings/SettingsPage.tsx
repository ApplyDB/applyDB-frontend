import { useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, Input, Switch } from '@/components/ui/input';
import { Avatar, Marker, PageHeader } from '@/components/ui/misc';
import { useConfirm } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';
import { useLogout } from '@/components/navigation/Sidebar';
import { useAuth } from '@/features/auth/AuthContext';
import { useSave } from '@/hooks/queries';
import { useRetryCountdown } from '@/hooks/useRetryCountdown';
import { userService } from '@/services';
import { demoErrors, resetDb } from '@/services/mock/storage';
import { USE_API } from '@/lib/config';
import { errorMessage, formatBytes, readAsDataUrl } from '@/lib/utils';
import type { UpdateProfileDto } from '@/types';

// Keep the API limit equal to app.profile-picture.max-size. The mock stores pictures in the browser.
const MAX_PICTURE_BYTES = USE_API ? 5 * 1024 * 1024 : 512 * 1024;

const Section = ({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) => (
  <section className="grid gap-5 border-b border-line py-8 first-of-type:pt-0 md:grid-cols-[16rem_1fr]">
    <div>
      <h2 className="label-caps flex items-center gap-2.5 text-ink!">
        <Marker />
        {title}
      </h2>
      <p className="mt-2 text-secondary">{description}</p>
    </div>
    <div className="max-w-md">{children}</div>
  </section>
);

const RetryNotice = ({ message }: { message?: string }) =>
  message ? (
    <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-red-700">
      {message}
    </p>
  ) : null;

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(100, 'Use at most 100 characters'),
  email: z.email('Enter a valid email address'),
  avatarUrl: z.string().optional(),
  currentPassword: z.string().optional(),
});
const passwordSchema = z
  .object({
    current: z.string().min(1, 'Enter your current password'),
    next: z.string().min(8, 'Use at least 8 characters'),
    confirm: z.string(),
  })
  .refine((v) => v.next === v.confirm, { path: ['confirm'], message: 'Passwords don’t match' });

export function SettingsPage() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const logout = useLogout();
  const client = useQueryClient();
  const profileRetry = useRetryCountdown();
  const passwordRetry = useRetryCountdown();
  const [errorsOn, setErrorsOn] = useState(demoErrors.get);
  const profile = useForm<UpdateProfileDto>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user!.name,
      email: user!.email,
      avatarUrl: user!.avatarUrl ?? '',
      currentPassword: '',
    },
  });
  const password = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { current: '', next: '', confirm: '' },
  });
  const saveProfile = useSave((dto: UpdateProfileDto) => userService.updateProfile(dto), 'Profile updated');
  const savePassword = useSave(
    (v: { current: string; next: string }) => userService.changePassword(v.current, v.next),
    'Password changed',
  );
  const avatarUrl = profile.watch('avatarUrl');
  const hasPassword = user!.hasPassword !== false;
  const emailChanged = profile.watch('email').trim().toLowerCase() !== user!.email.toLowerCase();
  const askPassword = USE_API && hasPassword && emailChanged;

  return (
    <>
      <PageHeader eyebrow="Account" title="Settings" description="Your profile and sign-in details." />
      <Section title="Profile" description="How you appear in your workspace.">
        <form
          noValidate
          className="space-y-4"
          onSubmit={profile.handleSubmit((dto) => {
            if (askPassword && !dto.currentPassword) {
              profile.setError('currentPassword', { message: 'Enter your current password' });
              return;
            }
            saveProfile.mutate(dto, {
              onSuccess: (u) => {
                setUser(u);
                profile.reset({
                  name: u.name,
                  email: u.email,
                  avatarUrl: u.avatarUrl ?? '',
                  currentPassword: '',
                });
              },
              onError: (e) => {
                profileRetry.start(errorMessage(e));
              },
            });
          })}
        >
          <RetryNotice message={profileRetry.message} />
          <div className="flex items-center gap-4">
            <Avatar user={{ ...user!, avatarUrl }} className="size-16 text-base" />
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex h-9 cursor-pointer items-center rounded-md border border-line bg-surface px-3.5 font-medium focus-within:outline-2 focus-within:outline-primary hover:bg-subtle">
                Upload picture
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    if (file.size > MAX_PICTURE_BYTES)
                      return toast(
                        `Pictures must be under ${formatBytes(MAX_PICTURE_BYTES)} (this one is ${formatBytes(file.size)})`,
                        'error',
                      );
                    profile.setValue('avatarUrl', await readAsDataUrl(file), { shouldDirty: true });
                  }}
                />
              </label>
              {avatarUrl && (
                <Button
                  variant="ghost"
                  onClick={() => profile.setValue('avatarUrl', '', { shouldDirty: true })}
                >
                  Remove
                </Button>
              )}
            </div>
          </div>
          <Field label="Name" error={profile.formState.errors.name?.message}>
            {(a) => <Input {...a} {...profile.register('name')} />}
          </Field>
          <Field label="Email" error={profile.formState.errors.email?.message}>
            {(a) => <Input {...a} type="email" readOnly={!hasPassword} {...profile.register('email')} />}
          </Field>
          {!hasPassword && (
            <p className="text-secondary">You sign in with Google, so the email can’t be changed here.</p>
          )}
          {askPassword && (
            <Field label="Current password" error={profile.formState.errors.currentPassword?.message}>
              {(a) => (
                <Input
                  {...a}
                  type="password"
                  autoComplete="current-password"
                  {...profile.register('currentPassword')}
                />
              )}
            </Field>
          )}
          <Button
            type="submit"
            loading={saveProfile.isPending}
            disabled={!profile.formState.isDirty || profileRetry.waiting}
          >
            Save profile
          </Button>
        </form>
      </Section>
      {hasPassword && (
        <Section
          title="Password"
          description={
            USE_API ? 'Changing it signs out your other devices.' : 'Demo only. Don’t enter a real password.'
          }
        >
          <form
            noValidate
            className="space-y-4"
            onSubmit={password.handleSubmit((v) =>
              savePassword.mutate(v, {
                onSuccess: () => password.reset(),
                onError: (e) => {
                  passwordRetry.start(errorMessage(e));
                },
              }),
            )}
          >
            <RetryNotice message={passwordRetry.message} />
            {(
              [
                ['current', 'Current password', 'current-password'],
                ['next', 'New password', 'new-password'],
                ['confirm', 'Confirm new password', 'new-password'],
              ] as const
            ).map(([name, label, ac]) => (
              <Field key={name} label={label} error={password.formState.errors[name]?.message}>
                {(a) => <Input {...a} type="password" autoComplete={ac} {...password.register(name)} />}
              </Field>
            ))}
            <Button type="submit" loading={savePassword.isPending} disabled={passwordRetry.waiting}>
              Change password
            </Button>
          </form>
        </Section>
      )}
      <Section title="Demo tools" description="Only for the mock data phase.">
        <div className="flex items-center justify-between gap-4 border-b border-line pb-4">
          <span>Simulate network errors</span>
          <Switch
            label="Simulate network errors"
            checked={errorsOn}
            onChange={(on) => {
              demoErrors.set(on);
              setErrorsOn(on);
              client.removeQueries();
            }}
          />
        </div>
        <Button
          variant="outline"
          className="mt-4"
          onClick={async () => {
            if (
              !(await confirm({
                title: 'Reset demo data?',
                description:
                  'All changes in this browser are replaced with the sample data. Accounts you registered are removed.',
                confirmLabel: 'Reset',
                danger: true,
              }))
            )
              return;
            resetDb();
            demoErrors.set(false);
            window.location.assign('/');
          }}
        >
          Reset demo data
        </Button>
      </Section>
      <Section title="Session" description="Sign out of this browser.">
        <Button variant="outline" onClick={() => void logout()}>
          <LogOut />
          Log out
        </Button>
      </Section>
    </>
  );
}