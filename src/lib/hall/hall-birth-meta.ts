const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export type ResolvedBirthMeta = {
  birthTime: string | null;
  birthTimeUnknown: boolean;
  birthPlace: string | null;
};

export function parseBirthPlace(value: unknown): string | null | undefined {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") return undefined;
  const v = value.trim().slice(0, 80);
  return v || null;
}

/** 正午仮置き禁止。未入力は birthTimeUnknown=true */
export function resolveBirthMetaInput(payload: {
  birthTime?: unknown;
  birthTimeUnknown?: unknown;
  birthPlace?: unknown;
}): { ok: true; value: ResolvedBirthMeta } | { ok: false; error: string } {
  let birthTime: string | null = null;
  if (payload.birthTime !== undefined && payload.birthTime !== null && payload.birthTime !== "") {
    if (typeof payload.birthTime !== "string" || !TIME_RE.test(payload.birthTime.trim())) {
      return { ok: false, error: "birthTime must be HH:MM when provided" };
    }
    birthTime = payload.birthTime.trim();
  }

  const place = parseBirthPlace(payload.birthPlace);
  if (place === undefined) {
    return { ok: false, error: "birthPlace must be a short string when provided" };
  }

  const explicitUnknown = payload.birthTimeUnknown === true;
  if (explicitUnknown && birthTime) {
    return {
      ok: false,
      error: "birthTime and birthTimeUnknown cannot both be set",
    };
  }

  const birthTimeUnknown = birthTime ? false : true;

  return {
    ok: true,
    value: { birthTime, birthTimeUnknown, birthPlace: place },
  };
}

export function formatBirthMetaForPrompt(meta: ResolvedBirthMeta): string {
  const lines = [
    meta.birthTime
      ? `出生時刻（本人申告）: ${meta.birthTime}`
      : "出生時刻: 未確定（birthTimeUnknown: true）。時刻に依存する占星・命式の話はしない。",
  ];
  if (meta.birthPlace) {
    lines.push(`出生地（本人申告）: ${meta.birthPlace}`);
  }
  return lines.join("\n");
}