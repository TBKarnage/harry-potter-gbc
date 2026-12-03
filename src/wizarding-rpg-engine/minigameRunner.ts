import type { GbcButton, MinigameDifficulty, MinigameSpec } from './types';

export interface MinigameRuntime {
  spec: MinigameSpec;
  difficulty: MinigameDifficulty;
  isStoryMode: boolean;
  attempts: number;
  phase: 'briefing' | 'playing' | 'finished';
  score: number;
  targetScore: number;
  timeLeft: number;
  streak: number;
  flashText: string;
  flashTimer: number;

  // Player / reticle coords
  px: number;
  py: number;
  lane: number; // 0, 1, 2
  jumpTimer: number;
  boostTimer: number;
  cloaked: boolean;
  powerMeter: number;
  powerDir: number;

  // Dynamic entities (coins, bludgers, snitch, lantern guards, rhythm notes, gnomes/pixies, chess targets)
  entities: Array<{
    id: number;
    kind: 'good' | 'bonus' | 'hazard' | 'guard' | 'projectile';
    x: number;
    y: number;
    vx: number;
    vy: number;
    lane: number;
    btn?: GbcButton;
    ttl: number;
    hit?: boolean;
  }>;
  spawnAccum: number;
  nextEntityId: number;
}

export function createMinigameRuntime(
  spec: MinigameSpec,
  difficulty: MinigameDifficulty,
  isStoryMode: boolean,
  attempts = 1
): MinigameRuntime {
  const targetScore = spec.targets[difficulty];
  const base: MinigameRuntime = {
    spec,
    difficulty,
    isStoryMode,
    attempts,
    phase: 'briefing',
    score: 0,
    targetScore,
    timeLeft: spec.durationSec,
    streak: 0,
    flashText: '',
    flashTimer: 0,
    px: 80,
    py: 76,
    lane: 1,
    jumpTimer: 0,
    boostTimer: 0,
    cloaked: false,
    powerMeter: 0.5,
    powerDir: 1,
    entities: [],
    spawnAccum: 0,
    nextEntityId: 1,
  };

  if (spec.mechanic === 'aerial_catch') {
    base.px = 34;
    base.py = 76;
    // Spawn persistent golden snitch / remembrall / key target
    base.entities.push({
      id: base.nextEntityId++,
      kind: 'bonus',
      x: 124,
      y: 68,
      vx: -28,
      vy: 34,
      lane: 0,
      ttl: 999,
    });
  } else if (spec.mechanic === 'stealth_maze') {
    base.px = 20;
    base.py = 118;
    // 2 patrolling guards with lantern vision cones
    base.entities.push(
      { id: base.nextEntityId++, kind: 'guard', x: 76, y: 54, vx: 36, vy: 0, lane: 0, ttl: 999 },
      { id: base.nextEntityId++, kind: 'guard', x: 96, y: 94, vx: -40, vy: 0, lane: 1, ttl: 999 }
    );
    spawnStealthTokens(base);
  } else if (spec.mechanic === 'tactical_aim') {
    base.lane = 2; // 0..4 columns
    spawnTacticalRow(base);
  }

  return base;
}

function spawnStealthTokens(rt: MinigameRuntime): void {
  const spots = [
    [36, 42],
    [132, 42],
    [80, 74],
    [134, 116],
    [48, 114],
  ];
  for (const [sx, sy] of spots) {
    rt.entities.push({
      id: rt.nextEntityId++,
      kind: 'good',
      x: sx,
      y: sy,
      vx: 0,
      vy: 0,
      lane: 0,
      ttl: 999,
    });
  }
}

function spawnTacticalRow(rt: MinigameRuntime): void {
  rt.entities = rt.entities.filter((e) => e.kind === 'projectile');
  const hazardCol = Math.floor(Math.random() * 5);
  const bonusCol = (hazardCol + 1 + Math.floor(Math.random() * 4)) % 5;
  for (let col = 0; col < 5; col++) {
    const x = 24 + col * 28;
    rt.entities.push({
      id: rt.nextEntityId++,
      kind: col === hazardCol ? 'hazard' : col === bonusCol ? 'bonus' : 'good',
      x,
      y: 42,
      vx: 0,
      vy: 0,
      lane: col,
      ttl: 999,
    });
  }
}

export function handleMinigameButtonPress(
  rt: MinigameRuntime,
  btn: GbcButton
): { sfx?: 'confirm' | 'cursor' | 'spellHit' | 'heal' | 'cancel'; doneResult?: 'win' | 'exit' } {
  if (rt.phase === 'briefing') {
    if (btn === 'A' || btn === 'START') {
      rt.phase = 'playing';
      return { sfx: 'confirm' };
    }
    if (btn === 'B' && !rt.isStoryMode) {
      return { sfx: 'cancel', doneResult: 'exit' };
    }
    return {};
  }

  if (rt.phase === 'finished') {
    const won = rt.score >= rt.targetScore;
    if (btn === 'A' || btn === 'START') {
      if (won) {
        return { sfx: 'confirm', doneResult: 'win' };
      }
      // Retry!
      const fresh = createMinigameRuntime(rt.spec, rt.difficulty, rt.isStoryMode, rt.attempts + 1);
      fresh.phase = 'playing';
      Object.assign(rt, fresh);
      return { sfx: 'confirm' };
    }
    if (btn === 'B') {
      if (rt.isStoryMode && rt.attempts >= 2) {
        // Kid-friendly Story Assist after 2 tries so story never softlocks
        return { sfx: 'confirm', doneResult: 'win' };
      }
      return { sfx: 'cancel', doneResult: won ? 'win' : 'exit' };
    }
    return {};
  }

  // Playing phase discrete presses
  const mech = rt.spec.mechanic;

  if (mech === 'rail_switch') {
    if (btn === 'UP' && rt.lane > 0) {
      rt.lane -= 1;
      return { sfx: 'cursor' };
    }
    if (btn === 'DOWN' && rt.lane < 2) {
      rt.lane += 1;
      return { sfx: 'cursor' };
    }
    if (btn === 'A' && rt.jumpTimer <= 0) {
      rt.jumpTimer = 0.52;
      return { sfx: 'confirm' };
    }
  } else if (mech === 'aerial_catch') {
    if (btn === 'A' && rt.boostTimer <= 0) {
      rt.boostTimer = 0.35;
      return { sfx: 'confirm' };
    }
  } else if (mech === 'rhythm_spell') {
    const validBtns: GbcButton[] = ['LEFT', 'UP', 'RIGHT', 'A'];
    if (validBtns.includes(btn)) {
      // Find closest note near hit line (y = 116)
      let bestNote: (typeof rt.entities)[number] | null = null;
      let bestDist = 999;
      for (const e of rt.entities) {
        if (e.hit || e.btn !== btn) continue;
        const d = Math.abs(e.y - 116);
        if (d < bestDist) {
          bestDist = d;
          bestNote = e;
        }
      }
      if (bestNote && bestDist <= 22) {
        bestNote.hit = true;
        rt.streak += 1;
        const pts = bestDist <= 9 ? 22 + Math.min(12, rt.streak * 2) : 14;
        rt.score += pts;
        rt.flashText = bestDist <= 9 ? `PERFECT +${pts}!` : `GOOD +${pts}`;
        rt.flashTimer = 0.55;
        return { sfx: 'heal' };
      } else {
        rt.streak = 0;
        rt.flashText = 'MISS!';
        rt.flashTimer = 0.4;
        return { sfx: 'cancel' };
      }
    }
  } else if (mech === 'whack_lasso') {
    if (btn === 'A') {
      for (const e of rt.entities) {
        if (e.hit) continue;
        const dist = Math.hypot(e.x - rt.px, e.y - rt.py);
        if (dist <= 20) {
          e.hit = true;
          if (e.kind === 'hazard') {
            rt.score = Math.max(0, rt.score - 12);
            rt.streak = 0;
            rt.flashText = 'OUCH -12!';
            rt.flashTimer = 0.45;
            return { sfx: 'spellHit' };
          }
          rt.streak += 1;
          const pts = (e.kind === 'bonus' ? 28 : 16) + Math.min(10, rt.streak * 2);
          rt.score += pts;
          rt.flashText = `CAUGHT +${pts}!`;
          rt.flashTimer = 0.5;
          return { sfx: 'heal' };
        }
      }
      return { sfx: 'cursor' };
    }
  } else if (mech === 'tactical_aim') {
    if (btn === 'LEFT' && rt.lane > 0) {
      rt.lane -= 1;
      return { sfx: 'cursor' };
    }
    if (btn === 'RIGHT' && rt.lane < 4) {
      rt.lane += 1;
      return { sfx: 'cursor' };
    }
    if (btn === 'A') {
      const hasActiveShot = rt.entities.some((e) => e.kind === 'projectile');
      if (!hasActiveShot) {
        const powerBonus = Math.round(rt.powerMeter * 14);
        rt.entities.push({
          id: rt.nextEntityId++,
          kind: 'projectile',
          x: 24 + rt.lane * 28,
          y: 120,
          vx: 0,
          vy: -170,
          lane: powerBonus,
          ttl: 2,
        });
        return { sfx: 'confirm' };
      }
    }
  }

  return {};
}

export function stepMinigameRuntime(
  rt: MinigameRuntime,
  dt: number,
  heldButtons: ReadonlySet<GbcButton>
): { sfx?: 'heal' | 'spellHit' } {
  if (rt.phase !== 'playing') return {};

  const spd = rt.spec.speedMultiplier[rt.difficulty];
  rt.timeLeft = Math.max(0, rt.timeLeft - dt);
  if (rt.flashTimer > 0) rt.flashTimer = Math.max(0, rt.flashTimer - dt);
  if (rt.jumpTimer > 0) rt.jumpTimer = Math.max(0, rt.jumpTimer - dt);
  if (rt.boostTimer > 0) rt.boostTimer = Math.max(0, rt.boostTimer - dt);

  if (rt.timeLeft <= 0) {
    rt.phase = 'finished';
    return {};
  }

  const mech = rt.spec.mechanic;
  let sfxOut: 'heal' | 'spellHit' | undefined;

  if (mech === 'rail_switch') {
    rt.spawnAccum += dt * spd;
    if (rt.spawnAccum >= 0.52) {
      rt.spawnAccum = 0;
      const lane = Math.floor(Math.random() * 3);
      const isHazard = Math.random() < 0.34;
      rt.entities.push({
        id: rt.nextEntityId++,
        kind: isHazard ? 'hazard' : Math.random() < 0.25 ? 'bonus' : 'good',
        x: 166,
        y: 52 + lane * 30,
        vx: -88 * spd,
        vy: 0,
        lane,
        ttl: 4,
      });
    }
    const playerY = 52 + rt.lane * 30;
    for (const e of rt.entities) {
      e.x += e.vx * dt;
      if (!e.hit && Math.abs(e.x - 32) < 12 && e.lane === rt.lane) {
        if (e.kind === 'hazard') {
          if (rt.jumpTimer <= 0) {
            e.hit = true;
            rt.score = Math.max(0, rt.score - 14);
            rt.flashText = 'BUMP -14!';
            rt.flashTimer = 0.45;
            sfxOut = 'spellHit';
          }
        } else {
          e.hit = true;
          const pts = e.kind === 'bonus' ? 24 : 14;
          rt.score += pts;
          rt.flashText = `+${pts}!`;
          rt.flashTimer = 0.35;
          sfxOut = 'heal';
        }
      }
    }
    rt.py = playerY;
    rt.entities = rt.entities.filter((e) => !e.hit && e.x > -16);
  } else if (mech === 'aerial_catch') {
    const moveSpd = (rt.boostTimer > 0 ? 128 : 78) * (0.9 + spd * 0.12);
    if (heldButtons.has('LEFT')) rt.px -= moveSpd * dt;
    if (heldButtons.has('RIGHT')) rt.px += moveSpd * dt;
    if (heldButtons.has('UP')) rt.py -= moveSpd * dt;
    if (heldButtons.has('DOWN')) rt.py += moveSpd * dt;
    rt.px = Math.max(14, Math.min(146, rt.px));
    rt.py = Math.max(32, Math.min(132, rt.py));

    rt.spawnAccum += dt * spd;
    if (rt.spawnAccum >= 0.85) {
      rt.spawnAccum = 0;
      const isBludger = Math.random() < 0.48;
      rt.entities.push({
        id: rt.nextEntityId++,
        kind: isBludger ? 'hazard' : 'good',
        x: 164,
        y: 34 + Math.random() * 94,
        vx: -(65 + Math.random() * 40) * spd,
        vy: (Math.random() - 0.5) * 32,
        lane: 0,
        ttl: 5,
      });
    }

    for (const e of rt.entities) {
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (e.kind === 'bonus') {
        // Snitch / Remembrall / Silver Key bounces inside arena!
        if (e.x < 24 || e.x > 146) e.vx = -e.vx;
        if (e.y < 32 || e.y > 130) e.vy = -e.vy;
        e.x = Math.max(24, Math.min(146, e.x));
        e.y = Math.max(32, Math.min(130, e.y));
        if (Math.hypot(e.x - rt.px, e.y - rt.py) < 15) {
          rt.score += 30;
          rt.flashText = 'SNATCHED +30!';
          rt.flashTimer = 0.55;
          e.x = rt.px < 80 ? 136 : 32;
          e.y = 36 + Math.random() * 88;
          e.vx = (Math.random() < 0.5 ? -1 : 1) * 52 * spd;
          e.vy = (Math.random() < 0.5 ? -1 : 1) * 46 * spd;
          sfxOut = 'heal';
        }
      } else if (!e.hit && Math.hypot(e.x - rt.px, e.y - rt.py) < 13) {
        e.hit = true;
        if (e.kind === 'hazard') {
          rt.score = Math.max(0, rt.score - 15);
          rt.flashText = 'BLUDGER -15!';
          rt.flashTimer = 0.45;
          sfxOut = 'spellHit';
        } else {
          rt.score += 14;
          rt.flashText = '+14!';
          rt.flashTimer = 0.35;
          sfxOut = 'heal';
        }
      }
    }
    rt.entities = rt.entities.filter((e) => e.kind === 'bonus' || (!e.hit && e.x > -18));
  } else if (mech === 'stealth_maze') {
    rt.cloaked = heldButtons.has('B');
    const walkSpd = rt.cloaked ? 38 : 68;
    if (heldButtons.has('LEFT')) rt.px -= walkSpd * dt;
    if (heldButtons.has('RIGHT')) rt.px += walkSpd * dt;
    if (heldButtons.has('UP')) rt.py -= walkSpd * dt;
    if (heldButtons.has('DOWN')) rt.py += walkSpd * dt;
    rt.px = Math.max(14, Math.min(146, rt.px));
    rt.py = Math.max(32, Math.min(132, rt.py));

    for (const e of rt.entities) {
      if (e.kind === 'guard') {
        e.x += e.vx * spd * dt;
        if (e.x < 26 || e.x > 134) e.vx = -e.vx;
        const coneCenterX = e.x + (e.vx >= 0 ? 18 : -18);
        const dist = Math.hypot(rt.px - coneCenterX, rt.py - e.y);
        if (!rt.cloaked && dist < 19) {
          rt.score = Math.max(0, rt.score - 18);
          rt.px = 20;
          rt.py = 122;
          rt.flashText = 'SPOTTED!';
          rt.flashTimer = 0.6;
          sfxOut = 'spellHit';
        }
      } else if (e.kind === 'good' && !e.hit) {
        if (Math.hypot(rt.px - e.x, rt.py - e.y) < 13) {
          e.hit = true;
          rt.score += 28;
          rt.flashText = 'CLUE +28!';
          rt.flashTimer = 0.45;
          sfxOut = 'heal';
        }
      }
    }
    if (rt.entities.filter((e) => e.kind === 'good' && !e.hit).length === 0) {
      rt.score += 35;
      rt.flashText = 'FLOOR CLEAR +35!';
      rt.flashTimer = 0.6;
      spawnStealthTokens(rt);
    }
  } else if (mech === 'rhythm_spell') {
    const btns: GbcButton[] = ['LEFT', 'UP', 'RIGHT', 'A'];
    rt.spawnAccum += dt * spd;
    if (rt.spawnAccum >= 0.62) {
      rt.spawnAccum = 0;
      const laneIdx = Math.floor(Math.random() * 4);
      rt.entities.push({
        id: rt.nextEntityId++,
        kind: 'good',
        x: 32 + laneIdx * 32,
        y: 26,
        vx: 0,
        vy: 66 * spd,
        lane: laneIdx,
        btn: btns[laneIdx],
        ttl: 5,
      });
    }
    for (const e of rt.entities) {
      e.y += e.vy * dt;
      if (!e.hit && e.y > 136) {
        e.hit = true;
        rt.streak = 0;
      }
    }
    rt.entities = rt.entities.filter((e) => !e.hit && e.y <= 140);
  } else if (mech === 'whack_lasso') {
    const retSpd = 96;
    if (heldButtons.has('LEFT')) rt.px -= retSpd * dt;
    if (heldButtons.has('RIGHT')) rt.px += retSpd * dt;
    if (heldButtons.has('UP')) rt.py -= retSpd * dt;
    if (heldButtons.has('DOWN')) rt.py += retSpd * dt;
    rt.px = Math.max(18, Math.min(142, rt.px));
    rt.py = Math.max(36, Math.min(128, rt.py));

    rt.spawnAccum += dt * spd;
    if (rt.spawnAccum >= 0.68 && rt.entities.length < 5) {
      rt.spawnAccum = 0;
      rt.entities.push({
        id: rt.nextEntityId++,
        kind: Math.random() < 0.2 ? 'hazard' : Math.random() < 0.3 ? 'bonus' : 'good',
        x: 24 + Math.random() * 112,
        y: 40 + Math.random() * 82,
        vx: (Math.random() - 0.5) * 28 * spd,
        vy: (Math.random() - 0.5) * 28 * spd,
        lane: 0,
        ttl: 2.3 / spd,
      });
    }
    for (const e of rt.entities) {
      e.ttl -= dt;
      e.x = Math.max(20, Math.min(140, e.x + e.vx * dt));
      e.y = Math.max(36, Math.min(128, e.y + e.vy * dt));
    }
    rt.entities = rt.entities.filter((e) => !e.hit && e.ttl > 0);
  } else if (mech === 'tactical_aim') {
    rt.powerMeter += rt.powerDir * dt * 1.45 * spd;
    if (rt.powerMeter >= 1) {
      rt.powerMeter = 1;
      rt.powerDir = -1;
    } else if (rt.powerMeter <= 0.1) {
      rt.powerMeter = 0.1;
      rt.powerDir = 1;
    }

    let needFreshRow = false;
    for (const proj of rt.entities) {
      if (proj.kind !== 'projectile') continue;
      proj.y += proj.vy * dt;
      for (const target of rt.entities) {
        if (target.kind === 'projectile' || target.hit) continue;
        if (Math.hypot(proj.x - target.x, proj.y - target.y) < 12) {
          proj.hit = true;
          target.hit = true;
          if (target.kind === 'hazard') {
            rt.score = Math.max(0, rt.score - 14);
            rt.flashText = 'FOUL -14!';
            rt.flashTimer = 0.45;
            sfxOut = 'spellHit';
          } else {
            const pts = (target.kind === 'bonus' ? 28 : 16) + proj.lane;
            rt.score += pts;
            rt.flashText = `STRIKE +${pts}!`;
            rt.flashTimer = 0.5;
            sfxOut = 'heal';
          }
          needFreshRow = true;
          break;
        }
      }
    }
    rt.entities = rt.entities.filter((e) => !e.hit && e.y > 16);
    if (needFreshRow) {
      spawnTacticalRow(rt);
    }
  }

  return { sfx: sfxOut };
}

export function renderMinigameCanvas(ctx: CanvasRenderingContext2D, rt: MinigameRuntime, tick: number): void {
  const { spec } = rt;
  ctx.fillStyle = spec.themeColor;
  ctx.fillRect(0, 0, 160, 144);

  // Top HUD bar
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 160, 22);
  ctx.strokeStyle = spec.accentColor;
  ctx.strokeRect(0.5, 0.5, 159, 21);

  ctx.fillStyle = '#f8fafc';
  setCrispPixelFont(ctx, 7, true);
  ctx.fillText(`PTS:${rt.score}/${rt.targetScore}`, 4, 9);
  ctx.fillStyle = spec.accentColor;
  ctx.fillText(rt.difficulty.toUpperCase(), 4, 18);
  ctx.fillStyle = rt.timeLeft <= 6 ? '#f87171' : '#fde047';
  ctx.fillText(`TIME:${Math.ceil(rt.timeLeft)}s`, 112, 13);

  if (rt.phase === 'briefing') {
    ctx.fillStyle = 'rgba(10, 12, 20, 0.9)';
    ctx.fillRect(8, 28, 144, 108);
    ctx.strokeStyle = spec.accentColor;
    ctx.strokeRect(8.5, 28.5, 143, 107);

    ctx.fillStyle = spec.accentColor;
    setCrispPixelFont(ctx, 8, true);
    ctx.fillText(spec.name.slice(0, 22), 14, 42);

    ctx.fillStyle = '#e2e8f0';
    setCrispPixelFont(ctx, 7, false);
    drawWrappedPixelText(ctx, spec.instructions, 14, 55, 132, 10);

    ctx.fillStyle = '#fde047';
    ctx.fillText(spec.controlsHint.slice(0, 26), 14, 104);
    ctx.fillStyle = '#4ade80';
    ctx.fillText(`GOAL: ${rt.targetScore} PTS (${rt.difficulty.toUpperCase()})`, 14, 116);
    if (Math.floor(tick * 3) % 2 === 0) {
      ctx.fillStyle = '#ffffff';
      ctx.fillText('PRESS A TO START!', 38, 130);
    }
    return;
  }

  const mech = spec.mechanic;

  if (mech === 'rail_switch') {
    for (let l = 0; l < 3; l++) {
      const ly = 52 + l * 30;
      ctx.fillStyle = '#44403c';
      ctx.fillRect(0, ly + 5, 160, 3);
      for (let rx = -((Math.floor(tick * 90) % 16)); rx < 160; rx += 16) {
        ctx.fillStyle = '#a8a29e';
        ctx.fillRect(rx, ly + 4, 4, 5);
      }
    }
    for (const e of rt.entities) {
      if (e.kind === 'hazard') {
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(Math.round(e.x - 5), Math.round(e.y - 6), 10, 12);
      } else {
        ctx.fillStyle = e.kind === 'bonus' ? '#fde047' : '#38bdf8';
        ctx.fillRect(Math.round(e.x - 4), Math.round(e.y - 4), 8, 8);
      }
    }
    const jumpLift = rt.jumpTimer > 0 ? Math.sin((rt.jumpTimer / 0.52) * Math.PI) * 14 : 0;
    const py = Math.round(rt.py - jumpLift);
    ctx.fillStyle = spec.id === 'flying_anglia' ? '#38bdf8' : '#b45309';
    ctx.fillRect(22, py - 6, 18, 11);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(26, py - 10, 8, 5);
  } else if (mech === 'aerial_catch') {
    // Cloud streaks
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (let i = 0; i < 4; i++) {
      const cx = 160 - ((Math.floor(tick * 45) + i * 44) % 180);
      ctx.fillRect(cx, 36 + i * 24, 22, 4);
    }
    for (const e of rt.entities) {
      const ex = Math.round(e.x);
      const ey = Math.round(e.y);
      if (e.kind === 'bonus') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ex - 7, ey - 3, 14, 2);
        ctx.fillStyle = spec.accentColor;
        ctx.fillRect(ex - 4, ey - 4, 8, 8);
      } else if (e.kind === 'hazard') {
        ctx.fillStyle = '#7f1d1d';
        ctx.fillRect(ex - 5, ey - 5, 10, 10);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(ex - 3, ey - 3, 6, 6);
      } else {
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(ex - 3, ey - 3, 6, 6);
      }
    }
    // Broomstick & Harry
    const hx = Math.round(rt.px);
    const hy = Math.round(rt.py);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(hx - 10, hy + 2, 20, 3);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(hx - 3, hy - 5, 7, 8);
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(hx - 1, hy - 9, 5, 4);
  } else if (mech === 'stealth_maze') {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
    ctx.strokeRect(10.5, 26.5, 139, 111);

    for (const e of rt.entities) {
      if (e.kind === 'guard') {
        const gx = Math.round(e.x);
        const gy = Math.round(e.y);
        const coneX = e.vx >= 0 ? gx + 6 : gx - 30;
        ctx.fillStyle = 'rgba(253, 224, 71, 0.28)';
        ctx.fillRect(coneX, gy - 12, 24, 24);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(gx - 4, gy - 6, 8, 12);
      } else if (!e.hit) {
        ctx.fillStyle = spec.accentColor;
        ctx.fillRect(Math.round(e.x - 4), Math.round(e.y - 4), 8, 8);
      }
    }
    ctx.fillStyle = rt.cloaked ? 'rgba(125, 211, 252, 0.45)' : '#ef4444';
    ctx.fillRect(Math.round(rt.px - 4), Math.round(rt.py - 5), 8, 10);
  } else if (mech === 'rhythm_spell') {
    const labels = ['<', '^', '>', 'A'];
    for (let i = 0; i < 4; i++) {
      const lx = 32 + i * 32;
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.beginPath();
      ctx.moveTo(lx, 24);
      ctx.lineTo(lx, 134);
      ctx.stroke();

      ctx.strokeStyle = spec.accentColor;
      ctx.strokeRect(lx - 8.5, 108.5, 17, 15);
      ctx.fillStyle = '#cbd5e1';
      setCrispPixelFont(ctx, 8, true);
      ctx.fillText(labels[i], lx - 3, 119);
    }
    for (const e of rt.entities) {
      if (e.hit) continue;
      const nx = Math.round(e.x);
      const ny = Math.round(e.y);
      ctx.fillStyle = spec.accentColor;
      ctx.fillRect(nx - 7, ny - 6, 14, 12);
      ctx.fillStyle = '#0f172a';
      setCrispPixelFont(ctx, 8, true);
      const lbl = e.btn === 'LEFT' ? '<' : e.btn === 'UP' ? '^' : e.btn === 'RIGHT' ? '>' : 'A';
      ctx.fillText(lbl, nx - 3, ny + 3);
    }
  } else if (mech === 'whack_lasso') {
    for (const e of rt.entities) {
      if (e.hit) continue;
      const ex = Math.round(e.x);
      const ey = Math.round(e.y);
      ctx.fillStyle = e.kind === 'hazard' ? '#ef4444' : e.kind === 'bonus' ? '#fde047' : spec.accentColor;
      ctx.fillRect(ex - 6, ey - 6, 12, 12);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(ex - 3, ey - 2, 2, 2);
      ctx.fillRect(ex + 1, ey - 2, 2, 2);
    }
    const rx = Math.round(rt.px);
    const ry = Math.round(rt.py);
    ctx.strokeStyle = '#ffffff';
    ctx.strokeRect(rx - 9.5, ry - 9.5, 19, 19);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(rx - 1, ry - 1, 2, 2);
  } else if (mech === 'tactical_aim') {
    for (const e of rt.entities) {
      const ex = Math.round(e.x);
      const ey = Math.round(e.y);
      if (e.kind === 'projectile') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ex - 3, ey - 5, 6, 10);
      } else {
        ctx.fillStyle = e.kind === 'hazard' ? '#ef4444' : e.kind === 'bonus' ? '#fde047' : '#cbd5e1';
        ctx.fillRect(ex - 7, ey - 7, 14, 14);
      }
    }
    const aimX = 24 + rt.lane * 28;
    ctx.fillStyle = spec.accentColor;
    ctx.fillRect(aimX - 7, 122, 14, 10);
    // Power meter bar at bottom
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(16, 136, 128, 5);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(16, 136, Math.round(128 * rt.powerMeter), 5);
  }

  if (rt.flashTimer > 0 && rt.flashText) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(36, 25, 88, 12);
    ctx.fillStyle = '#fde047';
    setCrispPixelFont(ctx, 7, true);
    ctx.fillText(rt.flashText, 40, 34);
  }

  if (rt.phase === 'finished') {
    const won = rt.score >= rt.targetScore;
    ctx.fillStyle = 'rgba(9, 12, 20, 0.92)';
    ctx.fillRect(12, 32, 136, 98);
    ctx.strokeStyle = won ? '#4ade80' : '#f87171';
    ctx.strokeRect(12.5, 32.5, 135, 97);

    ctx.fillStyle = won ? '#4ade80' : '#f87171';
    setCrispPixelFont(ctx, 9, true);
    ctx.fillText(won ? 'CHALLENGE CLEARED!' : 'TRY AGAIN!', 24, 50);

    ctx.fillStyle = '#f8fafc';
    setCrispPixelFont(ctx, 8, false);
    ctx.fillText(`FINAL SCORE: ${rt.score}`, 26, 68);
    ctx.fillText(`TARGET:      ${rt.targetScore}`, 26, 80);

    ctx.fillStyle = '#fde047';
    setCrispPixelFont(ctx, 7, false);
    ctx.fillText(won ? 'A: CLAIM REWARD & CONTINUE' : 'A: RETRY CHALLENGE', 20, 102);
    if (!won && rt.isStoryMode && rt.attempts >= 2) {
      ctx.fillStyle = '#93c5fd';
      ctx.fillText('B: STORY ASSIST ADVANCE', 20, 116);
    } else if (!rt.isStoryMode || won) {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText('B: RETURN', 20, 116);
    }
  }
}

export const CRISP_UI_FONT_STACK =
  'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

export function setCrispPixelFont(
  ctx: CanvasRenderingContext2D,
  sizePx: number,
  bold = false
): void {
  const adjusted = Math.max(6.4, sizePx);
  ctx.font = `${bold ? '700' : '600'} ${adjusted}px ${CRISP_UI_FONT_STACK}`;
  ctx.textBaseline = 'alphabetic';
}

export function drawWrappedPixelText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): void {
  const words = text.split(' ');
  let line = '';
  let curY = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, curY);
      line = word;
      curY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, curY);
  }
}
