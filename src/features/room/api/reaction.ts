export const REACTION_TYPES = ['HEART', 'LAUGH', 'SURPRISED', 'FIRE', 'CLAP'] as const;
export type ReactionType = (typeof REACTION_TYPES)[number];

export function readBurst(body: string, roomId: number): ReactionType[] {
  try {
    const event = JSON.parse(body);
    if (event?.type !== 'REACTION_BURST' || event.roomId !== roomId) return [];
    const counts = event.payload?.counts;
    if (
      !counts ||
      typeof counts !== 'object' ||
      Object.keys(counts).length !== REACTION_TYPES.length
    )
      return [];
    const result: ReactionType[] = [];
    for (const type of REACTION_TYPES) {
      const count = counts[type];
      if (!Number.isSafeInteger(count) || count < 0) return [];
      for (let i = 0; i < Math.min(count, 20); i++) result.push(type);
    }
    return result;
  } catch {
    return [];
  }
}

// 서버와 동일하게 최대 10개, 100ms마다 1개 충전
export function createReactionLimiter() {
  let credit = 1000;
  let last = 0;
  return (now: number) => {
    credit = Math.min(1000, credit + now - last);
    last = now;
    if (credit < 100) return false;
    credit -= 100;
    return true;
  };
}
