// Realtime wrapper for "Become the Enemy" (SPEC §7.6): one channel per climb.
// Outside Reddit (plain-browser dev harness) connecting simply does nothing.
import { connectRealtime, disconnectRealtime } from '@devvit/web/client';
import type { JsonValue } from '@devvit/web/shared';
import { climbChannel, type ClimbMsg } from '../../shared/api';

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const str = (v: unknown): string | null => (typeof v === 'string' ? v : null);

/** Validate an incoming realtime payload into a ClimbMsg (drops anything malformed). */
export const parseClimbMsg = (v: JsonValue): ClimbMsg | null => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  switch (v.t) {
    case 'join':
    case 'leave': {
      const invader = str(v.invader);
      return invader === null ? null : { t: v.t, invader };
    }
    case 'pos': {
      const x = num(v.x);
      const y = num(v.y);
      const tick = num(v.tick);
      const falls = num(v.falls);
      return x === null || y === null || tick === null || falls === null ? null : { t: 'pos', x, y, tick, falls };
    }
    case 'strike': {
      const x = num(v.x);
      const id = num(v.id);
      const invader = str(v.invader) ?? '';
      return x === null ? null : { t: 'strike', x, id: id ?? 0, invader };
    }
    case 'hb': {
      const invader = str(v.invader);
      return invader === null ? null : { t: 'hb', invader };
    }
    case 'end': {
      const falls = num(v.falls) ?? 0;
      return { t: 'end', reason: v.reason === 'left' ? 'left' : 'finished', falls };
    }
    default:
      return null;
  }
};

export type ClimbSub = { close(): void; connected(): boolean };

/** Subscribe to `climb_{id}`. Returns a handle; close() is idempotent. */
export const subscribeClimb = (climbId: string, onMsg: (m: ClimbMsg) => void): ClimbSub => {
  const channel = climbChannel(climbId);
  let open = false;
  let closed = false;
  // local dev harness (tools/dev-server.ts): its fake realtime is bridged over SSE
  if (location.hostname === 'localhost' && typeof EventSource !== 'undefined') {
    const es = new EventSource(`/dev/rt?channel=${encodeURIComponent(channel)}`);
    es.onopen = () => (open = true);
    es.onerror = () => (open = false);
    es.onmessage = (e: MessageEvent<string>) => {
      if (closed) return;
      try {
        const m = parseClimbMsg(JSON.parse(e.data) as JsonValue);
        if (m) onMsg(m);
      } catch {
        /* ignore */
      }
    };
    return {
      close() {
        closed = true;
        es.close();
      },
      connected: () => open,
    };
  }
  try {
    connectRealtime<JsonValue>({
      channel,
      onConnect: () => {
        open = true;
      },
      onDisconnect: () => {
        open = false;
      },
      onMessage: (data) => {
        if (closed) return;
        const m = parseClimbMsg(data);
        if (m) onMsg(m);
      },
    });
  } catch {
    /* not inside Reddit — no realtime */
  }
  return {
    close() {
      if (closed) return;
      closed = true;
      try {
        disconnectRealtime(channel);
      } catch {
        /* ignore */
      }
    },
    connected: () => open,
  };
};
