import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const supabaseUrl = "https://yqhovxlttsgagthglvfc.supabase.co";
const supabasePublishableKey = "sb_publishable_0dua6P1iO7Fcz6mmFYh3oQ_yCPJubUb";

export const isSupabaseConfigured =
  supabasePublishableKey !== "ISI_PUBLISHABLE_KEY_DI_SINI";
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey)
  : null;
