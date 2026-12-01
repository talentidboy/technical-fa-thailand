"use client";

import { useCallback, useSyncExternalStore } from "react";

// Holds only what is actually stored (null = nothing valid stored). The caller's fallback is
// applied per render, so a fallback that changes (e.g. colours of newly added categories)
// shows up without a page reload.
const cache = new Map<string, unknown>();

function eventName(storageKey: string) {
  return `calendar-storage:${storageKey}`;
}

function readStoredValue<T>(storageKey: string, isValid: (value: unknown) => value is T): T | null {
  if (cache.has(storageKey)) return cache.get(storageKey) as T | null;

  let value: T | null = null;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isValid(parsed)) value = parsed;
    }
  } catch {
    // Ignore malformed or unavailable localStorage.
  }

  cache.set(storageKey, value);
  return value;
}

function getServerSnapshot() {
  return null;
}

export function useStoredValue<T>(
  storageKey: string,
  fallback: T,
  isValid: (value: unknown) => value is T,
) {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const onStorage = (event: StorageEvent) => {
        if (event.key !== storageKey) return;
        cache.delete(storageKey);
        onStoreChange();
      };

      window.addEventListener("storage", onStorage);
      window.addEventListener(eventName(storageKey), onStoreChange);
      return () => {
        window.removeEventListener("storage", onStorage);
        window.removeEventListener(eventName(storageKey), onStoreChange);
      };
    },
    [storageKey],
  );

  const getSnapshot = useCallback(() => readStoredValue(storageKey, isValid), [isValid, storageKey]);
  const stored = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const value = stored ?? fallback;

  const update = useCallback(
    (updater: (previous: T) => T) => {
      const next = updater(readStoredValue(storageKey, isValid) ?? fallback);
      cache.set(storageKey, next);

      try {
        window.localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Keep the in-memory value when localStorage is unavailable.
      }

      window.dispatchEvent(new Event(eventName(storageKey)));
    },
    [fallback, isValid, storageKey],
  );

  return [value, update] as const;
}
