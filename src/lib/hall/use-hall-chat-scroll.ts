"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  isScrollNearBottom,
  shouldStickChatToBottom,
} from "./hall-chat-scroll";

export function useHallChatScroll(deps: unknown[]) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const [userPinned, setUserPinned] = useState(false);

  const onScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const near = isScrollNearBottom(
      el.scrollTop,
      el.scrollHeight,
      el.clientHeight,
    );
    setUserPinned(!near);
  }, []);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    const end = endRef.current;
    const box = scrollRef.current;
    if (end) {
      end.scrollIntoView({ behavior, block: "end" });
    } else if (box) {
      box.scrollTop = box.scrollHeight;
    }
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const near = isScrollNearBottom(
      el.scrollTop,
      el.scrollHeight,
      el.clientHeight,
    );
    if (
      shouldStickChatToBottom({
        nearBottom: near,
        userPinned,
      })
    ) {
      scrollToBottom(userPinned ? "auto" : "smooth");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- deps drive autoscroll on new messages
  }, [...deps, userPinned, scrollToBottom]);

  return {
    scrollRef,
    endRef,
    userPinned,
    onScroll,
    scrollToBottom,
  };
}