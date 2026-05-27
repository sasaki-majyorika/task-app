"use client";

import { useEffect, useState } from "react";
import { subscribeTasks } from "@/lib/tasks";
import type { Task } from "@/lib/types";

interface UseTasksResult {
  tasks: Task[];
  loading: boolean;
  error: string | null;
}

/** tasks コレクションをリアルタイム購読する。 */
export function useTasks(): UseTasksResult {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeTasks(
      (next) => {
        setTasks(next);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return unsub;
  }, []);

  return { tasks, loading, error };
}
