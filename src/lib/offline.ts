// Offline-first queue for match events. Recording works with no connection:
// each op is stored in IndexedDB and flushed to Supabase, in order, when back
// online. Inserts carry a client-generated id, so a replay never duplicates.
import { supabase } from "@/lib/supabase";
import type { MatchEvent } from "@/lib/types";

const DB_NAME = "hxl-offline";
const STORE = "ops";

export interface QueuedOp {
  key?: number;
  matchId: string;
  action: "insert" | "delete";
  row?: Record<string, unknown>; // for insert (snake_case match_events row)
  eventId?: string; // for delete
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE, { keyPath: "key", autoIncrement: true });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDB();
  return new Promise<T>((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function enqueue(op: QueuedOp): Promise<void> {
  await tx("readwrite", (s) => s.add(op));
}
export async function allOps(): Promise<QueuedOp[]> {
  return tx<QueuedOp[]>("readonly", (s) => s.getAll() as IDBRequest<QueuedOp[]>);
}
async function removeOp(key: number): Promise<void> {
  await tx("readwrite", (s) => s.delete(key));
}
export async function pendingForMatch(matchId: string): Promise<number> {
  return (await allOps()).filter((o) => o.matchId === matchId).length;
}

/** Try to flush the whole queue in order. Stops on the first network failure so
 *  nothing is lost or reordered. Returns how many remain. */
export async function flush(): Promise<number> {
  if (typeof navigator !== "undefined" && !navigator.onLine) return (await allOps()).length;
  const ops = (await allOps()).sort((a, b) => (a.key ?? 0) - (b.key ?? 0));
  for (const op of ops) {
    try {
      let error = null;
      if (op.action === "insert" && op.row) {
        const res = await supabase.from("match_events").upsert(op.row, { onConflict: "id", ignoreDuplicates: true });
        error = res.error;
      } else if (op.action === "delete" && op.eventId) {
        const res = await supabase.from("match_events").delete().eq("id", op.eventId);
        error = res.error;
      }
      if (error) {
        // Network-ish errors: stop and keep the queue. Other errors: drop the op.
        if (isNetworkError(error.message)) break;
        if (op.key != null) await removeOp(op.key);
      } else if (op.key != null) {
        await removeOp(op.key);
      }
    } catch (e) {
      if (isNetworkError(String(e))) break;
      if (op.key != null) await removeOp(op.key);
    }
  }
  return (await allOps()).length;
}

function isNetworkError(msg: string) {
  return /failed to fetch|networkerror|load failed|fetch/i.test(msg);
}

/** Convert a domain event to a match_events row for Supabase. */
export function eventRow(e: MatchEvent, recordedBy: string | null): Record<string, unknown> {
  return {
    id: e.id,
    match_id: e.matchId,
    type: e.type,
    team_id: e.teamId,
    player_id: e.playerId,
    assist_player_id: e.assistPlayerId,
    goal_kind: e.goalKind,
    minute: e.minute,
    recorded_by: recordedBy,
    cancelled: e.cancelled,
    created_at: e.createdAt,
  };
}
