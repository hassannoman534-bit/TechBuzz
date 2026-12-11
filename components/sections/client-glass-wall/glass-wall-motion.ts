/**
 * The hand-off motion of the glass wall, from the 21st.dev Assistant Wall
 * (Louis Studios). These tables are the source's own measurements, taken frame
 * by frame from its reference at 30fps, and are the reason the wall moves the
 * way it does: kept verbatim.
 *
 * One hand-off moves the wall one row pitch and is made of three parts, summed:
 *   A  the whole wall sinks a little first (anticipation),
 *   F  each card's own fast move, started a beat later the further back along
 *      the motion it sits, which is what makes the cards leave one after another,
 *   S  a long shared glide into place.
 * The total of the three is the source's row pitch; dividing by it gives a
 * progress from 0 to 1 that any pitch can use.
 */

const A_T: readonly number[] = [0, 0.1, 0.2, 0.2, 0.3, 0.5, 0.8, 1, 1.2, 1.5, 1.8, 2, 2.3, 2.7, 3.1, 3.5, 3.9, 4.4, 4.9, 5.4, 5.9, 6.6, 7.3, 8.1, 8.9, 9.9, 10.9, 11.9, 12.8, 13.9, 15, 16.4, 17.7, 19.4, 21, 22.4, 23.8, 24.6, 25.5, 25.8, 26];
const F_T: readonly number[] = [0, -3.8, -8.7, -16.1, -27, -41, -59, -80.6, -106.2, -134.4, -163.8, -193.8, -223, -251.8, -278.2, -302.3, -324, -343.9, -362.5, -379.5, -395, -409.4, -422.5, -434.3, -444.4, -453.2, -460.8, -467.5, -473.2, -478, -482, -485.2, -487.8, -489.7, -490.8, -491.3];
const S_T: readonly number[] = [0, -0.3, -0.5, -0.8, -1, -1.4, -1.8, -2.3, -2.8, -3.4, -3.9, -4.6, -5.2, -5.9, -6.6, -7.4, -8.1, -8.9, -9.7, -10.5, -11.3, -12.1, -12.9, -13.7, -14.5, -15.3, -16.1, -16.8, -17.5, -18.3, -19.1, -19.8, -20.5, -21.3, -22, -22.6, -23.3, -24, -24.6, -25.3, -25.9, -26.5, -27.1, -27.7, -28.3, -28.8, -29.4, -29.9, -30.5, -30.9, -31.5, -31.9, -32.4, -32.8, -33.3, -33.6, -34, -34.4, -34.7, -35.1, -35.4, -35.7, -36.1, -36.4, -36.7, -37, -37.3, -37.6, -37.9, -38.1, -38.4, -38.7, -39, -39.2, -39.5, -39.7, -40, -40.2, -40.4, -40.7, -40.9, -41.1, -41.3, -41.5, -41.8, -42, -42.2, -42.4, -42.5, -42.7, -42.9, -43.1, -43.3, -43.5, -43.6, -43.8, -44, -44.1, -44.3, -44.4, -44.6, -44.8, -44.9, -45, -45.2, -45.3, -45.5, -45.6, -45.7, -45.9, -46, -46.1, -46.2, -46.4, -46.5, -46.6, -46.7, -46.8, -46.9, -47, -47.1, -47.2, -47.3, -47.4, -47.5, -47.6, -47.7, -47.8, -47.9, -48, -48.1, -48.1, -48.2, -48.3, -48.4, -48.5, -48.5, -48.6, -48.7, -48.8, -48.8, -48.9, -49, -49, -49.1, -49.2, -49.2, -49.3, -49.3, -49.4, -49.4, -49.5, -49.5, -49.6, -49.7, -49.7, -49.8, -49.8, -49.8, -49.9, -49.9, -50, -50, -50.1, -50.1, -50.1, -50.2, -50.2, -50.3, -50.3, -50.3, -50.4, -50.4, -50.4, -50.5, -50.5, -50.5, -50.5, -50.6, -50.6, -50.6, -50.6, -50.7, -50.7];

/** Frame, after the settle begins, at which the centre card starts its own move. */
const F_START = 25;
const S_START = 60;
/** The source's row pitch, in its stage px: the sum of the three tables' ends. */
const TOTAL = -516;
const T_END = S_START + S_T.length - 1;

/** Reference frames per second the tables were measured at. */
export const REF_FPS = 30;
/** Frames of lag per row pitch further back along the motion. */
export const LAG = 12.8;
/** Lag, in frames, of the card furthest back along a move: the last to arrive. */
export const MAX_LAG = 80;

/**
 * Reference frames after which a move of `len` stage px is within `eps` of
 * its end for every card. The source waited a fixed 80 frames past the end
 * of its tables; the glide's last stretch is a sub-pixel creep, so a move is
 * folded into the wall's resting offset as soon as what is left of it cannot
 * be seen, which lets the loop go to sleep sooner.
 */
export function settleFrames(len: number, eps: number): number {
  let lo = 0;
  let hi = T_END + MAX_LAG + F_START + 40;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if ((1 - handOff(mid, MAX_LAG)) * len < eps) hi = mid;
    else lo = mid;
  }
  return hi;
}

function lookup(tab: readonly number[], x: number): number {
  if (x <= 0) return tab[0];
  const n = tab.length - 1;
  if (x >= n) return tab[n];
  const i = Math.floor(x);
  const f = x - i;
  return tab[i] + (tab[i + 1] - tab[i]) * f;
}

/**
 * Progress of one card through a hand-off: 0 at rest, 1 arrived, slightly
 * negative during the settle. `t` is reference frames since the hand-off
 * began, `d` this card's lag in frames.
 */
export function handOff(t: number, d: number): number {
  if (t <= 0) return 0;
  if (t >= T_END && t - F_START - d >= F_T.length) return 1;
  return (lookup(A_T, t) + lookup(F_T, t - F_START - d) + lookup(S_T, t - S_START)) / TOTAL;
}
