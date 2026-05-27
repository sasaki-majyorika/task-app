"use client";

import { useEffect, useState } from "react";
import { subscribeProjects } from "@/lib/projects";
import type { Project } from "@/lib/types";

interface UseProjectsResult {
  projects: Project[];
  loading: boolean;
  error: string | null;
}

/** projects コレクションをリアルタイム購読する。 */
export function useProjects(): UseProjectsResult {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeProjects(
      (next) => {
        setProjects(next);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return unsub;
  }, []);

  return { projects, loading, error };
}
