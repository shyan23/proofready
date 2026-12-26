"use client";
import { useState } from "react";
import type { Action } from "@/lib/actions";
import { act } from "@/lib/api";
import type { ActionResponse, AppState, Role } from "@/lib/types";
/** Sends one change at a time and keeps the newest state, the busy key and any error. */
export function useAct(initial: AppState, role: Role) {
  const [state, setState] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  async function go(key: string, action: Action, as: Role = role): Promise<ActionResponse> {
    setBusy(key); setError(null); setMessage(null);
    const res = await act(as, action);
    if (res.ok) { setState(res.state); setMessage(res.message ?? null); } else setError(res.error);
    setBusy(null);
    return res;
  }
  return { state, busy, error, message, go };
}
