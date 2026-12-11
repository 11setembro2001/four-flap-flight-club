/** Regras dos comandos do avião (flaps e alavanca de aceleração). */

/** Os flaps têm 4 fases de extensão (0 = recolhidos). */
export const FLAP_MAX = 4;
/** Redução da velocidade de perda por fase de flaps. */
export const FLAP_STALL = 0.07;
/** Resistência extra por fase de flaps. */
export const FLAP_DRAG = 0.12;

export function stepFlaps(current: number, dir: 1 | -1): number {
  return Math.max(0, Math.min(FLAP_MAX, current + dir));
}

/**
 * Converte a posição vertical do ponteiro na alavanca em aceleração 0..1.
 * Em cima = potência máxima, em baixo = ralenti.
 */
export function leverToThrottle(
  pointerY: number,
  trackTop: number,
  trackHeight: number,
  knob: number,
): number {
  const travel = trackHeight - knob;
  if (travel <= 0) return 0;
  const t = 1 - (pointerY - trackTop - knob / 2) / travel;
  return Math.max(0, Math.min(1, t));
}
