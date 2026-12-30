"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { GraduationCap, Store, House } from "lucide-react";
import { forgotPassword, login, register, resetPassword } from "@/app/(auth)/actions";
import { initialState } from "@/lib/action-state";
import { TextField } from "@/components/ui/field";
import { PasswordField } from "@/components/ui/password-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";

type AccountType = "student" | "seller" | "hux_agent";

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(login, initialState);
  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next ?? ""} />
      <FormMessage state={state} />
      <TextField label="Email" name="email" type="email" autoComplete="email" required error={state.fieldErrors?.email} />
      <PasswordField label="Password" name="password" autoComplete="current-password" required error={state.fieldErrors?.password} />
      <div className="text-right">
        <Link href="/forgot-password" className="text-sm font-medium text-brand-700 hover:underline">Forgot password?</Link>
      </div>
      <SubmitButton size="lg" className="w-full" pendingText="Logging in...">Log in</SubmitButton>
    </form>
  );
}

const accountChoices = [
  { value: "student" as const, title: "Student / buyer", description: "Browse products, shop, save items and find accommodation.", Icon: GraduationCap },
  { value: "seller" as const, title: "Seller", description: "Open a campus store and earn from product sales.", Icon: Store },
  { value: "hux_agent" as const, title: "Hux Agent", description: "List accommodation, manage enquiries and build a verified profile.", Icon: House },
];

export function RegisterForm({ initialRole = "student" }: { initialRole?: AccountType }) {
  const [state, action] = useActionState(register, initialState);
  const [accountType, setAccountType] = useState<AccountType>(initialRole);
  const fe = state.fieldErrors;

  return (
    <form action={action} className="space-y-5" noValidate>
      <FormMessage state={state} />
      <fieldset className="space-y-3">
        <legend className="text-sm font-bold text-stone-900">How will you use ABSU Trade?</legend>
        <input type="hidden" name="account_type" value={accountType} />
        <div className="grid gap-3">
          {accountChoices.map(({ value, title, description, Icon }) => {
            const selected = accountType === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setAccountType(value)}
                aria-pressed={selected}
                className={selected
                  ? "flex items-start gap-3 rounded-2xl border-2 border-brand-700 bg-brand-50 p-4 text-left ring-2 ring-brand-100"
                  : "flex items-start gap-3 rounded-2xl border border-stone-200 bg-white p-4 text-left hover:border-brand-300"}
              >
                <span className={selected ? "grid size-11 shrink-0 place-items-center rounded-xl bg-brand-800 text-white" : "grid size-11 shrink-0 place-items-center rounded-xl bg-stone-100 text-stone-600"}>
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold text-stone-950">{title}</span>
                  <span className="mt-1 block text-sm leading-5 text-stone-600">{description}</span>
                </span>
                <span className={selected ? "mt-1 size-4 rounded-full border-[5px] border-brand-700" : "mt-1 size-4 rounded-full border border-stone-300"} aria-hidden />
              </button>
            );
          })}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Full name" name="full_name" autoComplete="name" required error={fe?.full_name} />
        <TextField label="Phone number" name="phone" type="tel" autoComplete="tel" placeholder="08012345678" error={fe?.phone} />
      </div>
      <TextField label="Email address" name="email" type="email" autoComplete="email" required error={fe?.email} hint="We will send an email confirmation link here." />
      <PasswordField label="Password" name="password" autoComplete="new-password" required error={fe?.password} hint="At least 8 characters with a letter and a number." />
      <PasswordField label="Confirm password" name="confirm_password" autoComplete="new-password" required error={fe?.confirm_password} />
      <SubmitButton size="lg" className="w-full" pendingText="Creating account...">Create account</SubmitButton>
      <p className="text-center text-xs leading-5 text-stone-500">
        By creating an account you agree to use ABSU Trade honestly and respect other students.
      </p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action] = useActionState(forgotPassword, initialState);
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <TextField label="Email" name="email" type="email" autoComplete="email" required error={state.fieldErrors?.email} />
      <SubmitButton size="lg" className="w-full" pendingText="Sending...">Send reset link</SubmitButton>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action] = useActionState(resetPassword, initialState);
  const fe = state.fieldErrors;
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <PasswordField label="New password" name="password" autoComplete="new-password" required error={fe?.password} hint="At least 8 characters with a letter and a number." />
      <PasswordField label="Confirm new password" name="confirm_password" autoComplete="new-password" required error={fe?.confirm_password} />
      <SubmitButton size="lg" className="w-full" pendingText="Saving...">Update password</SubmitButton>
    </form>
  );
}
