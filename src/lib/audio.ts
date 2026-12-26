export function playChime(): void {
  if (typeof window === "undefined") return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return;

  const ctx = new AudioCtx();
  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99];

  notes.forEach((freq, index) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, now + index * 0.16);
    gain.gain.exponentialRampToValueAtTime(0.08, now + index * 0.16 + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.16 + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + index * 0.16);
    osc.stop(now + index * 0.16 + 0.5);
  });

  window.setTimeout(() => {
    void ctx.close();
  }, 1200);
}
