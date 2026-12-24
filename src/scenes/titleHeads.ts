// Traced in the original 1672 × 941 illustration. Paint from the far bank towards
// the viewer. The diagonal through each joint follows the base of the skull.
export type Point = readonly [number, number];

export interface Head {
  bounds: [left: number, top: number, width: number, height: number];
  root: Point;
  joint: Point;
  slope: number;
  eye: Point;
  drip: Point;
  strand: number;
  breath?: { lips: Point; reach: number; drop: number; delay: number };
  /** Seconds, radians, then angles in degrees. Positive pitch lowers the snout. */
  motion: [period: number, phase: number, sway: number, pitch: number, rest: number];
  outline: string;
  /** Adjacent scales that continue behind a nearer head in the painting. */
  behind?: { edge: string; sample: Point };
}

export const HEADS: Head[] = [
  { // Highest, behind the left pair
    bounds: [330, 40, 254, 367], root: [442, 365], joint: [411, 127], slope: 0.62,
    eye: [516, 81], drip: [514, 165], strand: 22, motion: [6.8, 0.4, 4.6, 5.3, -0.5],
    behind: { edge: 'M335 133 Q374 143 396 177 Q435 196 411 231 L379 255 Z', sample: [42, 91] },
    outline: `M382 377 Q395 347 402 307 L378 326 Q376 316 394 295 L381 305
      Q385 286 399 276 L381 293 Q399 255 376 221 Q354 182 354 145 L362 128 L336 144
      Q337 125 365 111 L348 113 Q354 102 377 93 Q387 76 355 84 Q370 69 407 72
      Q424 59 394 61 Q405 49 451 55 Q471 56 451 45 Q471 45 483 58 L483 46
      L498 59 L494 50 Q505 54 509 64 L521 67 L512 55 Q533 56 538 74 L546 78
      L550 86 L558 91 L561 102 L553 122 L547 129 L548 116 L539 126 L540 116
      L533 125 L534 117 L526 134 L526 138 Q542 132 545 156 Q550 184 566 161
      L579 166 L568 165 Q548 185 541 158 Q539 137 527 142 L523 159 L516 166
      L504 165 L501 163 L493 134 L487 128 L483 194 L478 165
      L473 192 L472 151 L467 164 L465 122 L460 183 L456 119 Q442 119 431 158
      Q435 189 458 205 Q486 226 497 294 L500 350 L476 403 Z`,
  },
  { // The long forked tongue
    bounds: [532, 96, 327, 275], root: [609, 325], joint: [634, 195], slope: 0.91,
    eye: [773, 158], drip: [763, 262], strand: 31, motion: [5.4, 3.6, 5.7, 5.7, -3],
    behind: { edge: 'M551 303 Q598 294 618 278 Q636 267 650 280 L650 359 L545 362 Z', sample: [0, -49] },
    outline: `M549 345 Q569 319 569 277 L559 298 L566 249 L558 277 Q551 235 568 222 L545 240
      Q549 213 582 193 L551 207 Q558 190 590 180 L575 183 L605 163 L584 172
      Q593 141 642 142 Q661 123 629 127 Q641 115 666 118 L662 114 L698 122
      Q705 112 689 106 Q701 103 727 115 L725 110 L739 121 Q758 124 745 108
      Q765 111 777 131 L781 127 L790 149 L802 154 L806 164 L818 171 L820 182
      L816 197 L798 218 L803 199 L791 203 L786 213 L787 202 Q773 222 778 241
      C812 224 814 257 816 265 Q825 300 849 272 L851 279 L846 280
      Q819 302 810 265 C808 238 796 239 777 247 L776 258 L767 264 L755 262
      L751 251 L743 276 L742 250 L727 213 L723 229 L721 286
      L715 261 L713 275 L707 201 L692 203 Q644 226 646 276 Q638 301 649 346 Z`,
  },
  { // Left middle
    bounds: [213, 132, 215, 308], root: [352, 394], joint: [276, 227], slope: 0.75,
    eye: [376, 193], drip: [380, 259], strand: 26, motion: [4.9, 2.45, 4.2, 4.5, 0],
    outline: `M301 429 L284 362 L277 312 L248 286 L233 277 L236 265
      Q234 246 220 272 Q216 248 240 226 Q243 201 221 227 Q224 198 263 185
      Q261 177 240 184 Q248 178 262 173 Q267 160 241 166 Q253 151 288 160
      Q313 151 278 144 Q291 138 311 143 L330 151 Q329 142 320 139 Q343 137 361 156
      L366 151 L379 174 L385 169 L393 184 L407 191 L407 197 L416 202 L418 218
      L408 239 L410 221 L403 230 L402 219 L396 226 L395 220 L389 249 L392 255
      L384 261 L377 261 Q363 253 352 232 L346 258 L339 239 L340 294
      L334 285 L332 229 L325 222 Q305 241 319 279 L331 302 L333 324 L339 294 L350 336 L349 298
      L361 315 L378 321 Q419 367 422 405 L398 434 Z`,
  },
  { // Far left
    bounds: [53, 246, 234, 280], root: [157, 476], joint: [128, 342], slope: 0.7,
    eye: [235, 314], drip: [249, 373], strand: 32, motion: [5.9, 5.4, 6, 5.4, -1],
    breath: { lips: [260, 354], reach: 137, drop: 76, delay: 5.55 },
    outline: `M109 519 Q76 472 86 415 L72 441 L79 386 Q79 350 59 397
      Q60 359 96 320 L66 344 Q66 317 98 296 L118 286 L100 282 Q109 274 137 279
      L151 277 Q138 268 118 274 Q125 267 154 271 Q155 261 137 259 Q154 253 183 269
      L177 261 L202 273 L201 266 L219 285 L218 272 L232 284 L228 277 L245 292
      L250 287 L263 310 L265 316 L276 322 L279 335 L272 357 L269 343 L264 351
      L265 343 L259 345 L256 357 L258 368 L252 375 L243 374
      L237 369 L215 347 L211 366 L208 350 L205 385 L201 388 L202 409 L196 377
      L193 394 L190 351 L185 369 L184 334 Q154 355 176 406 L207 457 L203 506 Z`,
  },
  { // Rear of the right pair
    bounds: [651, 274, 326, 239], root: [718, 456], joint: [809, 350], slope: 0.64,
    eye: [934, 341], drip: [926, 406], strand: 25, motion: [6.2, 1.65, 4.4, 5.6, -0.4],
    breath: { lips: [950, 384], reach: 201, drop: 52, delay: 0 },
    behind: { edge: 'M673 388 L737 326 L766 341 L777 378 L753 425 L693 446 Z', sample: [88, -51] },
    outline: `M654 422 L687 409 L722 385 L753 347 L790 316 L759 322
      Q770 307 810 305 Q823 299 795 296 Q805 287 837 293 L862 297 L851 278
      Q868 277 892 295 L884 284 L907 301 L921 312 L912 296 L928 307 L937 324
      L943 326 L954 344 L968 354 L970 365 L964 377 L952 390 L958 372 L951 379
      L951 371 L943 377 L943 369 L936 386 L939 390 Q948 390 947 405
      Q949 409 956 408 L960 411 L966 431 L960 429 L957 413 Q941 414 942 398
      L937 395 L936 404 L930 407 L922 407 L917 403
      L893 373 L889 410 L885 394 L881 431 L878 389 L875 403 L872 360
      Q842 357 822 392 Q801 433 784 444 L750 453 L716 492 Z`,
  },
  { // Low, reaching towards the riders
    bounds: [638, 421, 320, 207], root: [701, 555], joint: [784, 494], slope: 0.54,
    eye: [909, 484], drip: [928, 539], strand: 38, motion: [4.6, 4.55, 4.8, 4.3, 0.8],
    breath: { lips: [938, 519], reach: 192, drop: 68, delay: 3.7 },
    outline: `M680 529 L708 502 L735 473 L717 477 Q729 464 757 463 L742 458
      Q755 452 785 451 L781 445 L796 447 L784 440 L824 444 Q833 434 814 430
      Q834 426 858 444 L854 434 L880 449 L876 443 L900 455 L894 443 L908 457
      L914 466 L924 470 L934 486 L947 493 L951 504 L948 516 L940 531 L943 513
      L935 519 L933 512 L930 524 L934 535 L929 540 L922 540
      L915 537 L889 517 L881 516 L875 572 L871 533 L866 545 L861 601 L857 587
      L855 609 L851 552 L847 569 L845 523 L840 569 L834 507 Q807 504 787 523
      L784 575 L779 540 L770 553 L766 579 L764 550 L756 556 L748 595 L744 566
      L735 577 L727 609 L685 625 Z`,
  },
  { // Principal head and breast
    bounds: [449, 268, 333, 349], root: [646, 550], joint: [606, 373], slope: 0.75,
    eye: [729, 351], drip: [725, 428], strand: 45, motion: [6.5, 5.8, 5.3, 6, -0.4],
    behind: { edge: 'M477 365 Q537 359 580 312 L573 291 L482 311 Z', sample: [23, 31] },
    outline: `M578 588 L573 512 Q566 456 555 415 Q548 431 554 454 Q530 427 549 380
      Q503 407 504 450 Q489 422 511 386 L487 413 Q491 379 526 351
      Q536 336 508 346 Q526 329 554 327 Q570 314 542 322 Q552 313 582 310 Q595 291 565 302
      Q568 290 618 294 L628 296 Q637 288 616 281 Q638 278 676 294 Q674 282 650 276
      Q676 273 695 291 L696 284 L713 304 L716 296 L724 320 L738 332 L734 315
      L748 337 L757 341 L761 352 L773 361 L774 379 L770 387 L755 402 L762 382
      L755 390 L753 381 L746 388 L746 381 L738 399 L735 413 Q756 398 757 435
      L753 437 Q752 406 736 416 L735 425 L727 430 L719 429
      L714 427 L689 392 L684 425 L681 402 L680 427 L674 416 L671 381 L665 405
      L661 364 Q616 365 643 417 L658 439 L663 451 L676 477 L682 470 Q705 504 708 545
      L710 610 Z`,
  },
  { // Foreground, curling over the coils
    bounds: [246, 386, 282, 255], root: [361, 597], joint: [348, 479], slope: 0.69,
    eye: [469, 449], drip: [484, 528], strand: 61, motion: [5.2, 2, 6.1, 4.6, -1],
    breath: { lips: [495, 494], reach: 169, drop: 102, delay: 1.85 },
    outline: `M314 629 L322 577 L311 532 L293 553 L296 523 L274 551
      Q294 485 252 524 Q259 499 292 469 L313 445 Q309 425 280 435 Q292 413 356 415
      L341 406 L382 411 L391 414 Q392 401 368 397 Q403 392 436 416 L431 403
      L455 417 L465 428 L478 432 L481 429 L492 441 L500 440 L506 452 L517 459
      L519 474 L510 493 L502 501 L508 477 L501 488 L499 473 L492 482 L489 502
      L491 516 L486 529 L477 529
      L468 525 L446 500 L436 494 L431 519 L428 498 L424 526 L423 492 L407 487
      Q377 509 403 552 L425 631 Z`,
  },
];

function turn([x, y]: Point, [px, py]: Point, angle: number, [ox, oy]: Point): Point {
  const s = Math.sin(angle), c = Math.cos(angle);
  return [ox + c * (x - px) - s * (y - py), oy + s * (x - px) + c * (y - py)];
}

export const BREATHS = HEADS.flatMap(head => head.breath ? [{ head, ...head.breath }] : []);
const breathCycle = BREATHS.length * 1.85;

export function breathAge(delay: number, t: number): number {
  return (t + 0.55 + breathCycle - delay) % breathCycle;
}

// A quick reach, then a slower return. Anticipate the next breath by 0.3 s.
function reach(age: number): number {
  const x = age > breathCycle - 0.3 ? age - breathCycle : age;
  const p = Math.min(1, Math.abs(x - 0.36) / (x < 0.36 ? 0.66 : 1.3));
  return (1 + Math.cos(Math.PI * p)) / 2;
}

export function pose(head: Head, t: number) {
  const { motion: [period, phase, sway, pitch, rest], root, joint } = head;
  const beat = t * Math.PI * 2 / period + phase;
  // A slow shift of weight under the faster breath. The muzzle lags the neck,
  // then turns independently, so the animal can keep watching the riders.
  const weight = 0.8 * Math.sin(beat) + 0.28 * Math.sin(beat * 0.47 + phase);
  const stretch = head.breath ? reach(breathAge(head.breath.delay, t)) : 0;
  const neck = (sway * weight + 3.6 * stretch) * Math.PI / 180;
  const nod = 0.78 * Math.sin(beat - 1.1) + 0.33 * Math.sin(beat * 1.7 + phase);
  const dip = head.breath ? reach(breathAge(head.breath.delay, t - 0.18)) : 0;
  const skull = neck * 0.48 + (rest + pitch * nod + 2.4 * dip) * Math.PI / 180;
  return { neck, skull, bend: turn(joint, root, neck, root) };
}

function smooth(t: number): number {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
}

/** One skin across the whole bend. The snout, jaw and tongue stay rigid.
 * The first scales at the shoulder stay fixed against the painted torso. */
export function bind(head: Head, x: number, y: number) {
  const [rx, ry] = head.root, [jx, jy] = head.joint;
  const dx = x - jx, dy = y - jy;
  const length = Math.hypot(jx - rx, jy - ry);
  const along = ((x - rx) * (jx - rx) + (y - ry) * (jy - ry)) / length;
  const skull = smooth((Math.max(dx * head.slope, dx * 1.15 - 33) - dy + 40) / 70);
  const mobile = smooth((along - 10) / (65 - 32 * skull));
  return { x, y, dx, dy, skull, mobile };
}

/** Compute both rotations once per head. The vertex buffer is reused each frame. */
export function flex(head: Head, t: number | null, skin: ReturnType<typeof bind>[], vertices: number[]): void {
  const { neck, skull, bend } = t === null ? { neck: 0, skull: 0, bend: head.joint } : pose(head, t);
  const c = Math.cos(neck), s = Math.sin(neck);
  const dc = Math.cos(skull) - c, ds = Math.sin(skull) - s;
  for (let i = 0; i < skin.length; i++) {
    const p = skin[i]!;
    const cos = c + p.skull * dc, sin = s + p.skull * ds;
    vertices[4 * i] = p.x + (bend[0] + cos * p.dx - sin * p.dy - p.x) * p.mobile;
    vertices[4 * i + 1] = p.y + (bend[1] + sin * p.dx + cos * p.dy - p.y) * p.mobile;
  }
}

/** A particle in flight uses the pose when it left the mouth. */
export function onHead(head: Head, point: Point, t: number): Point {
  const { skull, bend } = pose(head, t);
  return turn(point, head.joint, skull, bend);
}

/** The strand follows the jaw with more drag at the free end. At release
 * the filament recoils and the bead retains its horizontal velocity. */
export function saliva(head: Head, t: number) {
  const [period, phase] = head.motion;
  const cycle = period * 0.43;
  const age = (t + phase) % cycle;
  const jaw = onHead(head, head.drip, t);
  const recoil = Math.min(1, age / 0.2) * (1 - age / cycle);
  const length = head.strand * (1 - 0.56 * recoil);
  const delayedX = (at: number, height: number) => onHead(head, head.drip, at - height * 0.0035)[0];
  const tip: Point = [delayedX(t, length), jaw[1] + length];
  let drop: Point | undefined;
  if (age < 0.68) {
    const release = t - age;
    const x = delayedX(release, head.strand);
    const vx = (x - delayedX(release - 0.05, head.strand)) / 0.05;
    const y = onHead(head, head.drip, release)[1] + head.strand;
    drop = [x + vx * age, y + 16 * age + 190 * age * age];
  }
  return { jaw, tip, age, drop };
}
