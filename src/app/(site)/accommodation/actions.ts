"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser, getRoles } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const campuses=["uturu","aba","umuahia"];
const types=["full_lodge","single_room","bed_space","roommate_request"];
const periods=["monthly","semester","yearly","one_time"];
const imageBucket="accommodation-images";
const allowedImageTypes=["image/jpeg","image/png","image/webp"];
const maxImageBytes=5*1024*1024;
export async function createAccommodationListing(formData:FormData):Promise<void>{
 const user=await requireUser("/accommodation/new");
 const title=String(formData.get("title")??"").trim();
 const description=String(formData.get("description")??"").trim();
 const campus=String(formData.get("campus")??"");
 const neighbourhood=String(formData.get("neighbourhood")??"").trim();
 const listingType=String(formData.get("listing_type")??"");
 const advertiserType=String(formData.get("advertiser_type")??"");
 const rent=Number(formData.get("rent_amount"));
 const paymentPeriod=String(formData.get("payment_period")??"");
 const phone=String(formData.get("contact_phone")??"").trim();
 const whatsapp=String(formData.get("contact_whatsapp")??"").trim();
 const available=String(formData.get("available_from")??"");
 const facilities=String(formData.get("facilities")??"").split(",").map(v=>v.trim()).filter(Boolean).slice(0,15);
 const photos=formData.getAll("photos").filter((file):file is File=>file instanceof File&&file.size>0);
 if(title.length<8||title.length>120||description.length<20||description.length>2500||!campuses.includes(campus)||neighbourhood.length<2||neighbourhood.length>120||!types.includes(listingType)||!["owner","agent"].includes(advertiserType)||!Number.isFinite(rent)||rent<0||rent>100000000||!periods.includes(paymentPeriod)||!/^\+?[0-9\s-]{10,20}$/.test(phone)||whatsapp.length>20||(available&&!/^\d{4}-\d{2}-\d{2}$/.test(available))) redirect("/accommodation/new?error=invalid");
 if(advertiserType==="agent"){const roles=await getRoles(user.id);if(!roles.includes("seller"))redirect("/accommodation/new?error=agent");}
 const supabase=await createClient();
 const {data:listing,error}=await supabase.from("accommodation_listings").insert({owner_id:user.id,advertiser_type:advertiserType,title,description,campus,neighbourhood,listing_type:listingType,rent_amount:rent,payment_period:paymentPeriod,facilities,contact_phone:phone,contact_whatsapp:whatsapp||null,available_from:available||null}).select("id").single();
 if(error||!listing){console.error("[accommodation] create failed:",error?.message);redirect("/accommodation/new?error=save");}
 const uploadedPaths:string[]=[];
 try{
  for(const file of photos){const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";const path=user.id+"/"+listing.id+"/"+crypto.randomUUID()+"."+ext;const {error:uploadError}=await supabase.storage.from(imageBucket).upload(path,file,{contentType:file.type,cacheControl:"3600",upsert:false});if(uploadError)throw uploadError;uploadedPaths.push(path);}
  if(uploadedPaths.length){const {error:updateError}=await supabase.from("accommodation_listings").update({image_paths:uploadedPaths}).eq("id",listing.id).eq("owner_id",user.id);if(updateError)throw updateError;}
 }catch(uploadError){if(uploadedPaths.length)await supabase.storage.from(imageBucket).remove(uploadedPaths);await supabase.from("accommodation_listings").delete().eq("id",listing.id).eq("owner_id",user.id);console.error("[accommodation] photo upload failed:",uploadError);redirect("/accommodation/new?error=save");}
 revalidatePath("/accommodation");revalidatePath("/admin/accommodation");
 redirect("/accommodation/new?submitted=1");
}
