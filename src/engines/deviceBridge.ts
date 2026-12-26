// Browser-side hardware capabilities adapter (works on both Android & Desktop PC)

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctor();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => undefined);
  }
  return sharedAudioCtx;
}

export function initSpeechSynthesis(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    // Trigger browser voice list population
    window.speechSynthesis.getVoices();
  }
}

export function stopSpeechSynthesis(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function speakText(text: string, wait = true): Promise<void> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text.trim()) {
    return Promise.resolve();
  }

  return new Promise<void>((resolve) => {
    try {
      const synth = window.speechSynthesis;
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'pt-BR';
      const voices = synth.getVoices();
      const ptVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith('pt-br')) ??
        voices.find((v) => v.lang.toLowerCase().startsWith('pt'));
      if (ptVoice) utter.voice = ptVoice;

      if (!wait) {
        synth.speak(utter);
        resolve();
        return;
      }

      let finished = false;
      const done = () => {
        if (!finished) {
          finished = true;
          clearTimeout(safetyTimer);
          resolve();
        }
      };

      // Safety timer prevents hanging in headless browsers or muted systems where onend never fires
      const estMs = Math.min(12_000, Math.max(1200, text.length * 110));
      const safetyTimer = setTimeout(done, estMs);

      utter.onend = done;
      utter.onerror = done;
      synth.speak(utter);
    } catch {
      resolve();
    }
  });
}

export function playTone(freq: number, durationMs: number): Promise<void> {
  const safeDur = Math.max(15, Math.min(6000, durationMs));
  const ctx = getAudioContext();
  if (!ctx) {
    return new Promise((r) => setTimeout(r, Math.min(safeDur, 500)));
  }

  return new Promise<void>((resolve) => {
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(Math.max(40, Math.min(16_000, freq)), ctx.currentTime);

      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + safeDur / 1000);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + safeDur / 1000 + 0.02);

      setTimeout(resolve, safeDur);
    } catch {
      setTimeout(resolve, Math.min(safeDur, 300));
    }
  });
}

export function vibrateDevice(durationMs: number): boolean {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    return navigator.vibrate(Math.max(10, Math.min(3000, durationMs)));
  }
  return false;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback ignored safely
  }
  return false;
}
