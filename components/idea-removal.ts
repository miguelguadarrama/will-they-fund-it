import { useEffect, useEffectEvent } from "react";

// Only row IDs cross tabs. Within the same page, notify listeners synchronously,
// including when the visitor closed the dialog before the delete finished.
const removed = new EventTarget();
const channelName = "removed-ideas";

export function notifyRemoval(ids: string[]) {
  removed.dispatchEvent(new CustomEvent("remove", { detail: ids }));
  if (typeof BroadcastChannel !== "undefined") {
    const channel = new BroadcastChannel(channelName);
    channel.postMessage(ids);
    channel.close();
  }
}

export function useIdeaRemoval(forget: (ids: string[]) => void) {
  const receive = useEffectEvent(forget);
  useEffect(() => {
    const local = (event: Event) => receive((event as CustomEvent<string[]>).detail);
    removed.addEventListener("remove", local);
    const channel = typeof BroadcastChannel !== "undefined" && new BroadcastChannel(channelName);
    if (channel) channel.onmessage = ({ data }) => {
      if (Array.isArray(data)) receive(data);
    };
    return () => {
      removed.removeEventListener("remove", local);
      if (channel) channel.close();
    };
  }, []);
}
