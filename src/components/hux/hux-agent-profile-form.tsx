"use client";

import { useActionState } from "react";
import { saveHuxAgentProfile } from "@/app/(site)/hux/actions";
import { initialState } from "@/lib/action-state";
import { FormMessage } from "@/components/ui/form-message";
import { TextAreaField, TextField } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";

type AgentProfile = {
  full_name?: string | null;
  agency_name?: string | null;
  bio?: string | null;
  location?: string | null;
  service_areas?: string[] | null;
  phone?: string | null;
  email?: string | null;
  whatsapp?: string | null;
  show_phone?: boolean;
  show_email?: boolean;
  show_whatsapp?: boolean;
};

export function HuxAgentProfileForm({ profile, showVisibilityControls = false }: { profile: AgentProfile; showVisibilityControls?: boolean }) {
  const [state, action] = useActionState(saveHuxAgentProfile, initialState);
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <TextField label="Full professional name" name="full_name" defaultValue={profile.full_name ?? ""} required />
      <TextField label="Agency / business name (optional)" name="agency_name" defaultValue={profile.agency_name ?? ""} />
      <TextAreaField label="Professional bio" name="bio" rows={4} defaultValue={profile.bio ?? ""} hint="Tell students about your experience and how you help them find accommodation." />
      <TextField label="Main operating location" name="location" defaultValue={profile.location ?? ""} required placeholder="e.g. Uturu, Abia State" />
      <TextField label="Areas covered" name="service_areas" defaultValue={(profile.service_areas ?? []).join(", ")} hint="Separate locations with commas." placeholder="Uturu, Isuikwuato, Okigwe..." />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Professional phone number" name="phone" type="tel" defaultValue={profile.phone ?? ""} required />
        <TextField label="Professional email" name="email" type="email" defaultValue={profile.email ?? ""} />
      </div>
      <TextField label="WhatsApp number (optional)" name="whatsapp" type="tel" defaultValue={profile.whatsapp ?? ""} />
      {showVisibilityControls ? <>
        <input type="hidden" name="visibility_controls_present" value="1" />
<section className="rounded-2xl border border-stone-200 bg-stone-50 p-4">
        <h3 className="font-bold text-stone-950">Public contact visibility</h3>
        <p className="mt-1 text-xs leading-5 text-stone-600">Choose which professional contact methods customers can see on your public agent profile. Everything stays private unless you switch it on.</p>
        <div className="mt-3 space-y-3">
          <label className="flex items-center gap-3 text-sm text-stone-800"><input type="checkbox" name="show_phone" defaultChecked={profile.show_phone ?? false} /> Show my phone number</label>
          <label className="flex items-center gap-3 text-sm text-stone-800"><input type="checkbox" name="show_email" defaultChecked={profile.show_email ?? false} /> Show my email address</label>
          <label className="flex items-center gap-3 text-sm text-stone-800"><input type="checkbox" name="show_whatsapp" defaultChecked={profile.show_whatsapp ?? false} /> Show my WhatsApp number</label>
        </div>
      </section>
      </> : null}
      <SubmitButton size="lg" className="w-full" pendingText="Saving profile...">Save Hux Agent profile</SubmitButton>
    </form>
  );
}
