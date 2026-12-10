"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";

export async function createSocialPost(formData: FormData) {
  const user = await requireUser("/connect");
  const content = String(formData.get("content") ?? "").trim();

  if (content.length < 1 || content.length > 2000) {
    redirect("/connect?error=invalid");
  }

  const supabase = await createClient();
  const { error } = await supabase.from("social_posts").insert({
    author_id: user.id,
    content,
  });

  if (error) {
    console.error("[connect] create post failed:", error.message);
    redirect("/connect?error=setup");
  }

  revalidatePath("/connect");
  redirect("/connect?posted=1");
}
