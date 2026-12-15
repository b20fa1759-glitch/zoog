import { supabase } from "./supabase";

// Зургийг Supabase Storage-ийн "images" bucket руу оруулж, нийтийн URL буцаана.
// folder жишээ: "restaurants", "menu"
export async function uploadImage(file, folder) {
  const ext = file.name.split(".").pop().toLowerCase();
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;

  const { error } = await supabase.storage.from("images").upload(path, file, {
    cacheControl: "3600",
    upsert: false,
  });
  if (error) throw error;

  const { data } = supabase.storage.from("images").getPublicUrl(path);
  return data.publicUrl;
}
