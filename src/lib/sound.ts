"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

export type SoundName = "click" | "hover";

const STORAGE_KEY = "nkoji:sound";
const VOLUME: Record<SoundName, number> = {
  click: 0.6,
  hover: 0.25,
};

let context: AudioContext | null = null;
const decoded = new Map<SoundName, AudioBuffer>();

function getContext() {
  if (!context) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  }
  return context;
}

const fetched = new Map<SoundName, Promise<ArrayBuffer>>();

function prefetch(name: SoundName) {
  if (fetched.has(name)) return;
  fetched.set(
    name,
    fetch(`/sounds/${name}.m4a`).then((res) => res.arrayBuffer()),
  );
}

const decoding = new Map<SoundName, Promise<void>>();

function decode(name: SoundName): Promise<void> {
  if (decoded.has(name)) return Promise.resolve();

  const running = decoding.get(name);
  if (running) return running;

  const ctx = getContext();
  if (!ctx) return Promise.resolve();

  prefetch(name);
  const bytes = fetched.get(name);
  if (!bytes) return Promise.resolve();

  const task = bytes
    .then((raw) => ctx.decodeAudioData(raw.slice(0)))
    .then((buffer) => {
      decoded.set(name, buffer);
    })
    .catch(() => {})
    .finally(() => {
      decoding.delete(name);
    });

  decoding.set(name, task);
  return task;
}

function unlock() {
  if (!enabled) return;

  const ctx = getContext();
  if (ctx?.state === "suspended") ctx.resume().catch(() => {});

  decode("click");
  decode("hover");
}

let enabled = true;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getSnapshot = () => enabled;
const getServerSnapshot = () => true;

let handledByPointer = false;

function start(name: SoundName, rate = 1, volume = VOLUME[name]) {
  const ctx = getContext();
  const buffer = decoded.get(name);
  if (!ctx || !buffer) return;

  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = rate;

  const gain = ctx.createGain();
  gain.gain.value = volume;

  source.connect(gain).connect(ctx.destination);
  source.start();
}

function play(name: SoundName) {
  if (!enabled) return;

  if (decoded.has(name)) {
    start(name);
    return;
  }
  decode(name).then(() => start(name));
}

export function playTypeSound() {
  if (!enabled || context?.state !== "running") return;
  start("hover", 1.45 + Math.random() * 0.2, 0.1);
}

export function playSound(name: SoundName) {
  if (handledByPointer) {
    handledByPointer = false;
    return;
  }
  play(name);
}

const PRESSABLE =
  'a[href], button:not(:disabled), [role="button"], label[for], summary';

const SOUND_TOGGLE = "[data-sound-toggle]";

const HOVER_SOUND = "[data-hover-sound]";

let didSetup = false;

function setupSound() {
  if (didSetup) return;
  didSetup = true;

  if (enabled) {
    prefetch("click");
    prefetch("hover");
  }

  document.addEventListener("pointerdown", (event) => {
    unlock();
    const target = event.target as Element | null;
    if (target?.closest?.(SOUND_TOGGLE)) return;
    if (target?.closest?.(PRESSABLE)) {
      play("click");
      handledByPointer = true;
    }
  });
  document.addEventListener("keydown", unlock);

  let hovered: Element | null = null;

  document.addEventListener("pointerover", (event) => {
    if (event.pointerType !== "mouse") return;

    const target = event.target as Element | null;
    const wanted = target?.closest?.(HOVER_SOUND) ?? null;
    if (wanted === hovered) return;

    hovered = wanted;
    if (wanted) play("hover");
  });

  document.addEventListener("pointerout", (event) => {
    if (event.pointerType !== "mouse") return;
    const next = (event as PointerEvent).relatedTarget as Element | null;
    if (!next?.closest?.(HOVER_SOUND)) hovered = null;
  });
}

export function useSound() {
  const isEnabled = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === null) return;

    const next = stored === "on";
    if (next !== enabled) {
      enabled = next;
      emit();
    }
  }, []);

  useEffect(() => {
    setupSound();
  }, []);

  const toggle = useCallback(() => {
    enabled = !enabled;
    localStorage.setItem(STORAGE_KEY, enabled ? "on" : "off");
    if (enabled) {
      prefetch("click");
      prefetch("hover");
      unlock();
      play("click");
    }
    emit();
  }, []);

  return { isEnabled, toggle, play: playSound };
}
