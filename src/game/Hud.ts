import * as THREE from 'three';
import {
  RARITY_LABELS,
  type UpgradeDefinition,
} from './UpgradeSystem';

type DamageKind = 'enemy' | 'player';

interface MinimapStructure {
  position: THREE.Vector3;
  kind: 'tower' | 'nexus';
  alive: boolean;
}

const EQUIPMENT_META: Record<string, { label: string; icon: string }> = {
  damage: { label: '攻击法典（+10% 技能伤害）', icon: './ui/item-damage.png' },
  health: { label: '生命护符（+25 最大生命）', icon: './ui/item-health.png' },
  staff: { label: '星辉法杖（+15% 技能伤害）', icon: './ui/item-staff.png' },
  armor: { label: '守护铠甲（+40 最大生命）', icon: './ui/item-armor.png' },
  boots: { label: '疾行之靴（冷却缩减 8%）', icon: './ui/item-boots.png' },
  heal: { label: '星泉药剂', icon: './ui/item-heal.png' },
};

function formatKeyCode(code: string): string {
  if (code === 'Space') return 'SPC';
  if (code.startsWith('Key')) return code.slice(3);
  return code;
}

function element<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing HUD element: #${id}`);
  return found as T;
}

export class Hud {
  private readonly hpFill = element<HTMLDivElement>('hp-fill');
  private readonly hpText = element<HTMLSpanElement>('hp-text');
  private readonly manaFill = element<HTMLDivElement>('mana-fill');
  private readonly manaText = element<HTMLSpanElement>('mana-text');
  private readonly xpFill = element<HTMLDivElement>('xp-fill');
  private readonly xpText = element<HTMLSpanElement>('xp-text');
  private readonly levelText = element<HTMLSpanElement>('level-text');
  private readonly killsText = element<HTMLElement>('kills-text');
  private readonly goldText = element<HTMLElement>('gold-text');
  private readonly timer = element<HTMLDivElement>('match-timer');
  private readonly perf = element<HTMLDivElement>('perf');
  private readonly targetPanel = element<HTMLDivElement>('target-panel');
  private readonly targetHpText = element<HTMLSpanElement>('target-hp-text');
  private readonly targetHpFill = element<HTMLDivElement>('target-hp-fill');
  private readonly targetPhase = element<HTMLDivElement>('target-phase');
  private readonly targetName = element<HTMLSpanElement>('target-name');
  private readonly bossIntro = element<HTMLDivElement>('boss-intro');
  private readonly bossIntroTitle = element<HTMLHeadingElement>('boss-intro-title');
  private readonly bossIntroSubtitle = element<HTMLParagraphElement>('boss-intro-subtitle');
  private readonly hitDirection = element<HTMLDivElement>('hit-direction');
  private readonly helpScreen = element<HTMLDivElement>('help-screen');
  private readonly helpClose = element<HTMLButtonElement>('help-close');
  private readonly victoryScreen = element<HTMLDivElement>('victory-screen');
  private readonly victorySummary = element<HTMLParagraphElement>('victory-summary');
  private readonly victoryBest = element<HTMLParagraphElement>('victory-best');
  private readonly victoryRetry = element<HTMLButtonElement>('victory-retry-button');
  private readonly victoryTitle = element<HTMLHeadingElement>('victory-title');
  private readonly victoryBuild = element<HTMLParagraphElement>('victory-build');
  private readonly victoryScore = element<HTMLParagraphElement>('victory-score');
  private readonly deathTitle = element<HTMLHeadingElement>('death-title');
  private readonly upgradeScreen = element<HTMLDivElement>('upgrade-screen');
  private readonly upgradeSubtitle = element<HTMLParagraphElement>('upgrade-subtitle');
  private readonly upgradeOptions = element<HTMLDivElement>('upgrade-options');
  private readonly crosshair = element<HTMLDivElement>('crosshair');
  private readonly hitmarker = element<HTMLDivElement>('hitmarker');
  private readonly markStacks = element<HTMLDivElement>('mark-stacks');
  private readonly markPips = Array.from(
    this.markStacks.querySelectorAll<HTMLSpanElement>('span'),
  );
  private readonly comboPips = element<HTMLDivElement>('combo-pips');
  private readonly comboPipEls = Array.from(
    this.comboPips.querySelectorAll<HTMLSpanElement>('span'),
  );
  private readonly damageLayer = element<HTMLDivElement>('damage-layer');
  private readonly toastEl = element<HTMLDivElement>('toast');
  private readonly abilityElements = {
    q: {
      mask: element<HTMLDivElement>('q-cooldown-mask'),
      text: element<HTMLSpanElement>('q-cooldown-text'),
      card: element<HTMLDivElement>('ability-q'),
    },
    w: {
      mask: element<HTMLDivElement>('w-cooldown-mask'),
      text: element<HTMLSpanElement>('w-cooldown-text'),
      card: element<HTMLDivElement>('ability-w'),
    },
    e: {
      mask: element<HTMLDivElement>('e-cooldown-mask'),
      text: element<HTMLSpanElement>('e-cooldown-text'),
      card: element<HTMLDivElement>('ability-e'),
    },
    r: {
      mask: element<HTMLDivElement>('r-cooldown-mask'),
      text: element<HTMLSpanElement>('r-cooldown-text'),
      card: element<HTMLDivElement>('ability-r'),
    },
  } as const;
  private readonly keyLabels = {
    q: document.querySelector<HTMLElement>('[data-bind-key="q"]'),
    f: document.querySelector<HTMLElement>('[data-bind-key="f"]'),
    e: document.querySelector<HTMLElement>('[data-bind-key="e"]'),
    r: document.querySelector<HTMLElement>('[data-bind-key="r"]'),
  };
  private readonly basicAbility = element<HTMLDivElement>('ability-basic');
  private readonly cameraMode = element<HTMLSpanElement>('camera-mode');
  private readonly startScreen = element<HTMLDivElement>('start-screen');
  private readonly startButton = element<HTMLButtonElement>('start-button');
  private readonly pauseScreen = element<HTMLDivElement>('pause-screen');
  private readonly pauseStats = element<HTMLParagraphElement>('pause-stats');
  private readonly victoryStats = element<HTMLParagraphElement>('victory-stats');
  private readonly minimap = element<HTMLCanvasElement>('minimap');
  private readonly laneObjectives = element<HTMLDivElement>('lane-objectives');
  private readonly laneTowerText = element<HTMLElement>('lane-tower-text');
  private readonly laneTowerFill = element<HTMLDivElement>('lane-tower-fill');
  private readonly laneNexusText = element<HTMLElement>('lane-nexus-text');
  private readonly laneNexusFill = element<HTMLDivElement>('lane-nexus-fill');
  private readonly equipmentStrip = element<HTMLDivElement>('equipment-strip');
  private readonly equipmentSlots = element<HTMLDivElement>('equipment-slots');
  private readonly deathScreen = element<HTMLDivElement>('death-screen');
  private readonly deathCountdown = element<HTMLParagraphElement>('death-countdown');
  private readonly respawnButton = element<HTMLButtonElement>('respawn-button');

  private toastTimer = 0;
  private hitmarkerTimer = 0;
  private hitDirectionTimer = 0;
  private equipmentSignature = 'init';

  constructor() {
    this.setHealth(100, 100);
    this.setMana(160, 160);
  }

  setOnStartScreen(active: boolean): void {
    document.body.classList.toggle('on-start-screen', active);
  }

  setHudOptions(showPerf: boolean, showKeyHints: boolean): void {
    this.perf.classList.toggle('hidden', !showPerf);
    document.body.classList.toggle('show-key-hints', showKeyHints);
  }

  setKeyBindings(keys: {
    keyQ: string;
    keyF: string;
    keyE: string;
    keyR: string;
  }): void {
    if (this.keyLabels.q) this.keyLabels.q.textContent = formatKeyCode(keys.keyQ);
    if (this.keyLabels.f) this.keyLabels.f.textContent = formatKeyCode(keys.keyF);
    if (this.keyLabels.e) this.keyLabels.e.textContent = formatKeyCode(keys.keyE);
    if (this.keyLabels.r) this.keyLabels.r.textContent = formatKeyCode(keys.keyR);
  }

  setHealth(current: number, max: number): void {
    const ratio = Math.max(0, Math.min(1, current / max));
    this.hpFill.style.width = `${ratio * 100}%`;
    this.hpText.textContent = `${Math.max(0, Math.ceil(current))} / ${max}`;
    this.setLowHealth(ratio <= 0.3);
  }

  setMana(current: number, max: number): void {
    const ratio = Math.max(0, Math.min(1, current / max));
    this.manaFill.style.width = `${ratio * 100}%`;
    this.manaText.textContent = `${Math.max(0, Math.ceil(current))} / ${max}`;
  }

  setLevel(level: number): void {
    this.levelText.textContent = `Lv.${level}`;
  }

  setExperience(current: number, required: number, level: number): void {
    if (level >= 20) {
      this.xpFill.style.width = '100%';
      this.xpText.textContent = 'MAX LEVEL';
      return;
    }
    const ratio = required > 0 ? Math.max(0, Math.min(1, current / required)) : 0;
    this.xpFill.style.width = `${ratio * 100}%`;
    this.xpText.textContent = `${Math.floor(current)} / ${Math.floor(required)} XP`;
  }

  setKills(kills: number): void {
    this.killsText.textContent = String(kills);
  }

  setGold(gold: number): void {
    this.goldText.textContent = String(Math.max(0, Math.floor(gold)));
  }

  setTimer(seconds: number): void {
    const whole = Math.max(0, Math.floor(seconds));
    const minutes = Math.floor(whole / 60);
    const rest = whole % 60;
    this.timer.textContent = `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
  }

  setPerf(fps: number, drawCalls: number, triangles: number): void {
    this.perf.textContent = `FPS ${String(Math.round(fps)).padStart(3, ' ')} · DRAW ${drawCalls} · TRI ${Math.round(triangles / 1000)}k`;
  }

  setMode(mode: 'first' | 'third'): void {
    this.cameraMode.textContent = mode === 'first' ? '第一人称' : '第三人称';
  }

  setAbilityCooldown(
    slot: 'q' | 'w' | 'e' | 'r',
    remaining: number,
    total: number,
  ): void {
    const ratio = total > 0 ? Math.max(0, Math.min(1, remaining / total)) : 0;
    const ability = this.abilityElements[slot];
    ability.mask.style.setProperty('--cd-deg', `${(ratio * 360).toFixed(1)}deg`);
    ability.text.textContent = remaining > 0 ? remaining.toFixed(1) : '';
    ability.card.classList.toggle('ready', remaining <= 0);
    ability.card.classList.toggle('on-cooldown', remaining > 0);
  }

  setCooldown(remaining: number, total: number): void {
    this.setAbilityCooldown('q', remaining, total);
  }

  setMarks(stacks: number): void {
    this.markStacks.classList.toggle('hidden', stacks <= 0);
    this.markPips.forEach((pip, index) => {
      pip.classList.toggle('active', index < stacks);
    });
  }

  setComboPips(streak: number): void {
    const ready = streak >= 3;
    this.comboPips.classList.toggle('hidden', streak <= 0 && !ready);
    this.comboPips.classList.toggle('ready', ready);
    this.comboPipEls.forEach((pip, index) => {
      pip.classList.toggle('active', index < streak);
    });
  }

  pulseBasic(): void {
    this.basicAbility.classList.add('firing');
    window.setTimeout(() => this.basicAbility.classList.remove('firing'), 90);
  }

  pulseAbility(slot: 'q' | 'w' | 'e' | 'r'): void {
    const card = this.abilityElements[slot].card;
    card.classList.add('firing');
    window.setTimeout(() => card.classList.remove('firing'), 120);
  }

  pulseQ(): void {
    this.pulseAbility('q');
  }

  setTarget(
    visible: boolean,
    hp = 0,
    max = 1,
    phase = '第一阶段',
    name = '星蚀守卫',
  ): void {
    this.targetPanel.classList.toggle('hidden', !visible);
    if (!visible) return;

    const ratio = Math.max(0, Math.min(1, hp / max));
    this.targetHpFill.style.width = `${ratio * 100}%`;
    this.targetHpText.textContent = `${Math.max(0, Math.ceil(hp))} / ${max}`;
    this.targetPhase.textContent = phase;
    this.targetName.textContent = name;
  }

  showVictory(
    seconds: number,
    health: number,
    level: number,
    best: number | null,
    newBest: boolean,
    bossName = '星蚀守卫',
    build: string[] = [],
    score = 0,
    bestScore: number | null = null,
    difficulty = '普通',
    modifier = '无词缀',
  ): void {
    this.victoryTitle.textContent = `${bossName}已倒下`;
    this.victorySummary.textContent =
      `用时 ${formatSeconds(seconds)} · 剩余生命 ${Math.ceil(health)} · Lv.${level}`;
    this.victoryBuild.textContent =
      build.length > 0 ? `星辉构筑：${build.join(' · ')}` : '星辉构筑：无强化';
    this.victoryScore.textContent =
      `得分 ${score} · ${difficulty} · ${modifier}` +
      (bestScore === null ? '' : ` · 本地最高 ${bestScore}`);
    this.victoryBest.textContent =
      best === null
        ? '本地最快：暂无记录'
        : `本地最快 ${formatSeconds(best)}${newBest ? ' · 新纪录' : ''}`;
    this.victoryScreen.classList.remove('hidden');
  }

  hideVictory(): void {
    this.victoryScreen.classList.add('hidden');
  }

  bindVictoryRetry(callback: () => void): void {
    this.victoryRetry.addEventListener('click', callback);
  }

  showUpgrades(
    round: number,
    options: UpgradeDefinition[],
    onPick: (id: UpgradeDefinition['id']) => void,
  ): void {
    this.upgradeSubtitle.textContent = `第 ${round} 个首领前 · 选择一项星辉赐福`;
    this.upgradeOptions.replaceChildren();

    for (const option of options) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `upgrade-option rarity-${option.rarity}`;

      const glyphWrap = document.createElement('div');
      glyphWrap.className = 'upgrade-glyph';
      const glyphChar = document.createElement('span');
      glyphChar.textContent = option.glyph;
      glyphWrap.appendChild(glyphChar);

      const rarity = document.createElement('span');
      rarity.className = 'upgrade-rarity';
      rarity.textContent = RARITY_LABELS[option.rarity];

      const name = document.createElement('strong');
      name.textContent = option.name;

      const description = document.createElement('span');
      description.className = 'upgrade-desc';
      description.textContent = option.description;

      button.append(glyphWrap, rarity, name, description);
      button.addEventListener('click', () => {
        this.hideUpgrades();
        onPick(option.id);
      });
      this.upgradeOptions.appendChild(button);
    }

    this.upgradeScreen.classList.remove('hidden');
  }

  hideUpgrades(): void {
    this.upgradeScreen.classList.add('hidden');
  }

  setCrosshairTargeting(targeting: boolean): void {
    this.crosshair.classList.toggle('targeting', targeting);
  }

  hitMarker(): void {
    window.clearTimeout(this.hitmarkerTimer);
    this.hitmarker.classList.remove('active');
    void this.hitmarker.offsetWidth;
    this.hitmarker.classList.add('active');
    this.hitmarkerTimer = window.setTimeout(() => {
      this.hitmarker.classList.remove('active');
    }, 180);
  }

  showBossIntro(title: string, subtitle: string): void {
    this.bossIntroTitle.textContent = title;
    this.bossIntroSubtitle.textContent = subtitle;
    this.bossIntro.classList.remove('hidden');
  }

  hideBossIntro(): void {
    this.bossIntro.classList.add('hidden');
  }

  showHitDirection(angleRadians: number): void {
    this.hitDirection.style.setProperty('--hit-angle', `${angleRadians}rad`);
    this.hitDirection.classList.remove('hidden');
    window.clearTimeout(this.hitDirectionTimer);
    this.hitDirectionTimer = window.setTimeout(() => {
      this.hitDirection.classList.add('hidden');
    }, 520);
  }

  showHelp(): void {
    this.helpScreen.classList.remove('hidden');
  }

  hideHelp(): void {
    this.helpScreen.classList.add('hidden');
  }

  bindHelpClose(callback: () => void): void {
    this.helpClose.addEventListener('click', callback);
  }

  showDamage(
    worldPosition: THREE.Vector3,
    camera: THREE.Camera,
    amount: number,
    kind: DamageKind,
  ): void {
    const projected = worldPosition.clone().project(camera);
    if (projected.z < -1 || projected.z > 1) return;

    const x = (projected.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-projected.y * 0.5 + 0.5) * window.innerHeight;
    if (x < -40 || x > window.innerWidth + 40 || y < -40 || y > window.innerHeight + 40) {
      return;
    }

    const node = document.createElement('div');
    node.className = `damage-number ${kind}`;
    node.textContent = `-${Math.max(1, Math.round(amount))}`;
    node.style.left = `${x}px`;
    node.style.top = `${y}px`;
    this.damageLayer.appendChild(node);
    window.setTimeout(() => node.remove(), 760);
  }

  showToast(message: string, duration = 1600): void {
    this.toastEl.textContent = message;
    this.toastEl.classList.add('show');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('show');
    }, duration);
  }

  setLowHealth(low: boolean): void {
    document.body.classList.toggle('low-health', low);
  }

  setCombatStats(dealt: number, taken: number, hits: number): void {
    const text =
      `造成伤害 ${Math.round(dealt)} · 承受伤害 ${Math.round(taken)} · 命中 ${hits}`;
    this.pauseStats.textContent = text;
    this.victoryStats.textContent = text;
  }

  setEquipment(visible: boolean, items: string[]): void {
    const signature = `${visible}:${items.join(',')}`;
    if (signature === this.equipmentSignature) return;
    this.equipmentSignature = signature;
    this.equipmentStrip.classList.toggle('hidden', !visible);

    this.equipmentSlots.replaceChildren();
    for (let index = 0; index < 6; index += 1) {
      const slot = document.createElement('span');
      slot.className = 'equipment-slot';
      const item = items[index];
      const meta = item ? EQUIPMENT_META[item] : undefined;
      if (meta) {
        const img = document.createElement('img');
        img.src = meta.icon;
        img.alt = meta.label;
        img.draggable = false;
        slot.appendChild(img);
        slot.classList.add('filled');
        slot.title = meta.label;
      }
      this.equipmentSlots.appendChild(slot);
    }
  }

  setLaneObjectives(
    visible: boolean,
    towerHealth = 0,
    towerMax = 500,
    nexusHealth = 0,
    nexusMax = 1000,
  ): void {
    this.laneObjectives.classList.toggle('hidden', !visible);
    if (!visible) return;
    this.laneTowerText.textContent = `${Math.max(0, Math.ceil(towerHealth))} / ${towerMax}`;
    this.laneTowerFill.style.width = `${Math.max(0, Math.min(1, towerHealth / towerMax)) * 100}%`;
    this.laneNexusText.textContent = `${Math.max(0, Math.ceil(nexusHealth))} / ${nexusMax}`;
    this.laneNexusFill.style.width = `${Math.max(0, Math.min(1, nexusHealth / nexusMax)) * 100}%`;
  }

  updateMinimap(
    player: THREE.Vector3,
    boss: THREE.Vector3,
    bossAlive: boolean,
    adds: THREE.Vector3[] = [],
    playerYaw?: number,
    structures: MinimapStructure[] = [],
  ): void {
    const ctx = this.minimap.getContext('2d');
    if (!ctx) return;
    const width = this.minimap.width;
    const height = this.minimap.height;

    ctx.clearRect(0, 0, width, height);

    // 星穹深海渐层底色
    const bg = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      8,
      width * 0.5,
      height * 0.5,
      width * 0.65,
    );
    bg.addColorStop(0, '#0f1f3c');
    bg.addColorStop(1, '#040914');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // 峡谷通道轮廓与中央星环阵
    const padX = 10;
    const padY = 10;
    const innerW = width - padX * 2;
    const innerH = height - padY * 2;

    ctx.fillStyle = 'rgba(20, 38, 68, 0.52)';
    ctx.strokeStyle = 'rgba(200, 155, 60, 0.32)';
    ctx.lineWidth = 1;
    ctx.fillRect(padX, padY + 8, innerW, innerH - 16);
    ctx.strokeRect(padX, padY + 8, innerW, innerH - 16);

    // 中央星界圆阵纹饰
    const centerX = width * 0.56;
    const centerY = height * 0.5;
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(200, 155, 60, 0.28)';
    ctx.arc(centerX, centerY, 26, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.strokeStyle = 'rgba(72, 229, 255, 0.2)';
    ctx.arc(centerX, centerY, 17, 0, Math.PI * 2);
    ctx.stroke();

    // 细腻经纬线
    ctx.strokeStyle = 'rgba(72, 229, 255, 0.08)';
    ctx.lineWidth = 1;
    for (let x = padX + 24; x < width - padX; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, padY);
      ctx.lineTo(x, height - padY);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(padX, centerY);
    ctx.lineTo(width - padX, centerY);
    ctx.stroke();

    const mapPoint = (point: THREE.Vector3) => ({
      x: padX + Math.max(0, Math.min(1, (point.x + 27) / 45)) * innerW,
      y: padY + Math.max(0, Math.min(1, (point.z + 12) / 24)) * innerH,
    });

    // 中路防御塔与水晶菱形标
    for (const st of structures) {
      if (!st.alive) continue;
      const p = mapPoint(st.position);
      const r = st.kind === 'nexus' ? 6 : 4.5;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = st.kind === 'nexus' ? '#c084fc' : '#f3dc9b';
      ctx.strokeStyle = '#050a14';
      ctx.lineWidth = 1.2;
      ctx.fillRect(-r / 2, -r / 2, r, r);
      ctx.strokeRect(-r / 2, -r / 2, r, r);
      ctx.restore();
    }

    // 召唤物 / 小兵
    for (const add of adds) {
      const p = mapPoint(add);
      ctx.beginPath();
      ctx.fillStyle = '#c084fc';
      ctx.arc(p.x, p.y, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Boss 脉冲红标
    if (bossAlive) {
      const p = mapPoint(boss);
      const pulse = 7 + Math.sin(performance.now() * 0.005) * 1.8;
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(255, 92, 122, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.arc(p.x, p.y, pulse, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.fillStyle = '#ff4d6d';
      ctx.arc(p.x, p.y, 4.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.fillStyle = '#ffd6df';
      ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // 玩家青色视野锥 + 核心星标
    const pp = mapPoint(player);
    if (typeof playerYaw === 'number') {
      const heading = Math.atan2(-Math.cos(playerYaw), -Math.sin(playerYaw));
      const cone = ctx.createRadialGradient(pp.x, pp.y, 2, pp.x, pp.y, 24);
      cone.addColorStop(0, 'rgba(72, 229, 255, 0.44)');
      cone.addColorStop(1, 'rgba(72, 229, 255, 0)');
      ctx.beginPath();
      ctx.moveTo(pp.x, pp.y);
      ctx.arc(pp.x, pp.y, 24, heading - 0.45, heading + 0.45);
      ctx.closePath();
      ctx.fillStyle = cone;
      ctx.fill();
    }

    ctx.beginPath();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 1.4;
    ctx.fillStyle = '#48e5ff';
    ctx.arc(pp.x, pp.y, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  setStartReady(): void {
    this.startButton.disabled = false;
    this.startButton.textContent = '踏入星辉峡谷';
  }

  showStart(): void {
    this.setOnStartScreen(true);
    this.startScreen.classList.remove('hidden');
  }

  hideStart(): void {
    this.startScreen.classList.add('hidden');
  }

  showPause(): void {
    this.pauseScreen.classList.remove('hidden');
  }

  hidePause(): void {
    this.pauseScreen.classList.add('hidden');
  }

  showDeath(seconds: number, bossName = '星蚀守卫'): void {
    this.deathTitle.textContent = `你被${bossName}击倒了`;
    this.deathCountdown.textContent = `正在重构星辉之躯… ${Math.max(0, Math.ceil(seconds))}`;
    this.respawnButton.disabled = true;
    this.respawnButton.textContent = '等待复活';
    this.deathScreen.classList.remove('hidden');
  }

  setDeathCountdown(seconds: number): void {
    this.deathCountdown.textContent =
      seconds > 0
        ? `正在重构星辉之躯… ${Math.ceil(seconds)}`
        : '星辉已重新凝聚。';
    this.respawnButton.disabled = seconds > 0;
    this.respawnButton.textContent = seconds > 0 ? '等待复活' : '重返峡谷';
  }

  hideDeath(): void {
    this.deathScreen.classList.add('hidden');
  }

  bindRespawn(callback: () => void): void {
    this.respawnButton.addEventListener('click', callback);
  }
}

function formatSeconds(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(whole / 60);
  const rest = whole % 60;
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}
