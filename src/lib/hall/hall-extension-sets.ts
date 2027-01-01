export const HALL_BASE_SET_TURNS = 10;
export const HALL_MAX_EXTENSION_SETS = 5;

export type HallExtensionState = {
  /** 購入済み延長セット数（0〜5） */
  extensionSets: number;
};

export function clampExtensionSets(n: unknown): number {
  if (typeof n !== "number" || !Number.isFinite(n)) return 0;
  return Math.min(HALL_MAX_EXTENSION_SETS, Math.max(0, Math.floor(n)));
}

/** 1 セット＝10 往復。基本 1 + 延長 n セット */
export function hallEffectiveTargetTurns(extensionSets: number): number {
  const ext = clampExtensionSets(extensionSets);
  return HALL_BASE_SET_TURNS * (1 + ext);
}

export function canPurchaseExtensionSet(extensionSets: number): boolean {
  return clampExtensionSets(extensionSets) < HALL_MAX_EXTENSION_SETS;
}