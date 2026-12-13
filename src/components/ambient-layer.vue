<template>
  <div class="qx-ambient" aria-hidden="true">
    <div class="qx-ambient__aurora"></div>
    <div class="qx-ambient__moon"></div>
    <div class="qx-ambient__ring"></div>

    <div class="qx-ambient__threads">
      <span v-for="n in 7" :key="`t${n}`" :class="`t${n}`"></span>
    </div>

    <div class="qx-ambient__petals">
      <i
        v-for="petal in petals"
        :key="petal.id"
        :style="petalStyle(petal)"
      ></i>
    </div>

    <div class="qx-ambient__scan"></div>
    <div class="qx-ambient__vignette"></div>
    <div class="qx-ambient__grain"></div>
  </div>
</template>

<script setup lang="ts">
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

const petals: Petal[] = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: (i * 37 + 11) % 100,
  delay: -((i * 2.3) % 18),
  duration: 15 + ((i * 7) % 13),
  drift: ((i % 2 === 0 ? 1 : -1) * (30 + ((i * 13) % 90))),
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
</script>

<style scoped lang="scss">
.qx-ambient {
  position: fixed;
  inset: 0;
  z-index: 3;
  pointer-events: none;
  overflow: hidden;
  contain: strict;
}

.qx-ambient__aurora {
  position: absolute;
  inset: -25%;
  background:
    radial-gradient(ellipse at 18% 22%, rgba(142, 0, 0, 0.28), transparent 42%),
    radial-gradient(ellipse at 82% 8%, rgba(255, 215, 0, 0.07), transparent 34%),
    radial-gradient(ellipse at 72% 78%, rgba(198, 40, 40, 0.16), transparent 48%),
    radial-gradient(ellipse at 30% 86%, rgba(83, 10, 48, 0.18), transparent 40%);
  filter: blur(55px) saturate(1.2);
  animation: qx-aurora-drift 24s ease-in-out infinite alternate;
}

.qx-ambient__moon {
  position: absolute;
  right: 3.5vw;
  top: 5vh;
  width: clamp(260px, 30vw, 480px);
  aspect-ratio: 1;
  border-radius: 50%;
  background: radial-gradient(
    circle at 34% 30%,
    #ffc0ac 0%,
    #f06a5a 26%,
    #c62828 54%,
    #4a0710 78%,
    #12030a 100%
  );
  box-shadow:
    0 0 70px rgba(198, 40, 40, 0.28),
    0 0 160px rgba(142, 0, 0, 0.22);
  opacity: 0.2;
  filter: blur(0.6px);
  animation: qx-moon-breathe 12s ease-in-out infinite;
}

.qx-ambient__ring {
  position: absolute;
  left: 50%;
  top: 46%;
  width: min(72vw, 700px);
  aspect-ratio: 1;
  transform: translate(-50%, -50%);
  background: url("/gameRes/sigil.svg") center / contain no-repeat;
  opacity: 0.08;
  animation: qx-ring-turn 80s linear infinite;
}

.qx-ambient__threads span {
  position: absolute;
  top: -8%;
  width: 1px;
  height: 116%;
  background: linear-gradient(
    to bottom,
    transparent,
    rgba(198, 40, 40, 0.3) 30%,
    rgba(244, 67, 54, 0.12) 62%,
    transparent
  );
  transform-origin: top center;
  animation: qx-thread-sway 11s ease-in-out infinite alternate;
}

.qx-ambient__threads .t1 {
  left: 7%;
  animation-delay: -1s;
}
.qx-ambient__threads .t2 {
  left: 21%;
  animation-delay: -4s;
  animation-duration: 14s;
}
.qx-ambient__threads .t3 {
  left: 39%;
  animation-delay: -7s;
  animation-duration: 9s;
}
.qx-ambient__threads .t4 {
  left: 53%;
  animation-delay: -2s;
  animation-duration: 16s;
}
.qx-ambient__threads .t5 {
  left: 71%;
  animation-delay: -9s;
  animation-duration: 12s;
}
.qx-ambient__threads .t6 {
  left: 86%;
  animation-delay: -5s;
  animation-duration: 10s;
}
.qx-ambient__threads .t7 {
  left: 94%;
  animation-delay: -11s;
  animation-duration: 18s;
}

.qx-ambient__petals i {
  position: absolute;
  top: -12%;
  display: block;
  border-radius: 80% 10% 80% 10%;
  background: linear-gradient(135deg, rgba(255, 160, 150, 0.95), rgba(198, 40, 40, 0.35));
  filter: drop-shadow(0 0 3px rgba(244, 67, 54, 0.25));
  animation-name: qx-petal-fall;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
  will-change: transform;
}

.qx-ambient__scan {
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(
    to bottom,
    transparent 0,
    transparent 3px,
    rgba(255, 255, 255, 0.012) 4px
  );
  opacity: 0.7;
}

.qx-ambient__vignette {
  position: absolute;
  inset: 0;
  background: radial-gradient(
    ellipse at center,
    transparent 48%,
    rgba(3, 2, 8, 0.38) 100%
  );
}

.qx-ambient__grain {
  position: absolute;
  inset: 0;
  opacity: 0.045;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E");
  mix-blend-mode: soft-light;
}

@keyframes qx-aurora-drift {
  0% {
    transform: translate3d(-2%, -1%, 0) scale(1);
  }
  100% {
    transform: translate3d(3%, 2%, 0) scale(1.08);
  }
}

@keyframes qx-moon-breathe {
  0%,
  100% {
    opacity: 0.16;
    transform: scale(0.985);
  }
  50% {
    opacity: 0.24;
    transform: scale(1.02);
  }
}

@keyframes qx-ring-turn {
  to {
    transform: translate(-50%, -50%) rotate(360deg);
  }
}

@keyframes qx-thread-sway {
  from {
    transform: rotate(-0.45deg);
  }
  to {
    transform: rotate(0.45deg);
  }
}

@keyframes qx-petal-fall {
  0% {
    transform: translate3d(0, -10vh, 0) rotate(0deg);
  }
  100% {
    transform: translate3d(var(--drift), 112vh, 0) rotate(var(--spin));
  }
}

/* 游戏页保持现状，不叠加氛围层 */
:global(body:has(.chisa-stack)) .qx-ambient {
  display: none;
}

@media (max-width: 760px) {
  .qx-ambient__moon {
    width: 58vw;
    right: -18vw;
    top: 10vh;
    opacity: 0.13;
  }

  .qx-ambient__ring {
    width: 120vw;
    opacity: 0.05;
  }

  .qx-ambient__petals i {
    filter: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .qx-ambient *,
  .qx-ambient *::before,
  .qx-ambient *::after {
    animation: none !important;
  }
}
</style>
