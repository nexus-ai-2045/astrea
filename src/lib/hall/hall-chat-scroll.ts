export const HALL_CHAT_NEAR_BOTTOM_PX = 72;

export function isScrollNearBottom(
  scrollTop: number,
  scrollHeight: number,
  clientHeight: number,
  thresholdPx = HALL_CHAT_NEAR_BOTTOM_PX,
): boolean {
  return scrollHeight - (scrollTop + clientHeight) <= thresholdPx;
}

export function shouldStickChatToBottom(options: {
  nearBottom: boolean;
  userPinned: boolean;
}): boolean {
  return options.nearBottom && !options.userPinned;
}