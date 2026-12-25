let audio: AudioContext | null = null;

/** El navegador solo deja sonar después del primer clic o tecla en la página. */
export function prepararSonido() {
  const activar = () => {
    audio ??= new AudioContext();
    void audio.resume();
  };
  window.addEventListener('pointerdown', activar);
  window.addEventListener('keydown', activar);
  return () => {
    window.removeEventListener('pointerdown', activar);
    window.removeEventListener('keydown', activar);
  };
}

/** Dos notas cortas. */
export function pitido() {
  if (audio?.state !== 'running') return;
  [880, 1175].forEach((hz, i) => {
    const t = audio!.currentTime + i * 0.18;
    const nota = audio!.createOscillator();
    const volumen = audio!.createGain();
    nota.frequency.value = hz;
    volumen.gain.setValueAtTime(0.25, t);
    volumen.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    nota.connect(volumen).connect(audio!.destination);
    nota.start(t);
    nota.stop(t + 0.35);
  });
}
