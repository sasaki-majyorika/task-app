"use client";

import { useEffect, useState } from "react";
import { subscribeTemplates } from "@/lib/templates";
import type { Template } from "@/lib/types";

export function useTemplates() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeTemplates(
      (next) => {
        setTemplates(next);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return unsub;
  }, []);

  return { templates, loading, error };
}
