import {
  getEquippedGunStats,
  getEquippedVehicleStats,
  getHeroComputedStats,
  getSkillForHero,
  HERO_DEFAULT_WEAPONS,
  SKILL_POOL,
  SKILL_STAR_TIERS,
} from '../data/gameData';
import {
  BossVariant,
  EnemyArchetype,
  EnemyEntity,
  FacingDir,
  GameSession,
  HeroId,
  HudSnapshot,
  LevelSkillConfig,
  PersistentState,
  SkillOffer,
  SkillStarTier,
} from '../types/game';
import { audioEngine } from '../utils/audio';
import {
  drawEnemySprite,
  drawGunSprite,
  drawHeroSprite,
  drawSpikeWall,
  drawVehicleSprite,
  drawWorldBackground,
} from '../utils/sprites';

export interface InputState {
  keys: Record<string, boolean>;
  moveVec: { x: number; y: number; active: boolean };
  aim: { active: boolean; worldX: number; worldY: number; screenX: number; screenY: number };
}

export interface EngineCallbacks {
  onToast: (msg: string) => void;
  onOpenLevelUp: (newLevel: number, choices: SkillOffer[]) => void;
  onGameOver: (finalRunCoins: number) => void;
}

export function createGameSession(persist: PersistentState, heroId: HeroId): GameSession {
  const computed = getHeroComputedStats(persist, heroId);
  const vehStats = getEquippedVehicleStats(persist);
  const gunStats = getEquippedGunStats(persist);
  const heroCfg = computed.base;

  return {
    heroId,
    elapsed: 0,
    wave: 1,
    kills: 0,
    bossKills: 0,
    runCoins: 0,
    paused: false,
    choosingSkill: false,
    gameOver: false,
    dyingTimer: 0,
    deathBurstDone: false,
    spawnTimer: 0.6,
    bossTimer: 22.0,
    bossSpawnCount: 0,
    attackTimer: 0,
    lightningTimer: 2.0,
    orbitAngle: 0,
    defaultWeaponOrbitAngle: 0,
    arcaneOrbAngle: 0,
    guardianAngle: 0,
    dragonOrbAngle: 0,
    orbitalHammerAngle: 0,
    nextEnemyId: 1,
    screenShake: 0,
    dashAfterimages: [],
    shockwaves: [],
    spikeWalls: [],
    cuteChicks: [],
    hawks: [],
    shadowClones: [],
    fireDragons: [],
    laserSalvoStreams: [],
    enemyProjectiles: [],
    hazardZones: [],
    laserBeams: [],
    smitePillars: [],
    skillTimers: {
      defaultWeapon: 0.35,
      hammer: 0.4,
      kunai: 0.35,
      bow: 0.5,
      bomb: 0.8,
      spikeWall: 0.4,
      laserStream: 0.5,
      orbitalHammer: 0.3,
      flameShieldTick: 0.1,
      fireDragon: 0.4,
      earthshaker: 1.0,
      titanCleave: 1.1,
      frostTrap: 1.2,
      tailwind: 1.4,
      poisonMist: 0.4,
      smokeBomb: 1.5,
      frostNova: 1.6,
      laserBeam: 1.3,
      consecration: 0.3,
      smitePillar: 1.3,
      arcaneOrbHit: 0.18,
      overdriveShot: 0.1,
      dragonTick: 0.2,
    },
    player: {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      facingX: 1,
      facingDir: 'right',
      aimAngle: 0,
      armorPct: computed.armorPct,
      radius: 17,
      hp: computed.maxHp,
      maxHp: computed.maxHp,
      level: 1,
      exp: 0,
      expToNext: 45,
      speed: computed.speed,
      baseDmg: computed.baseDmg,
      critChance: computed.critChance,
      perLevelDmgBonus: computed.perLevelDmgBonus,
      expGainMult: computed.expMult,
      pickupRadius: 72,
      invulnTimer: 0,
      shieldTimer: 0,
      fireRateBoostTimer: 0,
      gunOverdriveTimer: 0,
      dragonFireTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashMaxCooldown: 1.45,
      dashDirX: 1,
      dashDirY: 0,
      dashTrailTimer: 0,
      vehicleSkillCooldown: 0,
      vehicleSkillMaxCooldown: (vehStats.veh.specialSkill.cooldownSec || 8) * vehStats.cdrMult,
      heroSkillCooldown: 0,
      heroSkillMaxCooldown: heroCfg.specialSkill.cooldownSec || 9,
      gunSkillCooldown: 0,
      gunSkillMaxCooldown: (gunStats.gun.activeSkill.cooldownSec || 7.5) * gunStats.cdrMult,
      whirlwindTimer: 0,
      whirlwindTick: 0,
      gunShotCounter: 0,
      walkPhase: 0,
      regenAccum: 0,
      skills: { hero_default_weapon: 1 },
      skillStars: { hero_default_weapon: 1 },
      starDmgMult: 1,
      starCdrMult: 1,
      starAoeMult: 1,
    },
    enemies: [],
    projectiles: [],
    expOrbs: [],
    roadPickups: [],
    particles: [],
    floatingTexts: [],
    lightningArcs: [],
  };
}

function getCurrentDamage(session: GameSession, persist: PersistentState) {
  const p = session.player;
  const gunStats = getEquippedGunStats(persist);
  const levelMult = 1 + (p.level - 1) * p.perLevelDmgBonus;
  const twinBonus = 1 + (p.skills.twin_nova || 0) * 0.1;
  const bloodLv = p.skills.war_bloodthirst || 0;
  const bloodBonus = bloodLv > 0 && p.hp < p.maxHp * 0.7 ? 1 + bloodLv * 0.15 : 1;
  const manaLv = p.skills.wiz_mana_surge || 0;
  const manaBonus = 1 + manaLv * 0.16;
  const graceLv = p.skills.pal_divine_grace || 0;
  const graceBonus = graceLv > 0 && p.hp > p.maxHp * 0.5 ? 1 + graceLv * 0.14 : 1;

  const raw =
    p.baseDmg *
    levelMult *
    gunStats.dmgMult *
    twinBonus *
    bloodBonus *
    manaBonus *
    graceBonus *
    p.starDmgMult;
  const isCrit = Math.random() < p.critChance;
  return {
    amount: Math.max(1, Math.round(isCrit ? raw * 1.75 : raw)),
    isCrit,
  };
}

function getSkillStarMultiplier(session: GameSession, skillId: string): number {
  const tier = session.player.skillStars[skillId] || 1;
  return SKILL_STAR_TIERS[tier]?.dmgBonusMult || 1;
}

function damageEnemy(
  session: GameSession,
  enemy: EnemyEntity,
  dmg: number,
  isCrit: boolean,
  cb: EngineCallbacks
) {
  if (!enemy || enemy.hp <= 0) return;

  const p = session.player;
  let finalDmg = dmg;
  let finalCrit = isCrit;
  const execLv = p.skills.thf_execute_mark || 0;
  let executed = false;

  if (execLv > 0 && enemy.hp < enemy.maxHp * 0.38) {
    finalDmg = Math.round(dmg * (1.85 + execLv * 0.15));
    finalCrit = true;
    executed = true;
  }

  enemy.hp -= finalDmg;
  enemy.hitFlash = 0.09;
  audioEngine.hitEnemy(finalCrit);

  session.floatingTexts.push({
    x: enemy.x + (Math.random() - 0.5) * 14,
    y: enemy.y - enemy.radius - 8,
    text: executed ? `☠️${finalDmg}!` : finalCrit ? `💥${finalDmg}!` : `${finalDmg}`,
    color: executed ? '#ff8787' : finalCrit ? '#ffd43b' : '#ffffff',
    life: 0.55,
    big: finalCrit,
  });

  if (enemy.hp <= 0) {
    session.kills += 1;
    if (enemy.isBoss) session.bossKills += 1;
    const execBonusCoin = executed ? 2 : 0;
    const coinDrop = (enemy.isBoss ? 95 + session.wave * 18 : enemy.isBrute ? 12 : 4) + execBonusCoin;
    session.runCoins += coinDrop;

    const bloodLv = p.skills.war_bloodthirst || 0;
    if (bloodLv > 0) {
      p.hp = Math.min(p.maxHp, p.hp + 3 * bloodLv);
    }

    const orbCount = enemy.isBoss ? 10 : enemy.isBrute ? 3 : 1;
    for (let i = 0; i < orbCount; i++) {
      session.expOrbs.push({
        x: enemy.x + (Math.random() - 0.5) * 26,
        y: enemy.y + (Math.random() - 0.5) * 26,
        val: Math.ceil(enemy.expVal / orbCount),
      });
    }

    if (enemy.isBoss) {
      session.roadPickups.push({
        x: enemy.x,
        y: enemy.y,
        type: 'boss_chest',
        bobPhase: 0,
      });
      session.screenShake = Math.max(session.screenShake, 10);
      cb.onToast('👑 HẠ BOSS THÀNH CÔNG! NHẶT RƯƠNG KỸ NĂNG!');
    } else if (Math.random() < 0.055) {
      session.roadPickups.push({
        x: enemy.x,
        y: enemy.y,
        type: Math.random() < 0.25 ? 'heal_kit' : 'skill_scroll',
        bobPhase: 0,
      });
    }

    const burstCount = enemy.isBoss ? 28 : 9;
    for (let k = 0; k < burstCount; k++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 140;
      session.particles.push({
        x: enemy.x,
        y: enemy.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: enemy.isBoss ? 6 : 4,
        color: enemy.isBoss ? '#ffd43b' : enemy.archetype === 'bomber_mob' ? '#ff922b' : '#69db7c',
        life: 0.42,
        maxLife: 0.42,
      });
    }
  }
}

function angleToFacingDir(ang: number): { dir: FacingDir; facingX: 1 | -1 } {
  const cos = Math.cos(ang);
  const sin = Math.sin(ang);
  const facingX: 1 | -1 = cos >= 0 ? 1 : -1;
  if (Math.abs(sin) > Math.abs(cos) * 1.1) {
    return { dir: sin > 0 ? 'down' : 'up', facingX };
  }
  return { dir: facingX >= 0 ? 'right' : 'left', facingX };
}

function applyPlayerDamage(
  session: GameSession,
  persist: PersistentState,
  rawDmg: number,
  invulnDur: number,
  shakeAmt = 0
): boolean {
  const p = session.player;
  const finalDmg = Math.max(1, Math.round(rawDmg * (1 - p.armorPct)));
  p.hp = Math.max(0, p.hp - finalDmg);
  p.invulnTimer = invulnDur;
  if (shakeAmt > 0) {
    session.screenShake = Math.max(session.screenShake, shakeAmt);
  }
  audioEngine.playerHurt();
  emitIronSpikes(session, persist);
  if (p.hp <= 0) {
    triggerPlayerDeath(session);
    return true;
  }
  return false;
}

function getAimAngle(session: GameSession, input?: InputState, range = 540): number {
  const p = session.player;
  if (input?.aim.active) {
    return Math.atan2(input.aim.worldY - p.y, input.aim.worldX - p.x);
  }
  let nearest: EnemyEntity | null = null;
  let minD = range;
  for (const e of session.enemies) {
    if (e.hp <= 0) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < minD) {
      minD = d;
      nearest = e;
    }
  }
  if (nearest) return Math.atan2(nearest.y - p.y, nearest.x - p.x);
  return p.aimAngle;
}

/**
 * Triệu hồi Bức Tường Gai trồi lên từ mặt đất thành hàng nối tiếp nhau
 */
export function summonSpikeWallLine(
  session: GameSession,
  originX: number,
  originY: number,
  angle: number,
  count: number,
  dmg: number,
  starTier: SkillStarTier,
  color = '#d9480f',
  tipColor = '#ffd43b'
) {
  audioEngine.spikeCrack();
  const spacing = 36;
  const startDist = 46;
  for (let i = 0; i < count; i++) {
    const dist = startDist + i * spacing;
    const jitter = (Math.random() - 0.5) * 10;
    const sx = originX + Math.cos(angle) * dist + Math.cos(angle + Math.PI / 2) * jitter;
    const sy = originY + Math.sin(angle) * dist + Math.sin(angle + Math.PI / 2) * jitter;
    session.spikeWalls.push({
      x: sx,
      y: sy,
      radius: Math.round(24 * session.player.starAoeMult),
      maxHeight: 34 + starTier * 4,
      eruptDelay: i * 0.055,
      erupted: false,
      life: 1.55 + starTier * 0.15,
      maxLife: 1.55 + starTier * 0.15,
      tickTimer: 0.25,
      dmg,
      color,
      tipColor,
      starTier,
      hitSet: new Set(),
    });
  }
}

function emitIronSpikes(session: GameSession, persist: PersistentState) {
  const p = session.player;
  const lv = p.skills.war_iron_spikes || 0;
  if (lv <= 0) return;
  const mult = getSkillStarMultiplier(session, 'war_iron_spikes');
  const count = 8 + lv * 2;
  const dmg = Math.round(getCurrentDamage(session, persist).amount * (0.85 + lv * 0.2) * mult);
  for (let i = 0; i < count; i++) {
    const a = (i * Math.PI * 2) / count + session.elapsed;
    session.projectiles.push({
      x: p.x,
      y: p.y,
      vx: Math.cos(a) * 430,
      vy: Math.sin(a) * 430,
      radius: 6,
      dmg,
      isCrit: false,
      isFireball: false,
      projKind: 'kunai',
      angle: a,
      color: '#ced4da',
      life: 0.65,
      maxLife: 0.65,
      pierce: 2,
      aoeRadius: 0,
      hitSet: new Set(),
    });
  }
}

function triggerPlayerDeath(session: GameSession) {
  if (session.dyingTimer > 0 || session.gameOver) return;
  session.dyingTimer = 1.85;
  session.deathBurstDone = false;
  session.screenShake = Math.max(session.screenShake, 4);
  session.player.dashTimer = 0;
  session.player.whirlwindTimer = 0;
  session.player.dragonFireTimer = 0;
  session.player.gunOverdriveTimer = 0;
  audioEngine.playerDeathCharge();
  session.floatingTexts.push({
    x: session.player.x,
    y: session.player.y - 36,
    text: '✨ THĂNG THIÊN ÁNH SÁNG!',
    color: '#fff3bf',
    life: 0.8,
    big: true,
  });
}

export function triggerDash(session: GameSession, persist: PersistentState, input: InputState) {
  if (session.paused || session.choosingSkill || session.gameOver || session.dyingTimer > 0) return;
  const p = session.player;
  if (p.dashCooldown > 0 || p.dashTimer > 0) return;

  let dx = 0;
  let dy = 0;
  if (input.keys['w'] || input.keys['arrowup']) dy -= 1;
  if (input.keys['s'] || input.keys['arrowdown']) dy += 1;
  if (input.keys['a'] || input.keys['arrowleft']) dx -= 1;
  if (input.keys['d'] || input.keys['arrowright']) dx += 1;
  if (input.moveVec.active) {
    dx = input.moveVec.x;
    dy = input.moveVec.y;
  }

  const len = Math.hypot(dx, dy);
  if (len > 0.05) {
    p.dashDirX = dx / len;
    p.dashDirY = dy / len;
  } else {
    p.dashDirX = p.facingX >= 0 ? 1 : -1;
    p.dashDirY = 0;
  }

  if (Math.abs(p.dashDirX) > 0.08) {
    p.facingX = p.dashDirX >= 0 ? 1 : -1;
  }

  p.dashTimer = 0.18;
  p.dashCooldown = p.dashMaxCooldown * p.starCdrMult;
  p.invulnTimer = Math.max(p.invulnTimer, 0.3);
  p.dashTrailTimer = 0;
  audioEngine.dash();

  session.shockwaves.push({
    x: p.x,
    y: p.y,
    radius: 8,
    maxRadius: 48,
    life: 0.24,
    maxLife: 0.24,
    color: '#74c0fc',
  });

  const dashNovaLv = p.skills.dash_nova || 0;
  if (dashNovaLv > 0) {
    const bolts = 4 + dashNovaLv * 2;
    const dmg = Math.round(
      getCurrentDamage(session, persist).amount * (0.7 + dashNovaLv * 0.2) * getSkillStarMultiplier(session, 'dash_nova')
    );
    for (let i = 0; i < bolts; i++) {
      const a = (i * Math.PI * 2) / bolts;
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 420,
        vy: Math.sin(a) * 420,
        radius: 6,
        dmg,
        isCrit: false,
        isFireball: false,
        projKind: 'bullet',
        color: '#74c0fc',
        life: 0.65,
        maxLife: 0.65,
        pierce: 2,
        aoeRadius: 0,
        hitSet: new Set(),
      });
    }
  }

  emitIronSpikes(session, persist);

  if ((p.skills.thf_poison_mist || 0) > 0) {
    session.hazardZones.push({
      x: p.x,
      y: p.y,
      radius: 52 + p.skills.thf_poison_mist * 6,
      life: 2.8,
      maxLife: 2.8,
      tickTimer: 0.1,
      dmg: Math.max(6, Math.round(getCurrentDamage(session, persist).amount * 0.4)),
      kind: 'player_poison_mist',
      color: '#38d9a9',
    });
  }

  const dashColors = ['#ffffff', '#99e9f2', '#74c0fc', '#ffe066'];
  for (let i = 0; i < 14; i++) {
    const ang = Math.atan2(-p.dashDirY, -p.dashDirX) + (Math.random() - 0.5) * 1.25;
    const spd = 70 + Math.random() * 130;
    session.particles.push({
      x: p.x,
      y: p.y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      size: 4 + (i % 3) * 2,
      color: dashColors[i % dashColors.length],
      life: 0.3,
      maxLife: 0.3,
    });
  }
}

/**
 * Kỹ năng đặc biệt riêng cho TỪNG XE [SPACE] (9 loại xe)
 */
export function triggerVehicleSpecial(
  session: GameSession,
  persist: PersistentState,
  input: InputState,
  cb: EngineCallbacks
) {
  if (session.paused || session.choosingSkill || session.gameOver || session.dyingTimer > 0) return;
  const p = session.player;
  if (p.vehicleSkillCooldown > 0) return;

  const vehStats = getEquippedVehicleStats(persist);
  const vehId = vehStats.veh.id;
  const veh = vehStats.veh;
  const dmgBase = getCurrentDamage(session, persist).amount;
  p.vehicleSkillCooldown = p.vehicleSkillMaxCooldown * p.starCdrMult;
  audioEngine.specialSkill();
  session.screenShake = Math.max(session.screenShake, 7);

  if (vehId === 'buggy_scout') {
    let dx = p.facingX;
    let dy = 0;
    if (input.moveVec.active) {
      dx = input.moveVec.x;
      dy = input.moveVec.y;
    } else {
      let kx = 0;
      let ky = 0;
      if (input.keys['w'] || input.keys['arrowup']) ky -= 1;
      if (input.keys['s'] || input.keys['arrowdown']) ky += 1;
      if (input.keys['a'] || input.keys['arrowleft']) kx -= 1;
      if (input.keys['d'] || input.keys['arrowright']) kx += 1;
      if (Math.hypot(kx, ky) > 0) {
        dx = kx;
        dy = ky;
      }
    }
    const dLen = Math.max(1, Math.hypot(dx, dy));
    p.x += (dx / dLen) * 135;
    p.y += (dy / dLen) * 135;
    p.invulnTimer = Math.max(p.invulnTimer, 0.9);
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 16,
      maxRadius: 150,
      life: 0.35,
      maxLife: 0.35,
      color: '#69db7c',
      lineWidth: 5,
    });
    for (const e of session.enemies) {
      if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 150 + e.radius) {
        const ka = Math.atan2(e.y - p.y, e.x - p.x);
        e.x += Math.cos(ka) * 75;
        e.y += Math.sin(ka) * 75;
        damageEnemy(session, e, Math.round(dmgBase * 2.1), true, cb);
      }
    }
    cb.onToast(`🚙 ${veh.specialSkill.name}!`);
  } else if (vehId === 'muscle_drift') {
    p.fireRateBoostTimer = 3.5;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + session.elapsed;
      session.hazardZones.push({
        x: p.x + Math.cos(a) * 65,
        y: p.y + Math.sin(a) * 65,
        radius: 54,
        life: 4.5,
        maxLife: 4.5,
        tickTimer: 0.05,
        dmg: Math.max(12, Math.round(dmgBase * 0.65)),
        kind: 'player_fire',
        color: '#ff922b',
      });
    }
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 14,
      maxRadius: 110,
      life: 0.35,
      maxLife: 0.35,
      color: '#ff922b',
      lineWidth: 5,
    });
    cb.onToast(`🔥 ${veh.specialSkill.name}! (+45% Tốc Bắn)`);
  } else if (vehId === 'cyber_racer') {
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 20,
      maxRadius: 260,
      life: 0.42,
      maxLife: 0.42,
      color: '#66d9e8',
      lineWidth: 6,
    });
    for (const e of session.enemies) {
      if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 260 + e.radius) {
        e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 1.2 : 2.6);
        session.lightningArcs.push({ x1: p.x, y1: p.y, x2: e.x, y2: e.y, life: 0.25, color: '#66d9e8' });
        damageEnemy(session, e, Math.round(dmgBase * 1.8), false, cb);
      }
    }
    for (const orb of session.expOrbs) {
      orb.x = p.x + (Math.random() - 0.5) * 18;
      orb.y = p.y + (Math.random() - 0.5) * 18;
    }
    cb.onToast(`⚡ ${veh.specialSkill.name}! (Choáng & Hút EXP)`);
  } else if (vehId === 'titan_tank') {
    p.shieldTimer = 3.5;
    p.invulnTimer = Math.max(p.invulnTimer, 3.5);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 260,
        vy: Math.sin(a) * 260,
        radius: 10,
        dmg: Math.round(dmgBase * 2.2),
        isCrit: true,
        isFireball: true,
        projKind: 'bomb',
        color: '#ffd43b',
        life: 0.65,
        maxLife: 0.65,
        pierce: 99,
        aoeRadius: 78,
        hitSet: new Set(),
      });
    }
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 16,
      maxRadius: 120,
      life: 0.35,
      maxLife: 0.35,
      color: '#ffd43b',
      lineWidth: 5,
    });
    cb.onToast(`🛡️ ${veh.specialSkill.name}!`);
  } else if (vehId === 'phantom_hover') {
    // Dịch Chuyển Hư Không: warp + 2 Hố Đen Hư Không
    const ang = getAimAngle(session, input, 500);
    session.hazardZones.push({
      x: p.x,
      y: p.y,
      radius: 82,
      life: 2.2,
      maxLife: 2.2,
      tickTimer: 0.2,
      dmg: Math.round(dmgBase * 0.75),
      kind: 'player_singularity',
      color: '#cc5de8',
    });
    p.x += Math.cos(ang) * 155;
    p.y += Math.sin(ang) * 155;
    p.invulnTimer = Math.max(p.invulnTimer, 1.1);
    session.hazardZones.push({
      x: p.x,
      y: p.y,
      radius: 86,
      life: 2.2,
      maxLife: 2.2,
      tickTimer: 0.2,
      dmg: Math.round(dmgBase * 0.85),
      kind: 'player_singularity',
      color: '#e599f7',
    });
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 15,
      maxRadius: 140,
      life: 0.35,
      maxLife: 0.35,
      color: '#cc5de8',
      lineWidth: 5,
    });
    cb.onToast(`🛸 ${veh.specialSkill.name}!`);
  } else if (vehId === 'inferno_drill') {
    // Mũi Khoan Tường Gai: Bất tử 1.2s + 2 hàng Tường Gai Dung Nham trồi lên liên tiếp
    p.invulnTimer = Math.max(p.invulnTimer, 1.2);
    const aim = getAimAngle(session, input, 500);
    summonSpikeWallLine(session, p.x, p.y, aim, 7, Math.round(dmgBase * 1.9), 4, '#e03131', '#ffd43b');
    summonSpikeWallLine(session, p.x, p.y, aim + Math.PI, 5, Math.round(dmgBase * 1.6), 4, '#c92a2a', '#ffa94d');
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 14,
      maxRadius: 135,
      life: 0.35,
      maxLife: 0.35,
      color: '#ff6b6b',
      lineWidth: 5,
    });
    cb.onToast(`🌋 ${veh.specialSkill.name}!`);
  } else if (vehId === 'frost_walker') {
    // Bão Tuyết Vĩnh Cửu: Đóng băng toàn bộ quái quanh xe 3.0s + hồi 12% HP
    p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.12));
    p.shieldTimer = Math.max(p.shieldTimer, 1.6);
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 20,
      maxRadius: 270,
      life: 0.45,
      maxLife: 0.45,
      color: '#74c0fc',
      lineWidth: 6,
    });
    for (const e of session.enemies) {
      if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 270 + e.radius) {
        e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 1.2 : 3.0);
        e.slowTimer = Math.max(e.slowTimer, 4.5);
        damageEnemy(session, e, Math.round(dmgBase * 1.75), true, cb);
      }
    }
    cb.onToast(`❄️ ${veh.specialSkill.name}! (+12% HP)`);
  } else if (vehId === 'mecha_thunder') {
    // Thiên Lôi Giáng Thế: 10 cột sét cao áp + tăng 55% tốc bắn
    p.fireRateBoostTimer = Math.max(p.fireRateBoostTimer, 4.0);
    const targets = [...session.enemies]
      .filter((e) => e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 460)
      .slice(0, 10);
    for (let i = 0; i < 10; i++) {
      const t = targets[i % Math.max(1, targets.length)];
      const tx = t ? t.x : p.x + Math.cos((i * Math.PI * 2) / 10) * 140;
      const ty = t ? t.y : p.y + Math.sin((i * Math.PI * 2) / 10) * 140;
      session.smitePillars.push({ x: tx, y: ty, radius: 34, color: '#ffe066', life: 0.3, maxLife: 0.3 });
      session.lightningArcs.push({ x1: p.x, y1: p.y, x2: tx, y2: ty, life: 0.25, color: '#ffe066' });
      if (t) {
        t.stunTimer = Math.max(t.stunTimer, t.isBoss ? 0.5 : 1.3);
        damageEnemy(session, t, Math.round(dmgBase * 1.65), true, cb);
      }
    }
    cb.onToast(`⚡ ${veh.specialSkill.name}! (+55% Tốc Bắn)`);
  } else if (vehId === 'dragon_chariot') {
    // Hỏa Long Cuồng Nộ: Long Thuẫn 3.0s + 16 cầu Hỏa Long xoay tròn 4.0s
    p.shieldTimer = Math.max(p.shieldTimer, 3.0);
    p.invulnTimer = Math.max(p.invulnTimer, 3.0);
    p.dragonFireTimer = 4.2;
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI * 2) / 16;
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 380,
        vy: Math.sin(a) * 380,
        radius: 10,
        dmg: Math.round(dmgBase * 2.1),
        isCrit: true,
        isFireball: true,
        projKind: 'dragon_orb',
        color: '#ffd43b',
        life: 0.95,
        maxLife: 0.95,
        pierce: 6,
        aoeRadius: 48,
        leavesFirePool: i % 4 === 0,
        hitSet: new Set(),
      });
    }
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 20,
      maxRadius: 210,
      life: 0.45,
      maxLife: 0.45,
      color: '#fcc419',
      lineWidth: 6,
    });
    cb.onToast(`🐉 ${veh.specialSkill.name}!`);
  }
}

/**
 * Kỹ năng chủ động riêng cho TỪNG KHẨU SÚNG [R] (10 khẩu súng)
 */
export function triggerGunActiveSkill(
  session: GameSession,
  persist: PersistentState,
  input: InputState,
  cb: EngineCallbacks
) {
  if (session.paused || session.choosingSkill || session.gameOver || session.dyingTimer > 0) return;
  const p = session.player;
  if (p.gunSkillCooldown > 0) return;

  const gunStats = getEquippedGunStats(persist);
  const gun = gunStats.gun;
  const dmgBase = getCurrentDamage(session, persist).amount;
  p.gunSkillCooldown = p.gunSkillMaxCooldown * p.starCdrMult;
  audioEngine.gunActiveSkill();
  session.screenShake = Math.max(session.screenShake, 6);

  const aimAngle = getAimAngle(session, input, 560);

  if (gun.id === 'pistol_silver') {
    for (let i = 0; i < 7; i++) {
      const a = aimAngle + (i - 3) * 0.11;
      session.projectiles.push({
        x: p.x + Math.cos(a) * 16,
        y: p.y + Math.sin(a) * 16,
        vx: Math.cos(a) * 650,
        vy: Math.sin(a) * 650,
        radius: 11,
        dmg: Math.round(dmgBase * 2.6),
        isCrit: true,
        isFireball: false,
        projKind: 'silver_piercer',
        angle: a,
        color: '#fff3bf',
        glowColor: gunStats.bulletGlowColor,
        starTier: gunStats.stars,
        life: 1.1,
        maxLife: 1.1,
        pierce: 8,
        aoeRadius: 0,
        hitSet: new Set(),
      });
    }
    cb.onToast(`🔫 ${gun.activeSkill.name}!`);
  } else if (gun.id === 'shotgun_storm') {
    for (let i = 0; i < 22; i++) {
      const a = (i * Math.PI * 2) / 22;
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 470,
        vy: Math.sin(a) * 470,
        radius: 8,
        dmg: Math.round(dmgBase * 1.45),
        isCrit: true,
        isFireball: false,
        projKind: 'bullet',
        knockback: 70,
        color: '#ff922b',
        life: 0.6,
        maxLife: 0.6,
        pierce: 3,
        aoeRadius: 24,
        hitSet: new Set(),
      });
    }
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 14,
      maxRadius: 145,
      life: 0.3,
      maxLife: 0.3,
      color: '#ff922b',
      lineWidth: 5,
    });
    cb.onToast(`💥 ${gun.activeSkill.name}!`);
  } else if (gun.id === 'smg_viper') {
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI * 2) / 24 + session.elapsed;
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 460,
        vy: Math.sin(a) * 460,
        radius: 6,
        dmg: Math.round(dmgBase * 1.35),
        isCrit: true,
        isFireball: false,
        projKind: 'bullet',
        appliesPoison: true,
        color: '#69db7c',
        life: 0.95,
        maxLife: 0.95,
        pierce: 4,
        aoeRadius: 0,
        hitSet: new Set(),
      });
    }
    session.hazardZones.push({
      x: p.x,
      y: p.y,
      radius: 115,
      life: 4.0,
      maxLife: 4.0,
      tickTimer: 0.1,
      dmg: Math.round(dmgBase * 0.55),
      kind: 'player_poison_mist',
      color: '#38d9a9',
    });
    cb.onToast(`🧪 ${gun.activeSkill.name}!`);
  } else if (gun.id === 'flame_blaster') {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI * 2) / 8;
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 340,
        vy: Math.sin(a) * 340,
        radius: 12,
        dmg: Math.round(dmgBase * 1.95),
        isCrit: true,
        isFireball: true,
        projKind: 'bullet',
        color: '#ff6b6b',
        life: 0.85,
        maxLife: 0.85,
        pierce: 3,
        aoeRadius: 68,
        leavesFirePool: true,
        hitSet: new Set(),
      });
    }
    cb.onToast(`🔥 ${gun.activeSkill.name}!`);
  } else if (gun.id === 'plasma_cannon') {
    for (let i = 0; i < 3; i++) {
      const a = aimAngle + (i - 1) * 0.65;
      const hx = p.x + Math.cos(a) * 145;
      const hy = p.y + Math.sin(a) * 145;
      session.hazardZones.push({
        x: hx,
        y: hy,
        radius: 95,
        life: 2.6,
        maxLife: 2.6,
        tickTimer: 0.2,
        dmg: Math.round(dmgBase * 1.15),
        kind: 'player_singularity',
        color: '#66d9e8',
      });
    }
    cb.onToast(`🌀 ${gun.activeSkill.name}!`);
  } else if (gun.id === 'railgun_hyper') {
    const beamLen = 640;
    for (const off of [-0.22, 0, 0.22]) {
      const a = aimAngle + off;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      session.laserBeams.push({
        x1: p.x,
        y1: p.y,
        x2: p.x + dx * beamLen,
        y2: p.y + dy * beamLen,
        width: 24,
        color: '#3bc9db',
        life: 0.32,
        maxLife: 0.32,
      });
      for (const e of session.enemies) {
        if (e.hp <= 0) continue;
        const ex = e.x - p.x;
        const ey = e.y - p.y;
        const proj = ex * dx + ey * dy;
        if (proj >= 0 && proj <= beamLen && Math.abs(ex * dy - ey * dx) <= 22 + e.radius) {
          e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.6 : 1.8);
          damageEnemy(session, e, Math.round(dmgBase * 3.4), true, cb);
        }
      }
    }
    cb.onToast(`⚡ ${gun.activeSkill.name}!`);
  } else if (gun.id === 'gatling_vulcan') {
    p.gunOverdriveTimer = 3.5;
    p.fireRateBoostTimer = Math.max(p.fireRateBoostTimer, 3.5);
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 12,
      maxRadius: 110,
      life: 0.3,
      maxLife: 0.3,
      color: '#fcc419',
      lineWidth: 4,
    });
    cb.onToast(`🔥 ${gun.activeSkill.name}! (Quá tải 3.5s)`);
  } else if (gun.id === 'cryo_launcher') {
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI * 2) / 10;
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 350,
        vy: Math.sin(a) * 350,
        radius: 11,
        dmg: Math.round(dmgBase * 1.85),
        isCrit: true,
        isFireball: false,
        projKind: 'cryo_shard',
        angle: a,
        appliesFrost: true,
        color: '#a5f3fc',
        life: 0.85,
        maxLife: 0.85,
        pierce: 4,
        aoeRadius: 68,
        hitSet: new Set(),
      });
    }
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 16,
      maxRadius: 175,
      life: 0.36,
      maxLife: 0.36,
      color: '#74c0fc',
      lineWidth: 5,
    });
    cb.onToast(`❄️ ${gun.activeSkill.name}!`);
  } else if (gun.id === 'homing_missile') {
    for (let i = 0; i < 14; i++) {
      const a = (i * Math.PI * 2) / 14;
      session.projectiles.push({
        x: p.x + Math.cos(a) * 14,
        y: p.y + Math.sin(a) * 14,
        vx: Math.cos(a) * 310,
        vy: Math.sin(a) * 310,
        radius: 9,
        dmg: Math.round(dmgBase * 2.15),
        isCrit: true,
        isFireball: true,
        projKind: 'homing_rocket',
        angle: a,
        isHoming: true,
        color: gunStats.bulletColor,
        glowColor: gunStats.bulletGlowColor,
        starTier: gunStats.stars,
        life: 2.0,
        maxLife: 2.0,
        pierce: 1,
        aoeRadius: 64,
        hitSet: new Set(),
      });
    }
    cb.onToast(`🚀 ${gun.activeSkill.name}!`);
  } else if (gun.id === 'tesla_coil') {
    const nearby = session.enemies
      .filter((e) => e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 460)
      .slice(0, 18);
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 18,
      maxRadius: 260,
      life: 0.36,
      maxLife: 0.36,
      color: '#b197fc',
      lineWidth: 5,
    });
    for (const e of nearby) {
      session.lightningArcs.push({ x1: p.x, y1: p.y, x2: e.x, y2: e.y, life: 0.28, color: '#d0bfff' });
      e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.5 : 1.3);
      damageEnemy(session, e, Math.round(dmgBase * 2.4), true, cb);
    }
    cb.onToast(`⚡ ${gun.activeSkill.name}!`);
  }
}

/**
 * Tuyệt Chiêu Riêng cho TỪNG NHÂN VẬT [Q]
 */
export function triggerHeroUltimate(
  session: GameSession,
  persist: PersistentState,
  cb: EngineCallbacks,
  input?: InputState
) {
  if (session.paused || session.choosingSkill || session.gameOver || session.dyingTimer > 0) return;
  const p = session.player;
  if (p.heroSkillCooldown > 0) return;

  const heroCfg = getHeroComputedStats(persist, session.heroId).base;
  const dmgBase = getCurrentDamage(session, persist).amount;
  p.heroSkillCooldown = p.heroSkillMaxCooldown * p.starCdrMult;
  audioEngine.specialSkill();
  session.screenShake = Math.max(session.screenShake, 8);

  if (session.heroId === 'warrior') {
    p.whirlwindTimer = 2.4;
    p.whirlwindTick = 0;
    p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.12));
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 15,
      maxRadius: 120,
      life: 0.35,
      maxLife: 0.35,
      color: '#ff6b6b',
      lineWidth: 5,
    });
    cb.onToast(`⚔️ ${heroCfg.specialSkill.name}!`);
  } else if (session.heroId === 'ranger') {
    const baseAngle = getAimAngle(session, input, 600);
    for (let i = 0; i < 18; i++) {
      const a = baseAngle + (i - 8.5) * 0.14;
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 560,
        vy: Math.sin(a) * 560,
        radius: 7,
        dmg: Math.round(dmgBase * 1.45),
        isCrit: true,
        isFireball: false,
        projKind: 'arrow',
        angle: a,
        color: '#69db7c',
        life: 1.2,
        maxLife: 1.2,
        pierce: 6,
        aoeRadius: 0,
        hitSet: new Set(),
      });
    }
    cb.onToast(`🏹 ${heroCfg.specialSkill.name}!`);
  } else if (session.heroId === 'thief') {
    p.invulnTimer = Math.max(p.invulnTimer, 1.2);
    for (let i = 0; i < 3; i++) {
      session.dashAfterimages.push({
        heroId: session.heroId,
        x: p.x + (i - 1) * 26,
        y: p.y - (i % 2) * 14,
        facingX: p.facingX,
        alpha: 0.75,
        life: 0.45,
        maxLife: 0.45,
      });
    }
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI * 2) / 16;
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 480,
        vy: Math.sin(a) * 480,
        radius: 7,
        dmg: Math.round(dmgBase * 1.8),
        isCrit: true,
        isFireball: false,
        projKind: 'phantom_shuriken',
        angle: a,
        color: '#da77f2',
        life: 1.0,
        maxLife: 1.0,
        pierce: 4,
        aoeRadius: 0,
        hitSet: new Set(),
      });
    }
    cb.onToast(`🗡️ ${heroCfg.specialSkill.name}!`);
  } else if (session.heroId === 'wizard') {
    const targets = [...session.enemies]
      .filter((e) => e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) < 480)
      .sort((a, b) => b.maxHp - a.maxHp)
      .slice(0, 5);

    for (let i = 0; i < 5; i++) {
      const tx = targets[i] ? targets[i].x : p.x + Math.cos((i * Math.PI * 2) / 5) * 140;
      const ty = targets[i] ? targets[i].y : p.y + Math.sin((i * Math.PI * 2) / 5) * 140;

      session.shockwaves.push({
        x: tx,
        y: ty,
        radius: 12,
        maxRadius: 95,
        life: 0.42,
        maxLife: 0.42,
        color: '#9775fa',
        lineWidth: 5,
      });
      session.lightningArcs.push({ x1: tx - 20, y1: ty - 240, x2: tx, y2: ty, life: 0.25, color: '#d0bfff' });

      for (const e of session.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - tx, e.y - ty) <= 98 + e.radius) {
          damageEnemy(session, e, Math.round(dmgBase * 2.5), true, cb);
        }
      }
      for (let k = 0; k < 10; k++) {
        const a = Math.random() * Math.PI * 2;
        session.particles.push({
          x: tx,
          y: ty,
          vx: Math.cos(a) * 140,
          vy: Math.sin(a) * 140,
          size: 6,
          color: k % 2 === 0 ? '#9775fa' : '#ffd43b',
          life: 0.4,
          maxLife: 0.4,
        });
      }
    }
    cb.onToast(`🔮 ${heroCfg.specialSkill.name}!`);
  } else if (session.heroId === 'paladin') {
    session.enemyProjectiles = [];
    p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.28));
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 20,
      maxRadius: 270,
      life: 0.5,
      maxLife: 0.5,
      color: '#ffd43b',
      lineWidth: 7,
    });
    session.hazardZones.push({
      x: p.x,
      y: p.y,
      radius: 145,
      life: 3.0,
      maxLife: 3.0,
      tickTimer: 0.1,
      dmg: Math.round(dmgBase * 0.9),
      kind: 'player_holy',
      color: '#ffe066',
    });
    for (const e of session.enemies) {
      if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 270 + e.radius) {
        damageEnemy(session, e, Math.round(dmgBase * 2.2), true, cb);
      }
    }
    cb.onToast(`✨ ${heroCfg.specialSkill.name}! (+28% HP)`);
  } else if (session.heroId === 'celestial_god') {
    session.enemyProjectiles = [];
    p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.65));
    p.shieldTimer = Math.max(p.shieldTimer, 6.0);
    session.screenShake = Math.max(session.screenShake, 32);
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 30,
      maxRadius: 720,
      life: 0.85,
      maxLife: 0.85,
      color: '#ff6b6b',
      lineWidth: 12,
    });
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 15,
      maxRadius: 580,
      life: 0.65,
      maxLife: 0.65,
      color: '#ffd43b',
      lineWidth: 8,
    });
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI * 2) / 24;
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 750,
        vy: Math.sin(a) * 750,
        radius: 12,
        dmg: Math.round(dmgBase * 6.0),
        isCrit: true,
        isFireball: true,
        projKind: 'bomb',
        angle: a,
        color: '#ff922b',
        glowColor: '#ff4d4f',
        starTier: 5,
        life: 1.6,
        maxLife: 1.6,
        pierce: 99,
        aoeRadius: 180,
        hitSet: new Set(),
      });
    }
    for (const e of session.enemies) {
      if (e.hp > 0) {
        damageEnemy(session, e, Math.round(dmgBase * 14.5), true, cb);
        session.smitePillars.push({
          x: e.x,
          y: e.y,
          radius: 80,
          color: '#ff6b6b',
          life: 0.7,
          maxLife: 0.7,
        });
      }
    }
    cb.onToast(`☢️ ATOMIC BOMB DETONATED! TOTAL MAP ANNIHILATION!`);
  }
}

export function applySkillUpgrade(
  session: GameSession,
  skillId: string,
  cb: EngineCallbacks,
  starTier: SkillStarTier = 1
) {
  const p = session.player;
  const tierMeta = SKILL_STAR_TIERS[starTier] || SKILL_STAR_TIERS[1];
  const cur = p.skills[skillId] || 0;
  const meta = SKILL_POOL.find((s) => s.id === skillId);
  const maxLv = (meta?.maxStacks || 5) + 2;
  const gainedLevels = 1 + tierMeta.extraStacks;
  p.skills[skillId] = Math.min(maxLv, cur + gainedLevels);
  p.skillStars[skillId] = Math.max(p.skillStars[skillId] || 1, starTier) as SkillStarTier;

  // Apply Star Tier global combat bonuses
  p.starDmgMult += 0.04 + (tierMeta.dmgBonusMult - 1) * 0.35;
  p.starCdrMult = Math.max(0.55, p.starCdrMult * (1 - tierMeta.cdrBonus * 0.55));
  p.starAoeMult = Math.min(2.2, p.starAoeMult + (tierMeta.aoeMult - 1) * 0.4);
  p.critChance = Math.min(0.95, p.critChance + tierMeta.critBonus);

  audioEngine.pickupSkill(starTier);

  // Instant Star Bonus Effects (3★ lightning, 4★ shockwave, 5★ Mythic purge + heal)
  if (starTier >= 3) {
    const targets = session.enemies.filter((e) => e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 360).slice(0, 4);
    for (const t of targets) {
      session.lightningArcs.push({ x1: p.x, y1: p.y, x2: t.x, y2: t.y, life: 0.25, color: tierMeta.accentColor });
      damageEnemy(session, t, Math.round(p.baseDmg * (1.8 + starTier * 0.4)), true, cb);
    }
  }
  if (starTier >= 4) {
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 16,
      maxRadius: starTier === 5 ? 240 : 175,
      life: 0.42,
      maxLife: 0.42,
      color: tierMeta.borderColor,
      lineWidth: starTier === 5 ? 6 : 4,
    });
    for (const e of session.enemies) {
      if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 185 + e.radius) {
        const ka = Math.atan2(e.y - p.y, e.x - p.x);
        e.x += Math.cos(ka) * 55;
        e.y += Math.sin(ka) * 55;
        damageEnemy(session, e, Math.round(p.baseDmg * 2.4), true, cb);
      }
    }
  }
  if (starTier === 5) {
    session.enemyProjectiles = [];
    p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.2));
    p.invulnTimer = Math.max(p.invulnTimer, 1.0);
  }

  if (skillId === 'hero_default_weapon') {
    const defWep = HERO_DEFAULT_WEAPONS[session.heroId];
    cb.onToast(`⚔️ Nâng cấp ${defWep.name} Lv.${p.skills[skillId]} (${starTier}★)!`);
  } else if (skillId === 'cute_chick') {
    const idx = session.cuteChicks.length;
    const ang = idx * 1.1;
    session.cuteChicks.push({
      x: p.x + Math.cos(ang) * 32,
      y: p.y + Math.sin(ang) * 32,
      orbitAngle: ang,
      wingPhase: Math.random() * Math.PI * 2,
      fanTimer: 0.4,
      fanActiveTimer: 0,
      facingX: 1,
    });
    cb.onToast(`🐥 Gà Con Quạt Bay (${starTier}★)!`);
  } else if (skillId === 'earth_spike_wall') {
    const aim = getAimAngle(session, undefined, 500);
    summonSpikeWallLine(
      session,
      p.x,
      p.y,
      aim,
      5 + starTier,
      Math.round(p.baseDmg * 2.2 * tierMeta.dmgBonusMult),
      starTier
    );
    cb.onToast(`🌋 Triệu hồi Tường Gai Địa Ngục (${starTier}★)!`);
  } else if (skillId === 'laser_stream_salvo') {
    cb.onToast(`⚡ Chùm Laser Siêu Quang Lv.${p.skills[skillId]} (${starTier}★)!`);
  } else if (skillId === 'orbital_hammer_shield') {
    cb.onToast(`🔨 Vòng Chùy Chiến Thần Lv.${p.skills[skillId]} (${starTier}★)!`);
  } else if (skillId === 'flame_shield_barrier') {
    cb.onToast(`🔥 Vòng Khiên Lửa Thiêu Rụi Lv.${p.skills[skillId]} (${starTier}★)!`);
  } else if (skillId === 'summon_fire_dragon') {
    const ang = session.fireDragons.length * 2.3;
    session.fireDragons.push({
      x: p.x + Math.cos(ang) * 54,
      y: p.y + Math.sin(ang) * 54,
      orbitAngle: ang,
      wingPhase: Math.random() * Math.PI * 2,
      breatheTimer: 0.5,
      facingX: 1,
    });
    cb.onToast(`🐉 Triệu Hồi Hỏa Long Thần (${starTier}★)!`);
  } else if (skillId === 'vital_heal') {
    p.maxHp += 35 + starTier * 8;
    p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.45));
    cb.onToast(`💚 Giáp Hồn & Hồi Máu (${starTier}★)!`);
  } else if (skillId === 'dash_nova') {
    p.dashMaxCooldown = Math.max(0.55, p.dashMaxCooldown * 0.84);
    cb.onToast(`⚡ Lướt Sấm Sét (${starTier}★)!`);
  } else if (skillId === 'war_iron_spikes' || skillId === 'pal_divine_grace') {
    p.maxHp += 25 + starTier * 6;
    p.hp = Math.min(p.maxHp, p.hp + 25);
    cb.onToast(`✨ ${meta?.name || 'Kỹ năng mới'} (${starTier}★)!`);
  } else if (skillId === 'rng_tailwind') {
    p.speed = Math.round(p.speed * 1.12);
    p.critChance = Math.min(0.95, p.critChance + 0.08);
    cb.onToast(`🍃 Phong Hành Tốc Độ (${starTier}★)!`);
  } else if (skillId === 'wiz_mana_surge') {
    p.expGainMult += 0.18;
    p.heroSkillMaxCooldown = Math.max(3.5, p.heroSkillMaxCooldown * 0.9);
    p.heroSkillCooldown = Math.min(p.heroSkillCooldown, p.heroSkillMaxCooldown);
    cb.onToast(`🔮 Triều Cường Ma Lực (${starTier}★)!`);
  } else if (skillId === 'rng_hawk_companion') {
    const ang = session.hawks.length * 1.7;
    session.hawks.push({
      x: p.x + Math.cos(ang) * 44,
      y: p.y + Math.sin(ang) * 44,
      orbitAngle: ang,
      wingPhase: Math.random() * Math.PI * 2,
      attackCd: 0.4,
      facingX: 1,
    });
    cb.onToast(`🦅 Chim Ưng Săn Mồi (${starTier}★)!`);
  } else if (skillId === 'thf_shadow_clone') {
    const ang = session.shadowClones.length * 2.1;
    session.shadowClones.push({
      x: p.x + Math.cos(ang) * 46,
      y: p.y + Math.sin(ang) * 46,
      orbitAngle: ang,
      throwCd: 0.35,
      facingX: 1,
    });
    cb.onToast(`👥 Phân Thân Bóng Ảnh (${starTier}★)!`);
  } else {
    cb.onToast(`★ ${meta?.name || 'Kỹ năng'} (${starTier}★ ${starTier >= 4 ? 'SIÊU CẤP!' : ''})`);
  }
}

let recentOfferedSkillIds: string[] = [];

function rollSkillStarTier(wave: number, level: number, heroStars: number): SkillStarTier {
  const luckBonus = Math.min(0.18, (wave - 1) * 0.015 + (level - 1) * 0.01 + heroStars * 0.018);
  const r = Math.random() + luckBonus;
  if (r > 0.96) return 5;
  if (r > 0.83) return 4;
  if (r > 0.62) return 3;
  if (r > 0.33) return 2;
  return 1;
}

function triggerLevelUp(session: GameSession, persist: PersistentState, cb: EngineCallbacks) {
  const p = session.player;
  session.choosingSkill = true;
  audioEngine.levelUp();

  const heroStars = persist.heroStars[session.heroId] || 0;
  const eligibleAll = SKILL_POOL.filter((s) => !s.heroExclusive || s.heroExclusive === session.heroId);
  const candidates = eligibleAll.filter((s) => (p.skills[s.id] || 0) < s.maxStacks);
  const brandNew = candidates.filter((s) => (p.skills[s.id] || 0) === 0);
  const pool = candidates.length >= 3 ? candidates : eligibleAll;

  const weighted = pool.map((sk) => {
    const stack = p.skills[sk.id] || 0;
    const isNewBoost = stack === 0 ? 8.5 : sk.id === 'hero_default_weapon' ? 1.85 : 0.48;
    const exclusiveBoost =
      sk.heroExclusive === session.heroId
        ? 2.2
        : sk.id === 'earth_spike_wall'
        ? 2.6
        : sk.id === 'hero_default_weapon'
        ? 2.1
        : 1.0;
    const recentPenalty = recentOfferedSkillIds.includes(sk.id) ? 0.38 : 1.35;
    return { skill: sk, weight: isNewBoost * exclusiveBoost * recentPenalty * (0.8 + Math.random() * 0.4) };
  });

  const chosen: LevelSkillConfig[] = [];
  const tempPool = [...weighted];

  const brandNewExclusive = brandNew.filter((s) => s.heroExclusive === session.heroId || s.id === 'earth_spike_wall');
  if (brandNewExclusive.length > 0 && Math.random() < 0.72) {
    const pickEx = brandNewExclusive[Math.floor(Math.random() * brandNewExclusive.length)];
    chosen.push(pickEx);
    const idx = tempPool.findIndex((i) => i.skill.id === pickEx.id);
    if (idx !== -1) tempPool.splice(idx, 1);
  } else if (brandNew.length > 0) {
    const pickNew = brandNew[Math.floor(Math.random() * brandNew.length)];
    chosen.push(pickNew);
    const idx = tempPool.findIndex((i) => i.skill.id === pickNew.id);
    if (idx !== -1) tempPool.splice(idx, 1);
  }

  while (chosen.length < 3 && tempPool.length > 0) {
    const totalW = tempPool.reduce((sum, item) => sum + item.weight, 0);
    let roll = Math.random() * totalW;
    let idx = 0;
    for (let i = 0; i < tempPool.length; i++) {
      roll -= tempPool[i].weight;
      if (roll <= 0) {
        idx = i;
        break;
      }
    }
    chosen.push(tempPool[idx].skill);
    tempPool.splice(idx, 1);
  }

  recentOfferedSkillIds = chosen.map((s) => s.id);

  // Roll distinct 1★-5★ tiers; guarantee at least 1 card is >= 2★ so star variety always shines
  const offers: SkillOffer[] = chosen.map((skill) => ({
    skill: getSkillForHero(skill, session.heroId),
    starTier: rollSkillStarTier(session.wave, p.level, heroStars),
  }));
  if (offers.length > 0 && offers.every((o) => o.starTier === 1)) {
    offers[Math.floor(Math.random() * offers.length)].starTier = Math.random() < 0.35 ? 3 : 2;
  }

  cb.onOpenLevelUp(p.level, offers);
}

function gainExp(session: GameSession, persist: PersistentState, rawAmount: number, cb: EngineCallbacks) {
  const p = session.player;
  const magnetBonus = 1 + (p.skills.magnet_exp || 0) * 0.2;
  p.exp += rawAmount * p.expGainMult * magnetBonus;
  if (p.exp >= p.expToNext) {
    p.exp -= p.expToNext;
    p.level += 1;
    p.expToNext = Math.round(p.expToNext * 1.28 + 15);
    p.hp = Math.min(p.maxHp, p.hp + 18);
    triggerLevelUp(session, persist, cb);
  }
}

function spawnEnemy(session: GameSession, viewW: number, viewH: number) {
  const p = session.player;
  const angle = Math.random() * Math.PI * 2;
  const dist = Math.hypot(viewW / 2, viewH / 2) + 60;
  const x = p.x + Math.cos(angle) * dist;
  const y = p.y + Math.sin(angle) * dist;

  const waveScale = 1 + (session.wave - 1) * 0.24 + (p.level - 1) * 0.08;
  const roll = Math.random();
  let archetype: EnemyArchetype = 'zombie';

  if (session.wave === 1) {
    if (roll < 0.28) archetype = 'skeleton_knight';
    else if (roll < 0.54) archetype = 'blood_bat';
    else archetype = 'zombie';
  } else if (session.wave === 2) {
    if (roll < 0.16) archetype = 'thrower_hammer';
    else if (roll < 0.30) archetype = 'thrower_kunai';
    else if (roll < 0.44) archetype = 'slime_venom';
    else if (roll < 0.58) archetype = 'blood_bat';
    else if (roll < 0.72) archetype = 'skeleton_knight';
    else if (roll < 0.86) archetype = 'brute';
    else archetype = 'zombie';
  } else {
    if (roll < 0.10) archetype = 'thrower_hammer';
    else if (roll < 0.19) archetype = 'thrower_kunai';
    else if (roll < 0.28) archetype = 'archer_mob';
    else if (roll < 0.37) archetype = 'bomber_mob';
    else if (roll < 0.47) archetype = 'necromancer_mob';
    else if (roll < 0.57 && session.wave >= 4) archetype = 'frost_wraith';
    else if (roll < 0.67) archetype = 'golem_stone';
    else if (roll < 0.76) archetype = 'slime_venom';
    else if (roll < 0.85) archetype = 'blood_bat';
    else if (roll < 0.93) archetype = 'skeleton_knight';
    else archetype = 'brute';
  }

  const isBrute = archetype === 'brute' || archetype === 'bomber_mob' || archetype === 'golem_stone';
  let baseHp = 28;
  let speed = 88 + Math.min(58, session.wave * 4);
  let radius = 14;
  let baseDmg = 10;
  let expVal = 12 + session.wave * 2;

  if (archetype === 'skeleton_knight') {
    baseHp = 42;
    speed = 86 + Math.min(48, session.wave * 3);
    radius = 16;
    baseDmg = 12;
    expVal = 16 + session.wave * 3;
  } else if (archetype === 'blood_bat') {
    baseHp = 22;
    speed = 122 + Math.min(62, session.wave * 4.5);
    radius = 13;
    baseDmg = 9;
    expVal = 13 + session.wave * 2;
  } else if (archetype === 'slime_venom') {
    baseHp = 34;
    speed = 78 + Math.min(40, session.wave * 3);
    radius = 15;
    baseDmg = 11;
    expVal = 15 + session.wave * 2;
  } else if (archetype === 'brute') {
    baseHp = 74;
    speed = 64;
    radius = 20;
    baseDmg = 16;
    expVal = 24 + session.wave * 4;
  } else if (archetype === 'golem_stone') {
    baseHp = 108;
    speed = 54;
    radius = 23;
    baseDmg = 20;
    expVal = 30 + session.wave * 5;
  } else if (archetype === 'thrower_kunai' || archetype === 'archer_mob') {
    baseHp = 27;
    speed = 76 + Math.min(36, session.wave * 2);
  } else if (archetype === 'necromancer_mob' || archetype === 'frost_wraith') {
    baseHp = 38;
    speed = 74 + Math.min(34, session.wave * 2);
    radius = 16;
    baseDmg = 14;
    expVal = 20 + session.wave * 3;
  }

  const hp = Math.round(baseHp * waveScale);
  const dmg = Math.round(baseDmg * waveScale);

  session.enemies.push({
    id: session.nextEnemyId++,
    x,
    y,
    facingX: p.x >= x ? 1 : -1,
    radius,
    hp,
    maxHp: hp,
    speed,
    dmg,
    isBoss: false,
    isBrute,
    archetype,
    skillCd: 1.5 + Math.random() * 1.2,
    telegraphTimer: 0,
    telegraphMax: 0.6,
    expVal,
    hitFlash: 0,
    animPhase: Math.random() * Math.PI * 2,
    poisonTimer: 0,
    poisonDps: 0,
    stunTimer: 0,
    slowTimer: 0,
  });
}

function spawnBossEnemy(session: GameSession, viewW: number, viewH: number, cb: EngineCallbacks) {
  const p = session.player;
  session.bossSpawnCount += 1;
  const idx = session.bossSpawnCount;
  const bossDefs: Array<{ name: string; variant: BossVariant }> = [
    { name: 'ĐẠI QUỶ VƯƠNG', variant: 'overlord' },
    { name: 'HẮC KIẾM TƯỚNG', variant: 'shadow_blade' },
    { name: 'HỎA LONG ĐẠI ĐẾ', variant: 'boss_fire_dragon' },
    { name: 'CHÚA TỂ HỎA NGỤC', variant: 'inferno_titan' },
    { name: 'ĐẠI THÁNH KỴ SĨ HOÀNG KIM', variant: 'boss_grand_knight' },
    { name: 'VUA PHÁP SƯ BẤT TỬ', variant: 'lich_king' },
    { name: 'MÃNG XÀ CHÚA ĐỘC DƯỢC', variant: 'venom_hydra' },
    { name: 'HOÀNG ĐẾ BÓNG TỐI', variant: 'void_emperor' },
  ];
  const def = bossDefs[(idx - 1) % bossDefs.length];

  const angle = Math.random() * Math.PI * 2;
  const dist = Math.hypot(viewW / 2, viewH / 2) * 0.92 + 50;
  const x = p.x + Math.cos(angle) * dist;
  const y = p.y + Math.sin(angle) * dist;

  const levelPower = 1 + (p.level - 1) * 0.35 + (session.wave - 1) * 0.32;
  const maxHp = Math.round((950 + session.wave * 340) * levelPower * (1 + (idx - 1) * 0.65));
  const speed = 82 + Math.min(54, session.wave * 4.0 + p.level * 1.8);
  const dmg = Math.round((28 + session.wave * 7) * (1 + (p.level - 1) * 0.18));

  session.enemies.push({
    id: session.nextEnemyId++,
    x,
    y,
    facingX: p.x >= x ? 1 : -1,
    radius: 34,
    hp: maxHp,
    maxHp,
    speed,
    dmg,
    isBoss: true,
    bossName: `${def.name} LV.${p.level}`,
    bossVariant: def.variant,
    isBrute: true,
    archetype: 'boss',
    skillCd: 1.8,
    telegraphTimer: 0,
    telegraphMax: 0.75,
    expVal: 85 + session.wave * 15,
    hitFlash: 0,
    animPhase: 0,
    poisonTimer: 0,
    poisonDps: 0,
    stunTimer: 0,
    slowTimer: 0,
  });

  audioEngine.bossSpawn();
  session.screenShake = Math.max(session.screenShake, 8);
  cb.onToast(`👑 BOSS ${def.name} XUẤT HIỆN!`);
}

function firePrimaryWeapon(
  session: GameSession,
  persist: PersistentState,
  input: InputState,
  cb: EngineCallbacks
) {
  const p = session.player;
  const gunStats = getEquippedGunStats(persist);
  const gunId = gunStats.gun.id;
  p.gunShotCounter += 1;

  audioEngine.gunShot(gunId);

  const targetAngle = getAimAngle(session, input, 520);
  const dmgInfo = getCurrentDamage(session, persist);
  const triggerEvery = gunStats.gun.specialSkill.triggerEveryShots || 5;
  const isGunSpecial = p.gunShotCounter % triggerEvery === 0;

  const isSuperLaser = gunId === 'laser_cannon_super';
  const isFlamethrower = gunId === 'flamethrower_continuous';

  if (isSuperLaser) {
    session.laserBeams.push({
      x1: p.x,
      y1: p.y,
      x2: p.x + Math.cos(targetAngle) * 950,
      y2: p.y + Math.sin(targetAngle) * 950,
      width: 16,
      color: '#00f0ff',
      life: 0.25,
      maxLife: 0.25,
    });
    for (const e of session.enemies) {
      if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) < 950) {
        damageEnemy(session, e, Math.round(dmgInfo.amount * 4.2), true, cb);
      }
    }
  }

  const pellets = gunStats.pellets;
  for (let i = 0; i < pellets; i++) {
    const offset = pellets > 1 ? (i - (pellets - 1) / 2) * (gunStats.spread / Math.max(1, pellets - 1)) : 0;
    const ang = targetAngle + offset;

    const isSilverCrit = gunId === 'pistol_silver' && isGunSpecial;
    const isFlamePool = (gunId === 'flame_blaster' || isFlamethrower) && (isGunSpecial || Math.random() < 0.4);
    const isPlasmaVoid = gunId === 'plasma_cannon' && isGunSpecial;
    const isCryoBurst = gunId === 'cryo_launcher';
    const isHoming = gunId === 'homing_missile';
    const isRail = gunId === 'railgun_hyper';
    const isTesla = gunId === 'tesla_coil';

    const projSpeed = (isSilverCrit ? 620 : isRail ? 760 : isHoming ? 330 : isFlamethrower ? 520 : 490) * gunStats.bulletSpeedMult;

    session.projectiles.push({
      x: p.x + Math.cos(ang) * 20,
      y: p.y - 2 + Math.sin(ang) * 20,
      vx: Math.cos(ang) * projSpeed,
      vy: Math.sin(ang) * projSpeed,
      radius: isSilverCrit ? 11 : isPlasmaVoid ? 13 : gunStats.bulletRadius,
      dmg: isSilverCrit ? Math.round(dmgInfo.amount * 2.5) : isFlamethrower ? Math.round(dmgInfo.amount * 1.15) : dmgInfo.amount,
      isCrit: isSilverCrit || dmgInfo.isCrit,
      isFireball: gunStats.isFireball || isFlamethrower || (p.skills.fireball || 0) > 0,
      projKind: isSilverCrit
        ? 'silver_piercer'
        : isPlasmaVoid
        ? 'plasma_singularity'
        : isRail
        ? 'rail_beam'
        : isCryoBurst
        ? 'cryo_shard'
        : isHoming
        ? 'homing_rocket'
        : isTesla
        ? 'tesla_orb'
        : 'bullet',
      angle: ang,
      color: isSilverCrit ? '#fff3bf' : isFlamethrower ? '#ff922b' : gunStats.bulletColor,
      glowColor: isSilverCrit ? '#ffd43b' : isFlamethrower ? '#ff6b6b' : gunStats.bulletGlowColor,
      starTier: gunStats.stars,
      life: isHoming ? 1.85 : isFlamethrower ? 0.75 : 1.1,
      maxLife: isHoming ? 1.85 : isFlamethrower ? 0.75 : 1.1,
      pierce: isSilverCrit ? 6 : isFlamethrower ? 3 : gunStats.pierce,
      aoeRadius: Math.round((gunStats.aoeRadius + (isFlamethrower ? 35 : 0) + (p.skills.fireball || 0) * 18) * p.starAoeMult),
      leavesFirePool: isFlamePool,
      appliesPoison: gunId === 'smg_viper',
      appliesFrost: isCryoBurst,
      appliesChain: isTesla && isGunSpecial,
      isHoming,
      isSingularity: isPlasmaVoid,
      splitCount: p.skills.rng_split_arrow || 0,
      hitSet: new Set(),
    });
  }

  const spreadLv = p.skills.spread_shot_barrage || 0;
  if (spreadLv > 0) {
    const extraDirs = 2 + spreadLv * 2;
    for (let s = 0; s < extraDirs; s++) {
      const sa = targetAngle + ((s + 1) * Math.PI * 2) / (extraDirs + 1);
      session.projectiles.push({
        x: p.x + Math.cos(sa) * 18,
        y: p.y + Math.sin(sa) * 18,
        vx: Math.cos(sa) * 540,
        vy: Math.sin(sa) * 540,
        radius: 7.5,
        dmg: Math.round(dmgInfo.amount * (0.8 + spreadLv * 0.1)),
        isCrit: false,
        isFireball: false,
        projKind: 'rail_beam',
        angle: sa,
        color: '#00f0ff',
        glowColor: '#66d9e8',
        starTier: gunStats.stars,
        life: 0.95,
        maxLife: 0.95,
        pierce: 5 + spreadLv,
        aoeRadius: 35,
        hitSet: new Set(),
      });
    }
  }

  // Gun signature triggers on special count
  if (isGunSpecial) {
    if (gunId === 'pistol_silver') {
      session.floatingTexts.push({ x: p.x, y: p.y - 26, text: '★ CHÍ TỬ!', color: '#ffe066', life: 0.45 });
    } else if (gunId === 'shotgun_storm') {
      for (let s = 0; s < 9; s++) {
        const a = targetAngle + (s - 4) * 0.13;
        session.projectiles.push({
          x: p.x + Math.cos(a) * 16,
          y: p.y + Math.sin(a) * 16,
          vx: Math.cos(a) * 430,
          vy: Math.sin(a) * 430,
          radius: 7,
          dmg: Math.round(dmgInfo.amount * 0.9),
          isCrit: true,
          isFireball: false,
          projKind: 'bullet',
          knockback: 45,
          color: '#ffd43b',
          life: 0.48,
          maxLife: 0.48,
          pierce: 2,
          aoeRadius: 0,
          hitSet: new Set(),
        });
      }
      session.shockwaves.push({ x: p.x, y: p.y, radius: 10, maxRadius: 72, life: 0.2, maxLife: 0.2, color: '#ff922b' });
    } else if (gunId === 'smg_viper') {
      for (let v = 0; v < 12; v++) {
        const a = (v * Math.PI * 2) / 12 + session.elapsed;
        session.projectiles.push({
          x: p.x,
          y: p.y,
          vx: Math.cos(a) * 420,
          vy: Math.sin(a) * 420,
          radius: 6,
          dmg: Math.round(dmgInfo.amount * 1.15),
          isCrit: true,
          isFireball: false,
          projKind: 'bullet',
          appliesPoison: true,
          color: '#69db7c',
          life: 0.8,
          maxLife: 0.8,
          pierce: 2,
          aoeRadius: 0,
          hitSet: new Set(),
        });
      }
    } else if (gunId === 'flame_blaster') {
      session.floatingTexts.push({ x: p.x, y: p.y - 26, text: '🔥 BIỂN LỬA!', color: '#ff922b', life: 0.45 });
    } else if (gunId === 'plasma_cannon') {
      session.floatingTexts.push({ x: p.x, y: p.y - 26, text: '🌀 HỐ ĐEN!', color: '#66d9e8', life: 0.45 });
    } else if (gunId === 'railgun_hyper') {
      const dx = Math.cos(targetAngle);
      const dy = Math.sin(targetAngle);
      const len = 560;
      session.laserBeams.push({
        x1: p.x,
        y1: p.y,
        x2: p.x + dx * len,
        y2: p.y + dy * len,
        width: 15,
        color: '#3bc9db',
        life: 0.22,
        maxLife: 0.22,
      });
      for (const e of session.enemies) {
        if (e.hp <= 0) continue;
        const ex = e.x - p.x;
        const ey = e.y - p.y;
        const proj = ex * dx + ey * dy;
        if (proj >= 0 && proj <= len && Math.abs(ex * dy - ey * dx) <= 16 + e.radius) {
          damageEnemy(session, e, Math.round(dmgInfo.amount * 2.4), true, cb);
        }
      }
    } else if (gunId === 'gatling_vulcan') {
      for (let g = 0; g < 5; g++) {
        const a = targetAngle + (g - 2) * 0.1;
        session.projectiles.push({
          x: p.x + Math.cos(a) * 16,
          y: p.y + Math.sin(a) * 16,
          vx: Math.cos(a) * 560,
          vy: Math.sin(a) * 560,
          radius: 7,
          dmg: Math.round(dmgInfo.amount * 1.4),
          isCrit: true,
          isFireball: true,
          projKind: 'bullet',
          color: '#ffd43b',
          life: 0.9,
          maxLife: 0.9,
          pierce: 4,
          aoeRadius: 24,
          hitSet: new Set(),
        });
      }
    } else if (gunId === 'cryo_launcher') {
      session.shockwaves.push({ x: p.x, y: p.y, radius: 14, maxRadius: 120, life: 0.26, maxLife: 0.26, color: '#a5f3fc' });
      for (const e of session.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 125 + e.radius) {
          e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.45 : 1.5);
          e.slowTimer = Math.max(e.slowTimer, 3.0);
        }
      }
    } else if (gunId === 'homing_missile') {
      for (let m = 0; m < 4; m++) {
        const a = targetAngle + (m - 1.5) * 0.4;
        session.projectiles.push({
          x: p.x,
          y: p.y,
          vx: Math.cos(a) * 320,
          vy: Math.sin(a) * 320,
          radius: 8,
          dmg: Math.round(dmgInfo.amount * 1.55),
          isCrit: true,
          isFireball: true,
          projKind: 'homing_rocket',
          angle: a,
          isHoming: true,
          color: '#ff8787',
          life: 1.9,
          maxLife: 1.9,
          pierce: 1,
          aoeRadius: 56,
          hitSet: new Set(),
        });
      }
    } else if (gunId === 'tesla_coil') {
      const targets = session.enemies.filter((e) => e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 320).slice(0, 4);
      let cx = p.x;
      let cy = p.y;
      for (const t of targets) {
        session.lightningArcs.push({ x1: cx, y1: cy, x2: t.x, y2: t.y, life: 0.18, color: '#d0bfff' });
        t.stunTimer = Math.max(t.stunTimer, t.isBoss ? 0.2 : 0.65);
        damageEnemy(session, t, Math.round(dmgInfo.amount * 1.45), true, cb);
        cx = t.x;
        cy = t.y;
      }
    }
  }

  // Rapid Volley / Twin Nova circle shots
  const novaCount = (p.skills.rapid_volley || 0) * 2 + (p.skills.twin_nova || 0) * 3;
  if (novaCount > 0) {
    const novaMult = Math.max(getSkillStarMultiplier(session, 'rapid_volley'), getSkillStarMultiplier(session, 'twin_nova'));
    for (let n = 0; n < novaCount; n++) {
      const ang = (n * Math.PI * 2) / novaCount + session.elapsed * 1.4;
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(ang) * 365,
        vy: Math.sin(ang) * 365,
        radius: 5,
        dmg: Math.max(4, Math.round(dmgInfo.amount * 0.55 * novaMult)),
        isCrit: false,
        isFireball: false,
        projKind: 'bullet',
        color: '#69db7c',
        life: 0.75,
        maxLife: 0.75,
        pierce: 1,
        aoeRadius: 0,
        hitSet: new Set(),
      });
    }
  }
}

function triggerChainLightning(session: GameSession, persist: PersistentState, cb: EngineCallbacks) {
  const p = session.player;
  const boltLv = p.skills.chain_bolt || 0;
  if (boltLv <= 0 || session.enemies.length === 0) return;
  const maxTargets = 2 + boltLv;
  const mult = getSkillStarMultiplier(session, 'chain_bolt');
  const dmg = Math.round(getCurrentDamage(session, persist).amount * (0.85 + boltLv * 0.22) * mult);
  let curX = p.x;
  let curY = p.y;
  const hitEnemies = new Set<EnemyEntity>();

  for (let t = 0; t < maxTargets; t++) {
    let nextE: EnemyEntity | null = null;
    let bestD = 270;
    for (const e of session.enemies) {
      if (!e || e.hp <= 0 || hitEnemies.has(e)) continue;
      const d = Math.hypot(e.x - curX, e.y - curY);
      if (d < bestD) {
        bestD = d;
        nextE = e;
      }
    }
    if (!nextE) break;
    hitEnemies.add(nextE);
    session.lightningArcs.push({ x1: curX, y1: curY, x2: nextE.x, y2: nextE.y, life: 0.18, color: '#ffe066' });
    damageEnemy(session, nextE, dmg, false, cb);
    curX = nextE.x;
    curY = nextE.y;
  }
}

function triggerCustomSkills(session: GameSession, persist: PersistentState, dt: number, cb: EngineCallbacks, input?: InputState) {
  const p = session.player;
  const dmgInfo = getCurrentDamage(session, persist);
  const aimAngle = getAimAngle(session, input, 540);

  // TƯỜNG GAI ĐỊA NGỤC (Erupts continuously from underground!)
  const spikeLv = p.skills.earth_spike_wall || 0;
  if (spikeLv > 0) {
    session.skillTimers.spikeWall -= dt;
    if (session.skillTimers.spikeWall <= 0) {
      session.skillTimers.spikeWall = Math.max(1.15, (2.5 - spikeLv * 0.22) * p.starCdrMult);
      const starTier = p.skillStars.earth_spike_wall || 1;
      const mult = getSkillStarMultiplier(session, 'earth_spike_wall');
      const count = 5 + spikeLv + (starTier >= 4 ? 2 : 0);
      const spikeDmg = Math.round(dmgInfo.amount * (1.35 + spikeLv * 0.26) * mult);
      const col = starTier >= 5 ? '#f59f00' : starTier >= 4 ? '#ae3ec9' : starTier >= 3 ? '#1c7ed6' : '#d9480f';
      const tip = starTier >= 5 ? '#fff3bf' : starTier >= 4 ? '#e599f7' : starTier >= 3 ? '#74c0fc' : '#ffd43b';
      summonSpikeWallLine(session, p.x, p.y, aimAngle, count, spikeDmg, starTier, col, tip);
      if (starTier >= 4) {
        // 4★+ summons a second flanking spike wall!
        summonSpikeWallLine(session, p.x, p.y, aimAngle + 0.55, Math.max(4, count - 2), spikeDmg, starTier, col, tip);
      }
    }
  }

  const hammerLv = p.skills.hammer_throw || 0;
  if (hammerLv > 0) {
    session.skillTimers.hammer -= dt;
    if (session.skillTimers.hammer <= 0) {
      session.skillTimers.hammer = Math.max(0.48, (1.48 - hammerLv * 0.14) * p.starCdrMult);
      const count = 1 + Math.floor((hammerLv - 1) / 2);
      const mult = getSkillStarMultiplier(session, 'hammer_throw');
      for (let i = 0; i < count; i++) {
        const spread = count > 1 ? (i - (count - 1) / 2) * 0.25 : 0;
        const ang = aimAngle + spread;
        session.projectiles.push({
          x: p.x,
          y: p.y,
          vx: Math.cos(ang) * 295,
          vy: Math.sin(ang) * 295,
          radius: 11,
          dmg: Math.round(dmgInfo.amount * (1.28 + hammerLv * 0.22) * mult),
          isCrit: dmgInfo.isCrit,
          isFireball: false,
          projKind: 'hammer',
          spin: 0,
          knockback: 42,
          color: '#ffa94d',
          life: 1.15,
          maxLife: 1.15,
          pierce: 2 + hammerLv,
          aoeRadius: Math.round(34 * p.starAoeMult),
          hitSet: new Set(),
        });
      }
    }
  }

  const kunaiLv = p.skills.kunai_volley || 0;
  if (kunaiLv > 0) {
    session.skillTimers.kunai -= dt;
    if (session.skillTimers.kunai <= 0) {
      session.skillTimers.kunai = Math.max(0.32, (1.02 - kunaiLv * 0.11) * p.starCdrMult);
      const count = 2 + kunaiLv;
      const mult = getSkillStarMultiplier(session, 'kunai_volley');
      for (let i = 0; i < count; i++) {
        const spread = (i - (count - 1) / 2) * 0.14;
        const ang = aimAngle + spread;
        session.projectiles.push({
          x: p.x,
          y: p.y,
          vx: Math.cos(ang) * 455,
          vy: Math.sin(ang) * 455,
          radius: 6,
          dmg: Math.round(dmgInfo.amount * (0.74 + kunaiLv * 0.15) * mult),
          isCrit: dmgInfo.isCrit,
          isFireball: false,
          projKind: 'kunai',
          angle: ang,
          color: '#63e6be',
          life: 0.95,
          maxLife: 0.95,
          pierce: 2 + Math.floor(kunaiLv / 2),
          aoeRadius: 0,
          hitSet: new Set(),
        });
      }
    }
  }

  const bowLv = p.skills.bow_arrow || 0;
  if (bowLv > 0) {
    session.skillTimers.bow -= dt;
    if (session.skillTimers.bow <= 0) {
      session.skillTimers.bow = Math.max(0.38, (1.22 - bowLv * 0.13) * p.starCdrMult);
      const mult = getSkillStarMultiplier(session, 'bow_arrow');
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(aimAngle) * 540,
        vy: Math.sin(aimAngle) * 540,
        radius: 7,
        dmg: Math.round(dmgInfo.amount * (1.25 + bowLv * 0.24) * mult),
        isCrit: true,
        isFireball: false,
        projKind: 'arrow',
        angle: aimAngle,
        color: '#a9e34b',
        life: 1.25,
        maxLife: 1.25,
        pierce: 4 + bowLv,
        aoeRadius: 0,
        hitSet: new Set(),
      });
    }
  }

  const bombLv = p.skills.bomb_toss || 0;
  if (bombLv > 0) {
    session.skillTimers.bomb -= dt;
    if (session.skillTimers.bomb <= 0) {
      session.skillTimers.bomb = Math.max(0.68, (1.8 - bombLv * 0.18) * p.starCdrMult);
      const mult = getSkillStarMultiplier(session, 'bomb_toss');
      const dist = 120 + Math.min(130, bombLv * 22);
      const tx = p.x + Math.cos(aimAngle) * dist;
      const ty = p.y + Math.sin(aimAngle) * dist;
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: (tx - p.x) * 2.2,
        vy: (ty - p.y) * 2.2,
        radius: 9,
        dmg: Math.round(dmgInfo.amount * (1.55 + bombLv * 0.3) * mult),
        isCrit: dmgInfo.isCrit,
        isFireball: true,
        projKind: 'bomb',
        color: '#ff6b6b',
        life: 0.65,
        maxLife: 0.65,
        pierce: 99,
        aoeRadius: Math.round((74 + bombLv * 11) * p.starAoeMult),
        hitSet: new Set(),
      });
    }
  }

  // CHÙM LASER SIÊU QUANG (Up to 10 streams, each stream firing 10 laser bullet pulses!)
  const laserLv = p.skills.laser_stream_salvo || 0;
  if (laserLv > 0) {
    session.skillTimers.laserStream -= dt;
    if (session.skillTimers.laserStream <= 0) {
      session.skillTimers.laserStream = Math.max(0.95, (2.3 - laserLv * 0.11) * p.starCdrMult);
      const starTier = p.skillStars.laser_stream_salvo || 1;
      const mult = getSkillStarMultiplier(session, 'laser_stream_salvo');
      const numStreams = Math.min(10, Math.max(1, laserLv)); // Scaled up to 10 streams
      audioEngine.soundFX('laser');
      for (let sIdx = 0; sIdx < numStreams; sIdx++) {
        const streamSpread = numStreams > 1 ? (sIdx - (numStreams - 1) / 2) * 0.085 : 0;
        const ang = aimAngle + streamSpread;
        session.laserSalvoStreams.push({
          remainingPulses: 10, // Exactly 10 pulses per stream as requested!
          pulseTimer: 0.045,
          angle: ang,
          dmg: Math.round(dmgInfo.amount * (0.85 + laserLv * 0.16) * mult),
          pierce: 3 + Math.floor(laserLv / 3),
          color: starTier >= 4 ? '#ffffff' : '#00f0ff',
          glowColor: starTier >= 5 ? '#ffd43b' : starTier >= 3 ? '#339af0' : '#00f0ff',
          radius: 5 + (starTier >= 3 ? 1 : 0),
          starTier,
        });
      }
    }
  }

  // VÒNG CHÙY CHIẾN THẦN (Forged warhammers orbiting around vehicle, smashing mobs and destroying projectiles)
  const hammerShieldLv = p.skills.orbital_hammer_shield || 0;
  if (hammerShieldLv > 0) {
    session.orbitalHammerAngle += dt * (3.4 + hammerShieldLv * 0.22);
    const starTier = p.skillStars.orbital_hammer_shield || 1;
    const mult = getSkillStarMultiplier(session, 'orbital_hammer_shield');
    const hammerCount = Math.min(8, 2 + hammerShieldLv);
    const orbitR = 68 * p.starAoeMult;
    const hammerDmg = Math.round(dmgInfo.amount * (1.18 + hammerShieldLv * 0.22) * mult);

    session.skillTimers.orbitalHammer -= dt;
    if (session.skillTimers.orbitalHammer <= 0) {
      session.skillTimers.orbitalHammer = 0.11;
      for (let h = 0; h < hammerCount; h++) {
        const a = session.orbitalHammerAngle + (h * Math.PI * 2) / hammerCount;
        const hx = p.x + Math.cos(a) * orbitR;
        const hy = p.y + Math.sin(a) * orbitR;

        // Smash enemies
        for (const e of session.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - hx, e.y - hy) <= 24 + e.radius) {
            const ka = Math.atan2(e.y - p.y, e.x - p.x);
            e.x += Math.cos(ka) * (e.isBoss ? 4 : 16);
            e.y += Math.sin(ka) * (e.isBoss ? 4 : 16);
            damageEnemy(session, e, hammerDmg, dmgInfo.isCrit, cb);
            session.screenShake = Math.max(session.screenShake, 2);
          }
        }

        // Destroy enemy projectiles
        for (let ep = session.enemyProjectiles.length - 1; ep >= 0; ep--) {
          const proj = session.enemyProjectiles[ep];
          if (Math.hypot(proj.x - hx, proj.y - hy) <= 22 + proj.radius) {
            session.enemyProjectiles.splice(ep, 1);
            session.shockwaves.push({
              x: proj.x,
              y: proj.y,
              radius: 4,
              maxRadius: 18,
              life: 0.15,
              maxLife: 0.15,
              color: '#ffa94d',
              lineWidth: 2,
            });
          }
        }
      }
    }
  }

  // VÒNG KHIÊN LỬA THIÊU RỤI (Blazing magma fire ring incinerating mobs stepping inside)
  const flameShieldLv = p.skills.flame_shield_barrier || 0;
  if (flameShieldLv > 0) {
    session.skillTimers.flameShieldTick -= dt;
    if (session.skillTimers.flameShieldTick <= 0) {
      session.skillTimers.flameShieldTick = 0.15;
      const starTier = p.skillStars.flame_shield_barrier || 1;
      const mult = getSkillStarMultiplier(session, 'flame_shield_barrier');
      const barrierR = 76 * p.starAoeMult;
      const barrierDmg = Math.round(dmgInfo.amount * (0.45 + flameShieldLv * 0.14) * mult);

      for (const e of session.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= barrierR + e.radius) {
          e.poisonTimer = Math.max(e.poisonTimer, 1.5);
          e.poisonDps = Math.max(e.poisonDps, Math.round(barrierDmg * 0.65));
          damageEnemy(session, e, barrierDmg, false, cb);
          if (Math.random() < 0.35) {
            session.particles.push({
              x: e.x + (Math.random() - 0.5) * 14,
              y: e.y + (Math.random() - 0.5) * 14,
              vx: (Math.random() - 0.5) * 35,
              vy: -35 - Math.random() * 35,
              size: 4,
              color: '#ff6b6b',
              life: 0.25,
              maxLife: 0.25,
            });
          }
        }
      }
    }
  }
}

function updateLaserSalvoStreams(session: GameSession, dt: number) {
  for (let i = session.laserSalvoStreams.length - 1; i >= 0; i--) {
    const st = session.laserSalvoStreams[i];
    st.pulseTimer -= dt;
    if (st.pulseTimer <= 0) {
      st.pulseTimer = 0.045;
      st.remainingPulses -= 1;
      const p = session.player;
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(st.angle) * 650,
        vy: Math.sin(st.angle) * 650,
        radius: st.radius,
        dmg: st.dmg,
        isCrit: false,
        isFireball: false,
        projKind: 'laser_bullet',
        angle: st.angle,
        color: st.color,
        glowColor: st.glowColor,
        starTier: st.starTier,
        life: 1.15,
        maxLife: 1.15,
        pierce: st.pierce,
        aoeRadius: 0,
        hitSet: new Set(),
      });
      if (st.remainingPulses <= 0) {
        session.laserSalvoStreams.splice(i, 1);
      }
    }
  }
}

function updateFireDragons(session: GameSession, dt: number, cb: EngineCallbacks) {
  const p = session.player;
  const dragonLv = p.skills.summon_fire_dragon || 0;
  if (dragonLv <= 0 || session.fireDragons.length === 0) return;

  const starTier = p.skillStars.summon_fire_dragon || 1;
  const mult = getSkillStarMultiplier(session, 'summon_fire_dragon');
  const dmg = Math.round(p.baseDmg * (1.35 + dragonLv * 0.28) * mult);

  for (let i = 0; i < session.fireDragons.length; i++) {
    const dragon = session.fireDragons[i];
    dragon.orbitAngle += dt * 2.2;
    dragon.wingPhase += dt * 8.5;

    const targetX = p.x + Math.cos(dragon.orbitAngle) * (54 + i * 14);
    const targetY = p.y + Math.sin(dragon.orbitAngle) * (54 + i * 14);
    dragon.x += (targetX - dragon.x) * Math.min(1, dt * 6);
    dragon.y += (targetY - dragon.y) * Math.min(1, dt * 6);

    dragon.breatheTimer -= dt;
    if (dragon.breatheTimer <= 0) {
      dragon.breatheTimer = Math.max(0.65, 1.5 - dragonLv * 0.14);
      let nearestE: EnemyEntity | null = null;
      let minD2 = 440 * 440;
      for (const e of session.enemies) {
        if (!e || e.hp <= 0) continue;
        const d2 = (e.x - dragon.x) ** 2 + (e.y - dragon.y) ** 2;
        if (d2 < minD2) {
          minD2 = d2;
          nearestE = e;
        }
      }
      const aimAng = nearestE ? Math.atan2(nearestE.y - dragon.y, nearestE.x - dragon.x) : dragon.orbitAngle;
      dragon.facingX = Math.cos(aimAng) >= 0 ? 1 : -1;
      audioEngine.soundFX('dragon_roar');
      for (let f = -1; f <= 1; f++) {
        const fa = aimAng + f * 0.16;
        session.projectiles.push({
          x: dragon.x,
          y: dragon.y,
          vx: Math.cos(fa) * 360,
          vy: Math.sin(fa) * 360,
          radius: 9,
          dmg,
          isCrit: true,
          isFireball: true,
          leavesFirePool: true,
          projKind: 'fire_breath',
          angle: fa,
          color: '#ff4d4f',
          glowColor: '#ffa94d',
          starTier,
          life: 0.95,
          maxLife: 0.95,
          pierce: 3,
          aoeRadius: 36,
          hitSet: new Set(),
        });
      }
    }
  }
}

function updateCuteChicks(session: GameSession, dt: number, cb: EngineCallbacks) {
  const p = session.player;
  const chickLv = p.skills.cute_chick || 0;
  if (chickLv <= 0 || session.cuteChicks.length === 0) return;

  for (let i = 0; i < session.cuteChicks.length; i++) {
    const chick = session.cuteChicks[i];
    chick.orbitAngle += dt * 2.3;
    chick.wingPhase += dt * 20;

    let target: EnemyEntity | null = null;
    let minD2 = 260 * 260;
    for (const e of session.enemies) {
      if (!e || e.hp <= 0) continue;
      const d2 = (e.x - chick.x) ** 2 + (e.y - chick.y) ** 2;
      if (d2 < minD2) {
        minD2 = d2;
        target = e;
      }
    }

    let goalX = p.x + Math.cos(chick.orbitAngle) * (40 + i * 8);
    let goalY = p.y + Math.sin(chick.orbitAngle) * (40 + i * 8);
    if (target) {
      const angToE = Math.atan2(target.y - chick.y, target.x - chick.x);
      goalX = target.x - Math.cos(angToE) * 22;
      goalY = target.y - Math.sin(angToE) * 22;
    }

    chick.facingX = goalX >= chick.x ? 1 : -1;
    chick.x += (goalX - chick.x) * Math.min(1, dt * 8);
    chick.y += (goalY - chick.y) * Math.min(1, dt * 8);

    if (chick.fanActiveTimer > 0) chick.fanActiveTimer = Math.max(0, chick.fanActiveTimer - dt);
    chick.fanTimer -= dt;

    if (chick.fanTimer <= 0) {
      chick.fanTimer = Math.max(0.45, 1.15 - chickLv * 0.12);
      const fanRange = 70 + chickLv * 10;
      let fannedAny = false;

      for (const e of session.enemies) {
        if (!e || e.hp <= 0) continue;
        const dist = Math.hypot(e.x - chick.x, e.y - chick.y);
        if (dist <= fanRange + e.radius) {
          fannedAny = true;
          const pushAng = Math.atan2(e.y - chick.y, e.x - chick.x);
          e.x += Math.cos(pushAng) * 58;
          e.y += Math.sin(pushAng) * 58 - 14;
          const killDmg = e.isBoss ? Math.round(e.maxHp * 0.14 + chickLv * 45) : e.hp + 999;
          damageEnemy(session, e, killDmg, true, cb);
          session.floatingTexts.push({
            x: e.x,
            y: e.y - e.radius - 14,
            text: '🐥 QUẠT BAY!',
            color: '#ffdeeb',
            life: 0.65,
          });
        }
      }

      if (fannedAny) {
        chick.fanActiveTimer = 0.3;
        audioEngine.pickupExp();
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI * 2) / 8;
          session.particles.push({
            x: chick.x + Math.cos(a) * 18,
            y: chick.y + Math.sin(a) * 18,
            vx: Math.cos(a) * 130,
            vy: Math.sin(a) * 130 - 15,
            size: 4,
            color: k % 2 === 0 ? '#ffdeeb' : '#99e9f2',
            life: 0.32,
            maxLife: 0.32,
          });
        }
      }
    }
  }
}

function updateHeroExclusiveSkills(
  session: GameSession,
  persist: PersistentState,
  dt: number,
  cb: EngineCallbacks,
  input?: InputState
) {
  const p = session.player;
  const dmgInfo = getCurrentDamage(session, persist);

  let nearest: EnemyEntity | null = null;
  let nearestDist = 520;
  let strongest: EnemyEntity | null = null;
  let maxHpFound = -1;

  for (const e of session.enemies) {
    if (e.hp <= 0) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < nearestDist) {
      nearestDist = d;
      nearest = e;
    }
    if (d < 440 && e.hp > maxHpFound) {
      maxHpFound = e.hp;
      strongest = e;
    }
  }
  const aimAngle = getAimAngle(session, input, 520);

  const earthLv = p.skills.war_earthshaker || 0;
  if (earthLv > 0) {
    session.skillTimers.earthshaker -= dt;
    if (session.skillTimers.earthshaker <= 0) {
      session.skillTimers.earthshaker = Math.max(1.25, (2.8 - earthLv * 0.25) * p.starCdrMult);
      const rad = Math.round((115 + earthLv * 18) * p.starAoeMult);
      const mult = getSkillStarMultiplier(session, 'war_earthshaker');
      session.shockwaves.push({ x: p.x, y: p.y, radius: 14, maxRadius: rad, life: 0.34, maxLife: 0.34, color: '#ff6b6b', lineWidth: 5 });
      session.screenShake = Math.max(session.screenShake, 4);
      for (const e of session.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= rad + e.radius) {
          const ka = Math.atan2(e.y - p.y, e.x - p.x);
          e.x += Math.cos(ka) * (e.isBoss ? 10 : 48);
          e.y += Math.sin(ka) * (e.isBoss ? 10 : 48);
          damageEnemy(session, e, Math.round(dmgInfo.amount * (1.25 + earthLv * 0.28) * mult), dmgInfo.isCrit, cb);
        }
      }
    }
  }

  const cleaveLv = p.skills.war_titan_cleave || 0;
  if (cleaveLv > 0) {
    session.skillTimers.titanCleave -= dt;
    if (session.skillTimers.titanCleave <= 0) {
      session.skillTimers.titanCleave = Math.max(1.0, (2.3 - cleaveLv * 0.22) * p.starCdrMult);
      const mult = getSkillStarMultiplier(session, 'war_titan_cleave');
      session.projectiles.push({
        x: p.x + Math.cos(aimAngle) * 14,
        y: p.y + Math.sin(aimAngle) * 14,
        vx: Math.cos(aimAngle) * 410,
        vy: Math.sin(aimAngle) * 410,
        radius: 26 + cleaveLv * 3,
        dmg: Math.round(dmgInfo.amount * (1.45 + cleaveLv * 0.3) * mult),
        isCrit: true,
        isFireball: false,
        projKind: 'crescent_slash',
        angle: aimAngle,
        knockback: 28,
        color: '#ff922b',
        life: 0.9,
        maxLife: 0.9,
        pierce: 99,
        aoeRadius: 0,
        hitSet: new Set(),
      });
    }
  }

  const trapLv = p.skills.rng_frost_trap || 0;
  if (trapLv > 0) {
    session.skillTimers.frostTrap -= dt;
    if (session.skillTimers.frostTrap <= 0) {
      session.skillTimers.frostTrap = Math.max(1.4, (3.1 - trapLv * 0.28) * p.starCdrMult);
      const mult = getSkillStarMultiplier(session, 'rng_frost_trap');
      session.hazardZones.push({
        x: p.x + (Math.random() - 0.5) * 32,
        y: p.y + (Math.random() - 0.5) * 32,
        radius: Math.round((36 + trapLv * 4) * p.starAoeMult),
        life: 8.5,
        maxLife: 8.5,
        tickTimer: 0.08,
        dmg: Math.round(dmgInfo.amount * (1.35 + trapLv * 0.25) * mult),
        kind: 'player_frost_trap',
        color: '#74c0fc',
        triggered: false,
      });
    }
  }

  const hawkLv = p.skills.rng_hawk_companion || 0;
  if (hawkLv > 0 && session.hawks.length > 0) {
    const mult = getSkillStarMultiplier(session, 'rng_hawk_companion');
    for (let i = 0; i < session.hawks.length; i++) {
      const hk = session.hawks[i];
      hk.orbitAngle += dt * 3.1;
      hk.wingPhase += dt * 16;
      hk.attackCd -= dt;
      let prey: EnemyEntity | null = null;
      let minD = 340;
      for (const e of session.enemies) {
        if (e.hp <= 0) continue;
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < minD) {
          minD = d;
          prey = e;
        }
      }
      const goalX = prey ? prey.x : p.x + Math.cos(hk.orbitAngle) * (62 + i * 12);
      const goalY = prey ? prey.y - 12 : p.y + Math.sin(hk.orbitAngle) * (62 + i * 12);
      hk.facingX = goalX >= hk.x ? 1 : -1;
      hk.x += (goalX - hk.x) * Math.min(1, dt * 8.5);
      hk.y += (goalY - hk.y) * Math.min(1, dt * 8.5);

      if (prey && hk.attackCd <= 0 && Math.hypot(prey.x - hk.x, prey.y - hk.y) <= prey.radius + 26) {
        hk.attackCd = Math.max(0.38, 0.88 - hawkLv * 0.1);
        damageEnemy(session, prey, Math.round(dmgInfo.amount * (1.25 + hawkLv * 0.25) * mult), true, cb);
      }
    }
  }

  const windLv = p.skills.rng_tailwind || 0;
  if (windLv > 0) {
    session.skillTimers.tailwind -= dt;
    if (session.skillTimers.tailwind <= 0) {
      session.skillTimers.tailwind = Math.max(1.3, (2.7 - windLv * 0.24) * p.starCdrMult);
      const mult = getSkillStarMultiplier(session, 'rng_tailwind');
      session.projectiles.push({
        x: p.x + Math.cos(aimAngle) * 16,
        y: p.y + Math.sin(aimAngle) * 16,
        vx: Math.cos(aimAngle) * 460,
        vy: Math.sin(aimAngle) * 460,
        radius: 22 + windLv * 3,
        dmg: Math.round(dmgInfo.amount * (0.9 + windLv * 0.2) * mult),
        isCrit: false,
        isFireball: false,
        projKind: 'wind_gust',
        angle: aimAngle,
        knockback: 60,
        color: '#a9e34b',
        life: 0.72,
        maxLife: 0.72,
        pierce: 99,
        aoeRadius: 0,
        hitSet: new Set(),
      });
    }
  }

  const mistLv = p.skills.thf_poison_mist || 0;
  if (mistLv > 0) {
    session.skillTimers.poisonMist -= dt;
    if (session.skillTimers.poisonMist <= 0) {
      session.skillTimers.poisonMist = Math.max(0.55, 1.15 - mistLv * 0.1);
      const mult = getSkillStarMultiplier(session, 'thf_poison_mist');
      session.hazardZones.push({
        x: p.x,
        y: p.y,
        radius: Math.round((46 + mistLv * 7) * p.starAoeMult),
        life: 2.8,
        maxLife: 2.8,
        tickTimer: 0.15,
        dmg: Math.max(5, Math.round(dmgInfo.amount * (0.34 + mistLv * 0.08) * mult)),
        kind: 'player_poison_mist',
        color: '#38d9a9',
      });
    }
  }

  const cloneLv = p.skills.thf_shadow_clone || 0;
  if (cloneLv > 0 && session.shadowClones.length > 0) {
    const mult = getSkillStarMultiplier(session, 'thf_shadow_clone');
    for (let i = 0; i < session.shadowClones.length; i++) {
      const sc = session.shadowClones[i];
      sc.orbitAngle += dt * 2.4;
      const gx = p.x + Math.cos(sc.orbitAngle) * (54 + i * 10);
      const gy = p.y + Math.sin(sc.orbitAngle) * (54 + i * 10);
      sc.facingX = gx >= sc.x ? 1 : -1;
      sc.x += (gx - sc.x) * Math.min(1, dt * 10);
      sc.y += (gy - sc.y) * Math.min(1, dt * 10);
      sc.throwCd -= dt;
      if (sc.throwCd <= 0 && nearest) {
        sc.throwCd = Math.max(0.32, 0.78 - cloneLv * 0.09);
        const a = Math.atan2(nearest.y - sc.y, nearest.x - sc.x);
        session.projectiles.push({
          x: sc.x,
          y: sc.y,
          vx: Math.cos(a) * 480,
          vy: Math.sin(a) * 480,
          radius: 6,
          dmg: Math.round(dmgInfo.amount * (0.7 + cloneLv * 0.16) * mult),
          isCrit: true,
          isFireball: false,
          projKind: 'phantom_shuriken',
          angle: a,
          color: '#da77f2',
          life: 0.85,
          maxLife: 0.85,
          pierce: 2,
          aoeRadius: 0,
          hitSet: new Set(),
        });
      }
    }
  }

  const smokeLv = p.skills.thf_smoke_bomb || 0;
  if (smokeLv > 0) {
    session.skillTimers.smokeBomb -= dt;
    if (session.skillTimers.smokeBomb <= 0) {
      session.skillTimers.smokeBomb = Math.max(1.6, (3.2 - smokeLv * 0.25) * p.starCdrMult);
      const rad = Math.round((125 + smokeLv * 14) * p.starAoeMult);
      const mult = getSkillStarMultiplier(session, 'thf_smoke_bomb');
      p.dashCooldown = Math.max(0, p.dashCooldown - p.dashMaxCooldown * 0.1 * smokeLv);
      p.heroSkillCooldown = Math.max(0, p.heroSkillCooldown - p.heroSkillMaxCooldown * 0.08 * smokeLv);
      session.shockwaves.push({ x: p.x, y: p.y, radius: 14, maxRadius: rad, life: 0.36, maxLife: 0.36, color: '#b197fc', lineWidth: 4 });
      for (const e of session.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= rad + e.radius) {
          e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.65 : 1.5);
          damageEnemy(session, e, Math.round(dmgInfo.amount * (0.75 + smokeLv * 0.18) * mult), false, cb);
        }
      }
    }
  }

  const orbLv = p.skills.wiz_arcane_orb || 0;
  if (orbLv > 0) {
    session.arcaneOrbAngle += dt * (2.6 + orbLv * 0.35);
    session.skillTimers.arcaneOrbHit -= dt;
    if (session.skillTimers.arcaneOrbHit <= 0) {
      session.skillTimers.arcaneOrbHit = 0.2;
      const orbCount = Math.min(6, orbLv + 1);
      const orbR = 92;
      const mult = getSkillStarMultiplier(session, 'wiz_arcane_orb');
      const orbDmg = Math.round(dmgInfo.amount * (0.95 + orbLv * 0.22) * mult);
      for (let o = 0; o < orbCount; o++) {
        const a = session.arcaneOrbAngle + (o * Math.PI * 2) / orbCount;
        const ox = p.x + Math.cos(a) * orbR;
        const oy = p.y + Math.sin(a) * orbR;
        for (const e of session.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - ox, e.y - oy) <= e.radius + 16) {
            damageEnemy(session, e, orbDmg, dmgInfo.isCrit, cb);
          }
        }
      }
    }
  }

  const frostLv = p.skills.wiz_frost_nova || 0;
  if (frostLv > 0) {
    session.skillTimers.frostNova -= dt;
    if (session.skillTimers.frostNova <= 0) {
      session.skillTimers.frostNova = Math.max(1.9, (4.0 - frostLv * 0.32) * p.starCdrMult);
      const rad = Math.round((175 + frostLv * 22) * p.starAoeMult);
      const mult = getSkillStarMultiplier(session, 'wiz_frost_nova');
      session.shockwaves.push({ x: p.x, y: p.y, radius: 18, maxRadius: rad, life: 0.42, maxLife: 0.42, color: '#66d9e8', lineWidth: 5 });
      for (const e of session.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= rad + e.radius) {
          e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.7 : 1.6);
          e.slowTimer = Math.max(e.slowTimer, 3.6);
          damageEnemy(session, e, Math.round(dmgInfo.amount * (1.1 + frostLv * 0.24) * mult), false, cb);
        }
      }
    }
  }

  const laserLv = p.skills.wiz_laser_beam || 0;
  if (laserLv > 0) {
    session.skillTimers.laserBeam -= dt;
    if (session.skillTimers.laserBeam <= 0) {
      session.skillTimers.laserBeam = Math.max(1.25, (2.85 - laserLv * 0.24) * p.starCdrMult);
      const beamLen = 460;
      const dx = Math.cos(aimAngle);
      const dy = Math.sin(aimAngle);
      const halfW = 14 + laserLv * 3;
      const mult = getSkillStarMultiplier(session, 'wiz_laser_beam');
      session.laserBeams.push({
        x1: p.x,
        y1: p.y,
        x2: p.x + dx * beamLen,
        y2: p.y + dy * beamLen,
        width: halfW * 1.4,
        color: '#e599f7',
        life: 0.24,
        maxLife: 0.24,
      });
      const beamDmg = Math.round(dmgInfo.amount * (1.65 + laserLv * 0.34) * mult);
      for (const e of session.enemies) {
        if (e.hp <= 0) continue;
        const ex = e.x - p.x;
        const ey = e.y - p.y;
        const proj = ex * dx + ey * dy;
        if (proj >= 0 && proj <= beamLen && Math.abs(ex * dy - ey * dx) <= halfW + e.radius) {
          damageEnemy(session, e, beamDmg, true, cb);
        }
      }
    }
  }

  const consLv = p.skills.pal_consecration || 0;
  if (consLv > 0) {
    session.skillTimers.consecration -= dt;
    if (session.skillTimers.consecration <= 0) {
      session.skillTimers.consecration = 0.36;
      const rad = Math.round((92 + consLv * 14) * p.starAoeMult);
      const mult = getSkillStarMultiplier(session, 'pal_consecration');
      const dmg = Math.max(5, Math.round(dmgInfo.amount * (0.42 + consLv * 0.14) * mult));
      for (const e of session.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= rad + e.radius) {
          const ka = Math.atan2(e.y - p.y, e.x - p.x);
          e.x += Math.cos(ka) * (e.isBoss ? 2 : 9);
          e.y += Math.sin(ka) * (e.isBoss ? 2 : 9);
          damageEnemy(session, e, dmg, false, cb);
        }
      }
    }
  }

  const guardLv = p.skills.pal_guardian_angel || 0;
  if (guardLv > 0) {
    session.guardianAngle -= dt * 3.1;
    const shieldCount = Math.min(5, guardLv + 1);
    const orbitR = 68;
    const mult = getSkillStarMultiplier(session, 'pal_guardian_angel');
    for (let sIdx = 0; sIdx < shieldCount; sIdx++) {
      const a = session.guardianAngle + (sIdx * Math.PI * 2) / shieldCount;
      const sx = p.x + Math.cos(a) * orbitR;
      const sy = p.y + Math.sin(a) * orbitR;
      for (let epIdx = session.enemyProjectiles.length - 1; epIdx >= 0; epIdx--) {
        const ep = session.enemyProjectiles[epIdx];
        if (Math.hypot(ep.x - sx, ep.y - sy) <= ep.radius + 16) {
          session.enemyProjectiles.splice(epIdx, 1);
          session.particles.push({ x: sx, y: sy, vx: (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 60, size: 5, color: '#fff3bf', life: 0.25, maxLife: 0.25 });
        }
      }
      for (const e of session.enemies) {
        if (e.hp > 0 && e.hitFlash <= 0 && Math.hypot(e.x - sx, e.y - sy) <= e.radius + 14) {
          const ka = Math.atan2(e.y - p.y, e.x - p.x);
          e.x += Math.cos(ka) * (e.isBoss ? 4 : 20);
          e.y += Math.sin(ka) * (e.isBoss ? 4 : 20);
          damageEnemy(session, e, Math.round(dmgInfo.amount * (0.8 + guardLv * 0.16) * mult), false, cb);
        }
      }
    }
  }

  const smiteLv = p.skills.pal_smite_pillar || 0;
  if (smiteLv > 0) {
    session.skillTimers.smitePillar -= dt;
    if (session.skillTimers.smitePillar <= 0 && strongest) {
      session.skillTimers.smitePillar = Math.max(1.25, (2.75 - smiteLv * 0.24) * p.starCdrMult);
      const rad = Math.round((70 + smiteLv * 10) * p.starAoeMult);
      const mult = getSkillStarMultiplier(session, 'pal_smite_pillar');
      session.smitePillars.push({ x: strongest.x, y: strongest.y, radius: rad * 0.65, color: '#ffd43b', life: 0.35, maxLife: 0.35 });
      session.shockwaves.push({ x: strongest.x, y: strongest.y, radius: 10, maxRadius: rad, life: 0.3, maxLife: 0.3, color: '#fcc419', lineWidth: 4 });
      for (const e of session.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - strongest.x, e.y - strongest.y) <= rad + e.radius) {
          damageEnemy(session, e, Math.round(dmgInfo.amount * (1.85 + smiteLv * 0.35) * mult), true, cb);
        }
      }
    }
  }

  const graceLv = p.skills.pal_divine_grace || 0;
  if (graceLv > 0 && p.hp < p.maxHp) {
    p.regenAccum += 2.5 * graceLv * dt;
    if (p.regenAccum >= 1) {
      const heal = Math.floor(p.regenAccum);
      p.regenAccum -= heal;
      p.hp = Math.min(p.maxHp, p.hp + heal);
    }
  }
}

/**
 * Vũ Khí Mặc Định của từng Nhân Vật: luôn tự động tấn công từ đầu trận & thăng cấp theo Level!
 */
function updateHeroDefaultWeapon(
  session: GameSession,
  persist: PersistentState,
  dt: number,
  cb: EngineCallbacks,
  input?: InputState
) {
  const p = session.player;
  const lv = p.skills.hero_default_weapon || 1;
  if (lv <= 0) return;

  const starTier = p.skillStars.hero_default_weapon || 1;
  const mult = getSkillStarMultiplier(session, 'hero_default_weapon');
  const dmgInfo = getCurrentDamage(session, persist);
  const aimAngle = getAimAngle(session, input, 540);

  if (session.heroId === 'warrior') {
    // Kiếm Xoay Thép: Đại kiếm xoay liên tục quanh xe chém quái + định kỳ phóng kiếm khí
    session.defaultWeaponOrbitAngle += dt * (3.7 + lv * 0.35);
    const swordCount = Math.min(6, 1 + Math.floor(lv / 2) + (starTier >= 4 ? 1 : 0));
    const orbitR = 64 + lv * 4;
    const swordDmg = Math.max(8, Math.round(dmgInfo.amount * (0.95 + lv * 0.24) * mult));

    for (let sIdx = 0; sIdx < swordCount; sIdx++) {
      const a = session.defaultWeaponOrbitAngle + (sIdx * Math.PI * 2) / swordCount;
      const sx = p.x + Math.cos(a) * orbitR;
      const sy = p.y + Math.sin(a) * orbitR;
      for (const e of session.enemies) {
        if (e.hp > 0 && e.hitFlash <= 0 && Math.hypot(e.x - sx, e.y - sy) <= e.radius + 18) {
          const ka = Math.atan2(e.y - p.y, e.x - p.x);
          e.x += Math.cos(ka) * (e.isBoss ? 3 : 14);
          e.y += Math.sin(ka) * (e.isBoss ? 3 : 14);
          damageEnemy(session, e, swordDmg, dmgInfo.isCrit, cb);
        }
      }
    }

    session.skillTimers.defaultWeapon -= dt;
    if (session.skillTimers.defaultWeapon <= 0) {
      session.skillTimers.defaultWeapon = Math.max(0.75, (1.65 - lv * 0.13) * p.starCdrMult);
      session.projectiles.push({
        x: p.x + Math.cos(aimAngle) * 18,
        y: p.y + Math.sin(aimAngle) * 18,
        vx: Math.cos(aimAngle) * 390,
        vy: Math.sin(aimAngle) * 390,
        radius: 22 + lv * 2,
        dmg: Math.round(dmgInfo.amount * (1.2 + lv * 0.25) * mult),
        isCrit: true,
        isFireball: false,
        projKind: 'crescent_slash',
        angle: aimAngle,
        knockback: 26,
        color: '#ff8787',
        glowColor: '#ffd43b',
        starTier,
        life: 0.68,
        maxLife: 0.68,
        pierce: 99,
        aoeRadius: 0,
        hitSet: new Set(),
      });
    }
    return;
  }

  session.skillTimers.defaultWeapon -= dt;
  if (session.skillTimers.defaultWeapon > 0) return;

  if (session.heroId === 'ranger') {
    // Cung Tiễn Xuyên Phá
    session.skillTimers.defaultWeapon = Math.max(0.32, (1.02 - lv * 0.1) * p.starCdrMult);
    const count = Math.min(7, 1 + Math.floor((lv + 1) / 2) + (starTier >= 4 ? 1 : 0));
    for (let i = 0; i < count; i++) {
      const spread = count > 1 ? (i - (count - 1) / 2) * 0.12 : 0;
      const a = aimAngle + spread;
      session.projectiles.push({
        x: p.x + Math.cos(a) * 16,
        y: p.y + Math.sin(a) * 16,
        vx: Math.cos(a) * (540 + lv * 18),
        vy: Math.sin(a) * (540 + lv * 18),
        radius: 7,
        dmg: Math.round(dmgInfo.amount * (1.1 + lv * 0.22) * mult),
        isCrit: true,
        isFireball: false,
        projKind: 'arrow',
        angle: a,
        color: '#69db7c',
        glowColor: '#a9e34b',
        starTier,
        life: 1.25,
        maxLife: 1.25,
        pierce: 3 + lv,
        aoeRadius: 0,
        splitCount: p.skills.rng_split_arrow || 0,
        hitSet: new Set(),
      });
    }
  } else if (session.heroId === 'thief') {
    // Phi Tiêu Bóng Đêm
    session.skillTimers.defaultWeapon = Math.max(0.28, (0.88 - lv * 0.085) * p.starCdrMult);
    const count = Math.min(8, 2 + Math.floor(lv * 0.8) + (starTier >= 4 ? 1 : 0));
    for (let i = 0; i < count; i++) {
      const spread = (i - (count - 1) / 2) * 0.15;
      const a = aimAngle + spread;
      session.projectiles.push({
        x: p.x + Math.cos(a) * 14,
        y: p.y + Math.sin(a) * 14,
        vx: Math.cos(a) * 490,
        vy: Math.sin(a) * 490,
        radius: 6.5,
        dmg: Math.round(dmgInfo.amount * (0.78 + lv * 0.16) * mult),
        isCrit: true,
        isFireball: false,
        projKind: 'phantom_shuriken',
        angle: a,
        color: '#da77f2',
        glowColor: '#63e6be',
        starTier,
        life: 0.95,
        maxLife: 0.95,
        pierce: 2 + Math.floor(lv / 2),
        aoeRadius: 0,
        hitSet: new Set(),
      });
    }
  } else if (session.heroId === 'wizard') {
    // Cầu Lửa Ma Thuật
    session.skillTimers.defaultWeapon = Math.max(0.48, (1.28 - lv * 0.11) * p.starCdrMult);
    const count = Math.min(5, 1 + Math.floor(lv / 2) + (starTier >= 5 ? 1 : 0));
    for (let i = 0; i < count; i++) {
      const spread = count > 1 ? (i - (count - 1) / 2) * 0.24 : 0;
      const a = aimAngle + spread;
      session.projectiles.push({
        x: p.x + Math.cos(a) * 18,
        y: p.y + Math.sin(a) * 18,
        vx: Math.cos(a) * 405,
        vy: Math.sin(a) * 405,
        radius: 9 + Math.min(4, Math.floor(lv / 2)),
        dmg: Math.round(dmgInfo.amount * (1.25 + lv * 0.26) * mult),
        isCrit: dmgInfo.isCrit,
        isFireball: true,
        projKind: 'bullet',
        angle: a,
        color: '#ff922b',
        glowColor: '#ffd43b',
        starTier,
        life: 1.05,
        maxLife: 1.05,
        pierce: 1 + Math.floor(lv / 3),
        aoeRadius: Math.round((46 + lv * 8) * p.starAoeMult),
        leavesFirePool: lv >= 3 || starTier >= 3,
        hitSet: new Set(),
      });
    }
  } else if (session.heroId === 'celestial_god') {
    // Thiên Giới Kiếm Trận
    session.defaultWeaponOrbitAngle += dt * (4.5 + lv * 0.4);
    const swordCount = Math.min(8, 2 + Math.floor(lv / 2) + (starTier >= 4 ? 2 : 0));
    const orbitR = 72 + lv * 5;
    const swordDmg = Math.max(12, Math.round(dmgInfo.amount * (1.2 + lv * 0.3) * mult));

    for (let sIdx = 0; sIdx < swordCount; sIdx++) {
      const a = session.defaultWeaponOrbitAngle + (sIdx * Math.PI * 2) / swordCount;
      const sx = p.x + Math.cos(a) * orbitR;
      const sy = p.y + Math.sin(a) * orbitR;
      for (const e of session.enemies) {
        if (e.hp > 0 && e.hitFlash <= 0 && Math.hypot(e.x - sx, e.y - sy) <= e.radius + 20) {
          const ka = Math.atan2(e.y - p.y, e.x - p.x);
          e.x += Math.cos(ka) * (e.isBoss ? 4 : 18);
          e.y += Math.sin(ka) * (e.isBoss ? 4 : 18);
          damageEnemy(session, e, swordDmg, dmgInfo.isCrit, cb);
        }
      }
    }

    session.skillTimers.defaultWeapon -= dt;
    if (session.skillTimers.defaultWeapon <= 0) {
      session.skillTimers.defaultWeapon = Math.max(0.42, (1.15 - lv * 0.1) * p.starCdrMult);
      const count = Math.min(6, 2 + Math.floor(lv / 2));
      for (let i = 0; i < count; i++) {
        const spread = (i - (count - 1) / 2) * 0.2;
        const a = aimAngle + spread;
        session.projectiles.push({
          x: p.x + Math.cos(a) * 18,
          y: p.y + Math.sin(a) * 18,
          vx: Math.cos(a) * 580,
          vy: Math.sin(a) * 580,
          radius: 8.5,
          dmg: Math.round(dmgInfo.amount * (1.6 + lv * 0.32) * mult),
          isCrit: true,
          isFireball: false,
          projKind: 'holy_lance',
          angle: a,
          color: '#ffffff',
          glowColor: '#ffd43b',
          starTier,
          life: 1.2,
          maxLife: 1.2,
          pierce: 8 + lv,
          aoeRadius: 42,
          hitSet: new Set(),
        });
      }
    }
  }
}

export function stepGame(
  session: GameSession,
  dt: number,
  viewW: number,
  viewH: number,
  persist: PersistentState,
  input: InputState,
  cb: EngineCallbacks
) {
  if (session.paused || session.choosingSkill || session.gameOver) return;

  if (session.dyingTimer > 0) {
    const p = session.player;
    session.elapsed += dt;
    session.dyingTimer = Math.max(0, session.dyingTimer - dt);
    if (session.screenShake > 0) session.screenShake = Math.max(0, session.screenShake - dt * 20);

    // Phase 1 (1.85 -> 1.02): Bay bổng lên không trung trong cột ánh sáng rực rỡ
    // Phase 2 (1.02 -> 0.42): Lơ lửng trên không, rung lắc dữ dội & phóng tia quá tải
    // Phase 3 (<= 0.42): Nổ tung kinh thiên trên không trung!
    if (!session.deathBurstDone) {
      const inBeamAscend = session.dyingTimer > 1.02;
      const ascendProg = Math.min(1, (1.85 - session.dyingTimer) / 0.83);
      const easeLift = 1 - Math.pow(1 - ascendProg, 2.2);
      const liftY = easeLift * 56;

      session.screenShake = Math.max(session.screenShake, inBeamAscend ? 3.2 : 11.5);

      if (inBeamAscend) {
        if (Math.random() < 0.78) {
          session.particles.push({
            x: p.x + (Math.random() - 0.5) * 38,
            y: p.y + 12,
            vx: (Math.random() - 0.5) * 28,
            vy: -(75 + Math.random() * 95),
            size: 3 + Math.random() * 3.5,
            color: Math.random() < 0.5 ? '#ffffff' : '#ffe066',
            life: 0.45,
            maxLife: 0.45,
          });
        }
      } else {
        if (Math.random() < 0.85) {
          const a = Math.random() * Math.PI * 2;
          const spd = 75 + Math.random() * 135;
          session.particles.push({
            x: p.x + (Math.random() - 0.5) * 22,
            y: p.y - liftY + (Math.random() - 0.5) * 22,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd - 15,
            size: 4 + Math.random() * 4.5,
            color: Math.random() < 0.45 ? '#ffd43b' : Math.random() < 0.75 ? '#ff6b6b' : '#ffffff',
            life: 0.32,
            maxLife: 0.32,
          });
        }
      }

      if (session.dyingTimer <= 0.42) {
        session.deathBurstDone = true;
        session.screenShake = 26;
        audioEngine.playerExplode();
        const blastY = p.y - 56;
        session.shockwaves.push(
          { x: p.x, y: blastY, radius: 16, maxRadius: 235, life: 0.42, maxLife: 0.42, color: '#ffffff', lineWidth: 7 },
          { x: p.x, y: blastY, radius: 12, maxRadius: 180, life: 0.38, maxLife: 0.38, color: '#ffd43b', lineWidth: 6 },
          { x: p.x, y: blastY, radius: 8, maxRadius: 135, life: 0.34, maxLife: 0.34, color: '#ff6b00', lineWidth: 5 },
          { x: p.x, y: p.y, radius: 10, maxRadius: 145, life: 0.34, maxLife: 0.34, color: '#ff922b', lineWidth: 4 }
        );
        const blastColors = ['#ffffff', '#fff3bf', '#ffd43b', '#ff922b', '#ff6b6b', '#495057'];
        for (let k = 0; k < 72; k++) {
          const a = (k * Math.PI * 2) / 72 + (Math.random() - 0.5) * 0.25;
          const spd = 110 + Math.random() * 310;
          session.particles.push({
            x: p.x + (Math.random() - 0.5) * 12,
            y: blastY + (Math.random() - 0.5) * 12,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            size: k % 4 === 0 ? 11 : 5 + Math.random() * 5,
            color: blastColors[k % blastColors.length],
            life: 0.36 + Math.random() * 0.26,
            maxLife: 0.62,
          });
        }
        session.floatingTexts.push({
          x: p.x,
          y: blastY - 38,
          text: '💥 NỔ TUNG!',
          color: '#ffe066',
          life: 0.65,
          big: true,
        });
      }
    }

    for (let i = session.shockwaves.length - 1; i >= 0; i--) {
      const sw = session.shockwaves[i];
      sw.life -= dt;
      const progress = 1 - Math.max(0, sw.life / sw.maxLife);
      sw.radius = 8 + (sw.maxRadius - 8) * progress;
      if (sw.life <= 0) session.shockwaves.splice(i, 1);
    }
    for (let i = session.particles.length - 1; i >= 0; i--) {
      const pt = session.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.max(0, 1 - dt * 2.4);
      pt.vy *= Math.max(0, 1 - dt * 2.4);
      pt.life -= dt;
      if (pt.life <= 0) session.particles.splice(i, 1);
    }
    for (let i = session.floatingTexts.length - 1; i >= 0; i--) {
      const ft = session.floatingTexts[i];
      ft.y -= 32 * dt;
      ft.life -= dt;
      if (ft.life <= 0) session.floatingTexts.splice(i, 1);
    }
    for (let i = session.lightningArcs.length - 1; i >= 0; i--) {
      session.lightningArcs[i].life -= dt;
      if (session.lightningArcs[i].life <= 0) session.lightningArcs.splice(i, 1);
    }
    for (let i = session.laserBeams.length - 1; i >= 0; i--) {
      session.laserBeams[i].life -= dt;
      if (session.laserBeams[i].life <= 0) session.laserBeams.splice(i, 1);
    }
    for (let i = session.smitePillars.length - 1; i >= 0; i--) {
      session.smitePillars[i].life -= dt;
      if (session.smitePillars[i].life <= 0) session.smitePillars.splice(i, 1);
    }

    if (session.dyingTimer <= 0) {
      session.gameOver = true;
      cb.onGameOver(session.runCoins);
    }
    return;
  }

  const p = session.player;
  session.elapsed += dt;
  session.wave = 1 + Math.floor(session.elapsed / 25);

  if (session.screenShake > 0) session.screenShake = Math.max(0, session.screenShake - dt * 26);
  if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  if (p.shieldTimer > 0) p.shieldTimer = Math.max(0, p.shieldTimer - dt);
  if (p.fireRateBoostTimer > 0) p.fireRateBoostTimer = Math.max(0, p.fireRateBoostTimer - dt);
  if (p.gunOverdriveTimer > 0) p.gunOverdriveTimer = Math.max(0, p.gunOverdriveTimer - dt);
  if (p.dragonFireTimer > 0) p.dragonFireTimer = Math.max(0, p.dragonFireTimer - dt);
  if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  if (p.vehicleSkillCooldown > 0) p.vehicleSkillCooldown = Math.max(0, p.vehicleSkillCooldown - dt);
  if (p.heroSkillCooldown > 0) p.heroSkillCooldown = Math.max(0, p.heroSkillCooldown - dt);
  if (p.gunSkillCooldown > 0) p.gunSkillCooldown = Math.max(0, p.gunSkillCooldown - dt);

  // Gatling Overdrive 360° barrage ([R])
  if (p.gunOverdriveTimer > 0) {
    session.skillTimers.overdriveShot -= dt;
    if (session.skillTimers.overdriveShot <= 0) {
      session.skillTimers.overdriveShot = 0.085;
      const dmg = Math.round(getCurrentDamage(session, persist).amount * 0.85);
      for (let k = 0; k < 4; k++) {
        const a = session.elapsed * 9 + (k * Math.PI) / 2;
        session.projectiles.push({
          x: p.x,
          y: p.y,
          vx: Math.cos(a) * 530,
          vy: Math.sin(a) * 530,
          radius: 5,
          dmg,
          isCrit: k % 2 === 0,
          isFireball: false,
          projKind: 'bullet',
          color: '#ffe066',
          life: 0.72,
          maxLife: 0.72,
          pierce: 2,
          aoeRadius: 0,
          hitSet: new Set(),
        });
      }
    }
  }

  // Dragon Chariot Fire Orbit ([SPACE])
  if (p.dragonFireTimer > 0) {
    session.dragonOrbAngle += dt * 4.8;
    session.skillTimers.dragonTick -= dt;
    if (session.skillTimers.dragonTick <= 0) {
      session.skillTimers.dragonTick = 0.18;
      const dmg = Math.round(getCurrentDamage(session, persist).amount * 1.15);
      for (let d = 0; d < 6; d++) {
        const a = session.dragonOrbAngle + (d * Math.PI * 2) / 6;
        const ox = p.x + Math.cos(a) * 105;
        const oy = p.y + Math.sin(a) * 105;
        for (const e of session.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - ox, e.y - oy) <= e.radius + 20) {
            damageEnemy(session, e, dmg, true, cb);
          }
        }
      }
    }
  }

  // Warrior Whirlwind Ultimate [Q]
  if (p.whirlwindTimer > 0) {
    p.whirlwindTimer = Math.max(0, p.whirlwindTimer - dt);
    p.whirlwindTick -= dt;
    if (p.whirlwindTick <= 0) {
      p.whirlwindTick = 0.22;
      const dmg = Math.round(getCurrentDamage(session, persist).amount * 1.15);
      for (const e of session.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 115 + e.radius) {
          damageEnemy(session, e, dmg, true, cb);
        }
      }
    }
  }

  // Player Movement
  let ix = 0;
  let iy = 0;
  if (input.keys['w'] || input.keys['arrowup']) iy -= 1;
  if (input.keys['s'] || input.keys['arrowdown']) iy += 1;
  if (input.keys['a'] || input.keys['arrowleft']) ix -= 1;
  if (input.keys['d'] || input.keys['arrowright']) ix += 1;
  if (input.moveVec.active) {
    ix = input.moveVec.x;
    iy = input.moveVec.y;
  }

  if (p.dashTimer > 0) {
    p.dashTimer = Math.max(0, p.dashTimer - dt);
    const dashSpeed = p.speed * 3.65;
    p.vx = p.dashDirX * dashSpeed;
    p.vy = p.dashDirY * dashSpeed;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.walkPhase += dt * 22;

    p.dashTrailTimer -= dt;
    if (p.dashTrailTimer <= 0) {
      p.dashTrailTimer = 0.028;
      session.dashAfterimages.push({
        heroId: session.heroId,
        x: p.x,
        y: p.y,
        facingX: p.facingX,
        alpha: 0.65,
        life: 0.22,
        maxLife: 0.22,
      });
    }

    const dashDmg = Math.max(8, Math.round(getCurrentDamage(session, persist).amount * 0.6));
    for (const e of session.enemies) {
      if (e.hp > 0 && e.hitFlash <= 0 && Math.hypot(e.x - p.x, e.y - p.y) < e.radius + p.radius + 8) {
        damageEnemy(session, e, dashDmg, false, cb);
        e.x += p.dashDirX * 16;
        e.y += p.dashDirY * 16;
      }
    }
  } else {
    const mag = Math.hypot(ix, iy);
    if (mag > 0.05) {
      const nx = mag > 1 ? ix / mag : ix;
      const ny = mag > 1 ? iy / mag : iy;
      p.vx = nx * p.speed;
      p.vy = ny * p.speed;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.walkPhase += dt * 13;
      if (!input.aim.active) {
        const moveAng = Math.atan2(ny, nx);
        const facing = angleToFacingDir(moveAng);
        p.facingDir = facing.dir;
        p.facingX = facing.facingX;
      }
    } else {
      p.vx = 0;
      p.vy = 0;
    }
  }

  // Update 360-degree gun aim & 4-way hero/vehicle facing toward mouse cursor (or nearest target fallback)
  p.aimAngle = getAimAngle(session, input, 540);
  if (input.aim.active) {
    const facing = angleToFacingDir(p.aimAngle);
    p.facingDir = facing.dir;
    p.facingX = facing.facingX;
  } else if (Math.hypot(p.vx, p.vy) <= 1 && session.enemies.length > 0) {
    const facing = angleToFacingDir(p.aimAngle);
    p.facingDir = facing.dir;
    p.facingX = facing.facingX;
  }

  // Update Spike Walls (Erupting Underground Spikes!)
  for (let i = session.spikeWalls.length - 1; i >= 0; i--) {
    const sp = session.spikeWalls[i];
    if (!sp.erupted) {
      sp.eruptDelay -= dt;
      if (sp.eruptDelay <= 0) {
        sp.erupted = true;
        audioEngine.spikeWall();
        session.screenShake = Math.max(session.screenShake, 3);
        session.shockwaves.push({
          x: sp.x,
          y: sp.y,
          radius: 6,
          maxRadius: sp.radius * 1.45,
          life: 0.22,
          maxLife: 0.22,
          color: sp.tipColor,
          lineWidth: 2.5,
        });
        for (let k = 0; k < 6; k++) {
          const a = -Math.PI + Math.random() * Math.PI;
          session.particles.push({
            x: sp.x + (Math.random() - 0.5) * 14,
            y: sp.y,
            vx: Math.cos(a) * (40 + Math.random() * 80),
            vy: Math.sin(a) * (70 + Math.random() * 90),
            size: 4 + (k % 2),
            color: k % 2 === 0 ? sp.tipColor : '#6b4f3a',
            life: 0.34,
            maxLife: 0.34,
          });
        }
        // Burst impale damage on eruption
        for (const e of session.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - sp.x, e.y - sp.y) <= sp.radius + e.radius + 6) {
            sp.hitSet.add(e);
            const ka = Math.atan2(e.y - sp.y, e.x - sp.x);
            e.x += Math.cos(ka) * (e.isBoss ? 6 : 26);
            e.y += Math.sin(ka) * (e.isBoss ? 6 : 26);
            e.slowTimer = Math.max(e.slowTimer, 1.2);
            damageEnemy(session, e, sp.dmg, true, cb);
          }
        }
      }
      continue;
    }

    sp.life -= dt;
    sp.tickTimer -= dt;
    if (sp.tickTimer <= 0) {
      sp.tickTimer = 0.3;
      for (const e of session.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - sp.x, e.y - sp.y) <= sp.radius + e.radius) {
          const ka = Math.atan2(e.y - sp.y, e.x - sp.x);
          e.x += Math.cos(ka) * (e.isBoss ? 2 : 12);
          e.y += Math.sin(ka) * (e.isBoss ? 2 : 12);
          e.slowTimer = Math.max(e.slowTimer, 0.8);
          damageEnemy(session, e, Math.max(6, Math.round(sp.dmg * 0.5)), false, cb);
        }
      }
    }
    if (sp.life <= 0) session.spikeWalls.splice(i, 1);
  }

  for (let i = session.dashAfterimages.length - 1; i >= 0; i--) {
    const img = session.dashAfterimages[i];
    img.life -= dt;
    img.alpha = Math.max(0, (img.life / img.maxLife) * 0.65);
    if (img.life <= 0) session.dashAfterimages.splice(i, 1);
  }
  for (let i = session.shockwaves.length - 1; i >= 0; i--) {
    const sw = session.shockwaves[i];
    sw.life -= dt;
    const progress = 1 - Math.max(0, sw.life / sw.maxLife);
    sw.radius = 8 + (sw.maxRadius - 8) * progress;
    if (sw.life <= 0) session.shockwaves.splice(i, 1);
  }

  session.spawnTimer -= dt;
  if (session.spawnTimer <= 0) {
    const batch = 1 + Math.min(4, Math.floor(session.wave / 2));
    for (let i = 0; i < batch; i++) spawnEnemy(session, viewW, viewH);
    session.spawnTimer = Math.max(0.45, 1.5 - session.wave * 0.09);
  }

  session.bossTimer -= dt;
  if (session.bossTimer <= 0) {
    spawnBossEnemy(session, viewW, viewH, cb);
    session.bossTimer = Math.max(22, 34 - session.wave * 1.2);
  }

  // Primary Weapon firing (Only active when player progresses past level 1 or equips firearms, leaving level 1 strictly for signature default weapon/magic)
  if (p.level > 1 || (persist.gunLevels[persist.equippedGunId] || 1) > 1) {
    const gunStats = getEquippedGunStats(persist);
    session.attackTimer -= dt;
    const overdriveMult = p.gunOverdriveTimer > 0 ? 1.65 : 1;
    const rapidBonus = (1 + (p.skills.rapid_volley || 0) * 0.14) * (p.fireRateBoostTimer > 0 ? 1.45 : 1) * overdriveMult;
    const cd = Math.max(0.075, 0.5 / (gunStats.fireRateMult * rapidBonus));
    if (session.attackTimer <= 0) {
      session.attackTimer = cd;
      firePrimaryWeapon(session, persist, input, cb);
    }
  }

  if ((p.skills.chain_bolt || 0) > 0) {
    session.lightningTimer -= dt;
    if (session.lightningTimer <= 0) {
      session.lightningTimer = Math.max(0.8, (2.2 - p.skills.chain_bolt * 0.22) * p.starCdrMult);
      triggerChainLightning(session, persist, cb);
    }
  }

  updateHeroDefaultWeapon(session, persist, dt, cb, input);
  triggerCustomSkills(session, persist, dt, cb, input);
  updateHeroExclusiveSkills(session, persist, dt, cb, input);
  updateCuteChicks(session, dt, cb);
  updateLaserSalvoStreams(session, dt);
  updateFireDragons(session, dt, cb);

  const bladeCount = p.skills.orbit_blade || 0;
  if (bladeCount > 0) {
    session.orbitAngle += dt * 4.4;
    const bladeR = 56;
    const mult = getSkillStarMultiplier(session, 'orbit_blade');
    const bladeDmg = Math.max(6, Math.round(getCurrentDamage(session, persist).amount * 0.68 * mult));
    for (let b = 0; b < bladeCount; b++) {
      const a = session.orbitAngle + (b * Math.PI * 2) / bladeCount;
      const bx = p.x + Math.cos(a) * bladeR;
      const by = p.y + Math.sin(a) * bladeR;
      for (const e of session.enemies) {
        if (e.hp > 0 && e.hitFlash <= 0 && Math.hypot(e.x - bx, e.y - by) < e.radius + 14) {
          damageEnemy(session, e, bladeDmg, false, cb);
        }
      }
    }
  }

  // Hazard Zones
  for (let i = session.hazardZones.length - 1; i >= 0; i--) {
    const hz = session.hazardZones[i];
    hz.life -= dt;
    hz.tickTimer -= dt;

    if (hz.kind === 'player_singularity') {
      for (const e of session.enemies) {
        if (e.hp <= 0) continue;
        const d = Math.hypot(hz.x - e.x, hz.y - e.y);
        if (d < hz.radius * 1.9 && d > 8) {
          const pullSpeed = e.isBoss ? 55 : 155;
          e.x += ((hz.x - e.x) / d) * pullSpeed * dt;
          e.y += ((hz.y - e.y) / d) * pullSpeed * dt;
        }
      }
    }

    if (hz.kind === 'player_frost_trap') {
      if (!hz.triggered) {
        let stepped = false;
        for (const e of session.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - hz.x, e.y - hz.y) <= hz.radius + e.radius) {
            stepped = true;
            break;
          }
        }
        if (stepped) {
          hz.triggered = true;
          hz.life = 0;
          session.shockwaves.push({ x: hz.x, y: hz.y, radius: 10, maxRadius: hz.radius * 2.1, life: 0.32, maxLife: 0.32, color: '#74c0fc', lineWidth: 4 });
          for (const e of session.enemies) {
            if (e.hp > 0 && Math.hypot(e.x - hz.x, e.y - hz.y) <= hz.radius * 2.1 + e.radius) {
              e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.75 : 1.8);
              e.slowTimer = Math.max(e.slowTimer, 3.2);
              damageEnemy(session, e, hz.dmg, true, cb);
            }
          }
        }
      }
    } else if (hz.kind === 'boss_meteor_warn') {
      if (hz.life <= 0 && !hz.triggered) {
        hz.triggered = true;
        session.shockwaves.push({ x: hz.x, y: hz.y, radius: 10, maxRadius: hz.radius, life: 0.3, maxLife: 0.3, color: '#ff6b00', lineWidth: 4 });
        if (Math.hypot(p.x - hz.x, p.y - hz.y) <= hz.radius + p.radius && p.invulnTimer <= 0) {
          if (applyPlayerDamage(session, persist, hz.dmg, 0.6)) return;
        }
        session.hazardZones.push({
          x: hz.x,
          y: hz.y,
          radius: hz.radius * 0.85,
          life: 3.2,
          maxLife: 3.2,
          tickTimer: 0.25,
          dmg: Math.round(hz.dmg * 0.35),
          kind: 'boss_lava',
          color: '#ff6b00',
        });
      }
    } else if (hz.tickTimer <= 0) {
      hz.tickTimer = 0.32;
      if (hz.kind === 'boss_lava') {
        if (Math.hypot(p.x - hz.x, p.y - hz.y) <= hz.radius + p.radius * 0.7 && p.invulnTimer <= 0) {
          if (applyPlayerDamage(session, persist, hz.dmg, 0.45)) return;
        }
      } else {
        for (const e of session.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - hz.x, e.y - hz.y) <= hz.radius + e.radius) {
            if (hz.kind === 'player_poison_mist') {
              e.slowTimer = Math.max(e.slowTimer, 1.1);
              e.poisonTimer = Math.max(e.poisonTimer, 2.0);
              e.poisonDps = Math.max(e.poisonDps, Math.max(3, Math.round(hz.dmg * 0.6)));
            } else if (hz.kind === 'player_frost_mist') {
              e.slowTimer = Math.max(e.slowTimer, 2.2);
            }
            damageEnemy(session, e, hz.dmg, false, cb);
          }
        }
      }
    }

    if (hz.life <= 0) {
      if (hz.kind === 'player_singularity') {
        session.shockwaves.push({ x: hz.x, y: hz.y, radius: 12, maxRadius: hz.radius * 1.4, life: 0.3, maxLife: 0.3, color: '#66d9e8' });
        for (const e of session.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - hz.x, e.y - hz.y) <= hz.radius * 1.4 + e.radius) {
            damageEnemy(session, e, hz.dmg * 2, true, cb);
          }
        }
      }
      session.hazardZones.splice(i, 1);
    }
  }

  // Player Projectiles (including homing rockets!)
  for (let i = session.projectiles.length - 1; i >= 0; i--) {
    const pr = session.projectiles[i];
    if (pr.isHoming) {
      let target: EnemyEntity | null = null;
      let minD = 380;
      for (const e of session.enemies) {
        if (e.hp <= 0 || pr.hitSet.has(e)) continue;
        const d = Math.hypot(e.x - pr.x, e.y - pr.y);
        if (d < minD) {
          minD = d;
          target = e;
        }
      }
      if (target) {
        const desiredAng = Math.atan2(target.y - pr.y, target.x - pr.x);
        const curSpd = Math.hypot(pr.vx, pr.vy) || 340;
        const curAng = Math.atan2(pr.vy, pr.vx);
        let diff = desiredAng - curAng;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const nextAng = curAng + Math.max(-7 * dt, Math.min(7 * dt, diff));
        pr.vx = Math.cos(nextAng) * curSpd;
        pr.vy = Math.sin(nextAng) * curSpd;
        pr.angle = nextAng;
      }
    }

    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    pr.life -= dt;
    if (pr.projKind === 'hammer' || pr.projKind === 'phantom_shuriken') {
      pr.spin = (pr.spin || 0) + dt * 18;
    }

    let removeProj = pr.life <= 0;
    for (const e of session.enemies) {
      if (e.hp <= 0 || pr.hitSet.has(e)) continue;
      if (Math.hypot(e.x - pr.x, e.y - pr.y) <= e.radius + pr.radius) {
        pr.hitSet.add(e);
        damageEnemy(session, e, pr.dmg, pr.isCrit, cb);

        if (pr.appliesPoison) {
          e.poisonTimer = 3.0;
          e.poisonDps = Math.max(e.poisonDps, Math.round(pr.dmg * 0.45));
        }
        if (pr.appliesFrost) {
          e.slowTimer = Math.max(e.slowTimer, 2.5);
          session.hazardZones.push({
            x: pr.x,
            y: pr.y,
            radius: 44,
            life: 2.0,
            maxLife: 2.0,
            tickTimer: 0.25,
            dmg: Math.max(5, Math.round(pr.dmg * 0.3)),
            kind: 'player_frost_mist',
            color: '#a5f3fc',
          });
        }

        if (pr.knockback) {
          const ka = Math.atan2(e.y - pr.y, e.x - pr.x);
          e.x += Math.cos(ka) * (e.isBoss ? 6 : pr.knockback * 0.65);
          e.y += Math.sin(ka) * (e.isBoss ? 6 : pr.knockback * 0.65);
        }

        if (pr.leavesFirePool) {
          session.hazardZones.push({
            x: pr.x,
            y: pr.y,
            radius: 52,
            life: 3.4,
            maxLife: 3.4,
            tickTimer: 0.1,
            dmg: Math.max(8, Math.round(pr.dmg * 0.45)),
            kind: 'player_fire',
            color: '#ff922b',
          });
        }

        if (pr.isSingularity) {
          session.hazardZones.push({
            x: pr.x,
            y: pr.y,
            radius: 75,
            life: 1.8,
            maxLife: 1.8,
            tickTimer: 0.25,
            dmg: Math.max(12, Math.round(pr.dmg * 0.55)),
            kind: 'player_singularity',
            color: '#66d9e8',
          });
        }

        if (pr.aoeRadius > 0) {
          for (const other of session.enemies) {
            if (other !== e && other.hp > 0 && Math.hypot(other.x - pr.x, other.y - pr.y) <= pr.aoeRadius + other.radius) {
              damageEnemy(session, other, Math.round(pr.dmg * 0.7), false, cb);
            }
          }
        }

        if (pr.splitCount && pr.splitCount > 0) {
          const baseAng = pr.angle ?? Math.atan2(pr.vy, pr.vx);
          const splits = Math.min(4, 1 + pr.splitCount);
          pr.splitCount = 0;
          for (let sp = 0; sp < splits; sp++) {
            const ang = baseAng + (sp - (splits - 1) / 2) * 0.45;
            session.projectiles.push({
              x: pr.x,
              y: pr.y,
              vx: Math.cos(ang) * 460,
              vy: Math.sin(ang) * 460,
              radius: 5,
              dmg: Math.max(4, Math.round(pr.dmg * 0.52)),
              isCrit: false,
              isFireball: false,
              projKind: 'arrow',
              angle: ang,
              color: '#8ce99a',
              life: 0.55,
              maxLife: 0.55,
              pierce: 1,
              aoeRadius: 0,
              hitSet: new Set([e]),
            });
          }
        }

        pr.pierce -= 1;
        if (pr.pierce <= 0) {
          removeProj = true;
          break;
        }
      }
    }

    if (removeProj) {
      if ((pr.projKind === 'bomb' || pr.projKind === 'homing_rocket') && pr.aoeRadius > 0) {
        session.shockwaves.push({ x: pr.x, y: pr.y, radius: 10, maxRadius: pr.aoeRadius, life: 0.26, maxLife: 0.26, color: '#ff6b6b' });
        for (const e of session.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - pr.x, e.y - pr.y) <= pr.aoeRadius + e.radius) {
            damageEnemy(session, e, pr.dmg, pr.isCrit, cb);
          }
        }
        for (let k = 0; k < 10; k++) {
          const a = Math.random() * Math.PI * 2;
          session.particles.push({ x: pr.x, y: pr.y, vx: Math.cos(a) * 145, vy: Math.sin(a) * 145, size: 6, color: k % 2 === 0 ? '#ff6b6b' : '#ffd43b', life: 0.35, maxLife: 0.35 });
        }
      }
      session.projectiles.splice(i, 1);
    }
  }

  // Enemies & Boss AI
  for (let i = session.enemies.length - 1; i >= 0; i--) {
    const e = session.enemies[i];
    if (e.hp <= 0) {
      session.enemies.splice(i, 1);
      continue;
    }

    if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
    if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - dt);

    if (e.poisonTimer > 0) {
      const prevFloor = Math.floor(e.poisonTimer * 2);
      e.poisonTimer = Math.max(0, e.poisonTimer - dt);
      if (Math.floor(e.poisonTimer * 2) < prevFloor) {
        damageEnemy(session, e, Math.max(2, e.poisonDps), false, cb);
        if (e.hp <= 0) {
          session.enemies.splice(i, 1);
          continue;
        }
      }
    }

    if (e.stunTimer > 0) {
      e.stunTimer = Math.max(0, e.stunTimer - dt);
      continue;
    }

    e.animPhase += dt * 9;
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    if (Math.abs(dx) > 4) e.facingX = dx >= 0 ? 1 : -1;

    const slowMult = e.slowTimer > 0 ? 0.55 : e.poisonTimer > 0 ? 0.72 : 1;
    const keepDist =
      e.archetype === 'archer_mob' ||
      e.archetype === 'thrower_kunai' ||
      e.archetype === 'bomber_mob' ||
      e.archetype === 'necromancer_mob' ||
      e.archetype === 'frost_wraith'
        ? 200
        : 0;

    if (dist > keepDist) {
      const enrage = e.isBoss && e.hp < e.maxHp * 0.5 ? 1.25 : 1;
      const moveAmt = e.speed * slowMult * enrage * dt;
      e.x += (dx / dist) * moveAmt;
      e.y += (dy / dist) * moveAmt;
      if (e.archetype === 'blood_bat') {
        const sway = Math.sin(session.elapsed * 5 + e.id) * 48 * dt;
        e.x += (-dy / dist) * sway;
        e.y += (dx / dist) * sway;
      }
    }

    if (e.telegraphTimer > 0) {
      e.telegraphTimer -= dt;
      if (e.telegraphTimer <= 0 && e.isBoss) {
        const baseAng = Math.atan2(dy, dx);
        const variant = e.bossVariant || 'overlord';
        const isPhase2 = e.hp < e.maxHp * 0.5;
        if (variant === 'overlord') {
          const ring = isPhase2 ? 12 : 8;
          for (let r = 0; r < ring; r++) {
            const a = baseAng + (r * Math.PI * 2) / ring;
            session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(a) * 225, vy: Math.sin(a) * 225, radius: 8, dmg: Math.round(e.dmg * 0.7), color: '#ff6b6b', kind: 'boss_orb', life: 2.6 });
          }
        } else if (variant === 'shadow_blade') {
          const blades = isPhase2 ? 7 : 5;
          for (let b = 0; b < blades; b++) {
            const a = baseAng + (b - (blades - 1) / 2) * 0.22;
            session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, radius: 9, dmg: Math.round(e.dmg * 0.75), color: '#b197fc', kind: 'blade_wave', angle: a, life: 2.2 });
          }
        } else if (variant === 'inferno_titan') {
          const count = isPhase2 ? 4 : 3;
          for (let m = 0; m < count; m++) {
            session.hazardZones.push({ x: p.x + (Math.random() - 0.5) * 180, y: p.y + (Math.random() - 0.5) * 180, radius: 54, life: 0.95, maxLife: 0.95, tickTimer: 99, dmg: e.dmg, kind: 'boss_meteor_warn', color: '#ff922b', triggered: false });
          }
        } else if (variant === 'lich_king') {
          const shards = isPhase2 ? 10 : 6;
          for (let r = 0; r < shards; r++) {
            const a = baseAng + (r * Math.PI * 2) / shards;
            session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(a) * 265, vy: Math.sin(a) * 265, radius: 8, dmg: Math.round(e.dmg * 0.72), color: '#74c0fc', kind: 'frost_shard', angle: a, life: 2.5 });
          }
        } else if (variant === 'venom_hydra') {
          const globs = isPhase2 ? 7 : 5;
          for (let b = 0; b < globs; b++) {
            const a = baseAng + (b - (globs - 1) / 2) * 0.24;
            session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(a) * 250, vy: Math.sin(a) * 250, radius: 8, dmg: Math.round(e.dmg * 0.72), color: '#69db7c', kind: 'venom_glob', angle: a, life: 2.3 });
          }
          if (isPhase2) {
            session.hazardZones.push({ x: p.x + (Math.random() - 0.5) * 120, y: p.y + (Math.random() - 0.5) * 120, radius: 52, life: 1.0, maxLife: 1.0, tickTimer: 99, dmg: e.dmg, kind: 'boss_meteor_warn', color: '#40c057', triggered: false });
          }
        } else if (variant === 'boss_fire_dragon') {
          // Fire Dragon: Flame breath wave & falling magma
          const flames = isPhase2 ? 11 : 7;
          for (let f = 0; f < flames; f++) {
            const a = baseAng + (f - (flames - 1) / 2) * 0.18;
            session.enemyProjectiles.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(a) * 280,
              vy: Math.sin(a) * 280,
              radius: 9,
              dmg: Math.round(e.dmg * 0.78),
              color: f % 2 === 0 ? '#ff6b6b' : '#ff922b',
              kind: 'boss_orb',
              life: 2.5,
            });
          }
          if (isPhase2) {
            for (let m = 0; m < 3; m++) {
              session.hazardZones.push({
                x: p.x + (Math.random() - 0.5) * 160,
                y: p.y + (Math.random() - 0.5) * 160,
                radius: 56,
                life: 0.9,
                maxLife: 0.9,
                tickTimer: 99,
                dmg: Math.round(e.dmg * 0.9),
                kind: 'boss_meteor_warn',
                color: '#ff4d4f',
                triggered: false,
              });
            }
          }
        } else if (variant === 'boss_grand_knight') {
          // Grand Knight: Radial Holy Swords & Divine Slash
          const swords = isPhase2 ? 12 : 8;
          for (let s = 0; s < swords; s++) {
            const a = baseAng + (s * Math.PI * 2) / swords;
            session.enemyProjectiles.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(a) * 275,
              vy: Math.sin(a) * 275,
              radius: 9,
              dmg: Math.round(e.dmg * 0.8),
              color: '#ffd43b',
              kind: 'blade_wave',
              angle: a,
              life: 2.4,
            });
          }
        } else {
          const ring = isPhase2 ? 10 : 6;
          for (let r = 0; r < ring; r++) {
            const a = baseAng + (r * Math.PI * 2) / ring;
            session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(a) * 250, vy: Math.sin(a) * 250, radius: 8, dmg: Math.round(e.dmg * 0.75), color: '#e599f7', kind: 'void_lance', angle: a, life: 2.5 });
          }
        }
      }
    } else if (
      e.isBoss ||
      e.archetype === 'thrower_hammer' ||
      e.archetype === 'thrower_kunai' ||
      e.archetype === 'archer_mob' ||
      e.archetype === 'bomber_mob' ||
      e.archetype === 'necromancer_mob' ||
      e.archetype === 'golem_stone' ||
      e.archetype === 'frost_wraith'
    ) {
      e.skillCd -= dt;
      if (e.skillCd <= 0 && dist < 540) {
        const baseAng = Math.atan2(dy, dx);
        if (e.isBoss) {
          e.skillCd = Math.max(1.8, 3.0 - session.wave * 0.08);
          e.telegraphMax = 0.7;
          e.telegraphTimer = 0.7;
        } else if (e.archetype === 'thrower_hammer') {
          e.skillCd = 2.6;
          session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(baseAng) * 205, vy: Math.sin(baseAng) * 205, radius: 9, dmg: e.dmg, color: '#ffa94d', kind: 'hammer', spin: 0, life: 2.2 });
        } else if (e.archetype === 'thrower_kunai') {
          e.skillCd = 2.1;
          for (const off of [-0.16, 0.16]) {
            session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(baseAng + off) * 270, vy: Math.sin(baseAng + off) * 270, radius: 5, dmg: Math.round(e.dmg * 0.8), color: '#63e6be', kind: 'kunai', angle: baseAng + off, life: 2.0 });
          }
        } else if (e.archetype === 'archer_mob') {
          e.skillCd = 2.3;
          session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(baseAng) * 305, vy: Math.sin(baseAng) * 305, radius: 6, dmg: e.dmg, color: '#a9e34b', kind: 'arrow', angle: baseAng, life: 2.1 });
        } else if (e.archetype === 'bomber_mob') {
          e.skillCd = 2.9;
          session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(baseAng) * 180, vy: Math.sin(baseAng) * 180, radius: 9, dmg: Math.round(e.dmg * 1.25), color: '#ff8787', kind: 'bomb', life: 1.7 });
        } else if (e.archetype === 'necromancer_mob') {
          e.skillCd = 2.4;
          for (const off of [-0.14, 0.14]) {
            session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(baseAng + off) * 220, vy: Math.sin(baseAng + off) * 220, radius: 7, dmg: Math.round(e.dmg * 0.9), color: '#d0bfff', kind: 'void_lance', angle: baseAng + off, life: 2.3 });
          }
        } else if (e.archetype === 'golem_stone') {
          e.skillCd = 3.1;
          session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(baseAng) * 195, vy: Math.sin(baseAng) * 195, radius: 10, dmg: Math.round(e.dmg * 1.1), color: '#868e96', kind: 'boulder', spin: 0, life: 2.0 });
        } else if (e.archetype === 'frost_wraith') {
          e.skillCd = 2.5;
          for (const off of [-0.22, 0, 0.22]) {
            session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(baseAng + off) * 245, vy: Math.sin(baseAng + off) * 245, radius: 6, dmg: Math.round(e.dmg * 0.8), color: '#74c0fc', kind: 'frost_shard', angle: baseAng + off, life: 2.1 });
          }
        }
      }
    }

    if (dist < e.radius + p.radius && p.invulnTimer <= 0 && p.shieldTimer <= 0) {
      if (applyPlayerDamage(session, persist, e.dmg, 0.65, 6)) return;
    }
  }

  // Enemy Projectiles
  for (let i = session.enemyProjectiles.length - 1; i >= 0; i--) {
    const ep = session.enemyProjectiles[i];
    ep.x += ep.vx * dt;
    ep.y += ep.vy * dt;
    ep.life -= dt;
    if (ep.kind === 'hammer' || ep.kind === 'boulder') ep.spin = (ep.spin || 0) + dt * 14;

    if (Math.hypot(ep.x - p.x, ep.y - p.y) <= ep.radius + p.radius) {
      if (p.invulnTimer <= 0 && p.shieldTimer <= 0) {
        if (applyPlayerDamage(session, persist, ep.dmg, 0.55, 5)) return;
      }
      session.enemyProjectiles.splice(i, 1);
      continue;
    }
    if (ep.life <= 0) session.enemyProjectiles.splice(i, 1);
  }

  // EXP Orbs
  const pullRadius = p.pickupRadius + (p.skills.magnet_exp || 0) * 36;
  for (let i = session.expOrbs.length - 1; i >= 0; i--) {
    const orb = session.expOrbs[i];
    const d = Math.hypot(p.x - orb.x, p.y - orb.y);
    if (d < pullRadius) {
      orb.x += ((p.x - orb.x) / Math.max(1, d)) * 340 * dt;
      orb.y += ((p.y - orb.y) / Math.max(1, d)) * 340 * dt;
    }
    if (d < p.radius + 14) {
      audioEngine.pickupExp();
      gainExp(session, persist, orb.val, cb);
      session.expOrbs.splice(i, 1);
    }
  }

  // Road Pickups
  for (let i = session.roadPickups.length - 1; i >= 0; i--) {
    const pk = session.roadPickups[i];
    pk.bobPhase += dt * 5;
    if (Math.hypot(p.x - pk.x, p.y - pk.y) < p.radius + 24) {
      audioEngine.pickupSkill(2);
      session.roadPickups.splice(i, 1);
      if (pk.type === 'heal_kit') {
        const healAmt = Math.round(p.maxHp * 0.3);
        p.hp = Math.min(p.maxHp, p.hp + healAmt);
        session.floatingTexts.push({ x: p.x, y: p.y - 24, text: `+${healAmt} HP`, color: '#69db7c', life: 0.8 });
      } else {
        triggerLevelUp(session, persist, cb);
      }
    }
  }

  for (let i = session.particles.length - 1; i >= 0; i--) {
    const pt = session.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
    if (pt.life <= 0) session.particles.splice(i, 1);
  }
  for (let i = session.floatingTexts.length - 1; i >= 0; i--) {
    const ft = session.floatingTexts[i];
    ft.y -= 28 * dt;
    ft.life -= dt;
    if (ft.life <= 0) session.floatingTexts.splice(i, 1);
  }
  for (let i = session.lightningArcs.length - 1; i >= 0; i--) {
    session.lightningArcs[i].life -= dt;
    if (session.lightningArcs[i].life <= 0) session.lightningArcs.splice(i, 1);
  }
  for (let i = session.laserBeams.length - 1; i >= 0; i--) {
    session.laserBeams[i].life -= dt;
    if (session.laserBeams[i].life <= 0) session.laserBeams.splice(i, 1);
  }
  for (let i = session.smitePillars.length - 1; i >= 0; i--) {
    session.smitePillars[i].life -= dt;
    if (session.smitePillars[i].life <= 0) session.smitePillars.splice(i, 1);
  }
}

export function getHudSnapshot(
  session: GameSession,
  persist: PersistentState,
  input?: InputState
): HudSnapshot {
  const p = session.player;
  const gun = getEquippedGunStats(persist).gun;
  const triggerMax = gun.specialSkill.triggerEveryShots || 5;
  const activeBoss = session.enemies.find((e) => e.isBoss && e.hp > 0);
  const ownedIds = Object.keys(p.skills).filter((id) => p.skills[id] > 0);

  const radarRange = 950;
  const radarBlips: HudSnapshot['radarBlips'] = [];
  for (const e of session.enemies) {
    if (e.hp <= 0) continue;
    const dx = Math.max(-1, Math.min(1, (e.x - p.x) / radarRange));
    const dy = Math.max(-1, Math.min(1, (e.y - p.y) / radarRange));
    if (e.isBoss) {
      radarBlips.push({ dx, dy, kind: 'boss' });
    } else if (radarBlips.length < 34 && Math.hypot(e.x - p.x, e.y - p.y) <= radarRange) {
      radarBlips.push({ dx, dy, kind: 'enemy' });
    }
  }
  for (const pk of session.roadPickups) {
    const dx = Math.max(-1, Math.min(1, (pk.x - p.x) / radarRange));
    const dy = Math.max(-1, Math.min(1, (pk.y - p.y) / radarRange));
    radarBlips.push({ dx, dy, kind: 'pickup' });
  }

  return {
    elapsed: session.elapsed,
    level: p.level,
    wave: session.wave,
    kills: session.kills,
    bossKills: session.bossKills,
    hp: Math.round(p.hp),
    maxHp: Math.round(p.maxHp),
    exp: p.exp,
    expToNext: p.expToNext,
    totalCoins: persist.coins + session.runCoins,
    runCoins: session.runCoins,
    dashCd: p.dashCooldown,
    dashMaxCd: p.dashMaxCooldown * p.starCdrMult,
    vehCd: p.vehicleSkillCooldown,
    vehMaxCd: p.vehicleSkillMaxCooldown * p.starCdrMult,
    heroCd: p.heroSkillCooldown,
    heroMaxCd: p.heroSkillMaxCooldown * p.starCdrMult,
    gunSkillCd: p.gunSkillCooldown,
    gunSkillMaxCd: p.gunSkillMaxCooldown * p.starCdrMult,
    gunCharge: p.gunShotCounter % triggerMax,
    gunChargeMax: triggerMax,
    shieldActive: p.shieldTimer > 0,
    fireBoostActive: p.fireRateBoostTimer > 0,
    overdriveActive: p.gunOverdriveTimer > 0,
    manualAim: !!input?.aim.active,
    activeSkills: ownedIds.map((id) => {
      const rawMeta = SKILL_POOL.find((s) => s.id === id);
      const meta = rawMeta ? getSkillForHero(rawMeta, session.heroId) : undefined;
      return {
        id,
        tag: meta ? meta.tag : id.toUpperCase(),
        name: meta ? meta.name : id,
        color: meta ? meta.color : '#ffd43b',
        lv: p.skills[id],
        starTier: p.skillStars[id] || 1,
        exclusive: meta?.heroExclusive,
      };
    }),
    activeBoss: activeBoss
      ? {
          name: activeBoss.bossName || 'BOSS',
          hp: Math.max(0, activeBoss.hp),
          maxHp: activeBoss.maxHp,
          phase2: activeBoss.hp < activeBoss.maxHp * 0.5,
        }
      : null,
    radarBlips,
  };
}

export function renderGameSession(
  ctx: CanvasRenderingContext2D,
  session: GameSession,
  viewW: number,
  viewH: number,
  persist: PersistentState,
  input: InputState
) {
  const p = session.player;
  const heroStars = persist.heroStars[session.heroId] || 0;
  const shakeX = session.screenShake > 0 ? Math.round((Math.random() - 0.5) * session.screenShake) : 0;
  const shakeY = session.screenShake > 0 ? Math.round((Math.random() - 0.5) * session.screenShake) : 0;
  const camX = p.x - shakeX;
  const camY = p.y - shakeY;

  ctx.clearRect(0, 0, viewW, viewH);

  // 1. World Terrain
  drawWorldBackground(ctx, camX, camY, viewW, viewH, session.elapsed, session.wave);

  ctx.save();
  ctx.translate(Math.round(viewW / 2 - camX), Math.round(viewH / 2 - camY));

  // Paladin Consecration Aura
  const consLv = p.skills.pal_consecration || 0;
  if (consLv > 0) {
    const rad = Math.round((92 + consLv * 14) * p.starAoeMult);
    ctx.save();
    ctx.fillStyle = 'rgba(255, 212, 59, 0.14)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 212, 59, 0.65)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, rad, session.elapsed * 0.9, session.elapsed * 0.9 + Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 2. Ground Hazard Zones
  for (const hz of session.hazardZones) {
    ctx.save();
    const alpha = Math.min(0.65, (hz.life / hz.maxLife) * 0.7);
    if (hz.kind === 'boss_meteor_warn') {
      const pct = Math.max(0, Math.min(1, 1 - hz.life / Math.max(0.01, hz.maxLife)));
      ctx.fillStyle = 'rgba(255, 70, 30, 0.18)';
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ff6b6b';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 146, 43, 0.35)';
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, Math.max(0, hz.radius * pct), 0, Math.PI * 2);
      ctx.fill();
    } else if (hz.kind === 'player_singularity') {
      ctx.fillStyle = `rgba(34, 184, 207, ${alpha * 0.45})`;
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = hz.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius * 0.55, session.elapsed * 4, session.elapsed * 4 + Math.PI * 1.4);
      ctx.stroke();
    } else if (hz.kind === 'player_holy') {
      ctx.fillStyle = `rgba(255, 212, 59, ${alpha * 0.35})`;
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else if (hz.kind === 'player_poison_mist') {
      ctx.fillStyle = `rgba(56, 217, 169, ${alpha * 0.36})`;
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(105, 219, 124, ${alpha * 0.65})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (hz.kind === 'player_frost_mist') {
      ctx.fillStyle = `rgba(165, 243, 252, ${alpha * 0.35})`;
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(116, 192, 252, ${alpha * 0.65})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (hz.kind === 'player_frost_trap') {
      ctx.fillStyle = 'rgba(116, 192, 252, 0.25)';
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#74c0fc';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#e7f5ff';
      ctx.fillRect(hz.x - 4, hz.y - 4, 8, 8);
    } else {
      ctx.fillStyle = `rgba(232, 89, 12, ${alpha * 0.55})`;
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 212, 59, ${alpha * 0.45})`;
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 2.5 Erupting Underground Spike Walls
  for (const sp of session.spikeWalls) {
    drawSpikeWall(ctx, sp, session.elapsed);
  }

  // 3. EXP Orbs
  for (const orb of session.expOrbs) {
    ctx.fillStyle = '#0b0d0c';
    ctx.fillRect(orb.x - 5, orb.y - 5, 10, 10);
    ctx.fillStyle = '#38d9a9';
    ctx.fillRect(orb.x - 4, orb.y - 4, 8, 8);
    ctx.fillStyle = '#e6fcf5';
    ctx.fillRect(orb.x - 2, orb.y - 2, 3, 3);
  }

  // 4. Road Pickups
  for (const pk of session.roadPickups) {
    const bob = Math.sin(pk.bobPhase) * 4;
    if (pk.type === 'heal_kit') {
      ctx.fillStyle = '#f8f9fa';
      ctx.fillRect(pk.x - 10, pk.y - 9 + bob, 20, 18);
      ctx.strokeStyle = '#111412';
      ctx.lineWidth = 2;
      ctx.strokeRect(pk.x - 10, pk.y - 9 + bob, 20, 18);
      ctx.fillStyle = '#e03131';
      ctx.fillRect(pk.x - 2, pk.y - 5 + bob, 4, 10);
      ctx.fillRect(pk.x - 5, pk.y - 2 + bob, 10, 4);
    } else {
      ctx.fillStyle = pk.type === 'boss_chest' ? '#fab005' : '#74c0fc';
      ctx.fillRect(pk.x - 11, pk.y - 10 + bob, 22, 17);
      ctx.strokeStyle = '#111412';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(pk.x - 11, pk.y - 10 + bob, 22, 17);
      ctx.fillStyle = '#fff3bf';
      ctx.fillRect(pk.x - 3, pk.y - 4 + bob, 6, 5);
    }
  }

  // 5. Monsters & Bosses
  for (const e of session.enemies) {
    drawEnemySprite(ctx, e, session.elapsed);
  }

  // 6. Companions
  for (const chick of session.cuteChicks) {
    const flap = Math.sin(chick.wingPhase) * 4;
    ctx.save();
    ctx.translate(chick.x, chick.y);
    if (chick.facingX < 0) ctx.scale(-1, 1);
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#111412';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#111412';
    ctx.fillRect(3, -4, 3, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(4, -4, 1, 1);
    ctx.fillStyle = '#ff8787';
    ctx.fillRect(1, 1, 3, 2);
    ctx.fillStyle = '#ff922b';
    ctx.beginPath();
    ctx.moveTo(10, -2);
    ctx.lineTo(15, 0);
    ctx.lineTo(10, 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath();
    ctx.ellipse(-2, 1 + flap * 0.4, 6, 4, -0.3 + flap * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (chick.fanActiveTimer > 0) {
      ctx.strokeStyle = 'rgba(255, 222, 235, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(2, 26 + (0.3 - Math.min(0.3, chick.fanActiveTimer)) * 90), -0.7, 0.7);
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const hk of session.hawks) {
    const flap = Math.sin(hk.wingPhase) * 5;
    ctx.save();
    ctx.translate(hk.x, hk.y);
    if (hk.facingX < 0) ctx.scale(-1, 1);
    ctx.fillStyle = '#7c4d25';
    ctx.strokeStyle = '#0b0d0c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, -3 + flap);
    ctx.lineTo(0, -8);
    ctx.lineTo(11, 0);
    ctx.lineTo(0, 7);
    ctx.lineTo(-10, 5 - flap * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(9, -2, 5, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(3, -3, 3, 2);
    ctx.restore();
  }

  for (const sc of session.shadowClones) {
    ctx.save();
    ctx.globalAlpha = 0.72;
    drawHeroSprite(ctx, 'thief', sc.x, sc.y - 6, 1.85, 0, sc.facingX, false, session.elapsed, 2);
    ctx.restore();
  }

  for (const dragon of session.fireDragons) {
    const flap = Math.sin(dragon.wingPhase) * 6;
    ctx.save();
    ctx.translate(dragon.x, dragon.y);
    if (dragon.facingX < 0) ctx.scale(-1, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#c92a2a';
    ctx.strokeStyle = '#0b0d0c';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-4, -2);
    ctx.lineTo(-18, -16 + flap);
    ctx.lineTo(-12, 4 + flap * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(4, -2);
    ctx.lineTo(20, -16 + flap);
    ctx.lineTo(14, 4 + flap * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ff4d4f';
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(4, -8, 3, 5);
    ctx.fillRect(-2, -8, 3, 5);
    ctx.fillStyle = '#c92a2a';
    ctx.beginPath();
    ctx.arc(6, -2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(8, -4, 3, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(9, -4, 1, 1);

    ctx.fillStyle = '#ff922b';
    ctx.fillRect(-13, -2, 6, 4);
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(-15, -1, 3, 2);
    ctx.restore();
  }

  // 7. Shockwaves & Afterimages
  for (const sw of session.shockwaves) {
    ctx.save();
    ctx.strokeStyle = sw.color;
    ctx.globalAlpha = Math.max(0, sw.life / Math.max(0.01, sw.maxLife));
    ctx.lineWidth = sw.lineWidth || 3;
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, Math.max(0, sw.radius), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const img of session.dashAfterimages) {
    ctx.save();
    ctx.globalAlpha = img.alpha;
    drawHeroSprite(ctx, img.heroId, img.x, img.y - 9, 2.0, 0, img.facingX, true, session.elapsed, heroStars);
    ctx.restore();
  }

  // 8. Player Vehicle + Hero (with Star Evolution!) + Mounted Gun + Levitate-Light-Shake-Explode Death + Active Buffs
  const bob = Math.sin(p.walkPhase) * 1.5;
  if (session.deathBurstDone) {
    // Hố cháy xém dưới mặt đất & tàn sáng vụ nổ trên không
    ctx.save();
    ctx.fillStyle = 'rgba(18, 16, 16, 0.78)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 10, 32, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 107, 0, 0.5)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 10, 17, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    if (session.dyingTimer > 0.2) {
      const flashAlpha = (session.dyingTimer - 0.2) / 0.22;
      ctx.fillStyle = `rgba(255, 249, 219, ${Math.min(0.92, flashAlpha).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 56, 56, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else {
    const isDying = session.dyingTimer > 0;
    const ascendProg = isDying ? Math.min(1, (1.85 - session.dyingTimer) / 0.83) : 0;
    const easeLift = 1 - Math.pow(1 - ascendProg, 2.2);
    const liftY = isDying ? easeLift * 56 : 0;
    const isViolentShake = isDying && session.dyingTimer <= 1.02;
    const shakeProg = isViolentShake ? Math.min(1, (1.02 - session.dyingTimer) / 0.6) : 0;
    const shakeAmp = isViolentShake ? 5.5 + shakeProg * 8.5 : isDying ? 1.5 : 0;
    const jx = isDying ? Math.sin(session.elapsed * 105) * shakeAmp : 0;
    const jy = isDying ? Math.cos(session.elapsed * 130) * shakeAmp * 0.75 : 0;

    if (isDying) {
      // Bóng dưới đất thu nhỏ khi nhân vật & xe bay lên + vòng ấn ký ánh sáng
      const shadowScale = Math.max(0.35, 1 - easeLift * 0.6);
      ctx.save();
      ctx.fillStyle = 'rgba(8, 10, 9, 0.45)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 14, 28 * shadowScale, 11 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Vòng ánh sáng thăng thiên dưới mặt đất
      ctx.strokeStyle = isViolentShake ? '#ff8787' : '#ffe066';
      ctx.globalAlpha = 0.55 + Math.sin(session.elapsed * 18) * 0.25;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 12, 34, 14, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Cột Ánh Sáng Rực Rỡ chiếu thẳng từ trời xuống bọc lấy nhân vật & xe!
      const beamAlpha = 0.24 + easeLift * 0.28 + Math.sin(session.elapsed * 20) * 0.08;
      const beamGrad = ctx.createLinearGradient(p.x, p.y - 340, p.x, p.y + 20);
      beamGrad.addColorStop(0, 'rgba(255, 249, 219, 0)');
      beamGrad.addColorStop(0.35, `rgba(255, 243, 191, ${(beamAlpha * 0.7).toFixed(2)})`);
      beamGrad.addColorStop(1, `rgba(255, 255, 255, ${Math.min(0.65, beamAlpha).toFixed(2)})`);
      ctx.globalAlpha = 1;
      ctx.fillStyle = beamGrad;
      const beamHalfW = 30 + easeLift * 14;
      ctx.fillRect(p.x - beamHalfW, p.y - 340, beamHalfW * 2, 360);

      // Lõi tia sáng trắng giữa cột
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.22 + easeLift * 0.28).toFixed(2)})`;
      ctx.fillRect(p.x - 10, p.y - 340, 20, 360);
      ctx.restore();
    }

    if (isDying || p.invulnTimer <= 0 || p.shieldTimer > 0 || Math.floor(p.invulnTimer * 18) % 2 === 0) {
      ctx.save();
      if (isDying) {
        ctx.translate(jx, jy - liftY);
        const auraR = 34 + easeLift * 8 + shakeProg * 8;
        ctx.strokeStyle = isViolentShake
          ? Math.floor(session.elapsed * 26) % 2 === 0
            ? '#ffffff'
            : '#ff3b3b'
          : '#fff3bf';
        ctx.fillStyle = isViolentShake
          ? `rgba(255, 70, 50, ${(0.22 + shakeProg * 0.34).toFixed(2)})`
          : `rgba(255, 243, 191, ${(0.22 + easeLift * 0.24).toFixed(2)})`;
        ctx.lineWidth = isViolentShake ? 3.5 : 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, auraR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      const vehStars = persist.vehicleStars?.[persist.equippedVehicleId] || 0;
      const mountedId = persist.mountedGunId || persist.equippedGunId;
      const gunStars = persist.gunStars?.[mountedId] || 0;
      const facingDir = p.facingDir || (p.facingX < 0 ? 'left' : 'right');

      const drawMountedGun = () => {
        ctx.save();
        const anchorX = p.x + Math.cos(p.aimAngle) * 10;
        const anchorY = p.y - 2 + bob * 0.4 + Math.sin(p.aimAngle) * 6;
        ctx.translate(anchorX, anchorY);
        ctx.rotate(p.aimAngle);
        if (Math.cos(p.aimAngle) < 0) ctx.scale(1, -1);
        drawGunSprite(ctx, mountedId, 8, 0, 1.72, 0, session.elapsed, gunStars);
        ctx.restore();
      };

      const heroOffsetX = facingDir === 'left' || facingDir === 'right' ? -p.facingX * 2 : 0;
      if (facingDir === 'up') {
        // Facing away from player: gun extends forward (top), hero sits in cab, vehicle hull in foreground
        drawMountedGun();
        drawHeroSprite(ctx, session.heroId, p.x, p.y - 9, 2.0, bob, p.facingX, true, session.elapsed, heroStars, 'up');
        drawVehicleSprite(ctx, persist.equippedVehicleId, p.x, p.y + 8, 2.2, p.facingX, p.walkPhase, 'up', vehStars);
      } else {
        drawHeroSprite(
          ctx,
          session.heroId,
          p.x + heroOffsetX,
          p.y - 9,
          2.0,
          bob,
          p.facingX,
          true,
          session.elapsed,
          heroStars,
          facingDir
        );
        drawVehicleSprite(
          ctx,
          persist.equippedVehicleId,
          p.x,
          p.y + 8,
          2.2,
          p.facingX,
          p.walkPhase,
          facingDir,
          vehStars
        );
        drawMountedGun();
      }
      ctx.restore();
    }
  }

  if (p.shieldTimer > 0) {
    ctx.save();
    ctx.strokeStyle = '#ffd43b';
    ctx.fillStyle = 'rgba(255, 212, 59, 0.14)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (p.dragonFireTimer > 0) {
    for (let d = 0; d < 6; d++) {
      const a = session.dragonOrbAngle + (d * Math.PI * 2) / 6;
      const ox = p.x + Math.cos(a) * 105;
      const oy = p.y + Math.sin(a) * 105;
      ctx.fillStyle = '#ff6b00';
      ctx.beginPath();
      ctx.arc(ox, oy, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3bf';
      ctx.beginPath();
      ctx.arc(ox, oy, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (p.whirlwindTimer > 0) {
    for (let w = 0; w < 4; w++) {
      const a = session.elapsed * 12 + (w * Math.PI) / 2;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(a);
      ctx.fillStyle = '#ff6b6b';
      ctx.fillRect(30, -5, 62, 10);
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(36, -2, 50, 4);
      ctx.restore();
    }
  }

  // Warrior Default Weapon: Spinning Steel Greatswords orbiting hero
  if (session.heroId === 'warrior' && !session.deathBurstDone && session.dyingTimer <= 0) {
    const defLv = p.skills.hero_default_weapon || 1;
    const defStar = p.skillStars.hero_default_weapon || 1;
    const swordCount = Math.min(6, 1 + Math.floor(defLv / 2) + (defStar >= 4 ? 1 : 0));
    const orbitR = 64 + defLv * 4;
    for (let sIdx = 0; sIdx < swordCount; sIdx++) {
      const a = session.defaultWeaponOrbitAngle + (sIdx * Math.PI * 2) / swordCount;
      const sx = p.x + Math.cos(a) * orbitR;
      const sy = p.y + Math.sin(a) * orbitR;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = '#090b0a';
      ctx.fillRect(-4.5, -17, 9, 30);
      ctx.fillStyle = defStar >= 3 ? '#fff3bf' : '#e9ecef';
      ctx.fillRect(-3, -15, 6, 22);
      ctx.fillStyle = '#ff6b6b';
      ctx.fillRect(-1, -13, 2, 16);
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(-7, 6, 14, 3.5);
      ctx.fillStyle = '#8d5524';
      ctx.fillRect(-2, 9.5, 4, 5);
      ctx.restore();
    }
  }

  const bladeCount = p.skills.orbit_blade || 0;
  if (bladeCount > 0) {
    for (let b = 0; b < bladeCount; b++) {
      const a = session.orbitAngle + (b * Math.PI * 2) / bladeCount;
      const bx = p.x + Math.cos(a) * 56;
      const by = p.y + Math.sin(a) * 56;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = '#74c0fc';
      ctx.fillRect(-3, -12, 6, 24);
      ctx.strokeStyle = '#111412';
      ctx.lineWidth = 2;
      ctx.strokeRect(-3, -12, 6, 24);
      ctx.restore();
    }
  }

  const orbLv = p.skills.wiz_arcane_orb || 0;
  if (orbLv > 0) {
    const orbCount = Math.min(6, orbLv + 1);
    for (let o = 0; o < orbCount; o++) {
      const a = session.arcaneOrbAngle + (o * Math.PI * 2) / orbCount;
      const ox = p.x + Math.cos(a) * 92;
      const oy = p.y + Math.sin(a) * 92;
      ctx.fillStyle = 'rgba(151, 117, 250, 0.42)';
      ctx.beginPath();
      ctx.arc(ox, oy, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e599f7';
      ctx.beginPath();
      ctx.arc(ox, oy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox - 2, oy - 2, 4, 4);
    }
  }

  const guardLv = p.skills.pal_guardian_angel || 0;
  if (guardLv > 0) {
    const shieldCount = Math.min(5, guardLv + 1);
    for (let sIdx = 0; sIdx < shieldCount; sIdx++) {
      const a = session.guardianAngle + (sIdx * Math.PI * 2) / shieldCount;
      const sx = p.x + Math.cos(a) * 68;
      const sy = p.y + Math.sin(a) * 68;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = '#ffd43b';
      ctx.strokeStyle = '#0b0d0c';
      ctx.lineWidth = 2;
      ctx.fillRect(-8, -6, 16, 12);
      ctx.strokeRect(-8, -6, 16, 12);
      ctx.fillStyle = '#fff9db';
      ctx.fillRect(-3, -4, 6, 8);
      ctx.restore();
    }
  }

  // Vòng Chùy Chiến Thần (Orbital Hammer Shield)
  const hammerShieldLv = p.skills.orbital_hammer_shield || 0;
  if (hammerShieldLv > 0 && !session.deathBurstDone && session.dyingTimer <= 0) {
    const starTier = p.skillStars.orbital_hammer_shield || 1;
    const hammerCount = Math.min(8, 2 + hammerShieldLv);
    const orbitR = 68 * p.starAoeMult;
    for (let h = 0; h < hammerCount; h++) {
      const a = session.orbitalHammerAngle + (h * Math.PI * 2) / hammerCount;
      const hx = p.x + Math.cos(a) * orbitR;
      const hy = p.y + Math.sin(a) * orbitR;
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(a + Math.PI / 2 + session.elapsed * 6);
      ctx.fillStyle = '#8d5524';
      ctx.fillRect(-2.5, -11, 5, 22);
      ctx.fillStyle = '#0b0d0c';
      ctx.fillRect(-12, -14, 24, 12);
      ctx.fillStyle = starTier >= 4 ? '#ffd43b' : starTier >= 2 ? '#ffa94d' : '#ced4da';
      ctx.fillRect(-10, -12, 20, 8);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-6, -10, 12, 4);
      ctx.restore();
    }
  }

  // Vòng Khiên Lửa Thiêu Rụi (Flame Shield Barrier)
  const flameShieldLv = p.skills.flame_shield_barrier || 0;
  if (flameShieldLv > 0 && !session.deathBurstDone && session.dyingTimer <= 0) {
    const starTier = p.skillStars.flame_shield_barrier || 1;
    const barrierR = 76 * p.starAoeMult;
    ctx.save();
    ctx.strokeStyle = starTier >= 4 ? 'rgba(255, 146, 43, 0.85)' : 'rgba(255, 77, 79, 0.75)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, barrierR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 212, 59, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, barrierR - 4, 0, Math.PI * 2);
    ctx.stroke();

    for (let f = 0; f < 8; f++) {
      const fa = session.elapsed * 4.2 + (f * Math.PI * 2) / 8;
      const fx = p.x + Math.cos(fa) * barrierR;
      const fy = p.y + Math.sin(fa) * barrierR;
      ctx.fillStyle = f % 2 === 0 ? '#ff6b6b' : '#ffd43b';
      ctx.fillRect(fx - 3, fy - 3, 6, 6);
    }
    ctx.restore();
  }

  // 9. Projectiles (with Star-Tiered Glow Halos & Trails!)
  for (const pr of session.projectiles) {
    ctx.save();
    ctx.translate(pr.x, pr.y);
    const starTier = pr.starTier || 0;
    if (starTier >= 1 && pr.glowColor) {
      ctx.save();
      ctx.globalAlpha = starTier >= 3 ? 0.45 : starTier === 2 ? 0.34 : 0.24;
      ctx.fillStyle = pr.glowColor;
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius + starTier * 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (pr.projKind === 'hammer') {
      ctx.rotate(pr.spin || 0);
      ctx.fillStyle = '#8d5524';
      ctx.fillRect(-3, -12, 6, 24);
      ctx.fillStyle = '#ffa94d';
      ctx.fillRect(-10, -14, 20, 9);
      ctx.strokeStyle = '#111412';
      ctx.lineWidth = 2;
      ctx.strokeRect(-10, -14, 20, 9);
    } else if (pr.projKind === 'crescent_slash') {
      ctx.rotate(pr.angle || 0);
      ctx.strokeStyle = '#ff922b';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(-8, 0, pr.radius, -1.05, 1.05);
      ctx.stroke();
      ctx.strokeStyle = '#fff3bf';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-8, 0, pr.radius - 2, -0.9, 0.9);
      ctx.stroke();
    } else if (pr.projKind === 'wind_gust') {
      ctx.rotate(pr.angle || 0);
      ctx.strokeStyle = '#a9e34b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(-6, 0, pr.radius, -0.9, 0.9);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-10, 0, pr.radius * 0.7, -0.8, 0.8);
      ctx.stroke();
    } else if (pr.projKind === 'kunai' || pr.projKind === 'phantom_shuriken') {
      ctx.rotate(pr.projKind === 'phantom_shuriken' ? (pr.spin || 0) : pr.angle || 0);
      ctx.fillStyle = pr.color;
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(-7, -5);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-7, 5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#111412';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (pr.projKind === 'arrow') {
      ctx.rotate(pr.angle || 0);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(-13, -1.5, 22, 3);
      ctx.fillStyle = pr.color;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(6, -5);
      ctx.lineTo(6, 5);
      ctx.closePath();
      ctx.fill();
    } else if (pr.projKind === 'rail_beam') {
      ctx.rotate(pr.angle || 0);
      ctx.fillStyle = pr.glowColor || '#3bc9db';
      ctx.fillRect(-18, -4.5, 34, 9);
      ctx.fillStyle = pr.color || '#ffffff';
      ctx.fillRect(-13, -2, 26, 4);
    } else if (pr.projKind === 'homing_rocket') {
      ctx.rotate(pr.angle || 0);
      ctx.fillStyle = pr.color || '#ff6b6b';
      ctx.fillRect(-10, -4, 16, 8);
      ctx.fillStyle = pr.glowColor || '#ffd43b';
      ctx.fillRect(-15, -3, 6, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(5, -2.5, 5, 5);
    } else if (pr.projKind === 'cryo_shard') {
      ctx.rotate(pr.angle || 0);
      ctx.fillStyle = pr.glowColor || '#74c0fc';
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(0, -6);
      ctx.lineTo(-9, 0);
      ctx.lineTo(0, 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = pr.color || '#ffffff';
      ctx.fillRect(-3, -1.5, 8, 3);
    } else if (pr.projKind === 'bomb') {
      ctx.fillStyle = '#212529';
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pr.color;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(-2, -pr.radius - 4, 4, 4);
    } else if (pr.projKind === 'silver_piercer') {
      ctx.rotate(pr.angle || 0);
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(-14, -5, 24, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-8, -2, 16, 4);
    } else if (pr.projKind === 'laser_bullet') {
      ctx.rotate(pr.angle || 0);
      ctx.fillStyle = pr.glowColor || '#00f0ff';
      ctx.fillRect(-18, -4.5, 36, 9);
      ctx.fillStyle = pr.color || '#ffffff';
      ctx.fillRect(-14, -2, 28, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(8, -1.5, 5, 3);
    } else if (pr.projKind === 'fire_breath') {
      ctx.rotate(pr.angle || 0);
      ctx.fillStyle = '#ff6b6b';
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.arc(2, 0, pr.radius * 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(1, -2, 4, 4);
    } else {
      if (starTier >= 2) {
        ctx.rotate(pr.angle || Math.atan2(pr.vy, pr.vx));
        ctx.fillStyle = pr.glowColor || pr.color;
        ctx.fillRect(-pr.radius * 1.9, -pr.radius * 0.65, pr.radius * 2.2, pr.radius * 1.3);
      }
      ctx.fillStyle = pr.color;
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = starTier >= 3 ? '#ffd43b' : '#111412';
      ctx.lineWidth = starTier >= 2 ? 2 : 1.8;
      ctx.stroke();
      if (starTier >= 1) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(1, -1, Math.max(1.5, pr.radius * 0.38), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  for (const ep of session.enemyProjectiles) {
    ctx.save();
    ctx.translate(ep.x, ep.y);
    if (ep.kind === 'blade_wave') {
      ctx.rotate(ep.angle || 0);
      ctx.beginPath();
      ctx.arc(0, 0, 12, -1.1, 1.1);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#e599f7';
      ctx.stroke();
    } else if (ep.kind === 'arrow') {
      ctx.rotate(ep.angle || 0);
      ctx.fillStyle = '#a9e34b';
      ctx.fillRect(-10, -2, 18, 4);
    } else if (ep.kind === 'frost_shard') {
      ctx.rotate(ep.angle || 0);
      ctx.fillStyle = '#74c0fc';
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-4, -5);
      ctx.lineTo(-8, 0);
      ctx.lineTo(-4, 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-2, -1.5, 6, 3);
    } else if (ep.kind === 'boulder') {
      ctx.rotate(ep.spin || 0);
      ctx.fillStyle = '#495057';
      ctx.fillRect(-8, -8, 16, 16);
      ctx.strokeStyle = '#0b0d0c';
      ctx.lineWidth = 2;
      ctx.strokeRect(-8, -8, 16, 16);
      ctx.fillStyle = '#ff922b';
      ctx.fillRect(-3, -3, 6, 6);
    } else if (ep.kind === 'hammer') {
      ctx.rotate(ep.spin || 0);
      ctx.fillStyle = '#8d5524';
      ctx.fillRect(-2, -9, 4, 18);
      ctx.fillStyle = '#ffa94d';
      ctx.fillRect(-8, -11, 16, 8);
      ctx.strokeStyle = '#0b0d0c';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-8, -11, 16, 8);
    } else if (ep.kind === 'venom_glob') {
      ctx.fillStyle = '#2f9e44';
      ctx.beginPath();
      ctx.arc(0, 0, ep.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b2f2bb';
      ctx.beginPath();
      ctx.arc(-2, -2, ep.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = ep.color;
      ctx.beginPath();
      ctx.arc(0, 0, ep.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#111412';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  // 10. Laser Beams, Smite Pillars, Lightning, Particles, Floating Texts
  for (const beam of session.laserBeams) {
    const ratio = Math.max(0, beam.life / beam.maxLife);
    ctx.save();
    ctx.globalAlpha = ratio;
    ctx.strokeStyle = beam.color;
    ctx.lineWidth = beam.width * ratio;
    ctx.beginPath();
    ctx.moveTo(beam.x1, beam.y1);
    ctx.lineTo(beam.x2, beam.y2);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(2, beam.width * 0.38 * ratio);
    ctx.beginPath();
    ctx.moveTo(beam.x1, beam.y1);
    ctx.lineTo(beam.x2, beam.y2);
    ctx.stroke();
    ctx.restore();
  }

  for (const pil of session.smitePillars) {
    const ratio = Math.max(0, pil.life / pil.maxLife);
    ctx.save();
    ctx.globalAlpha = ratio * 0.85;
    ctx.fillStyle = pil.color;
    ctx.fillRect(pil.x - pil.radius * 0.5, pil.y - 320, pil.radius, 325);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(pil.x - pil.radius * 0.22, pil.y - 320, pil.radius * 0.44, 325);
    ctx.restore();
  }

  ctx.lineWidth = 3;
  for (const arc of session.lightningArcs) {
    ctx.strokeStyle = arc.color || '#ffe066';
    ctx.beginPath();
    ctx.moveTo(arc.x1, arc.y1);
    const midX = (arc.x1 + arc.x2) / 2 + (Math.random() - 0.5) * 18;
    const midY = (arc.y1 + arc.y2) / 2 + (Math.random() - 0.5) * 18;
    ctx.lineTo(midX, midY);
    ctx.lineTo(arc.x2, arc.y2);
    ctx.stroke();
  }

  for (const pt of session.particles) {
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }

  ctx.textAlign = 'center';
  for (const ft of session.floatingTexts) {
    ctx.font = ft.big ? '700 15px "JetBrains Mono", monospace' : '700 12px "JetBrains Mono", monospace';
    ctx.fillStyle = '#0b0d0c';
    ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }

  if (input.aim.active && !session.deathBurstDone) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 212, 59, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(p.x + Math.cos(p.aimAngle) * 26, p.y - 2 + Math.sin(p.aimAngle) * 26);
    ctx.lineTo(input.aim.worldX, input.aim.worldY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(input.aim.worldX, input.aim.worldY, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(input.aim.worldX - 15, input.aim.worldY);
    ctx.lineTo(input.aim.worldX - 6, input.aim.worldY);
    ctx.moveTo(input.aim.worldX + 6, input.aim.worldY);
    ctx.lineTo(input.aim.worldX + 15, input.aim.worldY);
    ctx.moveTo(input.aim.worldX, input.aim.worldY - 15);
    ctx.lineTo(input.aim.worldX, input.aim.worldY - 6);
    ctx.moveTo(input.aim.worldX, input.aim.worldY + 6);
    ctx.lineTo(input.aim.worldX, input.aim.worldY + 15);
    ctx.stroke();
    ctx.fillStyle = '#ff6b6b';
    ctx.fillRect(input.aim.worldX - 1.5, input.aim.worldY - 1.5, 3, 3);
    ctx.restore();
  }

  ctx.restore();

  const activeBoss = session.enemies.find((e) => e.isBoss && e.hp > 0);
  if (activeBoss) {
    const sx = viewW / 2 + (activeBoss.x - camX);
    const sy = viewH / 2 + (activeBoss.y - camY);
    const margin = 40;
    if (sx < margin || sx > viewW - margin || sy < margin || sy > viewH - margin) {
      const ang = Math.atan2(activeBoss.y - camY, activeBoss.x - camX);
      const clampX = Math.max(margin, Math.min(viewW - margin, sx));
      const clampY = Math.max(margin + 46, Math.min(viewH - margin, sy));
      ctx.save();
      ctx.translate(clampX, clampY);
      ctx.rotate(ang);
      ctx.fillStyle = '#e03131';
      ctx.strokeStyle = '#ffd43b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-10, -9);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-10, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
}
