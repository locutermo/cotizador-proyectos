import { isSupabaseConfigured } from "@/lib/supabase/client";
import type { AppRepository, DataSourceMode } from "./interfaces";
import { MockRepository } from "./mock-repository";
import { SupabaseRepository } from "./supabase-repository";

let instance: AppRepository | null = null;

export function getActiveDataSource(): DataSourceMode {
  const requested = process.env.NEXT_PUBLIC_DATA_SOURCE;
  if (requested === "supabase" && isSupabaseConfigured()) {
    return "supabase";
  }
  return "mock";
}

export function getRepository(): AppRepository {
  if (!instance) {
    instance =
      getActiveDataSource() === "supabase"
        ? new SupabaseRepository()
        : new MockRepository();
  }
  return instance;
}
