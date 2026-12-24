import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";

// A tiny shared counter. Any screen that changes data calls notifyDataChanged(), and every list
// screen reloads. This does not depend on how the navigator reports focus.
let version = 0;
const listeners = new Set<() => void>();

export function notifyDataChanged() {
  version += 1;
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const getVersion = () => version;

// Runs `load` when the screen first appears, whenever data changed elsewhere in the app,
// and each time the user comes back to the screen.
export function useRefreshOnFocus(load: () => void) {
  const v = useSyncExternalStore(subscribe, getVersion, getVersion);
  const first = useRef(true);
  useEffect(() => {
    load();
  }, [load, v]);
  useFocusEffect(
    useCallback(() => {
      if (first.current) {
        first.current = false;
        return;
      }
      load();
    }, [load])
  );
}
