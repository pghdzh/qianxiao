<template>
  <div class="chisa-stack" ref="rootRef">
    <div
      class="stage"
      ref="stageRef"
      :class="{ 'is-idle': state === 'idle', 'is-danger': isDanger, 'is-over': state === 'over' }"
      aria-label="弦上叠楼游戏场景"
      @pointerdown="onStagePointer"
    >
      <div class="stage-bg" aria-hidden="true"></div>
      <div class="stage-glow" aria-hidden="true"></div>
      <canvas ref="canvasRef" class="stage-canvas" aria-hidden="true"></canvas>
      <div class="stage-fade" :class="{ show: state !== 'idle' && floors > 8 }" aria-hidden="true"></div>
      <div class="stage-grain" aria-hidden="true"></div>
      <div class="stage-scan" aria-hidden="true"></div>
      <div class="stage-vignette" aria-hidden="true"></div>

      <header class="hud">
        <div class="brand">
          <img class="brand-crest" src="/gameRes/crest.svg" alt="" />
          <div class="brand-text">
            <span class="brand-cn">弦上叠楼</span>
            <span class="brand-en">CHISA / STRING STACK</span>
          </div>
        </div>

        <div class="metrics" v-if="state !== 'idle'">
          <div class="metric metric--floor">
            <span class="metric-label">楼层</span>
            <span class="metric-value">{{ floors }}<i>F</i></span>
          </div>
          <div class="metric metric--height">
            <span class="metric-label">高度</span>
            <span class="metric-value">{{ heightText }}<i>m</i></span>
          </div>
          <div class="metric metric--score">
            <span class="metric-label">积分</span>
            <span class="metric-value">{{ floors }}</span>
          </div>
          <div class="metric metric--best">
            <span class="metric-label">最佳</span>
            <span class="metric-value">{{ best }}<i>F</i></span>
          </div>
        </div>

        <div class="hud-actions">
          <button
            type="button"
            class="icon-btn"
            :aria-label="muted ? '开启声音' : '关闭声音'"
            :title="muted ? '开启声音 (M)' : '关闭声音 (M)'"
            @click.stop="toggleSound"
          >
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
              <path d="M4 9v6h4l5 4V5L8 9H4z" />
              <path v-if="!muted" d="M16 9.2a4 4 0 0 1 0 5.6M18.7 6.6a8 8 0 0 1 0 10.8" />
              <path v-else d="M16.5 9.5l5 5M21.5 9.5l-5 5" />
            </svg>
          </button>
          <button
            v-if="state === 'playing'"
            type="button"
            class="icon-btn"
            aria-label="暂停游戏"
            title="暂停 (Esc)"
            @click.stop="pauseGame"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
              <path d="M9 5v14M15 5v14" />
            </svg>
          </button>
        </div>
      </header>

      <aside
        class="tilt-panel"
        v-if="state === 'playing' || state === 'paused'"
        :class="{ danger: isDanger }"
        aria-live="off"
      >
        <div class="tilt-head">
          <span>结构倾角</span>
          <span class="mono">TILT</span>
        </div>
        <div class="tilt-read">
          <b>{{ Math.abs(tilt).toFixed(1) }}</b>
          <i>°</i>
          <em>{{ tilt < -0.05 ? 'LEFT' : tilt > 0.05 ? 'RIGHT' : 'CENTER' }}</em>
        </div>
        <div class="tilt-track">
          <span class="tilt-center"></span>
          <span class="tilt-fill" :style="tiltStyle"></span>
          <span class="tilt-tick tilt-tick--l"></span>
          <span class="tilt-tick tilt-tick--r"></span>
        </div>
        <div class="tilt-foot">
          <span>0°</span>
          <span>{{ isDanger ? '临界警告' : '临界 12°' }}</span>
        </div>
        <div class="integrity" :class="{ critical: isIntegrityCritical }">
          <div class="integrity-head">
            <span>结构完整性</span>
            <span class="mono">INTEGRITY</span>
          </div>
          <div class="integrity-read">
            <b>{{ integrity }}</b><i>%</i>
            <em>{{ integrityText }}</em>
          </div>
          <div class="integrity-track">
            <span :style="integrityStyle"></span>
          </div>
          <p class="integrity-note" v-if="isIntegrityCritical">完美窗口已减半</p>
        </div>
      </aside>

      <transition name="banner">
        <div class="event-banner" v-if="activeEvent" :class="`is-${activeEvent.kind}`">
          <span class="event-flag">ENV</span>
          <div class="event-copy">
            <b>{{ activeEvent.name }}</b>
            <span>{{ activeEvent.desc }}</span>
          </div>
          <em>{{ eventLeft }} 层</em>
        </div>
      </transition>

      <transition name="toast">
        <div class="toast" v-if="toast && state === 'playing'" role="status">{{ toast }}</div>
      </transition>

      <div class="assistant" v-if="state === 'playing' || state === 'paused' || state === 'collapsing'">
        <transition name="bubble">
          <div class="bubble" v-if="bubble">
            <span class="bubble-name">朽叶千咲</span>
            <p>{{ bubble }}</p>
          </div>
        </transition>
        <div class="assistant-figure">
          <div class="assistant-halo"></div>
          <img :src="chibiSrc(expression)" alt="Q版千咲" />
        </div>
        <div class="assistant-base"><span></span></div>
      </div>

      <div class="control-hint" v-if="state === 'playing' && floors <= 6">
        <span class="keycap">{{ isTouch ? 'TAP' : 'SPACE' }}</span>
        <span class="hint-divider">/</span>
        <span>{{ isTouch ? '轻触松钩' : '单击松钩' }}</span>
        <span class="hint-sub">让楼板落在塔顶</span>
      </div>

      <section class="overlay title-screen" v-if="state === 'idle'" aria-label="弦上叠楼">
        <div class="title-inner">
          <div class="title-copy">
            <div class="eyebrow">
              <span class="eyebrow-line"></span>
              星炬学院 · 工学部战术开发
              <span class="eyebrow-tag">FAN GAME</span>
            </div>

            <div class="title-lockup">
              <div class="seal" aria-hidden="true"><span>解</span><span>弦</span></div>
              <h1>
                <span class="h1-top">弦上</span>
                <span class="h1-main">叠楼</span>
              </h1>
            </div>

            <div class="title-en">朽叶千咲 <i>/</i> CHISA · STRING STACK</div>

            <p class="lede">
              吊钩悬着下一层楼板，弦线在夜风里来回。<br />
              看准吊钩与塔顶的节奏，剪断弦——让每一次落点，都成为结构。
            </p>

            <div class="title-steps">
              <div class="step">
                <b>壹</b>
                <span>观势</span>
                <p>塔身会随偏心左右摇晃</p>
              </div>
              <div class="step">
                <b>贰</b>
                <span>松钩</span>
                <p>单击或空格，垂直落下</p>
              </div>
              <div class="step">
                <b>叁</b>
                <span>求正</span>
                <p>落点越正，塔身越稳</p>
              </div>
            </div>

            <div class="title-actions">
              <button type="button" class="btn btn--primary" @click="startGame">
                开始叠楼
                <span class="btn-arrow">→</span>
              </button>
              <button type="button" class="btn btn--ghost" @click="showHelp = !showHelp">
                {{ showHelp ? '收起细则' : '玩法细则' }}
              </button>
              <button type="button" class="btn btn--ghost" @click="openRanking">排行榜</button>
            </div>

            <transition name="fold">
              <div class="help-panel" v-if="showHelp">
                <p><b>判定</b>PERFECT、GOOD、RISKY、DANGER 四档。偏心会让塔身左右晃，偏移越多，晃幅越大。</p>
                <p><b>切割</b>偏心落点会切掉本层一侧的可用宽度；可用宽度越来越窄，塔顶能接住的面积也会变小。PERFECT 会修复相邻两层切口，礼结额外多修。</p>
                <p><b>完整性</b>偏心落点扣结构完整性，完美回复。完整性低于 30% 时完美窗口减半，归零即崩解。</p>
                <p><b>环境</b>每 15 层触发一次随机环境效果，持续 5–8 层</p>
                <p><b>计分</b>每成功叠一层记 1 分。</p>
                <p><b>崩解</b>倾角 12°、楼板落空、边缘支撑不足或完整性归零，结构崩解，游戏结束。</p>
              </div>
            </transition>

            <div class="title-record">
              BEST RECORD
              <b>{{ best > 0 ? best : '—' }}</b>
              <span>F</span>
              <i>/</i>
              {{ best > 0 ? (best * 3.2).toFixed(1) : '0.0' }} m
            </div>
          </div>

          <div class="title-figure" aria-hidden="true">
            <img class="title-sigil" src="/gameRes/sigil.svg" alt="" />
            <div class="figure-ring"></div>
            <img class="title-chibi" :src="chibiSrc('calm')" alt="" />
            <div class="figure-quote">
              <span>「结构不会说谎。</span>
              <span>偏心，就会倒。」</span>
            </div>
          </div>
        </div>

       
      </section>

      <section class="overlay pause-screen" v-if="state === 'paused'" role="dialog" aria-modal="true" aria-label="游戏暂停">
        <div class="pause-panel">
          <div class="eyebrow eyebrow--red">SUSPENDED / 弦线暂止</div>
          <h2>暂停</h2>
          <p class="pause-sub">
            当前 {{ floors }} 层 · 高度 {{ heightText }} m · 倾角
            {{ Math.abs(tilt).toFixed(1) }}° · 完整性 {{ Math.round(integrity) }}%
          </p>
          <div class="pause-actions">
            <button type="button" class="btn btn--primary" @click="resumeGame">继续叠楼</button>
            <button type="button" class="btn btn--ghost" @click="startGame">重新开始</button>
            <button type="button" class="btn btn--ghost" @click="backToTitle">回到标题</button>
          </div>
          <div class="pause-foot">ESC / P 继续 · M 静音</div>
        </div>
      </section>

      <section class="overlay over-screen" v-if="state === 'over'" role="dialog" aria-modal="true" aria-label="游戏结束">
        <div class="over-panel">
          <div class="over-copy">
            <div class="eyebrow eyebrow--red">STRUCTURE FAILURE / 结构崩解</div>
            <h2>{{ reasonTitle }}</h2>
            <p class="over-lede">{{ reasonText }}</p>

            <div class="over-stats">
              <div>
                <span>到达楼层</span>
                <b>{{ floors }}<i>F</i></b>
              </div>
              <div>
                <span>建筑高度</span>
                <b>{{ heightText }}<i>m</i></b>
              </div>
              <div>
                <span>结构完整性</span>
                <b>{{ Math.round(integrity) }}<i>%</i></b>
              </div>
              <div>
                <span>终局倾角</span>
                <b>{{ finalTiltText }}<i>°</i></b>
              </div>
            </div>

            <div class="over-score">
              <span>PERFECT {{ perfectCount }} · SCORE = FLOORS</span>
              <b>{{ floors }}</b>
            </div>

            <div class="record-stamp" v-if="isRecord">NEW RECORD · 新纪录</div>

            <div class="over-actions">
              <button type="button" class="btn btn--primary" @click="startGame">再建一座</button>
              <button type="button" class="btn btn--ghost" @click="openRanking">排行榜</button>
              <button type="button" class="btn btn--ghost" @click="backToTitle">回到标题</button>
            </div>
          </div>

          <div class="over-figure" aria-hidden="true">
            <div class="figure-glow"></div>
            <img :src="chibiSrc('cry')" alt="" />
            <div class="figure-quote">
              <span>「重心偏了。</span>
              <span>塔不会原谅第二次。」</span>
            </div>
          </div>
        </div>
      </section>

      <div class="ranking-modal" v-if="rankingOpen" @pointerdown.self="closeRanking">
        <div class="ranking-panel" role="dialog" aria-modal="true" aria-label="同好排行榜" @pointerdown.stop>
          <header class="ranking-head">
            <div>
              <span class="eyebrow">RANKING / 同好记录</span>
              <h3>弦上留名</h3>
            </div>
            <button type="button" class="ranking-close" aria-label="关闭排行榜" @click="closeRanking">
              <span></span>
              <span></span>
            </button>
          </header>

          <div class="ranking-submit" v-if="state === 'over'">
            <div class="ranking-this">
              <span>本局记录</span>
              <b>{{ floors }}<i>F</i></b>
            </div>
            <div class="ranking-form">
              <input
                v-model="nickname"
                type="text"
                maxlength="16"
                placeholder="留下你的名字"
                aria-label="排行榜昵称"
                @keydown.enter.prevent="submitScore"
              />
              <button
                type="button"
                class="btn btn--primary"
                :disabled="submitting || scoreSubmitted"
                @click="submitScore"
              >
                {{ scoreSubmitted ? '已记录' : submitting ? '提交中…' : '提交成绩' }}
              </button>
            </div>
            <p class="ranking-notice" v-if="rankNotice">{{ rankNotice }}</p>
          </div>
          <p class="ranking-hint" v-else>结束一局后，可以在这里留下名字与层数。</p>

          <div class="ranking-list" aria-live="polite">
            <div class="ranking-list-head">
              <span>NAME</span>
              <span>FLOORS</span>
            </div>
            <p class="ranking-empty" v-if="rankingLoading">读取中…</p>
            <p class="ranking-empty" v-else-if="rankingError">{{ rankingError }}</p>
            <p class="ranking-empty" v-else-if="!rankingList.length">还没有记录。留下第一个名字。</p>
            <ol v-else>
              <li
                v-for="(item, index) in rankingList.slice(0, 12)"
                :key="item.id"
                :class="{ self: item.nickname === nickname.trim() }"
              >
                <span class="ranking-no">{{ String(index + 1).padStart(2, '0') }}</span>
                <span class="ranking-name">{{ item.nickname }}</span>
                <span class="ranking-count">{{ item.count }}<i>F</i></span>
              </li>
            </ol>
          </div>

          <footer class="ranking-foot">
            <span>CHARACTER / QIANXIAO</span>
            <button type="button" @click="fetchRanking">刷新</button>
          </footer>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import {
  addRankingItem,
  getRankingList,
  updateRankingItem,
} from "@/api/modules/ranking";

/* ------------------------------------------------------------------ */
/* types & constants                                                   */
/* ------------------------------------------------------------------ */

type GameState = "idle" | "playing" | "paused" | "collapsing" | "over";
type Expression = "calm" | "focus" | "happy" | "worried" | "shock" | "proud" | "cry";
type Reason = "none" | "tilt" | "miss" | "edge" | "integrity";
type FloorKind = "archive" | "string" | "scissor" | "star" | "gear" | "bow";
type Grade = "perfect" | "good" | "risky" | "danger";
type EventKind = "wind" | "fatigue" | "resonance";
type Block = {
  x: number;
  w: number;
  h: number;
  kind: FloorKind;
  floor: number;
  perfect: boolean;
  cutL?: number;
  cutR?: number;
};
type Hanging = { w: number; h: number; kind: FloorKind };
type Falling = {
  x: number;
  bottom: number;
  w: number;
  h: number;
  kind: FloorKind;
  vy: number;
  rot: number;
  floor: number;
  missed: boolean;
  trail: { x: number; y: number; rot: number }[];
};
type CutSlash = { x: number; y: number; angle: number; life: number; maxLife: number };
type Debris = {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: FloorKind;
  rot: number;
  vx: number;
  vy: number;
  vr: number;
  life: number;
  perfect: boolean;
  floor: number;
  cutL?: number;
  cutR?: number;
};
type FxKind = "dust" | "spark" | "petal" | "star";
type Fx = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  rot: number;
  vr: number;
  kind: FxKind;
  color: string;
};
type Petal = {
  x: number;
  y: number;
  vy: number;
  drift: number;
  rot: number;
  vr: number;
  scale: number;
  alpha: number;
  phase: number;
  front: boolean;
};
type Wave = { x: number; y: number; r: number; maxR: number; life: number; maxLife: number; color: string };
type FloatText = { x: number; y: number; main: string; sub: string; life: number; maxLife: number; color: string };
type RankingItem = {
  id: number;
  nickname: string;
  character_key?: string;
  count: number;
  updated_at?: string;
};

const RES = "/gameRes";
const TILT_LIMIT = 12;
const DEG = Math.PI / 180;
const FLOOR_M = 3.2;
const MAX_CUT_SIDE = 0.45;
const MAX_CUT_TOTAL = 0.62;
const CUT_INHERIT = 0.45;
const STORE_KEY = "chisa-string-stack-v1";
const RANKING_KEY = "qianxiaoGame";
const NICKNAME_KEY = "xyh_nickname";
const MONO = '"Consolas","SFMono-Regular","Cascadia Mono",monospace';
const SERIF = '"Noto Serif SC","Source Han Serif SC","Songti SC","STSong","SimSun",serif';

type FloorSpec = {
  label: string;
  w: number;
  h: number;
  weight: number;
  accent: string;
  top: string;
  effect: string;
  windowMul?: number;
  cutMul?: number;
  integritySave?: number;
  restoreBonus?: number;
  breather?: number;
  swayDamp?: number;
};

/**
 * 千咲的六种楼层：档案、弦线、剪刃、星炬、齿轮、礼结。
 * 尺寸与配重完全一致，只保留各自的纹样与被动效果。
 */
const FLOOR_SPECS: Record<FloorKind, FloorSpec> = {
  archive: { label: "档案", w: 1, h: 1, weight: 1, accent: "#e8c15a", top: "#7a5a30", effect: "完整性损耗 -28%", integritySave: 0.72 },
  string: { label: "弦线", w: 1, h: 1, weight: 1, accent: "#e2564e", top: "#5a2424", effect: "完美窗口 ×1.5", windowMul: 1.5 },
  scissor: { label: "剪刃", w: 1, h: 1, weight: 1, accent: "#cfd6e4", top: "#4a5260", effect: "剪切损耗 -25%", cutMul: 0.75 },
  star: { label: "星炬", w: 1, h: 1, weight: 1, accent: "#ffd76a", top: "#6d5424", effect: "落定后摆速 ×0.7，3 秒", breather: 3 },
  gear: { label: "齿轮", w: 1, h: 1, weight: 1, accent: "#c9a06a", top: "#5c4a32", effect: "回摆阻尼 +40%", swayDamp: 1.4 },
  bow: { label: "礼结", w: 1, h: 1, weight: 1, accent: "#f44336", top: "#5c1c1c", effect: "完美额外修复 0.1", restoreBonus: 0.1 },
};
const FLOOR_ORDER: FloorKind[] = ["archive", "string", "scissor", "star", "bow", "gear"];

const GRADE_META: Record<
  Grade,
  {
    label: string;
    color: string;
    integrity: number;
    tiltBase: number;
    sway: number;
    sfx: SfxName | null;
    toast?: string;
    bubble: string[];
    expression: Expression;
  }
> = {
  perfect: {
    label: "PERFECT",
    color: "#ffd76a",
    integrity: 5,
    tiltBase: 0,
    sway: 0,
    sfx: "perfect",
    bubble: ["解弦——正中。", "完美落点。倾角与切口都收回来了。", "正中。结构记住了。"],
    expression: "happy",
  },
  good: {
    label: "GOOD",
    color: "#f3eee6",
    integrity: -3,
    tiltBase: 0.12,
    sway: 0.7,
    sfx: "grade-good",
    bubble: ["可以。下一次再往中心一点。", "落点记录，塔身还算稳。"],
    expression: "calm",
  },
  risky: {
    label: "RISKY",
    color: "#ff9f43",
    integrity: -10,
    tiltBase: 0.34,
    sway: 1,
    sfx: "grade-risky",
    toast: "RISKY · 落点偏外 · 塔顶被切窄",
    bubble: ["偏了。塔身在晃，等它回摆。", "切口变窄了——下一层更难。", "这一层，结构在抗议。"],
    expression: "worried",
  },
  danger: {
    label: "DANGER",
    color: "#ff4d4d",
    integrity: -18,
    tiltBase: 0.62,
    sway: 1.35,
    sfx: "grade-danger",
    toast: "DANGER · 逼近边缘 · 完整性骤降",
    bubble: ["边缘！结构在尖叫。", "别把重量交给边缘。", "这一层，几乎落在结构之外了。"],
    expression: "worried",
  },
};

const EVENT_META: Record<EventKind, { name: string; desc: string; line: string; expression: Expression }> = {
  wind: {
    name: "侧风",
    desc: "吊钩被缓慢吹偏，落点整体漂移",
    line: "夜风在推吊钩。别跟它较劲，顺着节奏落。",
    expression: "worried",
  },
  fatigue: {
    name: "吊钩疲劳",
    desc: "连续 3 层未完美，摆速临时 +30%",
    line: "铰链在发烫。连续失手，它会越来越快。",
    expression: "focus",
  },
  resonance: {
    name: "结构共振",
    desc: "塔身回摆衰减变慢，晃动持续更久",
    line: "塔身在共振。等它摆完，再落。",
    expression: "worried",
  },
};

/* ------------------------------------------------------------------ */
/* refs                                                                */
/* ------------------------------------------------------------------ */

const rootRef = ref<HTMLElement | null>(null);
const stageRef = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);

const state = ref<GameState>("idle");
const floors = ref(1);
const tilt = ref(0);
const best = ref(0);
const perfectCount = ref(0);
const integrity = ref(100);
const activeEvent = ref<{ kind: EventKind; name: string; desc: string; until: number } | null>(null);
const toast = ref("");
const bubble = ref("");
const expression = ref<Expression>("calm");
const muted = ref(false);
const reason = ref<Reason>("none");
const isRecord = ref(false);
const showHelp = ref(false);
const isTouch = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
const rankingOpen = ref(false);
const rankingLoading = ref(false);
const rankingError = ref("");
const rankingList = ref<RankingItem[]>([]);
const nickname = ref("");
const submitting = ref(false);
const scoreSubmitted = ref(false);
const rankNotice = ref("");

const heightText = computed(() => (floors.value * FLOOR_M).toFixed(1));
const finalTiltText = computed(() => Math.abs(tilt.value).toFixed(1));
const isDanger = computed(() => Math.abs(tilt.value) >= 7.5);
const integrityText = computed(() => {
  if (integrity.value >= 70) return "稳定";
  if (integrity.value >= 30) return "受损";
  if (integrity.value > 0) return "临界";
  return "归零";
});
const isIntegrityCritical = computed(() => integrity.value < 30);
const integrityStyle = computed(() => ({ width: `${clamp(integrity.value, 0, 100)}%` }));
const eventLeft = computed(() =>
  activeEvent.value ? Math.max(0, activeEvent.value.until - floors.value + 1) : 0,
);
const tiltStyle = computed(() => {
  const p = Math.min(Math.abs(tilt.value) / TILT_LIMIT, 1);
  const width = p * 50;
  return { width: `${width}%`, left: `${tilt.value < 0 ? 50 - width : 50}%` };
});

const reasonTitle = computed(() => {
  switch (reason.value) {
    case "tilt":
      return "塔身倾覆";
    case "miss":
      return "楼层脱钩";
    case "edge":
      return "边缘失稳";
    case "integrity":
      return "结构完整性归零";
    default:
      return "结构崩解";
  }
});

const reasonText = computed(() => {
  switch (reason.value) {
    case "tilt":
      return "重心越过了 12° 临界线。塔身沿倾斜方向逐层解体，弦线再也拉不住它。";
    case "miss":
      return "最后一层没有落在结构上，直接坠入夜色。塔还站着，但吊钩已经空了。";
    case "edge":
      return "落点太靠近边缘，支撑面积不足。新楼层把整座塔拽向了外侧。";
    case "integrity":
      return "偏心落点把塔顶一层层切薄，结构完整性耗尽。塔还站着，内部已经没有可用的支撑。";
    default:
      return "结构失稳，塔身崩解。";
  }
});

/* ------------------------------------------------------------------ */
/* canvas / layout state (non reactive on purpose)                     */
/* ------------------------------------------------------------------ */

let ctx!: CanvasRenderingContext2D;
let W = 0;
let H = 0;
let DPR = 1;
let S = 1;
let floorH = 36;
let baseW = 166;
let railY = 90;
let pivotY = 104;
let topTargetY = 510;
let gap = 126;

let blocks: Block[] = [];
let hanging: Hanging | null = null;
let falling: Falling | null = null;
let cutSlash: CutSlash | null = null;
let debris: Debris[] = [];
let fx: Fx[] = [];
let petals: Petal[] = [];
let waves: Wave[] = [];
let texts: FloatText[] = [];

let tiltVal = 0;
let renderTilt = 0;
let cam = 0;
let phase = -Math.PI / 2;
let spawnTimer = 0;
let tiltGrace = 0;
let canDrop = false;
let perfectTrack = 0;
/** 整塔摆动角与角速度：用阻尼弹簧而不是硬切正弦相位，落楼后才不会突然跳一下。 */
let swayAngleVal = 0;
let swayVel = 0;
let shake = 0;
let flash = 0;
let flashColor = "#ffd76a";
let goldFlash = 0;
let nonPerfectStreak = 0;
let breatherTime = 0;
let gearDampTime = 0;
let windPhase = 0;
let lastEventKind: EventKind | null = null;
let settle = 0;
let settleFloor = 0;
let collapseTimer = 0;
let collapseReason: Reason = "tilt";
let lastTs = 0;
let hudAcc = 0;
let ambientT = 0;
let raf = 0;
let bubbleTimer = 0;
let toastTimer = 0;
let grainPattern: CanvasPattern | null = null;

const hookImg = new Image();
const petalImg = new Image();
const dustImg = new Image();
const grainImg = new Image();

hookImg.src = `${RES}/crane-hook.svg`;
petalImg.src = `${RES}/petal.svg`;
dustImg.src = `${RES}/dust.png`;
grainImg.src = `${RES}/floor-grain.png`;

/* ------------------------------------------------------------------ */
/* audio                                                               */
/* ------------------------------------------------------------------ */

type SfxName =
  | "place"
  | "perfect"
  | "collapse"
  | "tilt"
  | "whoosh"
  | "click"
  | "start"
  | "grade-good"
  | "grade-risky"
  | "grade-danger";
const SFX_NAMES: SfxName[] = [
  "place",
  "perfect",
  "collapse",
  "tilt",
  "whoosh",
  "click",
  "start",
  "grade-good",
  "grade-risky",
  "grade-danger",
];
let bgm: HTMLAudioElement | null = null;
const sfxBank: Partial<Record<SfxName, HTMLAudioElement>> = {};

function initAudio() {
  if (bgm) return;
  bgm = new Audio(`${RES}/audio/bgm-academy.wav`);
  bgm.loop = true;
  bgm.volume = 0.32;
  bgm.preload = "auto";
  for (const name of SFX_NAMES) {
    const audio = new Audio(`${RES}/audio/sfx-${name}.wav`);
    audio.preload = "auto";
    audio.volume = 0.55;
    sfxBank[name] = audio;
  }
}

function playSfx(name: SfxName, volume = 0.55) {
  if (muted.value) return;
  const base = sfxBank[name];
  if (!base) return;
  try {
    const node = base.cloneNode(true) as HTMLAudioElement;
    node.volume = volume;
    void node.play().catch(() => {});
  } catch {
    /* ignore */
  }
}

function startBgm() {
  if (!bgm || muted.value) return;
  bgm.volume = 0.32;
  void bgm.play().catch(() => {});
}

function stopBgm() {
  bgm?.pause();
}

function toggleSound() {
  muted.value = !muted.value;
  if (muted.value) {
    stopBgm();
  } else {
    playSfx("click", 0.4);
    if (state.value === "playing") startBgm();
  }
}

/* ------------------------------------------------------------------ */
/* persistence                                                         */
/* ------------------------------------------------------------------ */

function loadBest() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as { best?: number };
    const value = Math.floor(Number(parsed?.best) || 0);
    best.value = Math.max(0, value);
  } catch {
    /* ignore */
  }
}

function saveBest() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({ best: best.value, at: Date.now() }));
  } catch {
    /* ignore */
  }
}

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function pick<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

const CHIBI_FILES: Record<Expression, string> = {
  calm: "chisa-calm.png",
  focus: "chisa-focus.png",
  happy: "chisa-happy.png",
  worried: "chisa-worried.png",
  shock: "chisa-shock.png",
  proud: "chisa-proud.png",
  cry: "chisa-cry.png",
};

function chibiSrc(e: Expression) {
  return `${RES}/chibi/${CHIBI_FILES[e]}`;
}

function floorKindFor(floor: number): FloorKind {
  return FLOOR_ORDER[(Math.max(1, floor) - 1) % FLOOR_ORDER.length];
}

function widthFor(_floor: number, _kind = floorKindFor(_floor)) {
  // 所有楼层使用同一宽度；难度来自摆速、摆幅与回摆，而不是改变楼板尺寸。
  return baseW;
}

function heightFor(_floor: number, _kind = floorKindFor(_floor)) {
  return floorH;
}

function baseX() {
  return W / 2;
}

function baseY() {
  return H - 88 * S + cam;
}

function towerHeight() {
  let h = 0;
  for (const b of blocks) h += b.h;
  return h;
}

/**
 * 全塔整体摆动角：绕底座旋转，而不是每层各偏一段。
 * 由 updateSway 里的阻尼弹簧积分得到，落点时只加角速度冲量，角度连续，所以不会跳帧。
 */
function swayAngle() {
  return clamp(swayAngleVal, -0.30, 0.30);
}

/**
 * 阻尼弹簧：偏移越大，落楼冲量越大；整塔绕底座来回摆，2~4 个周期自然收住。
 * 共振让阻尼变小、摆得更久；齿轮层阻尼更大、收得更快。
 */
function updateSway(dt: number) {
  const n = blocks.length;
  const period =
    (2.15 - Math.min(n * 0.012, 0.5)) * (eventActive("resonance") ? 1.45 : 1);
  const omega = (Math.PI * 2) / period;
  const zeta =
    0.12 *
    (eventActive("resonance") ? 0.7 : 1) *
    (gearDampTime > 0 ? 1.45 : 1);
  swayVel += (-omega * omega * swayAngleVal - 2 * zeta * omega * swayVel) * dt;
  swayAngleVal += swayVel * dt;
  if (Math.abs(swayAngleVal) > 0.30) {
    swayAngleVal = clamp(swayAngleVal, -0.30, 0.30);
    swayVel *= -0.18;
  }
}

function topBlock(): Block | null {
  return blocks.length ? blocks[blocks.length - 1] : null;
}

function cutInfo(b: Block) {
  const cutL = clamp(b.cutL ?? 0, 0, MAX_CUT_SIDE);
  const cutR = clamp(b.cutR ?? 0, 0, MAX_CUT_SIDE);
  return {
    cutL,
    cutR,
    usable: Math.max(b.w * 0.38, b.w * (1 - cutL - cutR)),
    center: b.x + b.w * (cutL - cutR) / 2,
  };
}

function restoreCuts(b: Block | undefined, amount: number) {
  if (!b || amount <= 0) return;
  b.cutL = Math.max(0, (b.cutL ?? 0) - amount);
  b.cutR = Math.max(0, (b.cutR ?? 0) - amount);
}

function towerTopScreen(t = renderTilt) {
  const top = topBlock();
  const h = towerHeight();
  const angle = t + swayAngle();
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const topCut = top ? cutInfo(top) : null;
  const tx = topCut ? topCut.center : 0;
  return {
    x: baseX() + tx * cos + h * sin,
    y: baseY() + tx * sin - h * cos,
    w: topCut ? topCut.usable : baseW,
    h,
    cos,
    sin,
  };
}

function camTarget() {
  const top = topBlock();
  const h = towerHeight();
  const topCut = top ? cutInfo(top) : null;
  const angle = renderTilt + swayAngle();
  const noCamY = H - 88 * S + (topCut ? topCut.center : 0) * Math.sin(angle) - h * Math.cos(angle);
  return Math.max(0, topTargetY - noCamY);
}

function approxRopeLen() {
  const top = towerTopScreen();
  const hangH = hanging ? hanging.h : heightFor(blocks.length + 1);
  const bottomAnchor = top.y - gap;
  return Math.max(90, bottomAnchor - hangH - pivotY);
}

function eventActive(kind: EventKind) {
  return activeEvent.value?.kind === kind;
}

function fatigueActive() {
  return eventActive("fatigue") && nonPerfectStreak >= 3;
}

function windOffset() {
  return eventActive("wind") ? Math.sin(windPhase) * 0.07 + Math.sin(windPhase * 2.3 + 1.1) * 0.012 : 0;
}

/** 前段平缓，后段逐渐陡峭；比旧版更长的曲线。 */
function swingSpeed() {
  const progress = Math.min(blocks.length / 70, 1);
  // 上限放慢：普通玩家到高层也不至于被 1.9rad/s 的摆速直接劝退。
  let speed = 1.02 + 0.58 * Math.pow(progress, 1.55);
  if (breatherTime > 0) speed *= 0.7;
  if (fatigueActive()) speed *= 1.22;
  return Math.min(speed, 1.66);
}

function swingTheta() {
  const count = blocks.length;
  const progress = Math.min(count / 70, 1);
  const wanted = 0.3 + 0.3 * Math.pow(progress, 1.35);
  const len = approxRopeLen();
  const half = Math.max(20, W / 2 - (hanging ? hanging.w : baseW) / 2 - 14);
  const cap = Math.asin(clamp(half / len, 0.05, 0.92));
  const amp = Math.min(wanted, cap);
  const drift = eventActive("wind") ? windOffset() : 0;
  const theta = amp * Math.sin(phase) + 0.04 * Math.sin(phase * 2.17 + 0.7) + drift;
  return clamp(theta, -cap * 1.015, cap * 1.015);
}

function hangGeom() {
  const theta = swingTheta();
  const top = towerTopScreen();
  const bottomAnchor = top.y - gap;
  const hangH = hanging ? hanging.h : heightFor(blocks.length + 1);
  const topY0 = bottomAnchor - hangH;
  const len = Math.max(50, topY0 - pivotY);
  const px = W / 2 + Math.sin(theta) * len;
  const py = pivotY + Math.cos(theta) * len;
  const w = hanging ? hanging.w : widthFor(blocks.length + 1);
  const centerX = px + Math.sin(theta) * (hangH / 2);
  const bottomY = py + Math.cos(theta) * hangH;
  return { theta, px, py, centerX, bottomY, len, w, h: hangH };
}

function contactInfo(x: number) {
  const top = towerTopScreen();
  const t = top.cos > 0.15 ? (x - top.x) / top.cos : 0;
  return {
    t,
    x: top.x + t * top.cos,
    y: top.y + t * top.sin,
    top,
  };
}

function supportRatio(x: number, w: number) {
  const topInfo = towerTopScreen();
  const t = (x - topInfo.x) / topInfo.cos;
  const overlap =
    Math.min(t + w / 2, topInfo.w / 2) - Math.max(t - w / 2, -topInfo.w / 2);
  return clamp(overlap / Math.min(w, topInfo.w), 0, 1);
}

function rotateLocal(x: number, y: number, t = renderTilt) {
  const cos = Math.cos(t);
  const sin = Math.sin(t);
  return { x: x * cos - y * sin, y: x * sin + y * cos };
}

function isInteractive(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  return !!el?.closest?.("button, a, input, .overlay, .icon-btn");
}

/* ------------------------------------------------------------------ */
/* game lifecycle                                                      */
/* ------------------------------------------------------------------ */

function clearFx() {
  fx = [];
  waves = [];
  texts = [];
  debris = [];
  cutSlash = null;
  shake = 0;
  flash = 0;
  goldFlash = 0;
  settle = 0;
  settleFloor = 0;
}

function resetGame(withHanging = true) {
  window.clearTimeout(bubbleTimer);
  window.clearTimeout(toastTimer);
  bubble.value = "";
  toast.value = "";
  clearFx();

  const baseKind = floorKindFor(1);
  blocks = [{ x: 0, w: widthFor(1, baseKind), h: heightFor(1, baseKind), kind: baseKind, floor: 1, perfect: false }];
  floors.value = 1;
  perfectTrack = 0;
  perfectCount.value = 0;
  integrity.value = 100;
  tiltVal = 0;
  renderTilt = 0;
  tilt.value = 0;
  cam = 0;
  phase = -Math.PI / 2;
  swayAngleVal = 0;
  swayVel = 0;
  nonPerfectStreak = 0;
  breatherTime = 0;
  gearDampTime = 0;
  windPhase = 0;
  lastEventKind = null;
  activeEvent.value = null;
  flashColor = "#ffd76a";
  falling = null;
  spawnTimer = 0;
  tiltGrace = 0;
  canDrop = false;
  hanging = null;
  reason.value = "none";
  isRecord.value = false;
  expression.value = "calm";
  scoreSubmitted.value = false;
  rankNotice.value = "";

  if (withHanging) {
    spawnHanging();
  }
}

function spawnHanging() {
  if (state.value !== "playing" && state.value !== "idle") return;
  if (Math.abs(tiltVal) >= TILT_LIMIT) return;
  const floor = blocks.length + 1;
  const kind = floorKindFor(floor);
  hanging = { w: widthFor(floor, kind), h: heightFor(floor, kind), kind };
  spawnTimer = 0;
  canDrop = true;
}

function startGame() {
  (document.activeElement as HTMLElement | null)?.blur();
  rankingOpen.value = false;
  initAudio();
  state.value = "playing";
  resetGame(true);
  showHelp.value = false;
  startBgm();
  playSfx("start", 0.6);
  pushToast(`看准塔顶的节奏，${isTouch ? "轻触" : "单击"}松钩`, 2200);
  say("弦线校准完毕。看准塔顶，松钩。", "calm", 2800);
}

function pauseGame() {
  if (state.value !== "playing") return;
  state.value = "paused";
  stopBgm();
}

function resumeGame() {
  if (state.value !== "paused") return;
  state.value = "playing";
  if (Math.abs(tiltVal) >= TILT_LIMIT && tiltGrace <= 0) tiltGrace = 0.25;
  startBgm();
}

function backToTitle() {
  state.value = "idle";
  rankingOpen.value = false;
  resetGame(true);
  stopBgm();
  expression.value = "calm";
  bubble.value = "";
  showHelp.value = false;
}

/* ------------------------------------------------------------------ */
/* ranking                                                             */
/* ------------------------------------------------------------------ */

async function fetchRanking(): Promise<boolean> {
  rankingLoading.value = true;
  rankingError.value = "";
  try {
    const res = await getRankingList({
      page: 1,
      pageSize: 999,
      character_key: RANKING_KEY,
    });
    if (!res?.success) {
      rankingList.value = [];
      rankingError.value = "排行榜暂时无法读取。";
      return false;
    }
    const rows = Array.isArray(res.data) ? res.data : res.data?.items ?? [];
    rankingList.value = (rows as RankingItem[])
      .map((row) => ({ ...row, count: Number(row.count) || 0 }))
      .sort((a, b) => b.count - a.count);
    return true;
  } catch (err) {
    console.error("读取排行榜失败", err);
    rankingList.value = [];
    rankingError.value = "排行榜暂时无法连接，稍后再试。";
    return false;
  } finally {
    rankingLoading.value = false;
  }
}

function openRanking() {
  rankingOpen.value = true;
  rankNotice.value = "";
  rankingError.value = "";
  fetchRanking();
}

function closeRanking() {
  rankingOpen.value = false;
}

async function submitScore() {
  if (submitting.value || scoreSubmitted.value) return;
  const finalName = nickname.value.trim();
  if (!finalName) {
    rankNotice.value = "先留下一个名字，再记录。";
    return;
  }
  if (finalName.length > 16) {
    rankNotice.value = "名字最多 16 个字符。";
    return;
  }
  const value = Math.max(1, floors.value);
  submitting.value = true;
  rankNotice.value = "";
  try {
    localStorage.setItem(NICKNAME_KEY, finalName);
    const loaded = await fetchRanking();
    if (!loaded) {
      rankNotice.value = "排行榜读取失败，本次不提交，避免产生重复记录。";
      return;
    }
    const existing = rankingList.value.find((item) => item.nickname === finalName);
    if (existing) {
      if (value <= existing.count) {
        rankNotice.value = `你的记录是 ${existing.count}F，本次 ${value}F 没有超越。`;
      } else {
        const res = await updateRankingItem(existing.id, { count: value });
        if (res?.success) {
          scoreSubmitted.value = true;
          rankNotice.value = "成绩已更新。";
          await fetchRanking();
        } else {
          rankNotice.value = "更新失败，请稍后再试。";
        }
      }
    } else {
      const res = await addRankingItem({
        character_key: RANKING_KEY,
        nickname: finalName,
        count: value,
      });
      if (res?.success) {
        scoreSubmitted.value = true;
        rankNotice.value = "成绩已记下。";
        await fetchRanking();
      } else {
        rankNotice.value = "提交失败，请稍后再试。";
      }
    }
  } catch (err) {
    console.error("提交排行榜失败", err);
    rankNotice.value = "提交时发生错误，请稍后再试。";
  } finally {
    submitting.value = false;
  }
}

function pushToast(message: string, ms = 1700) {
  toast.value = message;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.value = "";
  }, ms);
}

function say(message: string, expr: Expression, ms = 2300) {
  bubble.value = message;
  expression.value = expr;
  window.clearTimeout(bubbleTimer);
  bubbleTimer = window.setTimeout(() => {
    bubble.value = "";
    if (state.value === "playing") {
      expression.value = Math.abs(tiltVal) >= 7.5 ? "worried" : "calm";
    }
  }, ms);
}

function startEnvEvent() {
  if (activeEvent.value) return;
  const pool: EventKind[] = (["wind", "fatigue", "resonance"] as EventKind[]).filter(
    (kind) => kind !== lastEventKind,
  );
  const kind = pick(pool);
  const meta = EVENT_META[kind];
  const duration = 5 + Math.floor(Math.random() * 4);
  activeEvent.value = {
    kind,
    name: meta.name,
    desc: meta.desc,
    until: floors.value + duration - 1,
  };
  lastEventKind = kind;
  nonPerfectStreak = 0;
  windPhase = 0;
  pushToast(`环境事件 · ${meta.name} · 持续 ${duration} 层`, 2400);
  say(meta.line, meta.expression, 3200);
}

function endEnvEvent() {
  if (!activeEvent.value) return;
  activeEvent.value = null;
  pushToast("环境恢复 · 结构重新平衡", 1700);
}

function drop() {
  if (state.value !== "playing" || !hanging || !canDrop) return;
  const g = hangGeom();
  falling = {
    x: g.centerX,
    bottom: g.bottomY,
    w: g.w,
    h: hanging.h,
    kind: hanging.kind,
    vy: 20,
    rot: -g.theta,
    floor: blocks.length + 1,
    missed: false,
    trail: [],
  };
  cutSlash = {
    x: g.px,
    y: g.py - 34 * S,
    angle: -g.theta,
    life: 0.28,
    maxLife: 0.28,
  };
  sparks(g.px, g.py - 34 * S, 12, "#ffe0a0");
  addWave(g.px, g.py - 30 * S, 28 * S, "rgba(255,215,106,0.55)");
  hanging = null;
  canDrop = false;
  spawnTimer = 0;
  playSfx("whoosh", 0.45);
  shake = Math.max(shake, 1.6);
}

function addText(x: number, y: number, main: string, sub: string, color: string) {
  texts.push({ x, y, main, sub, life: 1.15, maxLife: 1.15, color });
}

function addWave(x: number, y: number, maxR: number, color: string) {
  waves.push({ x, y, r: 6, maxR, life: 0.7, maxLife: 0.7, color });
}

function dust(x: number, y: number, w: number, color: string, count: number) {
  for (let i = 0; i < count; i++) {
    fx.push({
      x: x + rand(-w / 2, w / 2),
      y: y + rand(-3, 3),
      vx: rand(-55, 55) * S,
      vy: rand(-55, -8) * S,
      life: rand(0.35, 0.8),
      maxLife: 0.8,
      size: rand(5, 13) * S,
      rot: 0,
      vr: 0,
      kind: "dust",
      color,
    });
  }
}

function sparks(x: number, y: number, count: number, color = "#ffd76a") {
  for (let i = 0; i < count; i++) {
    const a = rand(0, Math.PI * 2);
    const speed = rand(40, 230) * S;
    fx.push({
      x,
      y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed - 40,
      life: rand(0.35, 0.9),
      maxLife: 0.9,
      size: rand(1, 2.6) * S,
      rot: 0,
      vr: 0,
      kind: "spark",
      color,
    });
  }
}

function petalBurst(x: number, y: number, count: number) {
  for (let i = 0; i < count; i++) {
    fx.push({
      x,
      y,
      vx: rand(-90, 90) * S,
      vy: rand(-130, -30) * S,
      life: rand(1.2, 2.2),
      maxLife: 2.2,
      size: rand(6, 11) * S,
      rot: rand(0, 6.28),
      vr: rand(-2, 2),
      kind: "petal",
      color: "#d94a52",
    });
  }
}

function land(info: ReturnType<typeof contactInfo>) {
  if (!falling) return;
  const top = topBlock();
  if (!top) return;

  const t = info.t;
  const w = falling.w;
  const kind = falling.kind;
  const spec = FLOOR_SPECS[kind];
  const topInfo = towerTopScreen();
  const topCut = cutInfo(top);
  const perfectWindow =
    Math.max(4.2 * S, Math.min(w, topInfo.w) * 0.048) *
    (spec.windowMul ?? 1) *
    (integrity.value < 30 ? 0.5 : 1);
  const absT = Math.abs(t);
  const perfect = absT <= perfectWindow;
  const ratio = Math.min(1.4, absT / Math.max(1, topInfo.w / 2));
  const grade: Grade = perfect
    ? "perfect"
    : ratio <= 0.28
      ? "good"
      : ratio <= 0.55
        ? "risky"
        : "danger";
  const meta = GRADE_META[grade];
  // 非完美层继承上一层 45% 的切口，再叠加本层的新切口；连续 risky
  // 会让可用宽度按 1.00 → 0.70 → 0.565 → 0.504 … 的节奏逐层收窄。
  const ownCut = perfect
    ? 0
    : (grade === "danger" ? 0.42 : grade === "risky" ? 0.3 : 0.16) * (spec.cutMul ?? 1);
  let nextCutL = (top.cutL ?? 0) * CUT_INHERIT + (t < 0 ? ownCut : 0);
  let nextCutR = (top.cutR ?? 0) * CUT_INHERIT + (t > 0 ? ownCut : 0);
  nextCutL = Math.min(MAX_CUT_SIDE, nextCutL);
  nextCutR = Math.min(MAX_CUT_SIDE, nextCutR);
  const cutTotal = nextCutL + nextCutR;
  if (cutTotal > MAX_CUT_TOTAL) {
    const k = MAX_CUT_TOTAL / cutTotal;
    nextCutL *= k;
    nextCutR *= k;
  }
  const appliedCut = nextCutL + nextCutR;
  const newBlock: Block = {
    x: perfect ? topCut.center : topCut.center + t,
    w,
    h: falling.h,
    kind,
    floor: blocks.length + 1,
    perfect,
    cutL: nextCutL,
    cutR: nextCutR,
  };

  blocks.push(newBlock);
  floors.value = blocks.length;
  settle = 1;
  settleFloor = newBlock.floor;

  const prevIntegrity = integrity.value;
  let integrityDelta = meta.integrity;
  if (integrityDelta < 0 && spec.integritySave) integrityDelta *= spec.integritySave;
  integrity.value = clamp(integrity.value + integrityDelta, 0, 100);

  if (grade === "perfect") {
    perfectTrack += 1;
    tiltVal *= 0.75;
    if (Math.abs(tiltVal) < 0.12) tiltVal = 0;
    swayAngleVal *= 0.5;
    swayVel *= 0.35;
    // 完美落点会修复相邻两层的切口，礼结额外多修 0.1。
    const repair = 0.15 + (spec.restoreBonus ?? 0);
    restoreCuts(blocks[blocks.length - 2], repair);
    restoreCuts(blocks[blocks.length - 3], repair * 0.45);
  } else {
    const dir = t >= 0 ? 1 : -1;
    const floorFactor = 1 + Math.min(blocks.length, 60) * 0.01;
    const leanFactor = 1 + Math.abs(tiltVal) / 24;
    tiltVal += dir * (meta.tiltBase + ratio * 1.85) * floorFactor * leanFactor;
    // 偏心落点只加角速度冲量：角度保持连续，再由阻尼弹簧自然回摆。
    const impulse = clamp(0.72 + absT * 0.0075 + blocks.length * 0.016, 0.78, 1.9) * meta.sway;
    swayVel += dir * impulse;
  }

  if (kind === "star" && spec.breather) {
    breatherTime = Math.max(breatherTime, spec.breather);
  }
  if (kind === "gear") {
    gearDampTime = Math.max(gearDampTime, 3.2);
    swayVel *= 0.55;
  }

  if (grade !== "perfect") nonPerfectStreak += 1;
  else nonPerfectStreak = 0;

  if (activeEvent.value && floors.value > activeEvent.value.until) endEnvEvent();
  if (floors.value % 15 === 0) startEnvEvent();

  flashColor = meta.color;
  goldFlash = grade === "perfect" ? 0.55 : grade === "danger" ? 0.5 : 0.3;
  playSfx(meta.sfx ?? "place", grade === "perfect" ? 0.62 : grade === "danger" ? 0.72 : 0.58);

  if (grade === "perfect") {
    sparks(info.x, info.y, 18);
    petalBurst(info.x, info.y, 7);
    addWave(info.x, info.y, 82 * S, "rgba(255,215,106,0.85)");
    addText(info.x, info.y - 46 * S, meta.label, "+1 · 倾角修正 · 切口修复", meta.color);
    pushToast("PERFECT · 解弦正中 · 倾角与切口修正", 1300);
  } else {
    dust(info.x, info.y, w, meta.color, grade === "danger" ? 16 : 10);
    addWave(info.x, info.y, (grade === "danger" ? 64 : 46) * S, "rgba(198,40,40,0.4)");
    addText(
      info.x,
      info.y - 36 * S,
      meta.label,
      `+1 · 偏移 ${absT.toFixed(1)}px${appliedCut > 0 ? ` · 切口 ${(appliedCut * 100).toFixed(0)}%` : ""}`,
      meta.color,
    );
    if (meta.toast) pushToast(meta.toast, grade === "danger" ? 1900 : 1500);
  }
  say(pick(meta.bubble), meta.expression, grade === "perfect" ? 1900 : 2300);

  if (prevIntegrity >= 30 && integrity.value < 30) {
    pushToast("结构完整性低于 30% · 完美窗口减半", 2400);
  }

  tiltVal = clamp(tiltVal, -16, 16);
  tilt.value = tiltVal;
  perfectCount.value = perfectTrack;
  shake = Math.max(shake, grade === "perfect" ? 2.2 : grade === "danger" ? 7 : 4.2);
  falling = null;
  canDrop = false;

  if (integrity.value <= 0) {
    startCollapse("integrity");
    return;
  }

  if (Math.abs(tiltVal) >= TILT_LIMIT) {
    spawnTimer = 999;
    tiltGrace = 0.5;
    say("倾角越过临界——结构撑不住了。", "worried", 1800);
    pushToast("倾角越过临界 · 结构失稳", 1500);
  } else {
    spawnTimer = 0.5;
    if (Math.abs(tiltVal) >= 7.5) {
      say("倾角逼近临界。下一层必须回到中心。", "worried", 2200);
      pushToast("倾角警告 · 下一次务必落中心", 1600);
    }
  }
}

function beginMiss(info: ReturnType<typeof contactInfo>) {
  if (!falling) return;
  falling.missed = true;
  canDrop = false;
  playSfx("whoosh", 0.5);
  addText(info.x, Math.max(80, info.y - 30), "MISS", "脱钩", "#ff8a80");
  shake = Math.max(shake, 5);
  say("脱钩了——楼层不在结构上。", "worried", 2200);
}

function startCollapse(why: Reason, edgeBlock?: Falling) {
  if (state.value !== "playing") return;
  state.value = "collapsing";
  collapseReason = why;
  collapseTimer = 0;
  canDrop = false;
  hanging = null;
  spawnTimer = 0;
  tiltGrace = 0;

  const by = baseY();
  const collapseAngle = renderTilt + swayAngle();
  let acc = 0;
  const localDebris: Debris[] = blocks.map((b) => {
    const center = acc + b.h / 2;
    const p = rotateLocal(b.x, -center, collapseAngle);
    acc += b.h;
    return {
      x: baseX() + p.x,
      y: by + p.y,
      w: b.w,
      h: b.h - 2,
      kind: b.kind,
      rot: collapseAngle,
      vx: p.x * 0.9 + rand(-70, 70),
      vy: rand(-150, -20),
      vr: rand(-3.8, 3.8),
      life: 4,
      perfect: b.perfect,
      floor: b.floor,
      cutL: b.cutL,
      cutR: b.cutR,
    };
  });

  if (edgeBlock) {
    localDebris.push({
      x: edgeBlock.x,
      y: edgeBlock.bottom - edgeBlock.h / 2,
      w: edgeBlock.w,
      h: edgeBlock.h - 2,
      kind: edgeBlock.kind,
      rot: 0,
      vx: rand(-50, 50),
      vy: -80,
      vr: rand(-4, 4),
      life: 4,
      perfect: false,
      floor: edgeBlock.floor,
    });
  }

  debris = localDebris;
  for (const d of debris) dust(d.x, d.y, d.w, "#b98d59", 2);
  blocks = [];
  falling = null;
  shake = 26;
  flash = 0.7;
  playSfx("collapse", 0.85);
  if (bgm) bgm.volume = 0.12;
  expression.value = "shock";
  bubble.value = "结构崩解——塔身失稳了。";
  window.clearTimeout(bubbleTimer);
}

function finishGame(why: Reason) {
  if (state.value === "over") return;
  state.value = "over";
  reason.value = why;
  canDrop = false;
  hanging = null;
  falling = null;
  activeEvent.value = null;
  isRecord.value = floors.value > best.value;
  if (isRecord.value) {
    best.value = floors.value;
    saveBest();
  }
  tilt.value = tiltVal;
  expression.value = "cry";
  bubble.value =
    why === "miss" ? "脱钩了。下一座，从中心开始。" : "结构崩解……复盘落点。";
  window.clearTimeout(bubbleTimer);
  if (bgm) bgm.volume = 0.12;
}

function endByMiss() {
  finishGame("miss");
}

/* ------------------------------------------------------------------ */
/* update                                                              */
/* ------------------------------------------------------------------ */

function updateGame(dt: number) {
  if (state.value === "idle") {
    phase += 0.85 * dt;
    renderTilt += (0 - renderTilt) * Math.min(1, dt * 5);
    return;
  }

  if (state.value === "playing") {
    const speed = swingSpeed();
    phase += speed * dt;
    settle = Math.max(0, settle - dt * 5.2);
    goldFlash = Math.max(0, goldFlash - dt * 2.4);
    breatherTime = Math.max(0, breatherTime - dt);
    gearDampTime = Math.max(0, gearDampTime - dt);
    windPhase += dt * 0.55;
    if (cutSlash) {
      cutSlash.life -= dt;
      if (cutSlash.life <= 0) cutSlash = null;
    }

    updateSway(dt);

    if (tiltGrace > 0) {
      tiltGrace -= dt;
      if (tiltGrace <= 0) {
        startCollapse("tilt");
        return;
      }
    }

    if (spawnTimer > 0) {
      spawnTimer -= dt;
      if (spawnTimer <= 0 && !hanging && Math.abs(tiltVal) < TILT_LIMIT && !falling) {
        spawnHanging();
      }
    }

    if (falling) {
      updateFalling(dt);
      // updateFalling 可能触发完整性崩解/边缘失稳，不能让本帧继续按 playing 跑。
      if (state.value !== "playing") return;
    }

    renderTilt += (tiltVal * DEG - renderTilt) * Math.min(1, dt * 10);
    hudAcc += dt;
    if (hudAcc >= 0.06) {
      hudAcc = 0;
      tilt.value = tiltVal;
    }
    return;
  }

  if (state.value === "collapsing") {
    collapseTimer += dt;
    renderTilt += (clamp(tiltVal, -16, 16) * DEG - renderTilt) * Math.min(1, dt * 5);
    if (collapseTimer >= 1.15) finishGame(collapseReason);
    return;
  }

  if (state.value === "over") {
    renderTilt += (clamp(tiltVal, -16, 16) * DEG - renderTilt) * Math.min(1, dt * 3);
  }
}

function updateFalling(dt: number) {
  if (!falling) return;
  const f = falling;
  const ty = f.bottom - f.h / 2;
  const last = f.trail[f.trail.length - 1];
  if (!last || ty - last.y > 11 * S) {
    f.trail.push({ x: f.x, y: ty, rot: f.rot });
    if (f.trail.length > 4) f.trail.shift();
  }
  falling.vy += 2000 * S * dt;
  falling.bottom += falling.vy * dt;
  falling.rot += (0 - falling.rot) * Math.min(1, dt * 9);

  if (!falling.missed) {
    const info = contactInfo(falling.x);
    const top = info.top;
    const support = supportRatio(falling.x, falling.w);
    const triggerY = Math.min(info.y, top.y + 10);
    if (falling.bottom >= triggerY) {
      if (support <= 0.015) {
        beginMiss(info);
      } else if (support < 0.34) {
        tiltVal += Math.sign(info.t || 1) * 4.8;
        tilt.value = tiltVal;
        startCollapse("edge", falling);
        return;
      } else if (falling.bottom >= info.y - 1) {
        land(info);
        return;
      }
    }
  }

  if (falling.bottom > H + 140) {
    if (falling.missed) {
      endByMiss();
    } else {
      falling.missed = true;
      endByMiss();
    }
  }
}

function updateCamera(dt: number) {
  if (state.value === "playing" || state.value === "idle") {
    const target = camTarget();
    cam += (target - cam) * Math.min(1, dt * 3.2);
  }
}

function updateFx(dt: number) {
  for (const p of fx) {
    p.life -= dt;
    if (p.kind === "spark") {
      p.vy += 950 * S * dt;
      p.vx *= 0.99;
    } else if (p.kind === "dust") {
      p.vy -= 8 * dt;
      p.vx *= 0.985;
    } else if (p.kind === "petal") {
      p.vy += 70 * dt;
      p.vx += Math.sin(p.life * 6 + p.rot) * 14 * dt;
    } else {
      p.vy += 240 * dt;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
  }
  fx = fx.filter((p) => p.life > 0);

  for (const w of waves) {
    w.life -= dt;
    w.r = w.maxR * (1 - Math.max(0, w.life) / w.maxLife);
  }
  waves = waves.filter((w) => w.life > 0);

  for (const t of texts) {
    t.life -= dt;
    t.y -= 26 * dt;
  }
  texts = texts.filter((t) => t.life > 0);

  for (const d of debris) {
    d.life -= dt;
    d.vy += 1950 * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.rot += d.vr * dt;
  }
  if (state.value === "over") {
    debris = debris.filter((d) => d.life > 0 && d.y < H + 260);
  }
}

function updateAmbient(dt: number) {
  ambientT += dt;
  for (const p of petals) {
    p.y += p.vy * dt;
    p.x += Math.sin(ambientT * 0.8 + p.phase) * 10 * dt + p.drift * dt;
    p.rot += p.vr * dt;
    if (p.y > H + 24 || p.x < -30 || p.x > W + 30) {
      p.y = -24;
      p.x = rand(0, W);
      p.phase = rand(0, 6.28);
    }
  }
}

function loop(ts: number) {
  const dt = clamp((ts - lastTs) / 1000, 0, 0.04);
  lastTs = ts;

  if (state.value !== "paused") {
    updateAmbient(dt);
    updateGame(dt);
    updateCamera(dt);
    updateFx(dt);
    shake = Math.max(0, shake - dt * 52);
    flash = Math.max(0, flash - dt * 2.2);
  }

  draw();
  raf = requestAnimationFrame(loop);
}

/* ------------------------------------------------------------------ */
/* drawing helpers                                                     */
/* ------------------------------------------------------------------ */

function rr(x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function star(x: number, y: number, r: number, color: string) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.36;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

/** 每种楼板都带一个千咲的物件：档案、弦线、剪刃、星炬、齿轮、礼结。 */
function drawKindMotif(x: number, y: number, w: number, h: number, kind: FloorKind, topFace: number) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.save();

  if (kind === "string") {
    const sx = x + 3 * S;
    const sy = y + h * 0.55;
    ctx.strokeStyle = "rgba(226,86,78,0.78)";
    ctx.lineWidth = 2.2 * S;
    ctx.beginPath();
    ctx.arc(sx, sy, 5 * S, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sx, sy, 2 * S, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(226,86,78,0.36)";
    ctx.lineWidth = 1.2 * S;
    ctx.beginPath();
    ctx.moveTo(sx + 5 * S, sy - 2 * S);
    ctx.bezierCurveTo(x + w * 0.35, y + topFace - 6 * S, x + w * 0.7, y + h - 2 * S, x + w - 4 * S, y + h * 0.55);
    ctx.stroke();
    ctx.fillStyle = "rgba(244,67,54,0.82)";
    ctx.beginPath();
    ctx.arc(x + w - 4 * S, y + h * 0.55, 2.4 * S, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "archive") {
    ctx.strokeStyle = "rgba(232,193,90,0.55)";
    ctx.lineWidth = 1.2 * S;
    ctx.beginPath();
    ctx.moveTo(x + 6 * S, y + topFace + 15 * S);
    ctx.lineTo(x + 6 * S, y + topFace + 5 * S);
    ctx.lineTo(x + 16 * S, y + topFace + 5 * S);
    ctx.moveTo(x + w - 6 * S, y + h - 14 * S);
    ctx.lineTo(x + w - 6 * S, y + h - 5 * S);
    ctx.lineTo(x + w - 16 * S, y + h - 5 * S);
    ctx.stroke();
    const rx = x + w * 0.76;
    ctx.fillStyle = "rgba(198,40,40,0.62)";
    ctx.fillRect(rx, y + topFace + 3 * S, 5 * S, Math.max(2, h - topFace - 6 * S));
    ctx.fillStyle = "rgba(255,215,106,0.4)";
    ctx.fillRect(rx - 1 * S, y + topFace + 3 * S, 1 * S, Math.max(2, h - topFace - 6 * S));
    ctx.strokeStyle = "rgba(243,238,230,0.18)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 2; i++) {
      const ly = y + topFace + (12 + i * 7) * S;
      if (ly < y + h - 5 * S) {
        ctx.beginPath();
        ctx.moveTo(x + w * 0.12, ly);
        ctx.lineTo(x + w * 0.58, ly);
        ctx.stroke();
      }
    }
  } else if (kind === "scissor") {
    ctx.beginPath();
    ctx.moveTo(x + w - 2 * S, y + h * 0.36);
    ctx.lineTo(x + w + 13 * S, y + h * 0.5);
    ctx.lineTo(x + w - 2 * S, y + h * 0.64);
    ctx.closePath();
    const blade = ctx.createLinearGradient(x + w, y, x + w + 13 * S, y + h);
    blade.addColorStop(0, "#f4f7ff");
    blade.addColorStop(0.55, "#9aa3b5");
    blade.addColorStop(1, "#4a5160");
    ctx.fillStyle = blade;
    ctx.fill();
    ctx.strokeStyle = "rgba(10,9,14,0.85)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.strokeStyle = "rgba(226,60,54,0.85)";
    ctx.lineWidth = 2 * S;
    ctx.beginPath();
    ctx.arc(x - 6 * S, y + h * 0.38, 5 * S, -0.9, 1.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x - 6 * S, y + h * 0.62, 5 * S, Math.PI - 1.2, Math.PI + 0.9);
    ctx.stroke();
    ctx.strokeStyle = "rgba(207,214,228,0.42)";
    ctx.lineWidth = 1 * S;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.24, y + h * 0.26);
    ctx.lineTo(x + w * 0.66, y + h * 0.74);
    ctx.moveTo(x + w * 0.24, y + h * 0.74);
    ctx.lineTo(x + w * 0.66, y + h * 0.26);
    ctx.stroke();
  } else if (kind === "star") {
    star(cx, cy, 7 * S, "rgba(255,215,106,0.9)");
    star(cx, cy, 3.2 * S, "rgba(255,246,220,0.9)");
    ctx.strokeStyle = "rgba(255,215,106,0.4)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.2, cy);
    ctx.lineTo(x + w * 0.34, cy);
    ctx.moveTo(x + w * 0.66, cy);
    ctx.lineTo(x + w * 0.8, cy);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,215,106,0.7)";
    ctx.beginPath();
    ctx.moveTo(x - 2 * S, cy - 4 * S);
    ctx.lineTo(x + 4 * S, cy);
    ctx.lineTo(x - 2 * S, cy + 4 * S);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + w + 2 * S, cy - 4 * S);
    ctx.lineTo(x + w - 4 * S, cy);
    ctx.lineTo(x + w + 2 * S, cy + 4 * S);
    ctx.closePath();
    ctx.fill();
  } else if (kind === "gear") {
    ctx.fillStyle = "rgba(201,160,106,0.5)";
    const teeth = Math.max(3, Math.floor(w / (18 * S)));
    for (let i = 0; i < teeth; i++) {
      const tx = x + (w * (i + 0.5)) / teeth - 3 * S;
      ctx.fillRect(tx, y - 3 * S, 6 * S, 4 * S);
      ctx.fillRect(tx, y + h - 1 * S, 6 * S, 4 * S);
    }
    const r = Math.min(9 * S, h * 0.3);
    ctx.strokeStyle = "rgba(232,193,90,0.62)";
    ctx.lineWidth = 1.6 * S;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r * 0.45, cy + Math.sin(a) * r * 0.45);
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(232,193,90,0.9)";
    ctx.beginPath();
    ctx.arc(cx, cy, 2.2 * S, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "bow") {
    const bx = x + w / 2;
    const by = y + h * 0.54;
    ctx.fillStyle = "rgba(198,40,40,0.82)";
    ctx.beginPath();
    ctx.ellipse(bx - 8 * S, by, 7 * S, 4.5 * S, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(bx + 8 * S, by, 7 * S, 4.5 * S, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,215,106,0.88)";
    ctx.beginPath();
    ctx.arc(bx, by, 2.6 * S, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(226,60,54,0.68)";
    ctx.lineWidth = 1.6 * S;
    ctx.beginPath();
    ctx.moveTo(bx, by + 2 * S);
    ctx.lineTo(bx - 7 * S, by + 14 * S);
    ctx.moveTo(bx, by + 2 * S);
    ctx.lineTo(bx + 7 * S, by + 14 * S);
    ctx.stroke();
  }

  ctx.restore();
}

function drawBlockFace(
  x: number,
  y: number,
  w: number,
  h: number,
  opt: {
    perfect?: boolean;
    hanging?: boolean;
    floor?: number;
    kind?: FloorKind;
    cutL?: number;
    cutR?: number;
  } = {},
) {
  if (w <= 1 || h <= 1) return;
  const topFace = Math.min(6 * S, h * 0.22);
  const spec = opt.kind ? FLOOR_SPECS[opt.kind] : null;
  const cutL = clamp(opt.cutL ?? 0, 0, MAX_CUT_SIDE);
  const cutR = clamp(opt.cutR ?? 0, 0, MAX_CUT_SIDE);
  const cutting = cutL + cutR > 0.001;
  const fx = x + w * cutL;
  const fw = Math.max(1, w * (1 - cutL - cutR));
  ctx.save();
  if (cutting) {
    // 这段裁剪必须有独立的 save/restore；否则最后会多 pop 一次，把外层
    // 调用者的变换和 fillStyle 一并弹掉，后续楼层会变成黑色透明块。
    ctx.save();
    ctx.beginPath();
    ctx.rect(fx, y - 1, fw, h + 2);
    ctx.clip();
  }

  if (!opt.hanging) {
    ctx.fillStyle = "rgba(0,0,0,0.34)";
    rr(x + 5 * S, y + 6 * S, w, h, 2);
    ctx.fill();
  }

  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, "#282631");
  grad.addColorStop(0.26, "#191821");
  grad.addColorStop(1, "#09080d");
  ctx.fillStyle = grad;
  rr(x, y, w, h, Math.min(2.5 * S, 4));
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.85)";
  ctx.lineWidth = 1;
  ctx.stroke();

  const tg = ctx.createLinearGradient(0, y, 0, y + topFace);
  tg.addColorStop(0, opt.perfect ? "#f8d98f" : spec ? spec.accent : "#5a5464");
  tg.addColorStop(1, opt.perfect ? "#9b6626" : spec ? "#1b1720" : "#26232e");
  ctx.fillStyle = tg;
  ctx.fillRect(x + 1, y + 1, w - 2, topFace);

  ctx.fillStyle = opt.perfect ? "#ffd76a" : spec ? spec.accent : "rgba(218,170,90,0.55)";
  ctx.fillRect(x + 1, y, w - 2, 1);
  ctx.fillStyle = "rgba(198,40,40,0.65)";
  ctx.fillRect(x + 1, y + topFace + 1, w - 2, 1);

  ctx.fillStyle = "rgba(150,142,165,0.25)";
  ctx.fillRect(x + 1, y + topFace + 3, Math.max(1, 1.2 * S), Math.max(1, h - topFace - 5));
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.fillRect(x + w - Math.max(1, 1.5 * S), y + topFace + 3, Math.max(1, 1.5 * S), Math.max(1, h - topFace - 5));

  if (h > 17 * S) {
    const count = w > 128 * S ? 3 : 2;
    const winW = 10 * S;
    const winH = Math.max(2.4, 3.6 * S);
    const free = w - 24 * S;
    const gapW = count > 1 ? (free - count * winW) / (count - 1) : 0;
    for (let i = 0; i < count; i++) {
      const wx = x + 12 * S + i * (winW + gapW);
      const wy = y + h * 0.54;
      ctx.fillStyle = i === 1 ? "rgba(255,190,130,0.72)" : "rgba(198,40,40,0.62)";
      ctx.fillRect(wx, wy, winW, winH);
      ctx.fillStyle = i === 1 ? "rgba(255,226,180,0.55)" : "rgba(255,120,100,0.3)";
      ctx.fillRect(wx, wy, winW, 1);
    }
  }

  ctx.strokeStyle = "rgba(198,40,40,0.34)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 8 * S, y + h - 5 * S);
  ctx.lineTo(x + w - 8 * S, y + h - 5 * S);
  ctx.stroke();
  ctx.fillStyle = "rgba(232,193,90,0.7)";
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h - 5 * S, 1.5 * S, 0, Math.PI * 2);
  ctx.fill();

  if (spec && opt.kind) {
    drawKindMotif(x, y, w, h, opt.kind, topFace);
    if (w > 76 * S) {
      ctx.font = `${Math.max(6, 7 * S)}px ${MONO}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = spec.accent;
      ctx.globalAlpha = 0.62;
      ctx.fillText(spec.label, x + 7 * S, y + topFace + 8 * S);
      ctx.globalAlpha = 1;
      if (opt.hanging) {
        // 把下一层的被动直接写在吊起的楼板正面，玩家不用背表。
        ctx.font = `${Math.max(6, 7 * S)}px ${SERIF}`;
        ctx.fillStyle = spec.accent;
        ctx.globalAlpha = 0.72;
        ctx.fillText(spec.effect, x + 7 * S, y + topFace + 17.5 * S);
        ctx.globalAlpha = 1;
      }
    }
  }

  if (opt.perfect) star(x + w / 2, y + h * 0.3, 4.4 * S, "#ffd76a");

  if (opt.floor && opt.floor % 5 === 0 && w > 90 * S) {
    ctx.font = `${Math.max(7, 8 * S)}px ${MONO}`;
    ctx.fillStyle = "rgba(255,215,150,0.48)";
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";
    ctx.fillText(String(opt.floor).padStart(2, "0"), x + w - 7 * S, y + h - 7 * S);
  }

  if (grainPattern) {
    ctx.globalAlpha = 0.1;
    ctx.fillStyle = grainPattern;
    ctx.fillRect(x, y, w, h);
    ctx.globalAlpha = 1;
  }

  if (opt.hanging) {
    ctx.strokeStyle = "rgba(244,92,82,0.65)";
    ctx.lineWidth = 1.4;
    rr(x, y, w, h, 3);
    ctx.stroke();
    ctx.save();
    ctx.shadowColor = "#c62828";
    ctx.shadowBlur = 20 * S;
    ctx.strokeStyle = "rgba(244,92,82,0.24)";
    ctx.stroke();
    ctx.restore();
  }

  if (cutting) {
    ctx.restore();
    const leftW = w * cutL;
    const rightW = w * cutR;
    ctx.save();
    ctx.fillStyle = "rgba(4,3,7,0.68)";
    if (leftW > 0) ctx.fillRect(x, y, leftW, h);
    if (rightW > 0) ctx.fillRect(fx + fw, y, rightW, h);
    ctx.strokeStyle = "rgba(255,77,77,0.34)";
    ctx.lineWidth = 1;
    const hatch = (hx: number, hw: number) => {
      if (hw <= 0) return;
      ctx.save();
      ctx.beginPath();
      ctx.rect(hx, y, hw, h);
      ctx.clip();
      ctx.beginPath();
      for (let i = -h; i < hw + h; i += 7 * S) {
        ctx.moveTo(hx + i, y + h);
        ctx.lineTo(hx + i + h, y);
      }
      ctx.stroke();
      ctx.restore();
    };
    hatch(x, leftW);
    hatch(fx + fw, rightW);
    ctx.strokeStyle = "rgba(255,90,80,0.9)";
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4 * S, 3 * S]);
    ctx.beginPath();
    if (leftW > 0) {
      ctx.moveTo(fx, y);
      ctx.lineTo(fx, y + h);
    }
    if (rightW > 0) {
      ctx.moveTo(fx + fw, y);
      ctx.lineTo(fx + fw, y + h);
    }
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawRail() {
  ctx.save();
  ctx.strokeStyle = "rgba(12,9,16,0.9)";
  ctx.lineWidth = 7 * S;
  ctx.beginPath();
  ctx.moveTo(12, railY);
  ctx.lineTo(W - 12, railY);
  ctx.stroke();

  ctx.strokeStyle = "rgba(198,40,40,0.32)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(12, railY + 1);
  ctx.lineTo(W - 12, railY + 1);
  ctx.stroke();

  ctx.strokeStyle = "rgba(120,95,55,0.4)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(26, 0);
  ctx.lineTo(26, railY + 26);
  ctx.moveTo(W - 26, 0);
  ctx.lineTo(W - 26, railY + 26);
  ctx.stroke();

  const tw = 66 * S;
  const th = 20 * S;
  const tx = W / 2 - tw / 2;
  const ty = railY - th / 2;
  ctx.fillStyle = "#121019";
  rr(tx, ty, tw, th, 3);
  ctx.fill();
  ctx.strokeStyle = "rgba(215,165,76,0.5)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = "#0a090e";
  for (const dx of [tw * 0.24, tw * 0.76]) {
    ctx.beginPath();
    ctx.arc(tx + dx, railY + th / 2 - 1, 3.6 * S, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(215,165,76,0.5)";
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(198,40,40,0.8)";
  ctx.beginPath();
  ctx.arc(W / 2, railY, 2.6 * S, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.shadowColor = "rgba(198,40,40,0.7)";
  ctx.shadowBlur = 16 * S;
  ctx.strokeStyle = "rgba(232,193,90,0.85)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(W / 2, pivotY, 7 * S, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = "#0b0910";
  ctx.beginPath();
  ctx.arc(W / 2, pivotY, 3.4 * S, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGround() {
  const by = baseY();
  if (by > H + 180) return;
  const glow = ctx.createRadialGradient(baseX(), by, 8, baseX(), by, 280 * S);
  glow.addColorStop(0, "rgba(198,40,40,0.22)");
  glow.addColorStop(0.5, "rgba(120,25,35,0.08)");
  glow.addColorStop(1, "rgba(120,25,35,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(baseX() - 300 * S, by - 280 * S, 600 * S, 480 * S);

  ctx.fillStyle = "rgba(7,5,10,0.92)";
  ctx.beginPath();
  ctx.ellipse(baseX(), by + 10 * S, 196 * S, 32 * S, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(198,40,40,0.36)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(baseX(), by + 10 * S, 162 * S, 24 * S, 0, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,215,120,0.2)";
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const x1 = baseX() + Math.cos(a) * 178 * S;
    const y1 = by + 10 * S + Math.sin(a) * 28 * S;
    const x2 = baseX() + Math.cos(a) * 188 * S;
    const y2 = by + 10 * S + Math.sin(a) * 30 * S;
    ctx.strokeStyle = i % 3 === 0 ? "rgba(232,193,90,0.45)" : "rgba(198,40,40,0.3)";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
}

function drawTower() {
  if (!blocks.length) return;
  const by = baseY();
  ctx.save();
  ctx.translate(baseX(), by);
  // 整塔共用一个摆角，不再是每层各偏一段，视觉上是一整栋楼在摇。
  ctx.rotate(renderTilt + swayAngle());

  const h = towerHeight();
  const glow = ctx.createLinearGradient(0, 0, 0, -h);
  glow.addColorStop(0, "rgba(198,40,40,0.18)");
  glow.addColorStop(0.6, "rgba(198,40,40,0.06)");
  glow.addColorStop(1, "rgba(198,40,40,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(-baseW * 1.2, -h, baseW * 2.4, h + 10);

  let acc = 0;
  ctx.save();
  ctx.translate(6 * S, 8 * S);
  ctx.fillStyle = "rgba(0,0,0,0.32)";
  for (const b of blocks) {
    const cut = cutInfo(b);
    const bx = b.x - b.w / 2 + b.w * cut.cutL;
    ctx.fillRect(bx, -acc - b.h + 1, cut.usable, b.h - 2);
    acc += b.h;
  }
  ctx.restore();

  acc = 0;
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    const cut = cutInfo(b);
    const bx = b.x - b.w / 2 + b.w * cut.cutL;
    const dip =
      i === blocks.length - 1 && settle > 0 ? Math.sin(settle * Math.PI) * 2.2 * S : 0;
    drawBlockFace(b.x - b.w / 2, -acc - b.h + 1 + dip, b.w, b.h - 2, {
      perfect: b.perfect,
      floor: b.floor,
      kind: b.kind,
      cutL: cut.cutL,
      cutR: cut.cutR,
    });
    if (i > 0 && i % 4 === 0) {
      ctx.strokeStyle = "rgba(198,40,40,0.28)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(bx + 4, -acc + 2);
      ctx.lineTo(bx + cut.usable - 4, -acc + 2);
      ctx.stroke();
    }
    acc += b.h;
  }

  ctx.restore();
}

function drawHanging() {
  if (!hanging) return;
  const g = hangGeom();
  const hookW = 46 * S;
  const hookH = 64 * S;
  const anchorX = g.px - Math.sin(g.theta) * (hookH - 5);
  const anchorY = g.py - Math.cos(g.theta) * (hookH - 5);

  ctx.save();
  ctx.strokeStyle = "rgba(18,10,12,0.8)";
  ctx.lineWidth = 2.6 * S;
  ctx.beginPath();
  ctx.moveTo(W / 2, pivotY);
  ctx.lineTo(anchorX, anchorY);
  ctx.stroke();

  ctx.save();
  ctx.shadowColor = "rgba(198,40,40,0.55)";
  ctx.shadowBlur = 8 * S;
  ctx.strokeStyle = "rgba(226,86,78,0.8)";
  ctx.lineWidth = 1.2 * S;
  ctx.beginPath();
  ctx.moveTo(W / 2, pivotY);
  ctx.lineTo(anchorX, anchorY);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(g.px, g.py);
  ctx.rotate(-g.theta);

  ctx.strokeStyle = "rgba(215,165,76,0.4)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, -hookH * 0.55);
  ctx.lineTo(-g.w / 2 + 8 * S, -2);
  ctx.moveTo(0, -hookH * 0.55);
  ctx.lineTo(g.w / 2 - 8 * S, -2);
  ctx.stroke();

  if (hookImg.complete && hookImg.naturalWidth) {
    ctx.drawImage(hookImg, -hookW / 2, -hookH + 5, hookW, hookH);
  }

  drawBlockFace(-g.w / 2, 0, g.w, g.h - 2, {
    hanging: true,
    floor: blocks.length + 1,
    kind: hanging.kind,
  });

  ctx.fillStyle = "rgba(232,193,90,0.9)";
  ctx.beginPath();
  ctx.arc(0, 2, 3.2 * S, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.restore();
}

function drawCutSlash() {
  if (!cutSlash) return;
  const k = 1 - clamp(cutSlash.life / cutSlash.maxLife, 0, 1);
  const alpha = 1 - k;
  ctx.save();
  ctx.translate(cutSlash.x, cutSlash.y);
  ctx.rotate(cutSlash.angle);
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = alpha;

  ctx.strokeStyle = "#ffe6a8";
  ctx.lineWidth = 2.6 * S;
  ctx.shadowColor = "rgba(255,215,106,0.9)";
  ctx.shadowBlur = 18 * S;
  ctx.beginPath();
  ctx.moveTo((-46 - k * 14) * S, 11 * S);
  ctx.lineTo((46 + k * 14) * S, -11 * S);
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.strokeStyle = "rgba(226,60,54,0.9)";
  ctx.lineWidth = 1.6 * S;
  ctx.beginPath();
  ctx.moveTo(-4 * S, 2 * S);
  ctx.bezierCurveTo(-18 * S, -15 * S, (-35 - k * 8) * S, 16 * S, (-48 - k * 10) * S, 2 * S);
  ctx.moveTo(4 * S, -2 * S);
  ctx.bezierCurveTo(18 * S, 15 * S, (35 + k * 8) * S, -16 * S, (48 + k * 10) * S, -2 * S);
  ctx.stroke();

  ctx.globalAlpha = alpha * 0.8;
  ctx.fillStyle = "#fff2c8";
  for (let i = 0; i < 3; i++) {
    const a = -0.7 + i * 0.7;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 18 * S, Math.sin(a) * 8 * S, (1.4 + i * 0.5) * S, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFalling() {
  if (!falling) return;
  const f = falling;
  const cy = f.bottom - f.h / 2;

  ctx.save();
  for (let i = 0; i < f.trail.length; i++) {
    const p = f.trail[i];
    const alpha = ((i + 1) / (f.trail.length + 1)) * 0.12;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = alpha;
    drawBlockFace(-f.w / 2, -f.h / 2, f.w, f.h - 2, { kind: f.kind, floor: f.floor });
    ctx.restore();
  }

  const streak = ctx.createLinearGradient(f.x, cy - f.h * 2.4, f.x, cy + f.h);
  streak.addColorStop(0, "rgba(255,215,106,0)");
  streak.addColorStop(0.55, "rgba(255,215,106,0.15)");
  streak.addColorStop(1, "rgba(198,40,40,0)");
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = streak;
  ctx.fillRect(f.x - f.w * 0.16, cy - f.h * 2.4, f.w * 0.32, f.h * 3.4);
  ctx.restore();

  ctx.save();
  ctx.translate(f.x, cy);
  ctx.rotate(f.rot);
  drawBlockFace(-f.w / 2, -f.h / 2, f.w, f.h - 2, { kind: f.kind, floor: f.floor });
  ctx.strokeStyle = "rgba(255,215,106,0.45)";
  ctx.lineWidth = 1.1 * S;
  rr(-f.w / 2, -f.h / 2, f.w, f.h - 2, 2.5);
  ctx.stroke();

  ctx.strokeStyle = "rgba(226,60,54,0.7)";
  ctx.lineWidth = 1.3 * S;
  ctx.beginPath();
  ctx.moveTo(-2 * S, -f.h / 2 + 1);
  ctx.bezierCurveTo(-12 * S, -f.h / 2 - 10 * S, 10 * S, -f.h / 2 - 18 * S, 4 * S, -f.h / 2 - 26 * S);
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

function drawDebris() {
  for (const d of debris) {
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(d.rot);
    ctx.globalAlpha = clamp(d.life / 1.4, 0, 1);
    drawBlockFace(-d.w / 2, -d.h / 2, d.w, d.h, {
      perfect: d.perfect,
      floor: d.floor,
      kind: d.kind,
      cutL: d.cutL,
      cutR: d.cutR,
    });
    ctx.restore();
  }
}

function drawPetals(front: boolean) {
  if (!petalImg.complete || !petalImg.naturalWidth) return;
  for (const p of petals) {
    if (p.front !== front) continue;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = p.alpha;
    ctx.drawImage(petalImg, (-16 * p.scale) / 2, (-32 * p.scale) / 2, 16 * p.scale, 32 * p.scale);
    ctx.restore();
  }
}

function drawFx() {
  for (const p of fx) {
    const a = clamp(p.life / p.maxLife, 0, 1);
    if (p.kind === "dust" && dustImg.complete) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = a * 0.5;
      ctx.drawImage(dustImg, p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      ctx.restore();
    } else if (p.kind === "spark") {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = a;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.025, p.y - p.vy * 0.025);
      ctx.stroke();
      ctx.restore();
    } else if (p.kind === "petal" && petalImg.complete) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = a * 0.9;
      ctx.drawImage(petalImg, -p.size / 2, -p.size / 2, p.size, p.size);
      ctx.restore();
    } else {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = a;
      star(p.x, p.y, p.size, p.color);
      ctx.restore();
    }
  }

  for (const w of waves) {
    const a = clamp(w.life / w.maxLife, 0, 1);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = a * 0.6;
    ctx.strokeStyle = w.color;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(w.x, w.y, w.r, w.r * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const t of texts) {
    const a = clamp(t.life / t.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.shadowColor = "rgba(0,0,0,0.8)";
    ctx.shadowBlur = 8;
    ctx.fillStyle = t.color;
    ctx.font = `600 ${Math.max(15, 20 * S)}px ${MONO}`;
    ctx.fillText(t.main, t.x, t.y);
    ctx.font = `${Math.max(8, 9 * S)}px ${MONO}`;
    ctx.fillStyle = "rgba(243,238,230,0.7)";
    ctx.fillText(t.sub, t.x, t.y + 13 * S);
    ctx.restore();
  }
}

function draw() {
  if (!ctx || W <= 0 || H <= 0) return;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.clearRect(0, 0, W, H);

  if (grainImg.complete && grainImg.naturalWidth && !grainPattern) {
    grainPattern = ctx.createPattern(grainImg, "repeat");
  }

  const sx = shake > 0 ? rand(-shake, shake) : 0;
  const sy = shake > 0 ? rand(-shake, shake) * 0.55 : 0;

  ctx.save();
  ctx.translate(sx, sy);

  drawPetals(false);
  drawRail();
  drawGround();
  drawTower();
  drawDebris();
  drawCutSlash();
  drawFalling();
  drawHanging();
  drawPetals(true);
  drawFx();

  ctx.restore();

  if (flash > 0) {
    ctx.fillStyle = `rgba(198,40,40,${flash * 0.3})`;
    ctx.fillRect(0, 0, W, H);
  }
  if (goldFlash > 0) {
    ctx.save();
    ctx.globalAlpha = goldFlash * 0.1;
    ctx.fillStyle = flashColor;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ */
/* resize / input / lifecycle                                          */
/* ------------------------------------------------------------------ */

function resize() {
  const stage = stageRef.value;
  const canvas = canvasRef.value;
  if (!stage || !canvas) return;
  const rect = stage.getBoundingClientRect();
  const oldW = W;
  const oldH = H;
  W = Math.max(1, rect.width);
  H = Math.max(1, rect.height);
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(W * DPR);
  canvas.height = Math.round(H * DPR);
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;

  const oldS = S;
  S = clamp(W / 900, 0.68, 1.08);
  floorH = 36 * S;
  baseW = 166 * S;
  const k = oldS > 0 ? S / oldS : 1;
  const kx = oldW > 0 ? W / oldW : 1;
  const ky = oldH > 0 ? H / oldH : 1;
  const mapX = (x: number) => (x - oldW / 2) * kx + W / 2;
  // 即使 S 被 clamp 限制住，W/H 也可能变化；瞬态对象仍需要跟着缩放。
  if (
    oldW > 0 &&
    oldH > 0 &&
    (Math.abs(S - oldS) > 0.001 ||
      Math.abs(W / oldW - 1) > 0.001 ||
      Math.abs(H / oldH - 1) > 0.001)
  ) {
    for (const b of blocks) {
      b.x *= k;
      b.w = widthFor(b.floor, b.kind);
      b.h = heightFor(b.floor, b.kind);
    }
    cam *= ky;
    shake *= k;
    if (hanging) {
      hanging.w = widthFor(blocks.length + 1, hanging.kind);
      hanging.h = heightFor(blocks.length + 1, hanging.kind);
    }
    if (falling) {
      falling.x = mapX(falling.x);
      falling.bottom *= ky;
      falling.w *= k;
      falling.h *= k;
      falling.vy *= k;
      for (const p of falling.trail) {
        p.x = mapX(p.x);
        p.y *= ky;
      }
    }
    if (cutSlash) {
      cutSlash.x = mapX(cutSlash.x);
      cutSlash.y *= ky;
    }
    for (const d of debris) {
      d.x = mapX(d.x);
      d.y *= ky;
      d.w *= k;
      d.h *= ky;
      d.vx *= k;
      d.vy *= ky;
    }
    for (const p of fx) {
      p.x = mapX(p.x);
      p.y *= ky;
      p.vx *= k;
      p.vy *= ky;
      p.size *= k;
    }
    for (const t of texts) {
      t.x = mapX(t.x);
      t.y *= ky;
    }
    for (const w of waves) {
      w.x = mapX(w.x);
      w.y *= ky;
      w.r *= k;
      w.maxR *= k;
    }
    initPetals();
  }

  railY = Math.max(86, H * 0.1);
  pivotY = railY + 14;
  topTargetY = H * 0.6;
  gap = clamp(H * 0.25, 160, 210);

  const c = canvas.getContext("2d");
  if (c) ctx = c;

  if (!petals.length) initPetals();
  if (!blocks.length) {
    const kind = floorKindFor(1);
    blocks = [{ x: 0, w: widthFor(1, kind), h: heightFor(1, kind), kind, floor: 1, perfect: false }];
  }
  grainPattern = null;
}

function initPetals() {
  const count = W < 620 ? 10 : 20;
  petals = [];
  for (let i = 0; i < count; i++) {
    petals.push({
      x: rand(0, W),
      y: rand(0, H),
      vy: rand(8, 26),
      drift: rand(-9, 9),
      rot: rand(0, 6.28),
      vr: rand(-0.7, 0.7),
      scale: rand(0.55, 1.25),
      alpha: rand(0.18, 0.55),
      phase: rand(0, 6.28),
      front: Math.random() > 0.62,
    });
  }
}

function onStagePointer(e: PointerEvent) {
  if (rankingOpen.value) return;
  if (isInteractive(e.target)) return;
  if (state.value !== "playing") return;
  e.preventDefault();
  drop();
}

function onKey(e: KeyboardEvent) {
  if (rankingOpen.value) {
    if (e.code === "Escape") {
      e.preventDefault();
      closeRanking();
    }
    return;
  }
  if (e.code === "Space" || e.code === "ArrowDown") {
    if (state.value === "idle") {
      e.preventDefault();
      startGame();
      return;
    }
    if (state.value === "playing") {
      e.preventDefault();
      if (!e.repeat) drop();
      return;
    }
    if (state.value === "paused") {
      e.preventDefault();
      resumeGame();
      return;
    }
  }

  if (e.code === "Enter" && state.value === "idle") {
    e.preventDefault();
    startGame();
    return;
  }

  if (e.code === "Escape" || e.code === "KeyP") {
    if (state.value === "playing") {
      e.preventDefault();
      pauseGame();
    } else if (state.value === "paused") {
      e.preventDefault();
      resumeGame();
    }
    return;
  }

  if (e.code === "KeyM") {
    toggleSound();
  }
}

function onVisibility() {
  if (document.hidden && state.value === "playing") pauseGame();
}

function preloadChibi() {
  (["calm", "focus", "happy", "worried", "shock", "proud", "cry"] as Expression[]).forEach((e) => {
    const img = new Image();
    img.src = chibiSrc(e);
  });
}

onMounted(() => {
  loadBest();
  try {
    nickname.value = localStorage.getItem(NICKNAME_KEY) ?? "";
  } catch {
    nickname.value = "";
  }
  initAudio();
  preloadChibi();
  resize();
  resetGame(true);
  window.addEventListener("resize", resize);
  window.addEventListener("keydown", onKey);
  document.addEventListener("visibilitychange", onVisibility);
  lastTs = performance.now();
  raf = requestAnimationFrame(loop);
});

onBeforeUnmount(() => {
  cancelAnimationFrame(raf);
  window.removeEventListener("resize", resize);
  window.removeEventListener("keydown", onKey);
  document.removeEventListener("visibilitychange", onVisibility);
  window.clearTimeout(bubbleTimer);
  window.clearTimeout(toastTimer);
  stopBgm();
  if (bgm) {
    bgm.src = "";
    bgm = null;
  }
});
</script>

<style scoped lang="scss">
.chisa-stack {
  --ink: #07060a;
  --ink-soft: #0d0a10;
  --red: #c62828;
  --red-bright: #f44336;
  --red-deep: #8e0000;
  --gold: #ffd76a;
  --paper: #f3eee6;
  --muted: rgba(243, 238, 230, 0.56);
  --line: rgba(198, 40, 40, 0.28);
  --serif: "Noto Serif SC", "Source Han Serif SC", "Songti SC", "STSong", "SimSun", serif;
  --mono: "Consolas", "SFMono-Regular", "Cascadia Mono", monospace;
  position: fixed;
  top: 80px;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 1;
  overflow: hidden;
  background: #060409;
  color: var(--paper);
  font-family: var(--serif);
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

.stage {
  position: absolute;
  inset: 0;
  overflow: hidden;
  touch-action: none;
  cursor: crosshair;

  &.is-idle {
    cursor: default;
  }

  &.is-over {
    cursor: default;
  }
}

.stage-bg,
.stage-glow,
.stage-canvas,
.stage-grain,
.stage-scan,
.stage-vignette {
  position: absolute;
  inset: 0;
}

.stage-bg {
  z-index: 0;
  background-image:
    linear-gradient(180deg, rgba(3, 3, 7, 0.25) 0%, rgba(3, 3, 7, 0) 32%, rgba(3, 3, 7, 0.5) 100%),
    url("/gameRes/bg-academy.svg");
  background-size: cover;
  background-position: 50% 44%;
  background-repeat: no-repeat;
  filter: saturate(1.02) brightness(0.96);
  transform: scale(1.01);
}

.stage-glow {
  z-index: 1;
  pointer-events: none;
  background:
    radial-gradient(ellipse at 50% 62%, rgba(198, 40, 40, 0.16) 0%, rgba(198, 40, 40, 0) 52%),
    linear-gradient(180deg, rgba(3, 3, 7, 0.25) 0%, transparent 20%, transparent 78%, rgba(3, 3, 7, 0.55) 100%);
}

.stage-canvas {
  z-index: 2;
  width: 100%;
  height: 100%;
  display: block;
}

.stage-fade {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 2;
  height: 170px;
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.7s ease;
  background: linear-gradient(180deg, rgba(8, 7, 12, 0) 0%, rgba(8, 7, 12, 0.55) 46%, rgba(8, 7, 12, 0.95) 100%);

  &.show {
    opacity: 1;
  }
}

.stage-grain {
  z-index: 3;
  pointer-events: none;
  background-image: url("/gameRes/floor-grain.png");
  background-repeat: repeat;
  opacity: 0.055;
  mix-blend-mode: overlay;
}

.stage-scan {
  z-index: 4;
  pointer-events: none;
  opacity: 0.28;
  background: repeating-linear-gradient(
    0deg,
    rgba(255, 255, 255, 0.035) 0,
    rgba(255, 255, 255, 0.035) 1px,
    transparent 1px,
    transparent 4px
  );
}

.stage-vignette {
  z-index: 5;
  pointer-events: none;
  background:
    radial-gradient(ellipse at 50% 46%, transparent 38%, rgba(0, 0, 0, 0.55) 100%),
    linear-gradient(180deg, rgba(0, 0, 0, 0.32) 0%, transparent 16%);
}

.stage.is-danger::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 6;
  pointer-events: none;
  box-shadow: inset 0 0 150px rgba(198, 40, 40, 0.38);
  animation: dangerPulse 1.35s ease-in-out infinite;
}

/* ------------------------------------------------------------------ */
/* HUD                                                                 */
/* ------------------------------------------------------------------ */

.hud {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 50;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
  padding: 16px clamp(14px, 2.4vw, 34px) 28px;
  pointer-events: none;
  background: linear-gradient(180deg, rgba(4, 3, 7, 0.82) 0%, rgba(4, 3, 7, 0.4) 55%, rgba(4, 3, 7, 0) 100%);
}

.brand {
  display: flex;
  align-items: center;
  gap: 11px;
  min-width: 0;
  pointer-events: none;
  transition: opacity 0.35s ease;

  &::after {
    content: "";
    width: 54px;
    height: 1px;
    margin-left: 6px;
    background: linear-gradient(90deg, var(--line), transparent);
  }
}

.brand-crest {
  width: 38px;
  height: 38px;
  flex: none;
  filter: drop-shadow(0 0 10px rgba(198, 40, 40, 0.35));
}

.brand-text {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.brand-cn {
  font-size: 17px;
  font-weight: 600;
  letter-spacing: 0.22em;
  white-space: nowrap;
}

.brand-en {
  font-family: var(--mono);
  font-size: 8px;
  letter-spacing: 0.18em;
  color: var(--muted);
  white-space: nowrap;
}

.metrics {
  display: flex;
  align-items: flex-end;
  gap: clamp(16px, 2.6vw, 34px);
  margin-left: auto;
  margin-right: clamp(10px, 2vw, 26px);
  padding-top: 2px;
  transition: opacity 0.35s ease;
}

.metric {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
}

.metric-label {
  font-family: var(--mono);
  font-size: 8px;
  letter-spacing: 0.2em;
  color: rgba(243, 238, 230, 0.42);
}

.metric-value {
  font-family: var(--serif);
  font-size: clamp(19px, 2vw, 26px);
  line-height: 1;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--paper);

  i {
    margin-left: 3px;
    font-family: var(--mono);
    font-style: normal;
    font-size: 9px;
    color: var(--red-bright);
    opacity: 0.8;
  }
}

.metric--best .metric-value {
  color: var(--gold);
  text-shadow: 0 0 14px rgba(255, 215, 106, 0.25);

  i {
    color: rgba(255, 215, 106, 0.7);
  }
}

.hud-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  pointer-events: auto;
}

.icon-btn {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  padding: 0;
  color: rgba(243, 238, 230, 0.72);
  background: rgba(8, 6, 11, 0.55);
  border: 1px solid rgba(198, 40, 40, 0.3);
  clip-path: polygon(0 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%);
  cursor: pointer;
  transition: color 0.2s ease, border-color 0.2s ease, background 0.2s ease;

  &:hover {
    color: #fff;
    border-color: rgba(244, 67, 54, 0.7);
    background: rgba(198, 40, 40, 0.16);
  }

  &:focus-visible {
    outline: 1px solid var(--gold);
    outline-offset: 3px;
  }
}

.stage.is-idle .brand,
.stage.is-idle .metrics {
  opacity: 0;
  visibility: hidden;
}

.stage.is-idle .hud {
  background: none;
}

/* ------------------------------------------------------------------ */
/* tilt gauge                                                          */
/* ------------------------------------------------------------------ */

.tilt-panel {
  position: absolute;
  left: clamp(10px, 2vw, 30px);
  top: 50%;
  z-index: 16;
  width: 148px;
  transform: translateY(-46%);
  padding: 12px 0 12px 14px;
  border-left: 1px solid rgba(198, 40, 40, 0.35);
  background: linear-gradient(90deg, rgba(6, 5, 9, 0.68), rgba(6, 5, 9, 0) 92%);
  pointer-events: none;
  transition: border-color 0.25s ease;

  &.danger {
    border-left-color: var(--red-bright);

    .tilt-read b,
    .tilt-foot span:last-child {
      color: #ff6b5e;
      text-shadow: 0 0 18px rgba(244, 67, 54, 0.6);
    }

    .tilt-fill {
      background: linear-gradient(90deg, #ff8a80, #f44336);
      box-shadow: 0 0 12px rgba(244, 67, 54, 0.7);
    }
  }
}

.tilt-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-family: var(--mono);
  font-size: 7px;
  letter-spacing: 0.18em;
  color: rgba(243, 238, 230, 0.42);
}

.tilt-head .mono {
  color: rgba(198, 40, 40, 0.7);
}

.tilt-read {
  display: flex;
  align-items: baseline;
  gap: 2px;
  margin-top: 4px;

  b {
    font-size: 31px;
    font-weight: 400;
    line-height: 1;
    font-variant-numeric: tabular-nums;
    color: var(--paper);
  }

  i {
    font-style: normal;
    font-size: 12px;
    color: rgba(243, 238, 230, 0.5);
  }

  em {
    margin-left: 7px;
    font-family: var(--mono);
    font-style: normal;
    font-size: 7px;
    letter-spacing: 0.12em;
    color: rgba(255, 215, 106, 0.7);
  }
}

.tilt-track {
  position: relative;
  height: 3px;
  margin-top: 10px;
  background: rgba(243, 238, 230, 0.1);
  overflow: visible;
}

.tilt-fill {
  position: absolute;
  top: 0;
  height: 100%;
  background: linear-gradient(90deg, #ffd76a, #e05a4c);
  box-shadow: 0 0 8px rgba(255, 215, 106, 0.35);
  transition: left 0.08s linear, width 0.08s linear;
}

.tilt-center {
  position: absolute;
  left: 50%;
  top: -3px;
  width: 1px;
  height: 9px;
  background: rgba(243, 238, 230, 0.55);
}

.tilt-tick {
  position: absolute;
  top: -2px;
  width: 1px;
  height: 7px;
  background: rgba(198, 40, 40, 0.55);

  &--l {
    left: 25%;
  }

  &--r {
    left: 75%;
  }
}

.tilt-foot {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin-top: 5px;
  font-family: var(--mono);
  font-size: 7px;
  letter-spacing: 0.06em;
  color: rgba(243, 238, 230, 0.3);

  span:last-child {
    transition: color 0.2s ease;
  }
}

.integrity {
  margin-top: 12px;
  padding-top: 9px;
  border-top: 1px solid rgba(198, 40, 40, 0.24);
}

.integrity-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-family: var(--mono);
  font-size: 7px;
  letter-spacing: 0.12em;
  color: rgba(243, 238, 230, 0.42);

  .mono {
    color: rgba(198, 40, 40, 0.7);
  }
}

.integrity-read {
  display: flex;
  align-items: baseline;
  gap: 2px;
  margin-top: 3px;

  b {
    font-size: 23px;
    font-weight: 400;
    line-height: 1;
    color: var(--paper);
    font-variant-numeric: tabular-nums;
  }

  i {
    font-style: normal;
    font-size: 10px;
    color: rgba(243, 238, 230, 0.5);
  }

  em {
    margin-left: 6px;
    font-family: var(--mono);
    font-style: normal;
    font-size: 7px;
    letter-spacing: 0.08em;
    color: rgba(255, 215, 106, 0.62);
  }
}

.integrity-track {
  height: 3px;
  margin-top: 7px;
  background: rgba(243, 238, 230, 0.1);
  overflow: hidden;

  span {
    display: block;
    height: 100%;
    background: linear-gradient(90deg, #e05a4c, #ffd76a);
    box-shadow: 0 0 8px rgba(255, 215, 106, 0.3);
    transition: width 0.24s ease, background 0.24s ease;
  }
}

.integrity.critical {
  .integrity-read b,
  .integrity-read em {
    color: #ff6b5e;
    text-shadow: 0 0 16px rgba(244, 67, 54, 0.55);
  }

  .integrity-track span {
    background: linear-gradient(90deg, #8e0000, #ff4d4d);
  }
}

.integrity-note {
  margin: 5px 0 0;
  font-family: var(--mono);
  font-size: 7px;
  letter-spacing: 0.06em;
  color: rgba(255, 107, 94, 0.75);
}

.event-banner {
  position: absolute;
  right: clamp(12px, 2.4vw, 34px);
  top: 92px;
  z-index: 17;
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 244px;
  max-width: min(340px, calc(100vw - 32px));
  padding: 9px 12px;
  border: 1px solid rgba(198, 40, 40, 0.38);
  border-left: 2px solid var(--red-bright);
  background: linear-gradient(90deg, rgba(22, 8, 12, 0.9), rgba(8, 6, 11, 0.74));
  clip-path: polygon(0 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%);
  backdrop-filter: blur(8px);
  pointer-events: none;

  &.is-wind {
    border-left-color: #7fc8d8;
  }

  &.is-fatigue {
    border-left-color: #ff9f43;
  }

  &.is-resonance {
    border-left-color: #b58cff;
  }
}

.event-flag {
  font-family: var(--mono);
  font-size: 7px;
  letter-spacing: 0.2em;
  color: rgba(255, 215, 106, 0.72);
}

.event-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;

  b {
    font-family: var(--serif);
    font-size: 12px;
    font-weight: 500;
    letter-spacing: 0.08em;
    color: var(--paper);
  }

  span {
    overflow: hidden;
    font-size: 9px;
    line-height: 1.4;
    color: rgba(243, 238, 230, 0.48);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.event-banner em {
  margin-left: auto;
  font-family: var(--mono);
  font-style: normal;
  font-size: 8px;
  color: rgba(255, 215, 106, 0.7);
  white-space: nowrap;
}

.banner-enter-active,
.banner-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.banner-enter-from,
.banner-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

/* ------------------------------------------------------------------ */
/* combo / toast                                                       */
/* ------------------------------------------------------------------ */

.combo-badge {
  position: absolute;
  right: clamp(14px, 4vw, 64px);
  top: 41%;
  z-index: 16;
  display: grid;
  grid-template-columns: auto auto;
  align-items: baseline;
  gap: 2px 10px;
  text-align: right;
  pointer-events: none;
  animation: comboIn 0.32s cubic-bezier(0.2, 0.8, 0.2, 1) both;

  b {
    grid-row: 1 / span 2;
    grid-column: 2;
    font-family: var(--serif);
    font-size: clamp(34px, 4vw, 54px);
    line-height: 0.9;
    font-weight: 500;
    color: var(--gold);
    text-shadow: 0 0 28px rgba(255, 215, 106, 0.35);
    font-variant-numeric: tabular-nums;
  }
}

.combo-word {
  grid-column: 1;
  font-family: var(--mono);
  font-size: 9px;
  letter-spacing: 0.28em;
  color: #ff8a80;
}

.combo-line {
  grid-column: 1;
  justify-self: end;
  width: 44px;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(255, 215, 106, 0.7));
}

.toast {
  position: absolute;
  left: 50%;
  top: 154px;
  z-index: 45;
  transform: translateX(-50%);
  padding: 8px 18px;
  border: 1px solid rgba(198, 40, 40, 0.48);
  background: rgba(8, 6, 11, 0.86);
  color: rgba(243, 238, 230, 0.86);
  font-family: var(--mono);
  font-size: 10px;
  letter-spacing: 0.08em;
  white-space: nowrap;
  clip-path: polygon(0 0, 100% 0, 100% calc(100% - 7px), calc(100% - 7px) 100%, 0 100%);
  backdrop-filter: blur(8px);
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.35);
  pointer-events: none;
}

.toast-enter-active,
.toast-leave-active {
  transition: opacity 0.22s ease, transform 0.22s ease;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translate(-50%, -8px);
}

/* ------------------------------------------------------------------ */
/* chibi assistant                                                     */
/* ------------------------------------------------------------------ */

.assistant {
  position: absolute;
  left: clamp(2px, 1.4vw, 20px);
  bottom: 4px;
  z-index: 20;
  width: clamp(92px, 10.5vw, 132px);
  pointer-events: none;
}

.assistant-figure {
  position: relative;
  width: 100%;
  aspect-ratio: 1;
  overflow: hidden;
  border-radius: 50%;
  border: 1px solid rgba(255, 215, 106, 0.4);
  background: #171318;
  box-shadow:
    0 0 0 4px rgba(8, 6, 10, 0.72),
    0 0 0 5px rgba(198, 40, 40, 0.34),
    0 14px 30px rgba(0, 0, 0, 0.62);

  img {
    position: relative;
    z-index: 2;
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    filter: saturate(1.02) drop-shadow(0 10px 16px rgba(0, 0, 0, 0.5));
    animation: chibiFloat 5.2s ease-in-out infinite;
  }
}

.assistant-halo {
  position: absolute;
  left: 8%;
  right: 8%;
  bottom: 12%;
  height: 58%;
  border-radius: 50%;
  background: radial-gradient(ellipse at 50% 60%, rgba(198, 40, 40, 0.2), transparent 68%);
  filter: blur(10px);
}

.assistant-base {
  position: relative;
  width: 78%;
  height: 12px;
  margin: -5px auto 0;

  &::before {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: 50%;
    background: radial-gradient(ellipse, rgba(0, 0, 0, 0.7), transparent 70%);
  }

  span {
    position: absolute;
    left: 12%;
    right: 12%;
    bottom: 2px;
    height: 1px;
    background: linear-gradient(90deg, transparent, rgba(198, 40, 40, 0.55), transparent);
  }
}

.bubble {
  position: absolute;
  left: -4px;
  bottom: calc(100% + 10px);
  z-index: 4;
  width: max-content;
  max-width: min(236px, calc(100vw - 24px));
  padding: 9px 12px 10px;
  background: rgba(9, 7, 12, 0.92);
  border: 1px solid rgba(198, 40, 40, 0.3);
  border-left: 2px solid var(--red-bright);
  box-shadow: 0 12px 34px rgba(0, 0, 0, 0.5);
  clip-path: polygon(0 0, 100% 0, 100% calc(100% - 9px), calc(100% - 9px) 100%, 0 100%);
  transform-origin: 0 100%;

  &::after {
    content: "";
    position: absolute;
    left: 14px;
    bottom: -6px;
    width: 10px;
    height: 10px;
    background: rgba(9, 7, 12, 0.92);
    border-left: 1px solid rgba(198, 40, 40, 0.3);
    border-bottom: 1px solid rgba(198, 40, 40, 0.3);
    transform: rotate(-20deg);
  }

  p {
    margin: 3px 0 0;
    font-size: 11px;
    line-height: 1.7;
    letter-spacing: 0.02em;
    color: rgba(243, 238, 230, 0.82);
    white-space: normal;
  }
}

.bubble-name {
  display: block;
  font-family: var(--mono);
  font-size: 8px;
  letter-spacing: 0.2em;
  color: #ff8a80;
}

.bubble-enter-active,
.bubble-leave-active {
  transition: opacity 0.22s ease, transform 0.22s ease;
}

.bubble-enter-from,
.bubble-leave-to {
  opacity: 0;
  transform: translateY(6px) scale(0.96);
}

/* ------------------------------------------------------------------ */
/* control hint                                                        */
/* ------------------------------------------------------------------ */

.control-hint {
  position: absolute;
  left: 50%;
  bottom: 18px;
  z-index: 18;
  display: flex;
  align-items: center;
  gap: 8px;
  transform: translateX(-50%);
  padding: 6px 13px;
  border-top: 1px solid rgba(198, 40, 40, 0.26);
  background: rgba(6, 5, 9, 0.42);
  font-family: var(--mono);
  font-size: 9px;
  letter-spacing: 0.1em;
  color: rgba(243, 238, 230, 0.55);
  white-space: nowrap;
  backdrop-filter: blur(4px);
  pointer-events: none;
}

.keycap {
  padding: 2px 6px;
  border: 1px solid rgba(243, 238, 230, 0.24);
  color: rgba(243, 238, 230, 0.8);
  font-size: 8px;
  letter-spacing: 0.14em;
}

.hint-divider {
  color: rgba(198, 40, 40, 0.7);
}

.hint-sub {
  margin-left: 4px;
  color: rgba(243, 238, 230, 0.3);
}

/* ------------------------------------------------------------------ */
/* buttons                                                             */
/* ------------------------------------------------------------------ */

.btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 52px;
  padding: 0 24px;
  border: 1px solid transparent;
  font-family: var(--serif);
  font-size: 14px;
  letter-spacing: 0.16em;
  cursor: pointer;
  overflow: hidden;
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease, color 0.2s ease;

  &:focus-visible {
    outline: 1px solid var(--gold);
    outline-offset: 4px;
  }

  &:active {
    transform: translateY(1px);
  }
}

.btn--primary {
  min-width: 196px;
  color: #fff8f4;
  background: linear-gradient(135deg, #d23434 0%, #a5161c 48%, #7d0d0d 100%);
  border-color: rgba(255, 138, 128, 0.42);
  clip-path: polygon(0 0, 100% 0, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0 100%);
  box-shadow: 0 12px 38px rgba(198, 40, 40, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.18);

  &::before {
    content: "";
    position: absolute;
    top: 0;
    bottom: 0;
    left: -40%;
    width: 30%;
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.28), transparent);
    transform: skewX(-18deg);
    transition: left 0.55s ease;
  }

  &:hover {
    transform: translateY(-1px);
    box-shadow: 0 16px 48px rgba(198, 40, 40, 0.38), inset 0 1px 0 rgba(255, 255, 255, 0.22);

    &::before {
      left: 120%;
    }
  }
}

.btn--ghost {
  min-width: 136px;
  color: rgba(243, 238, 230, 0.62);
  background: rgba(12, 9, 16, 0.5);
  border-color: rgba(243, 238, 230, 0.18);
  clip-path: polygon(0 0, 100% 0, 100% 100%, 10px 100%, 0 calc(100% - 10px));

  &:hover {
    color: var(--paper);
    border-color: rgba(198, 40, 40, 0.55);
    background: rgba(198, 40, 40, 0.1);
  }
}

.btn-arrow {
  font-family: var(--mono);
  font-size: 18px;
  line-height: 1;
  transition: transform 0.2s ease;
}

.btn--primary:hover .btn-arrow {
  transform: translateX(4px);
}

/* ------------------------------------------------------------------ */
/* overlays shared                                                     */
/* ------------------------------------------------------------------ */

.overlay {
  position: absolute;
  inset: 0;
  z-index: 40;
  overflow-x: hidden;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: rgba(198, 40, 40, 0.5) transparent;
}

.eyebrow {
  display: flex;
  align-items: center;
  gap: 9px;
  font-family: var(--mono);
  font-size: 9px;
  letter-spacing: 0.2em;
  color: rgba(255, 215, 106, 0.78);
  text-transform: uppercase;
}

.eyebrow-line {
  display: inline-block;
  width: 30px;
  height: 1px;
  background: linear-gradient(90deg, var(--red-bright), transparent);
}

.eyebrow-tag {
  margin-left: 4px;
  padding: 2px 6px;
  border: 1px solid rgba(198, 40, 40, 0.4);
  color: rgba(255, 138, 128, 0.8);
  font-size: 7px;
  letter-spacing: 0.16em;
}

.eyebrow--red {
  color: rgba(255, 138, 128, 0.85);
}

/* ------------------------------------------------------------------ */
/* title screen                                                        */
/* ------------------------------------------------------------------ */

.title-screen {
  background:
    linear-gradient(90deg, rgba(3, 3, 7, 0.975) 0%, rgba(4, 3, 8, 0.93) 38%, rgba(6, 4, 10, 0.58) 68%, rgba(6, 4, 10, 0.82) 100%),
    radial-gradient(circle at 78% 58%, rgba(198, 40, 40, 0.2), transparent 48%);
  backdrop-filter: blur(2px);

  &::before {
    content: "";
    position: absolute;
    inset: 0;
    opacity: 0.38;
    pointer-events: none;
    background-image:
      repeating-linear-gradient(90deg, rgba(243, 238, 230, 0.045) 0, rgba(243, 238, 230, 0.045) 1px, transparent 1px, transparent 118px),
      repeating-linear-gradient(0deg, rgba(243, 238, 230, 0.03) 0, rgba(243, 238, 230, 0.03) 1px, transparent 1px, transparent 118px);
    mask-image: linear-gradient(90deg, #000, transparent 70%);
  }

  &::after {
    content: "";
    position: absolute;
    top: 0;
    bottom: 0;
    left: 62%;
    width: 1px;
    background: linear-gradient(180deg, transparent, rgba(198, 40, 40, 0.22), transparent);
    pointer-events: none;
  }
}

.title-inner {
  position: relative;
  z-index: 2;
  width: 100%;
  max-width: 1560px;
  min-height: 100%;
  margin: 0 auto;
  padding: clamp(92px, 11vh, 138px) clamp(20px, 6vw, 92px) 62px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 36px;
}

.title-copy {
  position: relative;
  z-index: 2;
  width: min(620px, 54%);
  flex: none;
}

.title-copy > .eyebrow {
  animation: riseIn 0.7s cubic-bezier(0.2, 0.7, 0.2, 1) both;
}

.title-lockup {
  display: flex;
  align-items: flex-start;
  gap: 18px;
  margin-top: 20px;
  animation: riseIn 0.8s 0.08s cubic-bezier(0.2, 0.7, 0.2, 1) both;
}

.seal {
  flex: none;
  width: 39px;
  margin-top: 12px;
  padding: 7px 3px;
  border: 1px solid rgba(198, 40, 40, 0.75);
  background: rgba(198, 40, 40, 0.06);
  color: #ff8a80;
  font-family: var(--serif);
  font-size: 18px;
  letter-spacing: 0.14em;
  line-height: 1.3;
  text-align: center;
  writing-mode: vertical-rl;
  box-shadow: inset 0 0 22px rgba(198, 40, 40, 0.12);

  span {
    display: block;
  }
}

h1 {
  margin: 0;
  font-weight: 400;
  line-height: 0.92;
}

.h1-top {
  display: block;
  margin-left: 0.34em;
  font-size: clamp(26px, 3.2vw, 47px);
  letter-spacing: 0.42em;
  font-weight: 300;
  color: rgba(243, 238, 230, 0.68);
}

.h1-main {
  display: block;
  margin-top: 2px;
  font-size: clamp(76px, 9.4vw, 142px);
  letter-spacing: 0.05em;
  line-height: 0.95;
  background: linear-gradient(180deg, #fffdf8 8%, #ffd9cf 40%, #f44336 72%, #8e0000 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 0 30px rgba(198, 40, 40, 0.28));
}

.title-en {
  margin-top: 12px;
  font-family: var(--mono);
  font-size: 9px;
  letter-spacing: 0.34em;
  color: rgba(243, 238, 230, 0.44);
  animation: riseIn 0.75s 0.16s both;

  i {
    margin: 0 6px;
    font-style: normal;
    color: var(--red-bright);
  }
}

.lede {
  margin: 24px 0 0;
  max-width: 470px;
  font-size: 13px;
  line-height: 2.05;
  letter-spacing: 0.035em;
  color: rgba(243, 238, 230, 0.68);
  animation: riseIn 0.8s 0.22s both;
}

.title-steps {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-top: 26px;
  padding-top: 18px;
  border-top: 1px solid rgba(243, 238, 230, 0.09);
  animation: riseIn 0.8s 0.28s both;
}

.step {
  b {
    display: block;
    font-family: var(--mono);
    font-size: 8px;
    font-weight: 400;
    letter-spacing: 0.16em;
    color: var(--red-bright);
  }

  span {
    display: block;
    margin-top: 6px;
    font-size: 13px;
    letter-spacing: 0.18em;
    color: rgba(243, 238, 230, 0.9);
  }

  p {
    margin: 5px 0 0;
    font-family: var(--mono);
    font-size: 9px;
    line-height: 1.7;
    color: rgba(243, 238, 230, 0.46);
  }
}

.title-actions {
  display: flex;
  gap: 12px;
  margin-top: 30px;
  animation: riseIn 0.8s 0.34s both;
}

.help-panel {
  max-width: 530px;
  margin-top: 18px;
  padding: 14px 16px;
  border: 1px solid rgba(198, 40, 40, 0.24);
  background: rgba(8, 6, 11, 0.72);
  backdrop-filter: blur(6px);

  p {
    margin: 0;
    font-size: 11px;
    line-height: 1.9;
    color: rgba(243, 238, 230, 0.5);

    + p {
      margin-top: 6px;
    }

    b {
      display: inline-block;
      margin-right: 8px;
      color: var(--gold);
      font-weight: 400;
      font-family: var(--mono);
      font-size: 9px;
      letter-spacing: 0.14em;
    }
  }
}

.fold-enter-active,
.fold-leave-active {
  transition: opacity 0.26s ease, transform 0.26s ease;
}

.fold-enter-from,
.fold-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

.title-record {
  display: flex;
  align-items: baseline;
  gap: 6px;
  margin-top: 26px;
  font-family: var(--mono);
  font-size: 8px;
  letter-spacing: 0.18em;
  color: rgba(243, 238, 230, 0.32);
  animation: riseIn 0.8s 0.4s both;

  b {
    margin-left: 4px;
    font-family: var(--serif);
    font-size: 19px;
    font-weight: 400;
    letter-spacing: 0;
    color: var(--gold);
  }

  i {
    font-style: normal;
    color: rgba(198, 40, 40, 0.7);
  }
}

.title-figure {
  position: relative;
  z-index: 1;
  width: 39%;
  height: min(72vh, 672px);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  flex: none;
  pointer-events: none;
  animation: figureIn 1.1s 0.18s cubic-bezier(0.2, 0.7, 0.2, 1) both;
}

.title-sigil {
  position: absolute;
  top: 2%;
  left: -5%;
  width: 112%;
  max-width: 620px;
  opacity: 0.17;
  animation: sigilSpin 70s linear infinite;
}

.figure-ring {
  position: absolute;
  left: 6%;
  right: 6%;
  bottom: 1%;
  height: 72px;

  &::before,
  &::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: 50%;
    border: 1px solid rgba(198, 40, 40, 0.32);
  }

  &::before {
    box-shadow: 0 0 48px rgba(198, 40, 40, 0.22), inset 0 0 38px rgba(198, 40, 40, 0.12);
    transform: rotate(-4deg);
  }

  &::after {
    left: 8%;
    right: 8%;
    top: 12px;
    border-color: rgba(255, 215, 106, 0.14);
    transform: rotate(5deg);
  }
}

.title-chibi {
  position: relative;
  z-index: 2;
  width: min(340px, 92%);
  height: auto;
  aspect-ratio: 1;
  object-fit: cover;
  margin-bottom: 54px;
  border-radius: 22px;
  border: 1px solid rgba(255, 215, 106, 0.34);
  background: #151116;
  box-shadow:
    0 0 0 1px rgba(198, 40, 40, 0.28),
    0 0 0 5px rgba(8, 6, 10, 0.5),
    0 30px 55px rgba(0, 0, 0, 0.66),
    0 0 46px rgba(198, 40, 40, 0.16);
  animation: chibiFloat 6.4s ease-in-out infinite;
}

.figure-quote {
  position: absolute;
  left: 0;
  bottom: 10px;
  z-index: 3;
  padding: 8px 11px;
  border-left: 1px solid rgba(198, 40, 40, 0.65);
  background: rgba(5, 4, 8, 0.46);
  backdrop-filter: blur(5px);
  font-size: 10px;
  line-height: 1.9;
  letter-spacing: 0.08em;
  color: rgba(243, 238, 230, 0.55);

  span {
    display: block;
  }
}



/* ------------------------------------------------------------------ */
/* pause                                                               */
/* ------------------------------------------------------------------ */

.pause-screen {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 100px 22px 40px;
  background: radial-gradient(ellipse at 50% 45%, rgba(198, 40, 40, 0.12), transparent 55%), rgba(3, 3, 7, 0.74);
  backdrop-filter: blur(10px);
  animation: overlayIn 0.3s ease both;
}

.pause-panel {
  width: min(432px, 92vw);
  padding: 32px clamp(22px, 4vw, 36px);
  border: 1px solid rgba(198, 40, 40, 0.32);
  background: linear-gradient(145deg, rgba(15, 11, 18, 0.96), rgba(8, 6, 11, 0.98));
  box-shadow: 0 30px 90px rgba(0, 0, 0, 0.65), inset 0 0 70px rgba(198, 40, 40, 0.05);
  clip-path: polygon(0 0, calc(100% - 18px) 0, 100% 18px, 100% 100%, 18px 100%, 0 calc(100% - 18px));
  animation: panelIn 0.36s cubic-bezier(0.2, 0.8, 0.2, 1) both;

  h2 {
    margin: 10px 0 0;
    font-size: 34px;
    font-weight: 400;
    letter-spacing: 0.18em;
  }
}

.pause-sub {
  margin: 10px 0 0;
  font-family: var(--mono);
  font-size: 9px;
  line-height: 1.8;
  letter-spacing: 0.06em;
  color: rgba(243, 238, 230, 0.42);
}

.pause-actions {
  display: flex;
  flex-direction: column;
  gap: 9px;
  margin-top: 26px;

  .btn {
    width: 100%;
  }
}

.pause-foot {
  margin-top: 18px;
  text-align: center;
  font-family: var(--mono);
  font-size: 8px;
  letter-spacing: 0.12em;
  color: rgba(243, 238, 230, 0.26);
}

/* ------------------------------------------------------------------ */
/* game over                                                           */
/* ------------------------------------------------------------------ */

.over-screen {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 96px 22px 34px;
  background:
    radial-gradient(circle at 74% 44%, rgba(142, 0, 0, 0.3), transparent 52%),
    rgba(3, 3, 7, 0.84);
  backdrop-filter: blur(8px);
  animation: overlayIn 0.4s ease both;
}

.over-panel {
  position: relative;
  display: grid;
  grid-template-columns: 1.16fr 0.84fr;
  width: min(1020px, 94vw);
  border: 1px solid rgba(198, 40, 40, 0.34);
  background: linear-gradient(135deg, rgba(15, 11, 18, 0.97) 0%, rgba(7, 5, 10, 0.99) 100%);
  box-shadow: 0 34px 120px rgba(0, 0, 0, 0.78), inset 0 0 90px rgba(198, 40, 40, 0.05);
  clip-path: polygon(0 0, calc(100% - 26px) 0, 100% 26px, 100% 100%, 26px 100%, 0 calc(100% - 26px));
  animation: panelIn 0.45s cubic-bezier(0.2, 0.8, 0.2, 1) both;

  &::before {
    content: "";
    position: absolute;
    top: 0;
    left: 0;
    width: 34%;
    height: 1px;
    background: linear-gradient(90deg, var(--red-bright), transparent);
  }

  &::after {
    content: "";
    position: absolute;
    top: 14px;
    right: 14px;
    width: 22px;
    height: 22px;
    border-top: 1px solid rgba(255, 215, 106, 0.35);
    border-right: 1px solid rgba(255, 215, 106, 0.35);
    pointer-events: none;
  }
}

.over-copy {
  padding: clamp(24px, 4vw, 48px);

  h2 {
    margin: 12px 0 0;
    font-size: clamp(38px, 4.6vw, 62px);
    line-height: 1.02;
    font-weight: 400;
    letter-spacing: 0.08em;
    color: #fff6ef;
    text-shadow: 0 0 40px rgba(198, 40, 40, 0.22);
  }
}

.over-lede {
  max-width: 440px;
  margin: 14px 0 0;
  font-size: 12px;
  line-height: 1.95;
  letter-spacing: 0.02em;
  color: rgba(243, 238, 230, 0.5);
}

.over-stats {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1px;
  margin-top: 24px;
  border: 1px solid rgba(198, 40, 40, 0.18);
  background: rgba(198, 40, 40, 0.18);

  > div {
    padding: 11px 14px;
    background: rgba(8, 6, 11, 0.94);
  }

  span {
    display: block;
    font-family: var(--mono);
    font-size: 8px;
    letter-spacing: 0.14em;
    color: rgba(243, 238, 230, 0.34);
  }

  b {
    display: block;
    margin-top: 4px;
    font-family: var(--serif);
    font-size: clamp(20px, 2.2vw, 28px);
    font-weight: 400;
    line-height: 1;
    color: var(--paper);
    font-variant-numeric: tabular-nums;

    i {
      margin-left: 3px;
      font-family: var(--mono);
      font-style: normal;
      font-size: 9px;
      color: var(--red-bright);
    }
  }
}

.over-score {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid rgba(243, 238, 230, 0.08);

  span {
    font-family: var(--mono);
    font-size: 8px;
    letter-spacing: 0.12em;
    color: rgba(243, 238, 230, 0.3);
  }

  b {
    font-family: var(--serif);
    font-size: 22px;
    font-weight: 400;
    color: var(--gold);
    font-variant-numeric: tabular-nums;
  }
}

.record-stamp {
  display: inline-block;
  margin-top: 13px;
  padding: 4px 9px;
  border: 1px solid rgba(255, 215, 106, 0.55);
  color: var(--gold);
  font-family: var(--mono);
  font-size: 8px;
  letter-spacing: 0.2em;
  animation: recordPulse 2s ease-in-out infinite;
}

.over-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 24px;

  .btn {
    flex: 1 1 150px;
    min-width: 0;
  }
}

.over-figure {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
  padding: 24px 20px 26px;
  border-left: 1px solid rgba(243, 238, 230, 0.06);
  background: radial-gradient(ellipse at 50% 62%, rgba(198, 40, 40, 0.18), transparent 62%);
  overflow: hidden;

  img {
    position: relative;
    z-index: 2;
    width: min(260px, 86%);
    height: auto;
    aspect-ratio: 1;
    object-fit: cover;
    border-radius: 20px;
    border: 1px solid rgba(255, 215, 106, 0.3);
    background: #151116;
    box-shadow:
      0 0 0 5px rgba(8, 6, 10, 0.45),
      0 22px 38px rgba(0, 0, 0, 0.62),
      0 0 34px rgba(198, 40, 40, 0.18);
    filter: saturate(1.02);
  }
}

.figure-glow {
  position: absolute;
  left: 10%;
  right: 10%;
  bottom: 4%;
  height: 44%;
  border-radius: 50%;
  border: 1px solid rgba(198, 40, 40, 0.22);
  box-shadow: 0 0 60px rgba(198, 40, 40, 0.18), inset 0 0 60px rgba(198, 40, 40, 0.1);
  transform: perspective(200px) rotateX(64deg);
}

.over-figure .figure-quote {
  position: relative;
  left: auto;
  bottom: auto;
  margin-top: 12px;
  font-size: 10px;
  text-align: center;
  border-left: 0;
  border-top: 1px solid rgba(198, 40, 40, 0.35);
  background: transparent;
}

/* ------------------------------------------------------------------ */
/* responsive                                                          */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* ranking                                                             */
/* ------------------------------------------------------------------ */

.ranking-modal {
  position: absolute;
  inset: 0;
  z-index: 80;
  display: grid;
  place-items: center;
  padding: clamp(16px, 4vw, 48px);
  background: rgba(3, 3, 7, 0.84);
  backdrop-filter: blur(9px);
}

.ranking-panel {
  position: relative;
  width: min(560px, 100%);
  max-height: min(86vh, 680px);
  display: flex;
  flex-direction: column;
  padding: 26px 28px 18px;
  border: 1px solid rgba(198, 40, 40, 0.46);
  background:
    linear-gradient(160deg, rgba(24, 13, 18, 0.98), rgba(7, 6, 10, 0.99) 62%),
    radial-gradient(circle at 82% 0%, rgba(198, 40, 40, 0.16), transparent 42%);
  box-shadow: 0 28px 80px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(255, 215, 106, 0.08) inset;
  animation: rankIn 0.28s ease both;

  &::before {
    content: "";
    position: absolute;
    top: -1px;
    left: 26px;
    width: 52px;
    height: 2px;
    background: linear-gradient(90deg, var(--red-bright), transparent);
  }
}

@keyframes rankIn {
  from {
    opacity: 0;
    transform: translateY(10px) scale(0.99);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.ranking-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
  padding-bottom: 15px;
  border-bottom: 1px solid rgba(243, 238, 230, 0.08);

  h3 {
    margin: 7px 0 0;
    font-family: var(--serif);
    font-size: 29px;
    font-weight: 400;
    letter-spacing: 0.12em;
    color: var(--paper, #f3eee6);
  }
}

.ranking-close {
  position: relative;
  flex: 0 0 auto;
  width: 32px;
  height: 32px;
  margin-top: 4px;
  border: 1px solid rgba(243, 238, 230, 0.18);
  background: transparent;
  cursor: pointer;
  transition: border-color 0.2s ease, background 0.2s ease;

  span {
    position: absolute;
    left: 8px;
    right: 8px;
    top: 15px;
    height: 1px;
    background: rgba(243, 238, 230, 0.65);

    &:first-child {
      transform: rotate(45deg);
    }

    &:last-child {
      transform: rotate(-45deg);
    }
  }

  &:hover {
    border-color: rgba(198, 40, 40, 0.7);
    background: rgba(198, 40, 40, 0.14);
  }
}

.ranking-submit {
  padding: 15px 0 14px;
  border-bottom: 1px solid rgba(243, 238, 230, 0.07);
}

.ranking-this {
  display: flex;
  align-items: baseline;
  gap: 9px;
  font-family: var(--mono);
  font-size: 9px;
  letter-spacing: 0.16em;
  color: rgba(243, 238, 230, 0.44);

  b {
    margin-left: auto;
    color: var(--gold);
    font-family: var(--serif);
    font-size: 25px;
    font-weight: 400;
    line-height: 1;

    i {
      margin-left: 2px;
      font-family: var(--mono);
      font-size: 9px;
      font-style: normal;
    }
  }
}

.ranking-form {
  display: flex;
  gap: 8px;
  margin-top: 10px;

  input {
    flex: 1;
    min-width: 0;
    height: 38px;
    padding: 0 11px;
    border: 1px solid rgba(255, 215, 106, 0.22);
    background: rgba(255, 255, 255, 0.035);
    color: var(--paper, #f3eee6);
    font-family: inherit;
    font-size: 12px;
    outline: none;
    transition: border-color 0.2s ease;

    &::placeholder {
      color: rgba(243, 238, 230, 0.3);
    }

    &:focus {
      border-color: rgba(255, 215, 106, 0.62);
    }
  }

  .btn {
    flex: 0 0 auto;
    height: 38px;
    padding: 0 15px;
    font-size: 11px;
  }

  .btn:disabled {
    opacity: 0.45;
    cursor: default;
  }
}

.ranking-notice {
  margin: 8px 0 0;
  font-family: var(--mono);
  font-size: 9px;
  line-height: 1.7;
  letter-spacing: 0.06em;
  color: rgba(255, 215, 106, 0.82);
}

.ranking-hint {
  margin: 0;
  padding: 15px 0;
  border-bottom: 1px solid rgba(243, 238, 230, 0.07);
  font-size: 11px;
  color: rgba(243, 238, 230, 0.38);
}

.ranking-list {
  flex: 1 1 auto;
  min-height: 100px;
  margin-top: 4px;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: rgba(198, 40, 40, 0.5) transparent;
}

.ranking-list-head {
  display: grid;
  grid-template-columns: 42px 1fr 72px;
  gap: 8px;
  padding: 10px 6px 7px;
  font-family: var(--mono);
  font-size: 8px;
  letter-spacing: 0.16em;
  color: rgba(243, 238, 230, 0.28);

  span:last-child {
    text-align: right;
  }
}

.ranking-list ol {
  margin: 0;
  padding: 0;
  list-style: none;

  li {
    display: grid;
    grid-template-columns: 42px 1fr 72px;
    align-items: center;
    gap: 8px;
    padding: 9px 6px;
    border-bottom: 1px solid rgba(243, 238, 230, 0.06);

    &.self {
      background: linear-gradient(90deg, rgba(198, 40, 40, 0.18), transparent);
      box-shadow: inset 2px 0 0 var(--red-bright);
    }

    &:first-child .ranking-no {
      color: var(--gold);
    }
  }
}

.ranking-no {
  font-family: var(--mono);
  font-size: 9px;
  letter-spacing: 0.1em;
  color: rgba(243, 238, 230, 0.3);
}

.ranking-name {
  overflow: hidden;
  font-size: 13px;
  letter-spacing: 0.04em;
  color: rgba(243, 238, 230, 0.84);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ranking-count {
  text-align: right;
  font-family: var(--serif);
  font-size: 19px;
  line-height: 1;
  color: var(--gold);

  i {
    margin-left: 2px;
    font-family: var(--mono);
    font-size: 8px;
    font-style: normal;
    color: rgba(255, 215, 106, 0.55);
  }
}

.ranking-empty {
  margin: 0;
  padding: 26px 6px;
  font-family: var(--mono);
  font-size: 10px;
  letter-spacing: 0.08em;
  color: rgba(243, 238, 230, 0.35);
}

.ranking-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid rgba(243, 238, 230, 0.08);
  font-family: var(--mono);
  font-size: 8px;
  letter-spacing: 0.16em;
  color: rgba(243, 238, 230, 0.28);

  button {
    border: 0;
    background: transparent;
    color: rgba(255, 215, 106, 0.7);
    font-family: var(--mono);
    font-size: 8px;
    letter-spacing: 0.16em;
    cursor: pointer;

    &:hover {
      color: var(--gold);
    }
  }
}

@media (max-width: 992px) {
  .chisa-stack {
    top: 70px;
  }

  .title-inner {
    padding-top: 84px;
    padding-bottom: 52px;
  }

  .title-copy {
    width: min(560px, 58%);
  }

  .title-figure {
    width: 36%;
    height: min(66vh, 560px);
  }

  .h1-main {
    font-size: clamp(68px, 8.6vw, 112px);
  }
}

@media (max-width: 820px) {
  .brand::after {
    display: none;
  }

  .title-screen {
    background:
      linear-gradient(180deg, rgba(3, 3, 7, 0.97) 0%, rgba(4, 3, 8, 0.94) 58%, rgba(6, 4, 10, 0.9) 100%),
      radial-gradient(circle at 76% 66%, rgba(198, 40, 40, 0.2), transparent 46%);
  }

  .title-screen::after {
    display: none;
  }

  .title-inner {
    align-items: flex-start;
    padding: 86px 22px 54px;
    gap: 0;
  }

  .title-copy {
    width: 100%;
  }

  .title-figure {
    position: absolute;
    right: -7%;
    bottom: 0;
    width: 48%;
    height: 46%;
    opacity: 0.2;
    animation: none;
  }

  .title-chibi {
    width: 100%;
    height: auto;
    max-height: 100%;
    margin-bottom: 0;
    border-radius: 18px;
    object-fit: cover;
  }

  .title-sigil {
    opacity: 0.12;
  }

  .figure-quote {
    display: none;
  }


  .lede {
    margin-top: 18px;
    font-size: 12px;
    line-height: 1.95;
  }

  .title-steps {
    gap: 10px;
    margin-top: 22px;
  }

  .step p {
    font-size: 8px;
  }

  .metrics {
    gap: 16px;
  }

  .over-panel {
    grid-template-columns: 1fr;
    width: min(560px, 94vw);
  }

  .over-figure {
    display: none;
  }

  .over-copy {
    padding: 26px 22px 28px;
  }

  .over-copy h2 {
    font-size: 38px;
  }
}

@media (max-width: 640px) {
  .hud {
    padding: 12px 14px 22px;
  }

  .brand-crest {
    width: 30px;
    height: 30px;
  }

  .brand-text {
    display: none;
  }

  .metric--height {
    display: none;
  }

  .metric-value {
    font-size: 17px;
  }

  .metric-label {
    font-size: 7px;
  }

  .metrics {
    gap: 15px;
    margin-right: 8px;
  }

  .icon-btn {
    width: 32px;
    height: 32px;
  }

  .tilt-panel {
    top: 70px;
    transform: none;
    width: 116px;
    padding: 8px 0 8px 10px;
  }

  .tilt-read b {
    font-size: 24px;
  }

  .tilt-read em {
    display: none;
  }

  .tilt-head {
    font-size: 6px;
  }

  .tilt-foot {
    font-size: 6px;
  }

  .integrity {
    margin-top: 9px;
    padding-top: 7px;
  }

  .integrity-read b {
    font-size: 19px;
  }

  .integrity-read em {
    font-size: 6px;
  }

  .integrity-note {
    font-size: 6px;
  }

  .event-banner {
    top: 74px;
    left: 132px;
    right: 10px;
    min-width: 0;
    max-width: none;
    gap: 7px;
    padding: 7px 8px;
  }

  .event-flag {
    display: none;
  }

  .event-copy b {
    font-size: 11px;
  }

  .event-copy span {
    font-size: 8px;
    white-space: normal;
  }

  .event-banner em {
    font-size: 7px;
  }

  .combo-badge {
    top: 27%;
    right: 12px;
  }

  .assistant {
    width: 92px;
    left: 0;
    bottom: 2px;
  }

  .bubble {
    display: none;
  }

  .control-hint {
    bottom: 12px;
    font-size: 8px;
    gap: 6px;
    padding: 5px 9px;
  }

  .hint-sub {
    display: none;
  }

  .keycap {
    font-size: 7px;
    padding: 1px 4px;
  }

  .toast {
    top: 224px;
    max-width: 90vw;
    white-space: normal;
    text-align: center;
    font-size: 9px;
    padding: 7px 12px;
  }

  .title-inner {
    padding: 78px 18px 42px;
  }

  .title-lockup {
    gap: 10px;
    margin-top: 14px;
  }

  .seal {
    display: none;
  }

  .h1-top {
    font-size: 24px;
    letter-spacing: 0.36em;
  }

  .h1-main {
    font-size: clamp(66px, 19vw, 92px);
  }

  .title-en {
    margin-top: 8px;
    font-size: 8px;
    letter-spacing: 0.24em;
  }

  .lede {
    font-size: 11px;
    line-height: 1.85;
    margin-top: 16px;

    br {
      display: none;
    }
  }

  .title-steps {
    grid-template-columns: 1fr;
    gap: 7px;
    margin-top: 18px;
    padding-top: 14px;
  }

  .step {
    display: grid;
    grid-template-columns: 22px 48px 1fr;
    align-items: baseline;
    gap: 4px;

    b {
      font-size: 8px;
    }

    span {
      margin-top: 0;
      font-size: 12px;
    }

    p {
      margin: 0;
      font-size: 8px;
      line-height: 1.4;
    }
  }

  .title-actions {
    gap: 8px;
    margin-top: 22px;
    flex-wrap: wrap;
  }

  .title-actions .btn--primary {
    flex: 1 1 100%;
  }

  .title-actions .btn--ghost {
    flex: 1 1 0;
  }

  .btn {
    min-height: 46px;
    padding: 0 16px;
    font-size: 12px;
    letter-spacing: 0.12em;
  }

  .btn--primary {
    min-width: 0;
    flex: 1.25;
  }

  .btn--ghost {
    min-width: 0;
    flex: 1;
  }

  .title-record {
    margin-top: 18px;
    font-size: 7px;
  }

  .eyebrow {
    font-size: 8px;
    letter-spacing: 0.14em;
  }

  .eyebrow-tag {
    display: none;
  }

  .title-figure {
    position: absolute;
    right: 50%;
    bottom: 0;
    width: 190px;
    height: 230px;
    transform: translateX(50%);
    opacity: 1;
    animation: none;
  }

  .title-chibi {
    width: 100%;
    height: auto;
    aspect-ratio: 1;
    margin-bottom: 0;
    border-radius: 16px;
  }

  .title-sigil,
  .figure-ring {
    display: none;
  }

  .pause-screen {
    padding: 80px 16px 30px;
  }

  .pause-panel {
    padding: 26px 20px;
  }

  .pause-panel h2 {
    font-size: 28px;
  }

  .over-screen {
    padding: 76px 12px 22px;
    align-items: flex-start;
  }

  .over-panel {
    width: 100%;
    clip-path: polygon(0 0, calc(100% - 18px) 0, 100% 18px, 100% 100%, 18px 100%, 0 calc(100% - 18px));
  }

  .over-copy {
    padding: 22px 16px 24px;
  }

  .over-copy h2 {
    font-size: 33px;
  }

  .over-lede {
    font-size: 11px;
    line-height: 1.8;
  }

  .over-stats > div {
    padding: 9px 11px;
  }

  .over-actions .btn {
    flex: 1 1 100%;
  }

  .ranking-modal {
    padding: 10px;
  }

  .ranking-panel {
    max-height: 90vh;
    padding: 20px 18px 14px;
  }

  .ranking-head h3 {
    font-size: 24px;
  }

  .ranking-list-head,
  .ranking-list ol li {
    grid-template-columns: 34px 1fr 58px;
  }

  .ranking-list {
    min-height: 90px;
  }
}

@media (max-width: 380px) {
  .title-actions {
    flex-direction: column;
  }

  .btn--primary,
  .btn--ghost {
    width: 100%;
  }

  .metrics {
    gap: 11px;
  }

  .tilt-panel {
    width: 104px;
  }
}

@media (max-height: 700px) and (min-width: 821px) {
  .title-inner {
    padding-top: 84px;
    padding-bottom: 44px;
  }

  .lede {
    margin-top: 16px;
    line-height: 1.8;
  }

  .title-steps {
    margin-top: 16px;
    padding-top: 12px;
  }

  .title-actions {
    margin-top: 20px;
  }

  .title-record {
    margin-top: 16px;
  }

  .h1-main {
    font-size: clamp(68px, 8.2vw, 104px);
  }

  .title-figure {
    height: 76vh;
  }
}

/* ------------------------------------------------------------------ */
/* motion                                                              */
/* ------------------------------------------------------------------ */

@keyframes riseIn {
  from {
    opacity: 0;
    transform: translateY(22px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes figureIn {
  from {
    opacity: 0;
    transform: translateX(28px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translateX(0) scale(1);
  }
}

@keyframes overlayIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes panelIn {
  from {
    opacity: 0;
    transform: translateY(18px) scale(0.985);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes chibiFloat {
  0%,
  100% {
    transform: translateY(0) rotate(-0.4deg);
  }
  50% {
    transform: translateY(-7px) rotate(0.5deg);
  }
}

@keyframes sigilSpin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes comboIn {
  from {
    opacity: 0;
    transform: translateX(10px) scale(0.96);
  }
  to {
    opacity: 1;
    transform: translateX(0) scale(1);
  }
}

@keyframes dangerPulse {
  0%,
  100% {
    opacity: 0.45;
  }
  50% {
    opacity: 0.95;
  }
}

@keyframes recordPulse {
  0%,
  100% {
    box-shadow: 0 0 0 rgba(255, 215, 106, 0);
  }
  50% {
    box-shadow: 0 0 22px rgba(255, 215, 106, 0.25);
  }
}

@media (prefers-reduced-motion: reduce) {
  .title-chibi,
  .assistant-figure img,
  .title-sigil,
  .stage.is-danger::after,
  .record-stamp,
  .combo-badge {
    animation: none !important;
  }

  .stage.is-danger::after {
    opacity: 0.6;
  }

  .title-copy > *,
  .title-figure,
  .over-panel,
  .pause-panel {
    animation-duration: 0.01ms !important;
    animation-delay: 0ms !important;
  }
}
</style>
