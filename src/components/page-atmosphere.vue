<template>
  <div class="qx-atmo" :class="`is-${variant}`" aria-hidden="true">
    <template v-if="variant === 'home'">
      <div class="home-aurora"></div>
      <div class="home-moon"></div>
      <div class="home-ring"></div>
      <div class="home-threads">
        <span v-for="n in 7" :key="`t${n}`" :class="`t${n}`"></span>
      </div>
      <div class="home-petals">
        <i v-for="p in petals" :key="p.id" :style="petalStyle(p)"></i>
      </div>
    </template>

    <template v-else-if="variant === 'timeline'">
      <div class="arc-glow"></div>
      <div class="arc-shafts">
        <i v-for="n in 3" :key="`shaft${n}`" :class="`s${n}`"></i>
      </div>
      <div class="arc-sheets">
        <i v-for="(s, n) in sheets" :key="`sheet${n}`" :style="sheetStyle(s)"></i>
      </div>
      <div class="arc-scan"></div>
    </template>

    <template v-else-if="variant === 'message'">
      <div class="note-halo"></div>
      <div class="note-field">
        <i v-for="(n, i) in notes" :key="`note${i}`" :style="noteStyle(n, i)"></i>
      </div>
      <div class="note-thread"></div>
      <div class="note-dust">
        <i v-for="n in 18" :key="`dust${n}`" :style="dustStyle(n)"></i>
      </div>
    </template>

    <template v-else-if="variant === 'gallery'">
      <div class="leak leak-a"></div>
      <div class="leak leak-b"></div>
      <div class="leak leak-c"></div>
      <div class="bokeh">
        <i v-for="(b, i) in bokeh" :key="`b${i}`" :style="bokehStyle(b)"></i>
      </div>
      <div class="film-lines"></div>
    </template>

    <template v-else-if="variant === 'resources'">
      <div class="net-stars">
        <i v-for="n in 26" :key="`star${n}`" :style="starStyle(n)"></i>
      </div>
      <svg class="constellation" viewBox="0 0 100 100" preserveAspectRatio="none">
        <line
          v-for="(l, i) in links"
          :key="`link${i}`"
          :x1="l[0]"
          :y1="l[1]"
          :x2="l[2]"
          :y2="l[3]"
        />
        <circle v-for="(p, i) in nodes" :key="`node${i}`" :cx="p[0]" :cy="p[1]" r="0.38" />
      </svg>
      <div class="net-orbit"></div>
    </template>

    <template v-else-if="variant === 'talk'">
      <div class="stage-spot spot-a"></div>
      <div class="stage-spot spot-b"></div>
      <div class="sound-rings">
        <i v-for="n in 5" :key="`ring${n}`" :style="{ animationDelay: `${n * 0.7}s` }"></i>
      </div>
      <div class="sound-eq">
        <i v-for="n in 22" :key="`eq${n}`" :style="eqStyle(n)"></i>
      </div>
      <div class="sound-notes">
        <i v-for="(n, i) in musicNotes" :key="`sn${i}`" :style="musicNoteStyle(n, i)">♪</i>
      </div>
    </template>

    <template v-else-if="variant === 'wiki'">
      <div class="ink-wash ink-a"></div>
      <div class="ink-wash ink-b"></div>
      <div class="manuscript">
        <i v-for="n in 6" :key="`col${n}`" :style="columnStyle(n)"></i>
      </div>
      <div class="float-pages">
        <i v-for="n in 3" :key="`page${n}`" :style="pageStyle(n)"></i>
      </div>
      <div class="paper-seal">咲</div>
    </template>

    <template v-else-if="variant === 'music'">
      <div class="vinyl">
        <div class="vinyl-label"></div>
      </div>
      <div class="stage-beam beam-a"></div>
      <div class="stage-beam beam-b"></div>
      <div class="music-eq">
        <i v-for="n in 24" :key="`meq${n}`" :style="eqStyle(n)"></i>
      </div>
      <div class="sound-notes">
        <i v-for="(n, i) in musicNotes" :key="`mn${i}`" :style="musicNoteStyle(n, i)">♫</i>
      </div>
    </template>

    <div class="atmo-scan"></div>
    <div class="atmo-vignette"></div>
    <div class="atmo-grain"></div>
  </div>
</template>

<script setup lang="ts">
export type AtmosphereVariant =
  | "home"
  | "timeline"
  | "message"
  | "gallery"
  | "resources"
  | "talk"
  | "wiki"
  | "music";

defineProps<{ variant: AtmosphereVariant }>();

interface Petal {
  id: number;
  left: number;
  delay: number;
  duration: number;
  drift: number;
  spin: number;
  size: number;
  opacity: number;
}

const petals: Petal[] = Array.from({ length: 16 }, (_, i) => ({
  id: i,
  left: (i * 37 + 11) % 100,
  delay: -((i * 2.3) % 18),
  duration: 15 + ((i * 7) % 13),
  drift: (i % 2 === 0 ? 1 : -1) * (30 + ((i * 13) % 90)),
  spin: (i % 2 === 0 ? 1 : -1) * (140 + ((i * 31) % 260)),
  size: 3 + (i % 4),
  opacity: 0.18 + (i % 5) * 0.05,
}));

function petalStyle(p: Petal) {
  return {
    left: `${p.left}%`,
    width: `${p.size}px`,
    height: `${p.size * 1.7}px`,
    opacity: String(p.opacity),
    animationDelay: `${p.delay}s`,
    animationDuration: `${p.duration}s`,
    "--drift": `${p.drift}px`,
    "--spin": `${p.spin}deg`,
  };
}

const sheets = [
  { left: 7, top: 18, delay: -3, duration: 19, rotate: -9, scale: 0.9 },
  { left: 18, top: 63, delay: -11, duration: 23, rotate: 7, scale: 0.72 },
  { left: 36, top: 10, delay: -7, duration: 17, rotate: 4, scale: 0.66 },
  { left: 57, top: 72, delay: -15, duration: 25, rotate: -6, scale: 0.82 },
  { left: 72, top: 22, delay: -5, duration: 21, rotate: 10, scale: 0.75 },
  { left: 86, top: 56, delay: -13, duration: 18, rotate: -4, scale: 0.9 },
  { left: 47, top: 38, delay: -9, duration: 27, rotate: 2, scale: 0.58 },
];

function sheetStyle(s: (typeof sheets)[number]) {
  return {
    left: `${s.left}%`,
    top: `${s.top}%`,
    animationDelay: `${s.delay}s`,
    animationDuration: `${s.duration}s`,
    "--rot": `${s.rotate}deg`,
    "--scale": String(s.scale),
  };
}

const notes = Array.from({ length: 10 }, (_, i) => ({
  left: 5 + ((i * 23) % 88),
  top: 8 + ((i * 17) % 76),
  delay: -((i * 2.6) % 16),
  duration: 14 + ((i * 5) % 12),
  rotate: (i % 2 === 0 ? 1 : -1) * (4 + (i % 4) * 4),
}));

function noteStyle(n: (typeof notes)[number], i: number) {
  return {
    left: `${n.left}%`,
    top: `${n.top}%`,
    animationDelay: `${n.delay}s`,
    animationDuration: `${n.duration}s`,
    "--rot": `${n.rotate}deg`,
    "--paper-w": `${92 + (i % 4) * 26}px`,
  };
}

function dustStyle(n: number) {
  return {
    left: `${(n * 29 + 7) % 100}%`,
    top: `${(n * 43 + 11) % 100}%`,
    animationDelay: `${-((n * 1.7) % 12)}s`,
    animationDuration: `${9 + (n % 7)}s`,
    "--dx": `${(n % 2 === 0 ? 1 : -1) * (8 + (n % 5) * 5)}px`,
  };
}

const bokeh = Array.from({ length: 12 }, (_, i) => ({
  left: (i * 31 + 3) % 100,
  top: (i * 47 + 9) % 100,
  size: 16 + (i % 5) * 18,
  delay: -((i * 1.9) % 14),
  duration: 8 + (i % 6) * 3,
  opacity: 0.08 + (i % 3) * 0.04,
}));

function bokehStyle(b: (typeof bokeh)[number]) {
  return {
    left: `${b.left}%`,
    top: `${b.top}%`,
    width: `${b.size}px`,
    height: `${b.size}px`,
    opacity: String(b.opacity),
    animationDelay: `${b.delay}s`,
    animationDuration: `${b.duration}s`,
  };
}

function starStyle(n: number) {
  return {
    left: `${(n * 37 + 5) % 100}%`,
    top: `${(n * 53 + 13) % 100}%`,
    animationDelay: `${-((n * 1.3) % 9)}s`,
    animationDuration: `${3 + (n % 6)}s`,
  };
}

const nodes = [
  [8, 18],
  [17, 34],
  [26, 14],
  [38, 42],
  [48, 24],
  [58, 48],
  [67, 18],
  [76, 36],
  [86, 16],
  [92, 42],
  [22, 68],
  [42, 74],
  [62, 68],
  [82, 74],
] as const;

const links = [
  [8, 18, 17, 34],
  [17, 34, 26, 14],
  [26, 14, 38, 42],
  [38, 42, 48, 24],
  [48, 24, 58, 48],
  [58, 48, 67, 18],
  [67, 18, 76, 36],
  [76, 36, 86, 16],
  [86, 16, 92, 42],
  [22, 68, 42, 74],
  [42, 74, 62, 68],
  [62, 68, 82, 74],
  [17, 34, 22, 68],
  [38, 42, 42, 74],
  [58, 48, 62, 68],
  [76, 36, 82, 74],
] as const;

const musicNotes = Array.from({ length: 7 }, (_, i) => ({
  left: 5 + ((i * 31) % 88),
  delay: -((i * 2.1) % 12),
  duration: 10 + ((i * 3) % 8),
  size: 18 + (i % 3) * 9,
}));

function musicNoteStyle(n: (typeof musicNotes)[number], _i: number) {
  return {
    left: `${n.left}%`,
    animationDelay: `${n.delay}s`,
    animationDuration: `${n.duration}s`,
    fontSize: `${n.size}px`,
  };
}

function eqStyle(n: number) {
  return {
    animationDelay: `${-(n * 0.13)}s`,
    animationDuration: `${0.8 + (n % 5) * 0.18}s`,
    "--h": `${18 + (n * 13) % 66}%`,
  };
}

function columnStyle(n: number) {
  return {
    left: `${8 + n * 15}%`,
    animationDelay: `${-(n * 2.4)}s`,
    animationDuration: `${18 + (n % 4) * 6}s`,
  };
}

function pageStyle(n: number) {
  return {
    left: `${12 + n * 27}%`,
    top: `${18 + n * 19}%`,
    animationDelay: `${-(n * 3.1)}s`,
    animationDuration: `${16 + n * 4}s`,
    "--rot": `${n % 2 === 0 ? -8 : 7}deg`,
  };
}
</script>

<style scoped lang="scss">
.qx-atmo {
  position: fixed;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  overflow: hidden;
  contain: strict;
}

.qx-atmo::before {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(160deg, #06060b, #0d0910 48%, #06050a);
}

/* 共享纹理：颗粒、扫描、暗角 */
.atmo-scan {
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(
    to bottom,
    transparent 0,
    transparent 3px,
    rgba(255, 255, 255, 0.012) 4px
  );
  opacity: 0.65;
}

.atmo-vignette {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at center, transparent 46%, rgba(3, 2, 8, 0.45) 100%);
}

.atmo-grain {
  position: absolute;
  inset: 0;
  opacity: 0.045;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E");
  mix-blend-mode: soft-light;
}

/* ========== HOME ========== */
.is-home::before {
  background:
    radial-gradient(ellipse at 18% 22%, rgba(142, 0, 0, 0.3), transparent 44%),
    radial-gradient(ellipse at 82% 8%, rgba(255, 215, 0, 0.06), transparent 34%),
    radial-gradient(ellipse at 72% 80%, rgba(198, 40, 40, 0.16), transparent 48%),
    linear-gradient(160deg, #06060b, #100811 50%, #06050a);
}

.home-aurora {
  position: absolute;
  inset: -25%;
  background:
    radial-gradient(ellipse at 30% 60%, rgba(244, 67, 54, 0.14), transparent 38%),
    radial-gradient(ellipse at 68% 24%, rgba(255, 118, 96, 0.1), transparent 34%);
  filter: blur(60px);
  animation: atmo-drift 26s ease-in-out infinite alternate;
}

.home-moon {
  position: absolute;
  right: 2.5vw;
  top: 3vh;
  width: clamp(280px, 34vw, 540px);
  aspect-ratio: 1;
  border-radius: 50%;
  background: radial-gradient(circle at 34% 30%, #ffc8b4 0%, #f06a5a 24%, #c62828 54%, #4a0710 80%, #12030a 100%);
  box-shadow:
    0 0 80px rgba(198, 40, 40, 0.32),
    0 0 180px rgba(142, 0, 0, 0.25);
  opacity: 0.22;
  filter: blur(0.5px);
  animation: atmo-moon 13s ease-in-out infinite;
}

.home-ring {
  position: absolute;
  left: 50%;
  top: 48%;
  width: min(78vw, 760px);
  aspect-ratio: 1;
  transform: translate(-50%, -50%);
  background: url("/gameRes/sigil.svg") center / contain no-repeat;
  opacity: 0.085;
  animation: atmo-home-ring 90s linear infinite;
}

.home-threads span {
  position: absolute;
  top: -8%;
  width: 1px;
  height: 116%;
  background: linear-gradient(to bottom, transparent, rgba(198, 40, 40, 0.34) 28%, rgba(244, 67, 54, 0.12) 64%, transparent);
  transform-origin: top center;
  animation: atmo-thread 12s ease-in-out infinite alternate;
}
.home-threads .t1 { left: 7%; animation-delay: -1s; }
.home-threads .t2 { left: 21%; animation-delay: -4s; animation-duration: 15s; }
.home-threads .t3 { left: 39%; animation-delay: -7s; animation-duration: 9s; }
.home-threads .t4 { left: 53%; animation-delay: -2s; animation-duration: 17s; }
.home-threads .t5 { left: 71%; animation-delay: -9s; animation-duration: 13s; }
.home-threads .t6 { left: 86%; animation-delay: -5s; animation-duration: 11s; }
.home-threads .t7 { left: 94%; animation-delay: -11s; animation-duration: 19s; }

.home-petals i {
  position: absolute;
  top: -12%;
  border-radius: 80% 10% 80% 10%;
  background: linear-gradient(135deg, rgba(255, 170, 156, 0.95), rgba(198, 40, 40, 0.35));
  filter: drop-shadow(0 0 3px rgba(244, 67, 54, 0.25));
  animation: atmo-petal linear infinite;
}

/* ========== TIMELINE：档案走廊 ========== */
.is-timeline::before {
  background:
    radial-gradient(ellipse at 78% 8%, rgba(198, 40, 40, 0.18), transparent 34%),
    radial-gradient(ellipse at 18% 84%, rgba(120, 10, 28, 0.18), transparent 40%),
    linear-gradient(165deg, #08070a, #0d0c10 52%, #050508);
}

.arc-glow {
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, transparent 0 24%, rgba(198, 40, 40, 0.05) 34%, transparent 46% 100%);
}

.arc-shafts i {
  position: absolute;
  top: -10%;
  width: 16vw;
  height: 120%;
  background: linear-gradient(to bottom, transparent, rgba(244, 67, 54, 0.07), transparent);
  transform: skewX(-13deg);
  filter: blur(10px);
  animation: atmo-shaft 16s ease-in-out infinite alternate;
}
.arc-shafts .s1 { left: 12%; animation-delay: -2s; }
.arc-shafts .s2 { left: 48%; animation-delay: -7s; animation-duration: 21s; }
.arc-shafts .s3 { left: 78%; animation-delay: -12s; animation-duration: 18s; }

.arc-sheets i {
  position: absolute;
  width: 124px;
  height: 168px;
  border: 1px solid rgba(198, 40, 40, 0.18);
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.035), transparent 40%),
    rgba(14, 12, 16, 0.34);
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.24);
  transform: rotate(var(--rot)) scale(var(--scale));
  animation: atmo-sheet ease-in-out infinite;
  opacity: 0.7;

  &::before {
    content: "";
    position: absolute;
    inset: 18px 14px;
    background: repeating-linear-gradient(
      to bottom,
      rgba(245, 241, 232, 0.14) 0 1px,
      transparent 1px 10px
    );
    opacity: 0.55;
  }

  &::after {
    content: "";
    position: absolute;
    left: 14px;
    top: 12px;
    width: 26px;
    height: 7px;
    background: rgba(198, 40, 40, 0.45);
  }
}

.arc-scan {
  position: absolute;
  left: 0;
  right: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(255, 215, 106, 0.5), transparent);
  box-shadow: 0 0 18px rgba(198, 40, 40, 0.3);
  animation: atmo-scan 9s linear infinite;
}

/* ========== MESSAGE：纸页与墨 ========== */
.is-message::before {
  background:
    radial-gradient(ellipse at 50% 42%, rgba(198, 40, 40, 0.12), transparent 42%),
    radial-gradient(ellipse at 82% 84%, rgba(255, 215, 106, 0.05), transparent 38%),
    linear-gradient(160deg, #08070b, #150c0d 47%, #070609);
}

.note-halo {
  position: absolute;
  left: 18%;
  top: 18%;
  width: 64vw;
  aspect-ratio: 1;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 120, 96, 0.08), transparent 66%);
  filter: blur(20px);
}

.note-field i {
  position: absolute;
  width: var(--paper-w, 110px);
  height: 140px;
  border: 1px solid rgba(198, 40, 40, 0.12);
  border-left: 2px solid rgba(198, 40, 40, 0.35);
  background:
    linear-gradient(150deg, rgba(255, 249, 235, 0.045), transparent 50%),
    rgba(20, 14, 15, 0.28);
  transform: rotate(var(--rot));
  animation: atmo-note ease-in-out infinite;
  opacity: 0.65;

  &::before {
    content: "";
    position: absolute;
    inset: 20px 16px;
    background: repeating-linear-gradient(
      to bottom,
      rgba(255, 240, 225, 0.14) 0 1px,
      transparent 1px 12px
    );
  }
}

.note-thread {
  position: absolute;
  left: 8%;
  top: 24%;
  width: 84%;
  height: 44%;
  border-top: 1px solid rgba(198, 40, 40, 0.3);
  border-radius: 50%;
  transform: rotate(-4deg);
  filter: drop-shadow(0 0 6px rgba(198, 40, 40, 0.2));
  animation: atmo-threadline 12s ease-in-out infinite alternate;
}

.note-dust i {
  position: absolute;
  width: 2px;
  height: 2px;
  border-radius: 50%;
  background: rgba(255, 210, 190, 0.7);
  box-shadow: 0 0 6px rgba(244, 67, 54, 0.4);
  animation: atmo-dust ease-in-out infinite alternate;
}

/* ========== GALLERY：胶片光漏 ========== */
.is-gallery::before {
  background:
    radial-gradient(ellipse at 16% 10%, rgba(255, 120, 60, 0.13), transparent 36%),
    radial-gradient(ellipse at 86% 22%, rgba(140, 40, 160, 0.1), transparent 38%),
    radial-gradient(ellipse at 50% 110%, rgba(198, 40, 40, 0.12), transparent 50%),
    linear-gradient(165deg, #06060a, #0b0910 55%, #050509);
}

.leak {
  position: absolute;
  border-radius: 50%;
  filter: blur(48px);
  mix-blend-mode: screen;
  opacity: 0.55;
}
.leak-a {
  left: -8vw;
  top: -10vh;
  width: 42vw;
  height: 38vh;
  background: rgba(255, 112, 54, 0.28);
  animation: atmo-leak 14s ease-in-out infinite alternate;
}
.leak-b {
  right: -6vw;
  top: 12vh;
  width: 34vw;
  height: 46vh;
  background: rgba(206, 54, 180, 0.16);
  animation: atmo-leak 19s ease-in-out infinite alternate-reverse;
}
.leak-c {
  left: 34vw;
  bottom: -18vh;
  width: 44vw;
  height: 34vh;
  background: rgba(244, 67, 54, 0.16);
  animation: atmo-leak 17s ease-in-out infinite alternate;
}

.bokeh i {
  position: absolute;
  border-radius: 50%;
  border: 1px solid rgba(255, 200, 180, 0.22);
  background: radial-gradient(circle at 35% 30%, rgba(255, 220, 205, 0.18), transparent 62%);
  filter: blur(0.6px);
  animation: atmo-bokeh ease-in-out infinite;
}

.film-lines {
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(
    90deg,
    transparent 0 118px,
    rgba(255, 255, 255, 0.018) 119px,
    transparent 120px 240px
  );
  mask-image: linear-gradient(to bottom, transparent, #000 22%, #000 78%, transparent);
  -webkit-mask-image: linear-gradient(to bottom, transparent, #000 22%, #000 78%, transparent);
}

/* ========== RESOURCES：星座网络 ========== */
.is-resources::before {
  background:
    radial-gradient(ellipse at 24% 16%, rgba(198, 40, 40, 0.18), transparent 38%),
    radial-gradient(ellipse at 78% 72%, rgba(58, 38, 110, 0.16), transparent 44%),
    linear-gradient(160deg, #05060c, #0b0a12 55%, #050509);
}

.net-stars i {
  position: absolute;
  width: 2px;
  height: 2px;
  border-radius: 50%;
  background: rgba(255, 225, 200, 0.85);
  box-shadow: 0 0 7px rgba(255, 170, 150, 0.5);
  animation: atmo-twinkle ease-in-out infinite;
}

.constellation {
  position: absolute;
  inset: 6% 3% 3%;
  width: 94%;
  height: 91%;
  overflow: visible;

  line {
    stroke: rgba(198, 40, 40, 0.3);
    stroke-width: 0.13;
    stroke-dasharray: 2 3;
    animation: atmo-dash 18s linear infinite;
  }

  circle {
    fill: rgba(255, 215, 106, 0.7);
    filter: drop-shadow(0 0 2px rgba(244, 67, 54, 0.7));
  }
}

.net-orbit {
  position: absolute;
  left: 50%;
  top: 58%;
  width: min(84vw, 900px);
  aspect-ratio: 1;
  transform: translate(-50%, -50%);
  border: 1px solid rgba(198, 40, 40, 0.08);
  border-radius: 50%;
  box-shadow:
    0 0 0 40px rgba(198, 40, 40, 0.025),
    0 0 0 110px rgba(198, 40, 40, 0.015);
}

/* ========== TALK：共鸣声场 ========== */
.is-talk::before {
  background:
    radial-gradient(ellipse at 20% 30%, rgba(90, 34, 120, 0.18), transparent 42%),
    radial-gradient(ellipse at 76% 18%, rgba(198, 40, 40, 0.16), transparent 36%),
    linear-gradient(165deg, #06050b, #0c0812 52%, #050409);
}

.stage-spot {
  position: absolute;
  width: 42vw;
  height: 120vh;
  filter: blur(28px);
  opacity: 0.24;
  mix-blend-mode: screen;
}
.spot-a {
  left: 2%;
  top: -20%;
  background: linear-gradient(180deg, rgba(198, 40, 40, 0.24), transparent 70%);
  transform: rotate(9deg);
  animation: atmo-spot 13s ease-in-out infinite alternate;
}
.spot-b {
  right: 4%;
  top: -30%;
  background: linear-gradient(180deg, rgba(96, 42, 160, 0.2), transparent 72%);
  transform: rotate(-12deg);
  animation: atmo-spot 17s ease-in-out infinite alternate-reverse;
}

.sound-rings {
  position: absolute;
  left: 50%;
  bottom: 18%;
  width: 10px;
  height: 10px;

  i {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 26vmin;
    aspect-ratio: 1;
    border: 1px solid rgba(198, 40, 40, 0.24);
    border-radius: 50%;
    transform: translate(-50%, -50%);
    animation: atmo-ring 3.6s ease-out infinite;
  }
}

.sound-eq,
.music-eq {
  position: absolute;
  left: 8%;
  right: 8%;
  bottom: 0;
  height: 18vh;
  display: flex;
  align-items: flex-end;
  gap: 4px;
  opacity: 0.3;

  i {
    flex: 1;
    height: 10%;
    background: linear-gradient(to top, rgba(198, 40, 40, 0.5), rgba(255, 215, 106, 0.12));
    animation: atmo-eq 1.1s ease-in-out infinite alternate;
  }
}

.sound-notes i {
  position: absolute;
  top: 18%;
  color: rgba(255, 215, 106, 0.45);
  text-shadow: 0 0 14px rgba(244, 67, 54, 0.35);
  animation: atmo-float ease-in-out infinite;
}

/* ========== WIKI：手稿与墨 ========== */
.is-wiki::before {
  background:
    radial-gradient(ellipse at 50% 30%, rgba(255, 236, 205, 0.05), transparent 48%),
    radial-gradient(ellipse at 82% 78%, rgba(120, 30, 30, 0.12), transparent 40%),
    linear-gradient(160deg, #08070a, #120d0e 48%, #060608);
}

.ink-wash {
  position: absolute;
  border-radius: 42% 58% 55% 45%;
  filter: blur(34px);
  opacity: 0.2;
}
.ink-a {
  left: 8%;
  top: 20%;
  width: 36vw;
  height: 32vh;
  background: rgba(198, 40, 40, 0.28);
  animation: atmo-ink 21s ease-in-out infinite alternate;
}
.ink-b {
  right: 4%;
  bottom: 10%;
  width: 30vw;
  height: 38vh;
  background: rgba(74, 7, 34, 0.42);
  animation: atmo-ink 27s ease-in-out infinite alternate-reverse;
}

.manuscript i {
  position: absolute;
  top: -14%;
  width: 1px;
  height: 128%;
  background:
    repeating-linear-gradient(
      to bottom,
      rgba(245, 241, 232, 0.1) 0 1px,
      transparent 1px 17px
    );
  border-left: 1px solid rgba(198, 40, 40, 0.1);
  animation: atmo-column linear infinite;
}

.float-pages i {
  position: absolute;
  width: 96px;
  height: 132px;
  border: 1px solid rgba(255, 238, 220, 0.12);
  background: linear-gradient(150deg, rgba(255, 249, 238, 0.06), transparent 60%);
  transform: rotate(var(--rot));
  animation: atmo-page ease-in-out infinite;
  opacity: 0.5;
}

.paper-seal {
  position: absolute;
  right: 12%;
  bottom: 12%;
  width: 68px;
  height: 68px;
  display: grid;
  place-items: center;
  color: rgba(244, 67, 54, 0.5);
  border: 1px solid rgba(198, 40, 40, 0.4);
  font-family: var(--qx-serif);
  font-size: 30px;
  transform: rotate(-6deg);
  opacity: 0.5;
  box-shadow: inset 0 0 18px rgba(198, 40, 40, 0.12);
}

/* ========== MUSIC：黑胶舞台 ========== */
.is-music::before {
  background:
    radial-gradient(ellipse at 24% 30%, rgba(198, 40, 40, 0.2), transparent 40%),
    radial-gradient(ellipse at 82% 18%, rgba(255, 180, 110, 0.08), transparent 34%),
    linear-gradient(160deg, #06050a, #0d0810 52%, #050409);
}

.vinyl {
  position: absolute;
  right: -14vw;
  top: 8vh;
  width: clamp(420px, 56vw, 760px);
  aspect-ratio: 1;
  border-radius: 50%;
  background:
    repeating-radial-gradient(circle at center, rgba(255, 255, 255, 0.055) 0 1px, transparent 1px 9px),
    radial-gradient(circle at 35% 30%, #2a2028, #120d13 48%, #050408 74%);
  box-shadow:
    0 0 80px rgba(0, 0, 0, 0.65),
    inset 0 0 60px rgba(198, 40, 40, 0.18);
  opacity: 0.55;
  animation: atmo-spin 34s linear infinite;
}

.vinyl-label {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 23%;
  aspect-ratio: 1;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  background: radial-gradient(circle at 40% 35%, #ffd7c9, #c62828 55%, #640a12);
  box-shadow: 0 0 30px rgba(198, 40, 40, 0.35);
}

.stage-beam {
  position: absolute;
  top: -20%;
  width: 26vw;
  height: 120vh;
  filter: blur(28px);
  opacity: 0.22;
  mix-blend-mode: screen;
}
.beam-a {
  left: 8%;
  background: linear-gradient(180deg, rgba(255, 120, 80, 0.3), transparent 72%);
  transform: rotate(11deg);
  animation: atmo-beam 12s ease-in-out infinite alternate;
}
.beam-b {
  right: 18%;
  background: linear-gradient(180deg, rgba(150, 70, 220, 0.22), transparent 74%);
  transform: rotate(-9deg);
  animation: atmo-beam 15s ease-in-out infinite alternate-reverse;
}

.music-eq {
  bottom: 0;
  height: 12vh;
  opacity: 0.22;
}

/* ========== 动画 ========== */
@keyframes atmo-drift {
  from { transform: translate3d(-2%, -1%, 0) scale(1); }
  to { transform: translate3d(3%, 2%, 0) scale(1.07); }
}
@keyframes atmo-moon {
  0%, 100% { opacity: 0.18; transform: scale(0.99); }
  50% { opacity: 0.26; transform: scale(1.015); }
}
@keyframes atmo-home-ring {
  from { transform: translate(-50%, -50%) rotate(0deg); }
  to { transform: translate(-50%, -50%) rotate(360deg); }
}
@keyframes atmo-spin { to { transform: rotate(360deg); } }
@keyframes atmo-thread {
  from { transform: rotate(-0.45deg); }
  to { transform: rotate(0.45deg); }
}
@keyframes atmo-petal {
  0% { transform: translate3d(0, -10vh, 0) rotate(0); }
  100% { transform: translate3d(var(--drift), 112vh, 0) rotate(var(--spin)); }
}
@keyframes atmo-shaft {
  from { transform: skewX(-13deg) translateX(-3vw); opacity: 0.5; }
  to { transform: skewX(-13deg) translateX(3vw); opacity: 1; }
}
@keyframes atmo-sheet {
  0%, 100% { transform: translateY(0) rotate(var(--rot)) scale(var(--scale)); }
  50% { transform: translateY(-18px) rotate(calc(var(--rot) + 1.5deg)) scale(var(--scale)); }
}
@keyframes atmo-scan {
  0% { top: 8%; opacity: 0; }
  12% { opacity: 1; }
  88% { opacity: 1; }
  100% { top: 92%; opacity: 0; }
}
@keyframes atmo-note {
  0%, 100% { transform: translateY(0) rotate(var(--rot)); }
  50% { transform: translateY(-14px) rotate(calc(var(--rot) + 1deg)); }
}
@keyframes atmo-threadline {
  from { transform: rotate(-5deg) translateY(-6px); }
  to { transform: rotate(-3deg) translateY(6px); }
}
@keyframes atmo-dust {
  from { transform: translate3d(0, 8px, 0); opacity: 0.2; }
  to { transform: translate3d(var(--dx), -14px, 0); opacity: 0.9; }
}
@keyframes atmo-leak {
  from { transform: translate3d(-3%, -2%, 0) scale(0.95); }
  to { transform: translate3d(4%, 3%, 0) scale(1.12); }
}
@keyframes atmo-bokeh {
  0%, 100% { transform: translateY(0) scale(1); opacity: 0.35; }
  50% { transform: translateY(-12px) scale(1.08); opacity: 0.75; }
}
@keyframes atmo-twinkle {
  0%, 100% { opacity: 0.2; transform: scale(0.8); }
  50% { opacity: 1; transform: scale(1.3); }
}
@keyframes atmo-dash { to { stroke-dashoffset: -120; } }
@keyframes atmo-spot {
  from { transform: rotate(9deg) translateX(-2vw); opacity: 0.18; }
  to { transform: rotate(9deg) translateX(2vw); opacity: 0.3; }
}
@keyframes atmo-ring {
  0% { transform: translate(-50%, -50%) scale(0.25); opacity: 0; }
  20% { opacity: 0.7; }
  100% { transform: translate(-50%, -50%) scale(1.8); opacity: 0; }
}
@keyframes atmo-eq {
  from { height: 8%; opacity: 0.55; }
  to { height: var(--h, 64%); opacity: 1; }
}
@keyframes atmo-float {
  0%, 100% { transform: translateY(10px) rotate(-4deg); opacity: 0.3; }
  50% { transform: translateY(-16px) rotate(5deg); opacity: 0.65; }
}
@keyframes atmo-ink {
  from { transform: translate3d(-2%, 1%, 0) scale(1) rotate(-4deg); }
  to { transform: translate3d(3%, -2%, 0) scale(1.08) rotate(6deg); }
}
@keyframes atmo-column {
  from { transform: translateY(-2%); }
  to { transform: translateY(2%); }
}
@keyframes atmo-page {
  0%, 100% { transform: translateY(0) rotate(var(--rot)); opacity: 0.38; }
  50% { transform: translateY(-22px) rotate(calc(var(--rot) + 2deg)); opacity: 0.62; }
}
@keyframes atmo-beam {
  from { transform: rotate(11deg) translateX(-2vw); opacity: 0.16; }
  to { transform: rotate(11deg) translateX(2vw); opacity: 0.28; }
}

@media (max-width: 760px) {
  .home-moon {
    width: 58vw;
    right: -18vw;
    top: 10vh;
    opacity: 0.14;
  }
  .home-ring {
    width: 120vw;
    opacity: 0.055;
  }
  .arc-sheets i {
    width: 88px;
    height: 120px;
  }
  .vinyl {
    width: 90vw;
    right: -42vw;
    top: 16vh;
    opacity: 0.4;
  }
  .sound-eq,
  .music-eq {
    opacity: 0.16;
  }
  .paper-seal {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .qx-atmo *,
  .qx-atmo *::before,
  .qx-atmo *::after {
    animation: none !important;
  }
}
</style>
