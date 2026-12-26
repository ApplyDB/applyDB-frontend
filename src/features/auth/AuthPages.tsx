import { forwardRef, useState, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, MailCheck } from 'lucide-react';
import { FcGoogle } from 'react-icons/fc';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';
import { Marker } from '@/components/ui/misc';
import { Logo } from '@/components/navigation/Logo';
import { authService } from '@/services';
import { DEMO_EMAIL, DEMO_PASSWORD } from '@/mocks/users';
import { errorMessage } from '@/lib/utils';
import { USE_API, googleSignInUrl } from '@/lib/config';
import { useToast } from '@/components/ui/toast';
import { useRetryCountdown } from '@/hooks/useRetryCountdown';
import { useAuth } from './AuthContext';

// Turned on only for the hosted site
const GOOGLE_ONLY = USE_API && import.meta.env.VITE_GOOGLE_ONLY === 'true';

const email = z.email('Enter a valid email address');
const password = z.string().min(8, 'Use at least 8 characters');

const OAUTH_ERRORS: Record<string, string> = {
  email_not_verified: 'Google could not confirm your email address.',
  account_exists: GOOGLE_ONLY
    ? 'This email is already registered with a password, so Google sign-in could not be used.'
    : 'An account with that email already exists. Sign in with your password.',
  account_disabled: 'This account is disabled.',
  oauth_failed: 'Google sign-in failed. Please try again.',
};

function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <aside className="hidden flex-col justify-between border-r border-line bg-surface p-12 lg:flex">
        <Logo />
        <div>
          <p className="label-caps mb-5 flex items-center gap-2.5">
            <Marker />
            Your job search, filed properly
          </p>
          <p className="max-w-md text-5xl font-semibold leading-[1.05] tracking-[-0.04em]">
            One place to organize every job application.
          </p>
        </div>
        <ol className="border-t border-line">
          {[
            'Design a template once',
            'File each application from it',
            'Change one without touching the rest',
          ].map((t, i) => (
            <li key={t} className="flex gap-6 border-b border-line py-3">
              <span className="index-id pt-0.5">0{i + 1}</span>
              {t}
            </li>
          ))}
        </ol>
      </aside>
      <main className="flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-10 lg:hidden">
            <Logo />
          </div>
          <h1 className="text-3xl font-semibold tracking-[-0.03em]">{title}</h1>
          <p className="mt-2 mb-8 text-secondary">{subtitle}</p>
          {children}
        </div>
      </main>
    </div>
  );
}

const FormError = ({ message }: { message?: string }) =>
  message ? (
    <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-red-700">
      {message}
    </p>
  ) : null;

// Only shown when the real backend is configured
function GoogleButton() {
  if (!USE_API) return null;
  return (
    <div className="mb-6 space-y-4">
      <Button variant="outline" size="lg" className="w-full" asChild>
        <a href={googleSignInUrl}>
          <FcGoogle aria-hidden="true" className="size-5" />
          Continue with Google
        </a>
      </Button>
      {!GOOGLE_ONLY && <p className="label-caps text-center">or</p>}
    </div>
  );
}

const PasswordInput = forwardRef<HTMLInputElement, ComponentPropsWithoutRef<typeof Input>>(
  (props, ref) => {
    const [show, setShow] = useState(false);
    const Icon = show ? EyeOff : Eye;
    return (
      <div className="relative">
        <Input {...props} ref={ref} type={show ? 'text' : 'password'} className="pr-10" />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? 'Hide password' : 'Show password'}
          className="absolute inset-y-0 right-0 flex items-center px-3 text-secondary"
        >
          <Icon className="size-4" />
        </button>
      </div>
    );
  },
);

function useRedirect() {
  const { user } = useAuth();
  const raw = (useLocation().state as { from?: string } | null)?.from ?? '/';
  // collapse leading slashes so the target always stays inside the app
  const from = '/' + raw.replace(/^[/\\]+/, '');
  return user ? <Navigate to={from} replace /> : null;
}

const loginSchema = z.object({ email, password: z.string().min(1, 'Enter your password') });

export function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const redirect = useRedirect();
  const retry = useRetryCountdown();
  const [params] = useSearchParams();
  const oauthError = OAUTH_ERRORS[params.get('error') ?? ''];
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });
  if (redirect) return redirect;

  if (GOOGLE_ONLY) {
    return (
      <AuthShell title="Sign in" subtitle="Use your Google account to continue.">
        {oauthError && (
          <div className="mb-4">
            <FormError message={oauthError} />
          </div>
        )}
        <GoogleButton />
      </AuthShell>
    );
  }

  const submit = handleSubmit(async (v) => {
    try {
      await login(v.email, v.password);
      toast('Signed in');
    } catch (e) {
      const message = errorMessage(e);
      if (!retry.start(message)) setError('root', { message });
    }
  });
  return (
    <AuthShell title="Sign in" subtitle="Pick up where you left off.">
      <GoogleButton />
      <form onSubmit={submit} noValidate className="space-y-4">
        <FormError message={retry.message ?? errors.root?.message ?? oauthError} />
        <Field label="Email" error={errors.email?.message}>
          {(a) => <Input {...a} type="email" autoComplete="email" {...register('email')} />}
        </Field>
        <Field label="Password" error={errors.password?.message}>
          {(a) => <PasswordInput {...a} autoComplete="current-password" {...register('password')} />}
        </Field>
        {!USE_API && (
          <div className="flex justify-end">
            <Link to="/forgot-password" className="text-[13px] text-primary-hover hover:underline">
              Forgot password?
            </Link>
          </div>
        )}
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting} disabled={retry.waiting}>
          Sign in
        </Button>
        {!USE_API && (
          <Button
            variant="outline"
            size="lg"
            className="w-full"
            onClick={() => {
              setValue('email', DEMO_EMAIL);
              setValue('password', DEMO_PASSWORD);
              void submit();
            }}
          >
            Explore with the demo account
          </Button>
        )}
      </form>
      <p className="mt-6 text-secondary">
        New here?{' '}
        <Link to="/register" className="font-medium text-primary-hover hover:underline">
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}

const registerSchema = z
  .object({ name: z.string().trim().min(2, 'Enter your name'), email, password, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Passwords don’t match' });

export function RegisterPage() {
  const auth = useAuth();
  const toast = useToast();
  const redirect = useRedirect();
  const retry = useRetryCountdown();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', confirm: '' },
  });
  if (redirect) return redirect;
  if (GOOGLE_ONLY) return <Navigate to="/login" replace />;
  const submit = handleSubmit(async (v) => {
    try {
      await auth.register(v);
      toast('Account created');
    } catch (e) {
      const message = errorMessage(e);
      if (!retry.start(message)) setError('root', { message });
    }
  });
  return (
    <AuthShell
      title="Create account"
      subtitle={
        USE_API
          ? 'Start organizing your applications.'
          : 'Demo only: it stays in this browser, so don’t use a real password.'
      }
    >
      <GoogleButton />
      <form onSubmit={submit} noValidate className="space-y-4">
        <FormError message={retry.message ?? errors.root?.message} />
        <Field label="Name" error={errors.name?.message}>
          {(a) => <Input {...a} autoComplete="name" {...register('name')} />}
        </Field>
        <Field label="Email" error={errors.email?.message}>
          {(a) => <Input {...a} type="email" autoComplete="email" {...register('email')} />}
        </Field>
        <Field label="Password" error={errors.password?.message}>
          {(a) => <PasswordInput {...a} autoComplete="new-password" {...register('password')} />}
        </Field>
        <Field label="Confirm password" error={errors.confirm?.message}>
          {(a) => <PasswordInput {...a} autoComplete="new-password" {...register('confirm')} />}
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting} disabled={retry.waiting}>
          Create account
        </Button>
      </form>
      <p className="mt-6 text-secondary">
        Have an account?{' '}
        <Link to="/login" className="font-medium text-primary-hover hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}

const forgotSchema = z.object({ email });

export function ForgotPasswordPage() {
  const [sent, setSent] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof forgotSchema>>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: '' },
  });
  if (GOOGLE_ONLY) return <Navigate to="/login" replace />;
  return (
    <AuthShell title="Reset password" subtitle="We’ll send a reset link to your email.">
      {sent ? (
        <div role="status" className="border-t border-line pt-5">
          <MailCheck className="mb-3 size-6 text-primary" />
          <p>
            If an account exists for <strong className="break-all">{sent}</strong>, a reset link is on its
            way.
          </p>
          <p className="mt-2 text-xs text-secondary">Demo mode: no email is actually sent.</p>
        </div>
      ) : (
        <form
          noValidate
          className="space-y-4"
          onSubmit={handleSubmit(async (v) => {
            await authService.requestPasswordReset(v.email);
            setSent(v.email);
          })}
        >
          <Field label="Email" error={errors.email?.message}>
            {(a) => <Input {...a} type="email" autoComplete="email" {...register('email')} />}
          </Field>
          <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
            Send reset link
          </Button>
        </form>
      )}
      <p className="mt-6">
        <Link to="/login" className="font-medium text-primary-hover hover:underline">
          Back to sign in
        </Link>
      </p>
    </AuthShell>
  );
}