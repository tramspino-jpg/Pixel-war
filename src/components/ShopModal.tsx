import React, { useEffect, useState } from 'react';
import { AlertTriangle, Car, Crosshair, Crown, Diamond, Feather, KeyRound, Lightbulb, Lock, Package, RotateCw, Search, Shield, User, Wrench, Zap } from 'lucide-react';
import {
  BOSS_ARMORS,
  getAttachmentComputedStats,
  getAttachmentUpgradeCost,
  getBossArmorById,
  getEquippedMeleeId,
  getEquippedVehicleStats,
  getGearSkinById,
  getGearSkins,
  getGunBiomeAffinity,
  BIOME_ENEMY_TRAIT_META,
  getGunById,
  getGunComputedStats,
  getGunExtraCopyCost,
  getGunOwnedCount,
  getGunRemainingCount,
  getGunSkillCost,
  getGunStarCost,
  getGunThreeSkills,
  getGunUpgradeCost,
  getHeroById,
  getHeroComputedStats,
  getHeroArmorPiecesBonus,
  getHeroSkinById,
  getHeroSkins,
  getShieldArmorCost,
  getShieldComputedStats,
  getShieldHpCost,
  getShieldReflectCost,
  getShieldUpgradeCost,
  getVehicleArmorCost,
  getVehicleAuxGunById,
  getVehicleAuxGunComputedStats,
  getVehicleAuxGunUpgradeCost,
  getVehicleComputedStats,
  getVehicleGunSlots,
  getVehiclePlateStats,
  getVehicleSkillCost,
  getVehicleSpeedCost,
  getVehicleStarCost,
  getVehicleThreeSkills,
  getVehicleUpgradeCost,
  getWingById,
  GUN_STAR_TIERS,
  GUNS,
  HERO_ARMOR_PIECES,
  HERO_PHASE2_COSTS,
  HEROES,
  HeroMeleeSelection,
  setEquippedMeleeInVehicleSlots,
  SHIELDS,
  VEHICLE_ARMOR_PLATES,
  VEHICLE_ATTACHMENTS,
  VEHICLE_AUX_GUNS,
  VEHICLE_STAR_TIERS,
  VEHICLES,
  WINGS,
} from '../data/gameData';
import {
  BossArmorId,
  FacingDir,
  GearSkinConfig,
  GearSkinKind,
  GunId,
  HeroArmorPieceSlot,
  HeroId,
  HeroSkinConfig,
  PersistentState,
  ShieldId,
  VehicleArmorPlateSlot,
  VehicleAttachmentId,
  VehicleAuxGunId,
  VehicleId,
  WeaponStance,
} from '../types/game';
import { ActiveSessionAccountRef, getAdminPasscodeLockoutRemainingSec, verifyAdminPasscode } from '../utils/adminAccounts';
import { audioEngine } from '../utils/audio';
import { AdminPanel } from './AdminPanel';
import { LoadoutPresetsBar } from './LoadoutPresetsBar';
import { VehicleWeaponFusionLab } from './VehicleWeaponFusionLab';
import { drawEquippedWingSprite } from '../utils/sprites';
import {
  GunPreviewCanvas,
  HeroCloseUpPreviewCanvas,
  ShieldPreviewCanvas,
  VehiclePreviewCanvas,
} from './SpritePreview';

export type ShopMode = 'hero' | 'gun' | 'car' | 'shield' | 'attachments' | 'wings' | 'admin' | null;

const WingPreviewCanvas: React.FC<{ wingId: string; width?: number; height?: number }> = ({
  wingId,
  width = 160,
  height = 84,
}) => {
  const ref = React.useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    const start = performance.now();
    const render = (now: number) => {
      const t = (now - start) / 1000;
      ctx.clearRect(0, 0, width, height);
      ctx.imageSmoothingEnabled = false;
      drawEquippedWingSprite(ctx, wingId, width / 2, height / 2 + 8, 1.35, t, 1);
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [wingId, width, height]);
  return <canvas ref={ref} width={width} height={height} className="w-full h-20 object-contain" />;
};

interface ShopModalProps {
  mode: ShopMode;
  state: PersistentState;
  onUpdateState: (updater: (prev: PersistentState) => PersistentState) => void;
  onChangeMode?: (nextMode: Exclude<ShopMode, null>) => void;
  onClose: () => void;
  isAdminUnlocked?: boolean;
  onSetAdminUnlocked?: (unlocked: boolean) => void;
  activeAccountSession?: ActiveSessionAccountRef | null;
}

const DIR_ORDER: FacingDir[] = ['right', 'down', 'left', 'up'];
const DIR_LABELS: Record<FacingDir, string> = {
  right: 'Phải',
  down: 'Quay Mặt',
  left: 'Trái',
  up: 'Quay Lưng',
};

export const ShopModal: React.FC<ShopModalProps> = ({
  mode,
  state,
  onUpdateState,
  onChangeMode,
  onClose,
  isAdminUnlocked = false,
  onSetAdminUnlocked,
  activeAccountSession = null,
}) => {
  const [previewDir, setPreviewDir] = useState<FacingDir>('right');
  const [heroPreviewDir, setHeroPreviewDir] = useState<FacingDir>('down');
  const [heroPreviewStance, setHeroPreviewStance] = useState<WeaponStance>('gun');
  const [activeGarageSlot, setActiveGarageSlot] = useState<{ kind: 'gun'; idx: number } | { kind: 'aux' } | null>({
    kind: 'gun',
    idx: 0,
  });
  const [garageFilter, setGarageFilter] = useState<'all' | 'tanks' | 'cars'>('all');
  const [shopSearch, setShopSearch] = useState('');
  const [ownershipFilter, setOwnershipFilter] = useState<'all' | 'owned' | 'locked'>('all');
  const [gunCategoryFilter, setGunCategoryFilter] = useState<'all' | 'melee' | 'aoe' | 'rapid' | 'biome'>('all');
  const [shieldCategoryFilter, setShieldCategoryFilter] = useState<'all' | 'reflect' | 'tank' | 'bash'>('all');
  const [compareEnabled, setCompareEnabled] = useState(true);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [headerAdminCode, setHeaderAdminCode] = useState('');

  useEffect(() => {
    setShopSearch('');
    setOwnershipFilter('all');
    setGunCategoryFilter('all');
    setShieldCategoryFilter('all');
  }, [mode]);

  useEffect(() => {
    if (!mode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, onClose]);

  if (!mode) return null;

  const handleHeaderAdminUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    const lockSec = getAdminPasscodeLockoutRemainingSec();
    if (lockSec > 0) {
      audioEngine.uiError();
      setNoticeMsg(`Nhập sai mã Admin quá nhiều lần. Vui lòng thử lại sau ${lockSec} giây.`);
      return;
    }
    if (verifyAdminPasscode(headerAdminCode)) {
      audioEngine.levelUp();
      setNoticeMsg(null);
      setHeaderAdminCode('');
      onSetAdminUnlocked?.(true);
      onChangeMode?.('admin');
    } else {
      audioEngine.uiError();
      const postLock = getAdminPasscodeLockoutRemainingSec();
      setNoticeMsg(
        postLock > 0
          ? `Nhập sai 5 lần! Tạm khóa xác thực Admin trong ${postLock} giây.`
          : 'Mã Admin không đúng! Phải nhập chính xác mã bí mật mới chuyển sang quyền Admin.'
      );
    }
  };

  const showNotice = (msg: string) => {
    setNoticeMsg(msg);
  };

  const equippedVehStats = getEquippedVehicleStats(state);
  const currentVehGunSlots = getVehicleGunSlots(state);
  const equippedMeleeId = getEquippedMeleeId(state);

  const buyOrToggleAttachment = (attId: VehicleAttachmentId, unlockCost: number) => {
    const unlocked = !!state.unlockedAttachments?.[attId];
    if (!unlocked) {
      if (state.coins < unlockCost) return;
      audioEngine.upgrade();
      onUpdateState((prev) => ({
        ...prev,
        coins: prev.coins - unlockCost,
        unlockedAttachments: { ...(prev.unlockedAttachments || {}), [attId]: true },
        equippedAttachments: {
          ...(prev.equippedAttachments || {}),
          [attId]: true,
        },
      }));
      return;
    }
    audioEngine.uiClick();
    onUpdateState((prev) => {
      const currentlyEq = !!prev.equippedAttachments?.[attId];
      return {
        ...prev,
        equippedAttachments: {
          ...(prev.equippedAttachments || {}),
          [attId]: !currentlyEq,
        },
      };
    });
  };

  const upgradeAttachment = (attId: VehicleAttachmentId, cost: number) => {
    if (state.coins < cost) return;
    audioEngine.upgrade();
    onUpdateState((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      attachmentLevels: {
        ...(prev.attachmentLevels || {}),
        [attId]: (prev.attachmentLevels?.[attId] || 1) + 1,
      },
    }));
  };

  const buyOrToggleHeroArmorPiece = (slot: HeroArmorPieceSlot, cost: number) => {
    const unlocked = !!state.unlockedHeroArmorPieces?.[slot];
    if (!unlocked) {
      if (state.coins < cost) return;
      audioEngine.upgrade();
      onUpdateState((prev) => ({
        ...prev,
        coins: prev.coins - cost,
        unlockedHeroArmorPieces: { ...(prev.unlockedHeroArmorPieces || {}), [slot]: true },
        equippedHeroArmorPieces: { ...(prev.equippedHeroArmorPieces || {}), [slot]: true },
      }));
      return;
    }
    audioEngine.equip();
    onUpdateState((prev) => ({
      ...prev,
      equippedHeroArmorPieces: {
        ...(prev.equippedHeroArmorPieces || {}),
        [slot]: !prev.equippedHeroArmorPieces?.[slot],
      },
    }));
  };

  const buyOrToggleVehiclePlate = (slot: VehicleArmorPlateSlot, cost: number) => {
    const unlocked = !!state.unlockedVehicleArmorPlates?.[slot];
    if (!unlocked) {
      if (state.coins < cost) return;
      audioEngine.upgrade();
      onUpdateState((prev) => ({
        ...prev,
        coins: prev.coins - cost,
        unlockedVehicleArmorPlates: { ...(prev.unlockedVehicleArmorPlates || {}), [slot]: true },
        equippedVehicleArmorPlates: { ...(prev.equippedVehicleArmorPlates || {}), [slot]: true },
      }));
      return;
    }
    audioEngine.equip();
    onUpdateState((prev) => ({
      ...prev,
      equippedVehicleArmorPlates: {
        ...(prev.equippedVehicleArmorPlates || {}),
        [slot]: !prev.equippedVehicleArmorPlates?.[slot],
      },
    }));
  };

  const upgradeVehiclePlate = (slot: VehicleArmorPlateSlot, cost: number) => {
    if (state.coins < cost) return;
    audioEngine.upgrade();
    onUpdateState((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      vehicleArmorPlateLevels: {
        ...(prev.vehicleArmorPlateLevels || {}),
        [slot]: (prev.vehicleArmorPlateLevels?.[slot] || 1) + 1,
      },
    }));
  };

  const setVehicleSlotGun = (slotIdx: number, gunId: GunId | 'none', targetVehId?: VehicleId) => {
    const vehId = targetVehId || state.equippedVehicleId;
    if (gunId !== 'none') {
      const owned = getGunOwnedCount(state, gunId);
      if (owned <= 0) return;
      if (vehId === state.equippedVehicleId) {
        const curSlots = getVehicleGunSlots(state, vehId);
        let usedElsewhere = 0;
        if (state.equippedGunId === gunId) usedElsewhere += 1;
        if (state.secondaryGunId === gunId) usedElsewhere += 1;
        if (equippedMeleeId === gunId) usedElsewhere += 1;
        curSlots.forEach((sg, idx) => {
          if (idx !== slotIdx && sg === gunId) usedElsewhere += 1;
        });
        if (usedElsewhere >= owned) {
          audioEngine.uiError();
          showNotice(
            `Bạn chỉ có ${owned} khẩu ${getGunById(gunId).name}! Hãy gỡ khỏi ô khác hoặc bấm MUA THÊM +1 để lắp thêm.`
          );
          return;
        }
      }
    }
    setNoticeMsg(null);
    audioEngine.equip();
    onUpdateState((prev) => {
      const vehCfg = getVehicleByIdHelper(vehId);
      const curList = [...getVehicleGunSlots(prev, vehId)];
      while (curList.length < vehCfg.weaponSlotsCount) {
        curList.push('none');
      }
      curList[slotIdx] = gunId;
      return {
        ...prev,
        vehicleGunSlots: {
          ...(prev.vehicleGunSlots || {}),
          [vehId]: curList,
        },
      };
    });
  };

  const quickFillVehicleSlots = (targetVehId?: VehicleId) => {
    const vehId = targetVehId || state.equippedVehicleId;
    const vehCfg = getVehicleByIdHelper(vehId);
    let workingState: PersistentState = {
      ...state,
      vehicleGunSlots: { ...(state.vehicleGunSlots || {}) },
    };
    const curList = [...getVehicleGunSlots(workingState, vehId)];
    while (curList.length < vehCfg.weaponSlotsCount) {
      curList.push('none');
    }

    const availableGuns = GUNS.filter((g) => {
      if (!workingState.unlockedGuns?.[g.id]) return false;
      if (g.heroRestricted && g.heroRestricted !== workingState.selectedHeroId) return false;
      return true;
    }).sort((a, b) => b.unlockCost - a.unlockCost);

    let filled = 0;
    for (let slotIdx = 0; slotIdx < vehCfg.weaponSlotsCount; slotIdx++) {
      if (curList[slotIdx] !== 'none') continue;
      for (const g of availableGuns) {
        if (vehId === workingState.equippedVehicleId) {
          const owned = getGunOwnedCount(workingState, g.id);
          let used = 0;
          if (workingState.equippedGunId === g.id) used += 1;
          if (workingState.secondaryGunId === g.id) used += 1;
          if (equippedMeleeId === g.id) used += 1;
          curList.forEach((sg) => {
            if (sg === g.id) used += 1;
          });
          if (used >= owned) continue;
        }
        curList[slotIdx] = g.id;
        filled += 1;
        break;
      }
    }

    if (filled === 0) {
      showNotice('Không còn bản sao súng trống nào trong kho để lắp thêm! Bạn có thể bấm "+ MUA THÊM KHẨU NỮA" trong Kho Súng.');
      audioEngine.uiError();
      return;
    }

    setNoticeMsg(null);
    audioEngine.upgrade();
    onUpdateState((prev) => ({
      ...prev,
      vehicleGunSlots: {
        ...(prev.vehicleGunSlots || {}),
        [vehId]: curList,
      },
    }));
  };

  const cyclePreviewDir = () => {
    audioEngine.uiClick();
    setPreviewDir((cur) => DIR_ORDER[(DIR_ORDER.indexOf(cur) + 1) % DIR_ORDER.length]);
  };

  const buyOrEquipGun = (gunId: GunId, unlockCost: number) => {
    const unlocked = !!state.unlockedGuns?.[gunId];
    if (!unlocked) {
      if (state.coins < unlockCost) return;
      setNoticeMsg(null);
      audioEngine.upgrade();
      onUpdateState((prev) => ({
        ...prev,
        coins: prev.coins - unlockCost,
        unlockedGuns: { ...prev.unlockedGuns, [gunId]: true },
        gunCounts: { ...(prev.gunCounts || {}), [gunId]: Math.max(1, prev.gunCounts?.[gunId] || 0) },
        equippedGunId: gunId,
        mountedGunId: gunId,
      }));
    } else {
      if (state.equippedGunId === gunId) {
        setNoticeMsg(null);
        audioEngine.uiClick();
        onUpdateState((prev) => ({
          ...prev,
          equippedGunId: 'none',
          mountedGunId: 'none',
        }));
        return;
      }
      const owned = getGunOwnedCount(state, gunId);
      let usedOther = 0;
      if (state.secondaryGunId === gunId) usedOther += 1;
      if (equippedMeleeId === gunId) usedOther += 1;
      currentVehGunSlots.forEach((sg) => {
        if (sg === gunId) usedOther += 1;
      });
      if (usedOther >= owned) {
        audioEngine.uiError();
        showNotice(
          `Khẩu ${getGunById(gunId).name} đã được lắp hết (${owned}/${owned})! Hãy gỡ ở Súng 2 / Xe hoặc MUA THÊM +1.`
        );
        return;
      }
      setNoticeMsg(null);
      audioEngine.equip();
      onUpdateState((prev) => ({
        ...prev,
        equippedGunId: gunId,
        mountedGunId: gunId,
      }));
    }
  };

  const buyExtraGunCopy = (gunId: GunId, copyCost: number) => {
    if (state.coins < copyCost) return;
    setNoticeMsg(null);
    audioEngine.upgrade();
    onUpdateState((prev) => {
      const curOwned = getGunOwnedCount(prev, gunId);
      return {
        ...prev,
        coins: prev.coins - copyCost,
        unlockedGuns: { ...(prev.unlockedGuns || {}), [gunId]: true },
        gunCounts: { ...(prev.gunCounts || {}), [gunId]: curOwned + 1 },
      };
    });
  };

  const toggleSecondaryGun = (gunId: GunId) => {
    if (!state.unlockedGuns?.[gunId]) return;
    if (state.secondaryGunId === gunId) {
      setNoticeMsg(null);
      audioEngine.uiClick();
      onUpdateState((prev) => ({
        ...prev,
        secondaryGunId: 'none',
      }));
      return;
    }
    const owned = getGunOwnedCount(state, gunId);
    let usedOther = 0;
    if (state.equippedGunId === gunId) usedOther += 1;
    if (equippedMeleeId === gunId) usedOther += 1;
    currentVehGunSlots.forEach((sg) => {
      if (sg === gunId) usedOther += 1;
    });
    if (usedOther >= owned) {
      audioEngine.uiError();
      showNotice(
        `Không đủ bản sao ${getGunById(gunId).name} cho Súng 2 (${owned} khẩu đang dùng hết)! Hãy bấm MUA THÊM +1 hoặc gỡ khỏi ô khác.`
      );
      return;
    }
    setNoticeMsg(null);
    audioEngine.equip();
    onUpdateState((prev) => ({
      ...prev,
      secondaryGunId: gunId,
    }));
  };

  const upgradeGun = (gunId: GunId, cost: number) => {
    if (state.coins < cost) return;
    audioEngine.upgrade();
    onUpdateState((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      gunLevels: { ...prev.gunLevels, [gunId]: (prev.gunLevels[gunId] || 1) + 1 },
    }));
  };

  const upgradeGunStar = (gunId: GunId, curStars: number, cost: number) => {
    if (curStars >= 3 || state.coins < cost) return;
    audioEngine.upgrade();
    onUpdateState((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      gunStars: { ...prev.gunStars, [gunId]: curStars + 1 },
    }));
  };

  const upgradeGunSkill = (gunId: GunId, cost: number) => {
    if (state.coins < cost) return;
    audioEngine.upgrade();
    onUpdateState((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      gunSkillLevels: { ...prev.gunSkillLevels, [gunId]: (prev.gunSkillLevels?.[gunId] || 1) + 1 },
    }));
  };

  const buyVehicle = (vehId: VehicleId, unlockCost: number) => {
    if (state.coins < unlockCost) return;
    audioEngine.upgrade();
    onUpdateState((prev) => ({
      ...prev,
      coins: prev.coins - unlockCost,
      unlockedVehicles: { ...prev.unlockedVehicles, [vehId]: true },
      equippedVehicleId: vehId,
    }));
  };

  const equipVehicle = (vehId: VehicleId) => {
    audioEngine.equip();
    onUpdateState((prev) => ({
      ...prev,
      equippedVehicleId: vehId,
      mountedGunId: prev.equippedGunId,
    }));
  };

  const upgradeVehicle = (vehId: VehicleId, cost: number) => {
    if (state.coins < cost) return;
    audioEngine.upgrade();
    onUpdateState((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      vehicleLevels: { ...prev.vehicleLevels, [vehId]: (prev.vehicleLevels[vehId] || 1) + 1 },
    }));
  };

  const upgradeVehicleArmor = (vehId: VehicleId, cost: number) => {
    if (state.coins < cost) return;
    audioEngine.upgrade();
    onUpdateState((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      vehicleArmorLevels: { ...prev.vehicleArmorLevels, [vehId]: (prev.vehicleArmorLevels?.[vehId] || 1) + 1 },
    }));
  };

  const upgradeVehicleSpeed = (vehId: VehicleId, cost: number) => {
    if (state.coins < cost) return;
    audioEngine.upgrade();
    onUpdateState((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      vehicleSpeedLevels: { ...prev.vehicleSpeedLevels, [vehId]: (prev.vehicleSpeedLevels?.[vehId] || 1) + 1 },
    }));
  };

  const upgradeVehicleSkill = (vehId: VehicleId, cost: number) => {
    if (state.coins < cost) return;
    audioEngine.upgrade();
    onUpdateState((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      vehicleSkillLevels: { ...prev.vehicleSkillLevels, [vehId]: (prev.vehicleSkillLevels?.[vehId] || 1) + 1 },
    }));
  };

  const upgradeVehicleStar = (vehId: VehicleId, curStars: number, cost: number) => {
    if (curStars >= 3 || state.coins < cost) return;
    audioEngine.upgrade();
    onUpdateState((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      vehicleStars: { ...prev.vehicleStars, [vehId]: curStars + 1 },
    }));
  };

  const mountCurrentGunOnVehicle = (vehId: VehicleId) => {
    audioEngine.equip();
    onUpdateState((prev) => ({
      ...prev,
      equippedVehicleId: vehId,
      mountedGunId: prev.equippedGunId,
    }));
  };

  const buyOrEquipAuxGun = (auxId: Exclude<VehicleAuxGunId, 'none'>, unlockCost: number) => {
    const unlocked = !!state.unlockedVehicleAuxGuns?.[auxId];
    if (!unlocked) {
      if (state.coins < unlockCost) return;
      audioEngine.upgrade();
      onUpdateState((prev) => ({
        ...prev,
        coins: prev.coins - unlockCost,
        unlockedVehicleAuxGuns: { ...prev.unlockedVehicleAuxGuns, [auxId]: true },
        vehicleAuxGunId: auxId,
      }));
    } else {
      audioEngine.equip();
      onUpdateState((prev) => ({
        ...prev,
        vehicleAuxGunId: prev.vehicleAuxGunId === auxId ? 'none' : auxId,
      }));
    }
  };

  const upgradeAuxGun = (auxId: Exclude<VehicleAuxGunId, 'none'>, cost: number) => {
    if (state.coins < cost) return;
    audioEngine.upgrade();
    onUpdateState((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      vehicleAuxGunLevels: {
        ...prev.vehicleAuxGunLevels,
        [auxId]: (prev.vehicleAuxGunLevels?.[auxId] || 1) + 1,
      },
    }));
  };

  const buyOrEquipShield = (shieldId: ShieldId, unlockCost: number) => {
    const unlocked = !!state.unlockedShields?.[shieldId];
    if (!unlocked) {
      if (state.coins < unlockCost) return;
      audioEngine.upgrade();
      onUpdateState((prev) => ({
        ...prev,
        coins: prev.coins - unlockCost,
        unlockedShields: { ...prev.unlockedShields, [shieldId]: true },
        equippedShieldId: shieldId,
      }));
    } else {
      audioEngine.equip();
      onUpdateState((prev) => ({
        ...prev,
        equippedShieldId: shieldId,
      }));
    }
  };

  const upgradeShieldLevel = (shieldId: ShieldId, cost: number) => {
    if (state.coins < cost) return;
    audioEngine.upgrade();
    onUpdateState((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      shieldLevels: { ...prev.shieldLevels, [shieldId]: (prev.shieldLevels?.[shieldId] || 1) + 1 },
    }));
  };

  const upgradeShieldArmor = (shieldId: ShieldId, cost: number) => {
    if (state.coins < cost) return;
    audioEngine.upgrade();
    onUpdateState((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      shieldArmorLevels: { ...prev.shieldArmorLevels, [shieldId]: (prev.shieldArmorLevels?.[shieldId] || 1) + 1 },
    }));
  };

  const upgradeShieldHp = (shieldId: ShieldId, cost: number) => {
    if (state.coins < cost) return;
    audioEngine.upgrade();
    onUpdateState((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      shieldHpLevels: { ...prev.shieldHpLevels, [shieldId]: (prev.shieldHpLevels?.[shieldId] || 1) + 1 },
    }));
  };

  const upgradeShieldReflect = (shieldId: ShieldId, cost: number) => {
    if (state.coins < cost) return;
    audioEngine.upgrade();
    onUpdateState((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      shieldReflectLevels: {
        ...prev.shieldReflectLevels,
        [shieldId]: (prev.shieldReflectLevels?.[shieldId] || 1) + 1,
      },
    }));
  };

  const hasPrimaryGun = state.equippedGunId !== 'none' && !!state.unlockedGuns?.[state.equippedGunId];
  const currentGun = hasPrimaryGun ? getGunById(state.equippedGunId as GunId) : null;
  const secondaryGun = state.secondaryGunId && state.secondaryGunId !== 'none' && !!state.unlockedGuns?.[state.secondaryGunId]
    ? getGunById(state.secondaryGunId)
    : null;

  const selectHero = (heroId: HeroId) => {
    audioEngine.uiClick();
    onUpdateState((prev) => {
      const curGun = prev.equippedGunId !== 'none' ? getGunById(prev.equippedGunId as GunId) : null;
      const secGun = prev.secondaryGunId && prev.secondaryGunId !== 'none' ? getGunById(prev.secondaryGunId) : null;
      const curVeh = getVehicleByIdHelper(prev.equippedVehicleId);
      const resetGun =
        curGun && curGun.heroRestricted && curGun.heroRestricted !== heroId
          ? prev.unlockedGuns?.pistol_silver
            ? 'pistol_silver'
            : 'none'
          : prev.equippedGunId;
      const resetSecGun =
        secGun && secGun.heroRestricted && secGun.heroRestricted !== heroId ? 'none' : prev.secondaryGunId;
      const resetVeh = curVeh.heroRestricted && curVeh.heroRestricted !== heroId ? 'buggy_scout' : prev.equippedVehicleId;
      return {
        ...prev,
        selectedHeroId: heroId,
        equippedGunId: resetGun,
        secondaryGunId: resetSecGun,
        mountedGunId: resetGun,
        equippedVehicleId: resetVeh,
      };
    });
  };

  function getVehicleByIdHelper(id: VehicleId) {
    return VEHICLES.find((v) => v.id === id) || VEHICLES[0];
  }

  const equipMeleeWeapon = (meleeId: HeroMeleeSelection) => {
    if (meleeId !== 'hero_blade') {
      if (!state.unlockedGuns?.[meleeId]) return;
      if (equippedMeleeId === meleeId) {
        setNoticeMsg(null);
        audioEngine.uiClick();
        onUpdateState((prev) => ({
          ...prev,
          vehicleGunSlots: setEquippedMeleeInVehicleSlots(prev.vehicleGunSlots, 'hero_blade'),
        }));
        return;
      }
      const owned = getGunOwnedCount(state, meleeId);
      let usedOther = 0;
      if (state.equippedGunId === meleeId) usedOther += 1;
      if (state.secondaryGunId === meleeId) usedOther += 1;
      currentVehGunSlots.forEach((sg) => {
        if (sg === meleeId) usedOther += 1;
      });
      if (usedOther >= owned) {
        audioEngine.uiError();
        showNotice(`Bạn đã dùng hết bản sao ${getGunById(meleeId).name}! Hãy gỡ ở ô khác hoặc MUA THÊM +1.`);
        return;
      }
    }
    setNoticeMsg(null);
    audioEngine.equip();
    onUpdateState((prev) => ({
      ...prev,
      vehicleGunSlots: setEquippedMeleeInVehicleSlots(prev.vehicleGunSlots, meleeId),
    }));
  };

  const equipBossArmor = (armorId: BossArmorId) => {
    if (armorId !== 'none' && !state.unlockedArmors?.[armorId]) return;
    audioEngine.equip();
    onUpdateState((prev) => ({
      ...prev,
      equippedArmorId: armorId,
    }));
  };

  const curHero = getHeroById(state.selectedHeroId);
  const curHeroUnlocked = !!state.unlockedHeroes?.[curHero.id];
  const curHeroStars = state.heroStars?.[curHero.id] || 0;
  const curHeroComputed = getHeroComputedStats(state, curHero.id);
  const curHeroSkin = getHeroSkinById(state.equippedSkins?.[curHero.id]);
  const curHeroUpgradeCost = !curHeroUnlocked
    ? curHero.unlockCost
    : Math.round(curHero.upgradeCost * Math.pow(1.45, curHeroStars));
  const curHeroForgeLv = state.forgedHeroes?.[curHero.id] || 0;
  const curShieldForgeLv =
    state.equippedShieldId && state.equippedShieldId !== 'none'
      ? state.forgedShields?.[state.equippedShieldId] || 0
      : 0;
  const meleeWeaponOptions = GUNS.filter((g) => g.isMelee);

  const equipOrUnlockHeroSkin = (sk: HeroSkinConfig, payWith?: 'coins' | 'diamonds') => {
    const unlocked = !!state.unlockedSkins?.[sk.id];
    if (unlocked) {
      audioEngine.equip();
      onUpdateState((prev) => ({
        ...prev,
        equippedSkins: { ...(prev.equippedSkins || {}), [sk.heroId]: sk.id },
      }));
      return;
    }
    if (payWith === 'coins') {
      if (state.coins < sk.unlockCostCoins) return;
      audioEngine.levelUp();
      onUpdateState((prev) => ({
        ...prev,
        coins: prev.coins - sk.unlockCostCoins,
        unlockedSkins: { ...(prev.unlockedSkins || {}), [sk.id]: true },
        equippedSkins: { ...(prev.equippedSkins || {}), [sk.heroId]: sk.id },
      }));
      return;
    }
    if (payWith === 'diamonds') {
      if ((state.diamonds || 0) < sk.unlockCostDiamonds) return;
      audioEngine.levelUp();
      onUpdateState((prev) => ({
        ...prev,
        diamonds: Math.max(0, (prev.diamonds || 0) - sk.unlockCostDiamonds),
        unlockedSkins: { ...(prev.unlockedSkins || {}), [sk.id]: true },
        equippedSkins: { ...(prev.equippedSkins || {}), [sk.heroId]: sk.id },
      }));
    }
  };

  const getEquippedGearSkinMap = (kind: GearSkinKind): Record<string, string> => {
    if (kind === 'vehicle') return state.equippedVehicleSkins || {};
    if (kind === 'shield') return state.equippedShieldSkins || {};
    return state.equippedGunSkins || {};
  };

  const setEquippedGearSkinInPrev = (prev: PersistentState, kind: GearSkinKind, itemId: string, skinId: string): PersistentState => {
    if (kind === 'vehicle') {
      return { ...prev, equippedVehicleSkins: { ...(prev.equippedVehicleSkins || {}), [itemId]: skinId } };
    }
    if (kind === 'shield') {
      return { ...prev, equippedShieldSkins: { ...(prev.equippedShieldSkins || {}), [itemId]: skinId } };
    }
    return { ...prev, equippedGunSkins: { ...(prev.equippedGunSkins || {}), [itemId]: skinId } };
  };

  const handleGearSkinAction = (sk: GearSkinConfig, payWith?: 'coins' | 'diamonds') => {
    const unlocked = !!state.unlockedGearSkins?.[sk.id];
    if (unlocked) {
      audioEngine.equip();
      onUpdateState((prev) => setEquippedGearSkinInPrev(prev, sk.kind, sk.itemId, sk.id));
      return;
    }
    if (payWith === 'coins') {
      if (state.coins < sk.unlockCostCoins) return;
      audioEngine.upgrade();
      onUpdateState((prev) => ({
        ...setEquippedGearSkinInPrev(prev, sk.kind, sk.itemId, sk.id),
        coins: prev.coins - sk.unlockCostCoins,
        unlockedGearSkins: { ...(prev.unlockedGearSkins || {}), [sk.id]: true },
      }));
      return;
    }
    if (payWith === 'diamonds') {
      if ((state.diamonds || 0) < sk.unlockCostDiamonds) return;
      audioEngine.upgrade();
      onUpdateState((prev) => ({
        ...setEquippedGearSkinInPrev(prev, sk.kind, sk.itemId, sk.id),
        diamonds: Math.max(0, (prev.diamonds || 0) - sk.unlockCostDiamonds),
        unlockedGearSkins: { ...(prev.unlockedGearSkins || {}), [sk.id]: true },
      }));
    }
  };

  const renderGearSkinSelector = (kind: GearSkinKind, itemId: string, itemUnlocked: boolean) => {
    const skins = getGearSkins(kind, itemId);
    const activeSkinId = getEquippedGearSkinMap(kind)[itemId] || 'default';
    const activeSkin = getGearSkinById(activeSkinId);
    const formatGearBuff = (sk: GearSkinConfig) => {
      const parts: string[] = [];
      if (sk.hpBonus > 0) parts.push(`+${sk.hpBonus} HP`);
      if (sk.dmgPctBonus > 0) parts.push(`+${Math.round(sk.dmgPctBonus * 100)}% ST`);
      if (sk.speedBonus > 0) parts.push(`+${sk.speedBonus} Tốc`);
      if (sk.fireRatePctBonus > 0) parts.push(`+${Math.round(sk.fireRatePctBonus * 100)}% Bắn`);
      if (sk.critBonus > 0) parts.push(`+${Math.round(sk.critBonus * 100)}% CM`);
      if (sk.armorBonus > 0) parts.push(`+${Math.round(sk.armorBonus * 100)}% Giáp`);
      if (sk.reflectBonus > 0) parts.push(`+x${sk.reflectBonus} Phản`);
      return parts.join(' · ');
    };

    return (
      <div className="bg-[#121916] border border-[#ffd43b]/30 rounded p-2 space-y-1.5">
        <div className="flex items-center justify-between gap-1 text-[10px]">
          <span className="font-bold text-[#ffd43b]">SKIN VIP (3 MẪU · BUFF CHỈ SỐ)</span>
          <span className="font-bold truncate max-w-[140px]" style={{ color: activeSkin ? activeSkin.badgeColor : '#adb5bd' }}>
            {activeSkin ? activeSkin.name : 'Mặc Định'}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => {
              audioEngine.uiClick();
              onUpdateState((prev) => setEquippedGearSkinInPrev(prev, kind, itemId, 'default'));
            }}
            className={`px-2 py-1 rounded border text-[10px] font-bold text-left cursor-pointer ${
              activeSkinId === 'default'
                ? 'bg-[#ffd43b] text-[#111412] border-white'
                : 'bg-[#1a221d] text-[#c7d6c8] border-white/15 hover:border-white/35'
            }`}
          >
            <div>Mặc Định</div>
            <div className="text-[9px] opacity-80">Nguyên bản</div>
          </button>
          {skins.map((sk) => {
            const unl = !!state.unlockedGearSkins?.[sk.id];
            const eq = activeSkinId === sk.id;
            return (
              <div
                key={sk.id}
                className={`rounded border p-1.5 flex flex-col justify-between gap-1 ${
                  eq
                    ? 'bg-[#2a2214] border-white ring-1 ring-[#ffd43b]'
                    : unl
                    ? 'bg-[#1a1f28] border-white/25'
                    : 'bg-[#14171c] border-white/10'
                }`}
              >
                <div className="flex items-center gap-1 min-w-0">
                  <span
                    className="inline-block w-2.5 h-2.5 rounded-full shrink-0 border border-white/60"
                    style={{ backgroundColor: sk.primaryColor, boxShadow: `0 0 6px ${sk.glowColor}` }}
                  />
                  <span className="text-[10px] font-bold truncate" style={{ color: sk.badgeColor }}>
                    T{sk.tier} · {sk.name.split(' · ')[0]}
                  </span>
                </div>
                <div className="text-[9px] font-mono-num text-[#8ce99a] leading-tight line-clamp-2">
                  {formatGearBuff(sk)}
                </div>
                {unl ? (
                  <button
                    type="button"
                    onClick={() => handleGearSkinAction(sk)}
                    className={`w-full py-0.5 rounded text-[9px] font-bold cursor-pointer ${
                      eq ? 'bg-[#51cf66] text-[#111412]' : 'bg-[#2b4032] text-white hover:bg-[#3b5944]'
                    }`}
                  >
                    {eq ? '✓ Đang dùng' : 'Trang bị'}
                  </button>
                ) : !itemUnlocked ? (
                  <div className="text-[9px] text-center text-[#868e96] py-0.5">Mua món để nâng</div>
                ) : (
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      disabled={state.coins < sk.unlockCostCoins}
                      onClick={() => handleGearSkinAction(sk, 'coins')}
                      className="py-0.5 px-1 rounded bg-[#fab005] disabled:bg-[#2c3035] disabled:text-[#6c757d] text-[#111412] text-[9px] font-bold font-mono-num cursor-pointer disabled:cursor-not-allowed truncate"
                      title={`Mở khóa bằng ${sk.unlockCostCoins.toLocaleString()} Xu`}
                    >
                      {(sk.unlockCostCoins / 1000).toFixed(0)}k Xu
                    </button>
                    <button
                      type="button"
                      disabled={(state.diamonds || 0) < sk.unlockCostDiamonds}
                      onClick={() => handleGearSkinAction(sk, 'diamonds')}
                      className="py-0.5 px-1 rounded bg-[#22b8cf] disabled:bg-[#2c3035] disabled:text-[#6c757d] text-[#111412] text-[9px] font-bold font-mono-num cursor-pointer disabled:cursor-not-allowed truncate"
                      title={`Mở khóa bằng ${sk.unlockCostDiamonds} Kim Cương`}
                    >
                      {sk.unlockCostDiamonds}💎
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-40 flex items-center justify-center p-2.5 sm:p-5">
      <div className="w-full max-w-6xl max-h-[92vh] vip-glass-card border border-white/15 shadow-[0_25px_75px_rgba(0,0,0,0.88)] rounded-2xl p-4 sm:p-5 flex flex-col gap-3.5 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div className="min-w-0 max-w-2xl">
            <h2 className="font-arcade text-lg sm:text-2xl font-black text-[#ffd43b] tracking-wider flex items-center gap-2">
              <span>
                {mode === 'admin'
                  ? 'ADMIN · QUẢN LÝ TÀI KHOẢN & BÁN ACC'
                  : mode === 'hero'
                  ? `Nhân Vật & Trang Bị Cận Cảnh (${curHero.name})`
                  : mode === 'gun'
                  ? `Kho Vũ Khí (${GUNS.length} Loại · Cầm 2 Súng & Lắp Xe)`
                  : mode === 'car'
                  ? `Garage Xe Chiến Đấu (${VEHICLES.length} Xe)`
                  : mode === 'attachments'
                  ? `Trang Bị Cận Chiến & Phòng Thủ Xe (${VEHICLE_ATTACHMENTS.length} Món)`
                  : mode === 'wings'
                  ? `Cửa Hàng Cánh Nhân Vật (${WINGS.length} Đôi Cánh)`
                  : `Kho Khiên Phòng Thủ (${SHIELDS.length} Loại)`}
              </span>
            </h2>
            <p className="text-[11.5px] sm:text-xs text-[#b8c9b9] mt-0.5 line-clamp-2">
              {mode === 'admin'
                ? 'Xem toàn bộ tài khoản đã đăng nhập, tặng tiền, tặng nhân vật/súng/xe tăng và bán/bàn giao tài khoản cho người mua.'
                : mode === 'hero'
                ? 'Xem nhân vật phóng đại cận cảnh trước mắt để gắn súng, vũ khí cận chiến, khiên, giáp và mở khóa Phase 2.'
                : mode === 'gun'
                ? 'Trang bị 2 súng cầm tay, mở khóa 3 chiêu riêng cho từng súng và lắp trực tiếp vào các ô súng trên xe (tự bắn 100% uy lực).'
                : mode === 'car'
                ? 'Xe đang chọn nằm ngay trên đầu Garage với các ô trống thật để gắn súng từ kho, tháp pháo và cưa phòng thủ.'
                : mode === 'attachments'
                ? 'Gắn máy cưa, dây thép gai, mũi gai đâm, lưới điện Tesla và lưỡi liềm xoay quanh xe để chặn quái áp sát.'
                : mode === 'wings'
                ? 'Mua và đeo 20 đôi cánh từ Thường đến Chí Tôn — tăng HP, Sát Thương, Tốc Độ và Giáp trực tiếp cho nhân vật!'
                : 'Mua và nâng cấp 4 chỉ số (Cấp, Giáp %, Máu, Phản Đòn) cho 10 loại khiên đến Khiên Ass Dark.'}
            </p>
            {onChangeMode && (
              <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {(
                  [
                    { id: 'hero', label: 'Nhân Vật', Icon: User },
                    { id: 'wings', label: 'Cánh (20)', Icon: Feather },
                    { id: 'gun', label: 'Kho Súng', Icon: Crosshair },
                    { id: 'car', label: 'Garage Xe', Icon: Car },
                    { id: 'attachments', label: 'Trang Bị Xe', Icon: Wrench },
                    { id: 'shield', label: 'Kho Khiên', Icon: Shield },
                    { id: 'admin', label: isAdminUnlocked ? 'ADMIN [MỞ]' : 'ADMIN', Icon: isAdminUnlocked ? Crown : Lock },
                  ] as Array<{ id: Exclude<ShopMode, null>; label: string; Icon: React.ComponentType<{ className?: string }> }>
                ).map((t) => {
                  const isActive = mode === t.id;
                  const isAdmin = t.id === 'admin';
                  const TabIcon = t.Icon;
                  return (
                    <button
                      key={t.id}
                      onClick={() => {
                        audioEngine.uiClick();
                        onChangeMode(t.id);
                      }}
                      className={`px-3 py-1.5 min-h-[36px] text-xs font-bold rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 border ${
                        isActive
                          ? isAdmin
                            ? 'bg-gradient-to-r from-[#ff4d6d] to-[#e03131] text-white border-[#ff8787] shadow-[0_0_15px_rgba(255,77,109,0.4)]'
                            : 'bg-gradient-to-r from-[#ffd43b] to-[#f59f00] text-[#090d0f] border-[#ffe066] shadow-[0_0_15px_rgba(255,212,59,0.35)]'
                          : isAdmin && isAdminUnlocked
                          ? 'bg-[#3b1523]/70 text-[#ffd43b] border-[#ff4d6d]/45 hover:bg-[#4d1c2e]'
                          : 'bg-black/35 text-[#c7d6c8] border-white/10 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <TabIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
                {!isAdminUnlocked ? (
                  <form onSubmit={handleHeaderAdminUnlock} className="flex items-center gap-1 ml-1.5 shrink-0">
                    <div className="relative">
                      <KeyRound className="w-3 h-3 text-[#ffd43b] absolute left-2.5 top-2.5" />
                      <input
                        type="password"
                        value={headerAdminCode}
                        onChange={(e) => setHeaderAdminCode(e.target.value)}
                        placeholder="Mã Admin..."
                        className="w-28 sm:w-32 bg-black/45 border border-[#ff4d6d]/55 focus:border-[#ffd43b] rounded-lg py-1.5 pl-7 pr-2 text-[11px] text-white focus:outline-none placeholder:text-[#869689]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-2.5 py-1.5 min-h-[34px] rounded-lg bg-gradient-to-b from-[#ff4d6d] to-[#d93856] hover:brightness-110 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shadow-sm"
                    >
                      <Lock className="w-3 h-3" />
                      <span>Mở</span>
                    </button>
                  </form>
                ) : (
                  <span className="px-2.5 py-1 rounded-lg bg-[#2b8a3e]/30 border border-[#51cf66]/50 text-[10px] font-bold text-[#8ce99a] flex items-center gap-1 whitespace-nowrap shrink-0">
                    <Crown className="w-3 h-3 text-[#ffd43b]" />
                    <span>Quyền Admin</span>
                  </span>
                )}
              </div>
            )}
            {mode === 'gun' && (
              <div className="mt-2 flex flex-wrap items-center gap-2.5 text-[11px] font-mono-num tabular-nums text-[#a9bca9]">
                <span>
                  Súng 1: <strong className="text-[#8ce99a] font-bold">{currentGun ? currentGun.name : 'Trống'}</strong>
                </span>
                <span className="opacity-40" aria-hidden="true">·</span>
                <span>
                  Súng 2: <strong className="text-[#a5d8ff] font-bold">{secondaryGun ? secondaryGun.name : 'Chưa gắn'}</strong>
                </span>
                <span className="opacity-40" aria-hidden="true">·</span>
                <span>
                  Xe: <strong className="text-[#ffd43b] font-bold">{equippedVehStats.veh.name} ({equippedVehStats.veh.weaponSlotsCount} ô)</strong>
                </span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            {(mode === 'car' || mode === 'hero') && (
              <button
                onClick={() => {
                  if (mode === 'hero') {
                    audioEngine.uiClick();
                    setHeroPreviewDir((cur) => DIR_ORDER[(DIR_ORDER.indexOf(cur) + 1) % DIR_ORDER.length]);
                  } else {
                    cyclePreviewDir();
                  }
                }}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-black/40 border border-white/10 hover:border-[#ffd43b]/50 text-[#d8f5a2] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5 text-[#ffd43b]" />
                <span>{DIR_LABELS[mode === 'hero' ? heroPreviewDir : previewDir]}</span>
              </button>
            )}
            <div className="bg-cyan-950/40 border border-cyan-500/40 px-2.5 py-1.5 rounded-xl flex items-center gap-1.5 text-xs sm:text-sm tabular-nums shadow-sm">
              <Diamond className="w-3.5 h-3.5 text-[#00f0ff]" />
              <span className="font-mono-num text-[#66d9e8] font-bold">{(state.diamonds || 0).toLocaleString()}</span>
            </div>
            <div className="bg-amber-950/40 border border-amber-500/40 px-3 py-1.5 rounded-xl flex items-center gap-1.5 text-xs sm:text-sm tabular-nums shadow-sm">
              <span className="inline-block w-3.5 h-3.5 rounded-full bg-gradient-to-tr from-[#f59f00] to-[#ffd43b] border border-amber-300" />
              <span className="font-mono-num text-[#ffd43b] font-bold">{state.coins.toLocaleString()}</span>
            </div>
            <button
              onClick={onClose}
              className="min-h-[38px] px-4 py-1.5 rounded-xl bg-gradient-to-b from-[#e03131] to-[#c92a2a] hover:brightness-110 text-white text-xs sm:text-sm font-black whitespace-nowrap transition-all cursor-pointer shadow-md"
            >
              ĐÓNG
            </button>
          </div>
        </div>

        {noticeMsg && (
          <div className="bg-[#3d171c] border border-[#ff6b6b] text-[#ffe3e3] px-3 py-2 rounded text-xs font-bold flex items-center justify-between gap-2 shrink-0">
            <span className="flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-[#ff8787] shrink-0" />
              <span>{noticeMsg}</span>
            </span>
            <button onClick={() => setNoticeMsg(null)} className="text-[11px] underline cursor-pointer">
              Ẩn
            </button>
          </div>
        )}

        {mode !== 'admin' && (
          <div className="space-y-2">
            <LoadoutPresetsBar state={state} onUpdateState={onUpdateState} variant="compact" />
            <VehicleWeaponFusionLab state={state} onUpdateState={onUpdateState} variant="compact" />
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 overflow-y-auto custom-scroll pr-1">
          {mode === 'admin' ? (
            <AdminPanel
              isAdminUnlocked={isAdminUnlocked}
              onSetAdminUnlocked={(v) => onSetAdminUnlocked?.(v)}
              activeAccountSession={activeAccountSession}
              onUpdateActiveState={onUpdateState}
            />
          ) : mode === 'hero' ? (
            <>
              {/* Close-up Giant Character Showcase + Direct Hand/Melee/Shield/Armor Slots */}
              <div className="col-span-full grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-5 pixel-panel p-4 bg-[#1c2620] border-2 border-[#ffd43b]/45 flex flex-col justify-between gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-bold text-[#9cb09e]">
                        {curHeroSkin ? curHeroSkin.title : curHero.title}
                      </div>
                      <h3 className="font-arcade text-xl font-bold text-white flex items-center gap-2">
                        <span>{curHero.name}</span>
                        <span
                          className="text-[10px] font-mono-num px-1.5 py-0.5 rounded border border-white/25"
                          style={{
                            backgroundColor: curHeroSkin ? curHeroSkin.badgeColor : '#2b352d',
                            color: curHeroSkin ? '#111412' : '#d8e6da',
                          }}
                        >
                          {curHeroSkin ? 'CHIẾN THẦN NAM VIP' : 'NAM GỐC'}
                        </span>
                      </h3>
                    </div>
                    <div className="font-mono-num text-xs font-bold px-2.5 py-1 rounded bg-[#131915] border border-[#ffd43b]/40 text-[#ffd43b]">
                      {curHeroUnlocked ? `★ ${curHeroStars}/5 SAO` : 'CHƯA MỞ'}
                    </div>
                  </div>

                  {/* Huge Character Close-up Canvas */}
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const data = e.dataTransfer.getData('text/plain');
                      if (data.startsWith('hero:')) {
                        audioEngine.uiClick();
                        selectHero(data.replace('hero:', '') as HeroId);
                      }
                    }}
                    className="w-full py-2 bg-[#121814] border-2 border-[#0e120f] rounded flex flex-col items-center justify-center relative cursor-pointer"
                  >
                    <HeroCloseUpPreviewCanvas
                      heroId={curHero.id}
                      stars={curHeroStars}
                      dir={heroPreviewDir}
                      stance={heroPreviewStance}
                      gunId={hasPrimaryGun ? state.equippedGunId : 'none'}
                      gunSkinId={hasPrimaryGun && state.equippedGunId !== 'none' ? state.equippedGunSkins?.[state.equippedGunId] || 'default' : 'default'}
                      gunStars={hasPrimaryGun && state.equippedGunId !== 'none' ? state.gunStars?.[state.equippedGunId] || 0 : 0}
                      secondaryGunId={secondaryGun ? secondaryGun.id : 'none'}
                      secondaryGunSkinId={secondaryGun ? state.equippedGunSkins?.[secondaryGun.id] || 'default' : 'default'}
                      secondaryGunStars={secondaryGun ? state.gunStars?.[secondaryGun.id] || 0 : 0}
                      meleeId={equippedMeleeId}
                      meleeSkinId={equippedMeleeId !== 'hero_blade' ? state.equippedGunSkins?.[equippedMeleeId] || 'default' : 'default'}
                      meleeStars={equippedMeleeId !== 'hero_blade' ? state.gunStars?.[equippedMeleeId] || 0 : 0}
                      shieldId={state.equippedShieldId}
                      shieldSkinId={state.equippedShieldId !== 'none' ? state.equippedShieldSkins?.[state.equippedShieldId] || 'default' : 'default'}
                      armorId={state.equippedArmorId}
                      forgeLv={curHeroForgeLv}
                      gunForgeLv={hasPrimaryGun && state.equippedGunId !== 'none' ? state.forgedGuns?.[state.equippedGunId] || 0 : 0}
                      shieldForgeLv={curShieldForgeLv}
                      skinId={state.equippedSkins?.[curHero.id] || 'default'}
                      wingId={state.equippedWingId}
                      equippedHeroArmorPieces={state.equippedHeroArmorPieces}
                      darkWings={curHero.id === 'abyss_sovereign' && !!state.darkCosmetics?.shadowWingsEnabled}
                      darkAura={curHero.id === 'abyss_sovereign' && !!state.darkCosmetics?.darkAuraEnabled}
                      width={260}
                      height={228}
                    />
                    <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5 px-2 pb-1">
                      {(
                        [
                          { id: 'gun', label: 'Thế [1] Súng' },
                          { id: 'sword', label: 'Thế [2] Cận Chiến' },
                          { id: 'shield', label: 'Thế [3] Khiên' },
                        ] as Array<{ id: WeaponStance; label: string }>
                      ).map((stBtn) => (
                        <button
                          key={stBtn.id}
                          onClick={() => {
                            audioEngine.uiClick();
                            setHeroPreviewStance(stBtn.id);
                          }}
                          className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer transition-colors ${
                            heroPreviewStance === stBtn.id
                              ? 'bg-[#ffd43b] text-[#111412]'
                              : 'bg-[#212b24] text-[#c7d6c8] hover:bg-[#2c3a30]'
                          }`}
                        >
                          {stBtn.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Hero Quick Switcher */}
                  <div>
                    <div className="text-[11px] font-bold text-[#9cb09e] mb-1.5">CHỌN TƯỚNG HIỂN THỊ</div>
                    <div className="grid grid-cols-4 sm:grid-cols-7 lg:grid-cols-4 gap-1.5">
                      {HEROES.map((h) => {
                        const sel = state.selectedHeroId === h.id;
                        const unl = !!state.unlockedHeroes?.[h.id];
                        return (
                          <button
                            key={h.id}
                            draggable
                            onDragStart={(ev) => ev.dataTransfer.setData('text/plain', 'hero:' + h.id)}
                            onClick={() => selectHero(h.id)}
                            className={`px-2 py-1.5 rounded border text-[10px] font-bold truncate cursor-pointer ${
                              sel
                                ? 'bg-[#ffd43b] text-[#111412] border-white'
                                : unl
                                ? 'bg-[#222d26] text-[#e8f5e9] border-white/15 hover:border-white/40'
                                : 'bg-[#171c19] text-[#7c8a7e] border-white/10'
                            }`}
                            title={h.name}
                          >
                            {h.name.split(' ')[0]}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Phase 2 (Thức Tỉnh II) Unlock per Hero — Skin purchasing removed per user request */}
                  {(() => {
                    const p2Meta = HERO_PHASE2_COSTS[curHero.id];
                    const p2Unlocked = !!state.unlockedHeroPhase2?.[curHero.id];
                    const activeWing = getWingById(state.equippedWingId);
                    return (
                      <div className="bg-[#161a24] border-2 border-[#ffd43b]/55 rounded p-2.5 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-bold">
                          <span style={{ color: p2Meta.color }}>⚡ PHASE 2: {p2Meta.title}</span>
                          <span className={`px-1.5 py-0.5 rounded text-[9px] ${p2Unlocked ? 'bg-[#51cf66] text-[#111412]' : 'bg-black/50 text-[#ffd43b]'}`}>
                            {p2Unlocked ? 'ĐÃ MỞ KHÓA' : 'CHƯA MUA'}
                          </span>
                        </div>
                        <div className="text-[10.5px] text-[#dce8de] leading-snug">
                          {p2Meta.desc}
                        </div>
                        {p2Unlocked ? (
                          <div className="w-full py-1.5 px-2 rounded bg-[#1b3a24] border border-[#51cf66]/60 text-[#8ce99a] text-[10.5px] font-bold text-center">
                            ✓ Sẵn sàng: Khi chết trong trận sẽ bay lên lóe sáng nổ tung → hóa {p2Meta.title}!
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              disabled={state.coins < p2Meta.coins}
                              onClick={() => {
                                audioEngine.gachaWin(true);
                                onUpdateState((prev) => ({
                                  ...prev,
                                  coins: prev.coins - p2Meta.coins,
                                  unlockedHeroPhase2: { ...(prev.unlockedHeroPhase2 || {}), [curHero.id]: true },
                                }));
                              }}
                              className="py-1.5 px-2 rounded bg-[#fab005] disabled:bg-[#2a2e35] disabled:text-[#6c757d] text-[#111412] text-[10.5px] font-bold font-mono-num cursor-pointer disabled:cursor-not-allowed"
                            >
                              Mua {p2Meta.coins.toLocaleString()} Xu
                            </button>
                            <button
                              disabled={(state.diamonds || 0) < p2Meta.diamonds}
                              onClick={() => {
                                audioEngine.gachaWin(true);
                                onUpdateState((prev) => ({
                                  ...prev,
                                  diamonds: (prev.diamonds || 0) - p2Meta.diamonds,
                                  unlockedHeroPhase2: { ...(prev.unlockedHeroPhase2 || {}), [curHero.id]: true },
                                }));
                              }}
                              className="py-1.5 px-2 rounded bg-[#22b8cf] disabled:bg-[#2a2e35] disabled:text-[#6c757d] text-[#111412] text-[10.5px] font-bold font-mono-num cursor-pointer disabled:cursor-not-allowed inline-flex items-center justify-center gap-1"
                            >
                              <span>Mua {p2Meta.diamonds}</span>
                              <Diamond className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                        <div className="pt-1 border-t border-white/10 flex items-center justify-between text-[10px]">
                          <span className="text-[#c8d8ca]">
                            Cánh đang đeo: <strong className="text-[#74c0fc]">{activeWing ? activeWing.name : 'Chưa đeo cánh'}</strong>
                          </span>
                          {onChangeMode && (
                            <button
                              onClick={() => { audioEngine.uiClick(); onChangeMode('wings'); }}
                              className="px-2 py-0.5 rounded bg-[#364fc7] hover:bg-[#4263eb] text-white font-bold cursor-pointer"
                            >
                              Chọn Cánh →
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Stats & Star Upgrade CTA */}
                  <div className="space-y-2">
                    <div className="grid grid-cols-4 gap-1.5 text-center font-mono-num text-xs">
                      <div className="bg-[#141b16] rounded p-1.5 border border-white/10">
                        <div className="text-[10px] text-[#9cb09e]">HP</div>
                        <div className="font-bold text-[#ff8787]">{curHeroComputed.maxHp}</div>
                      </div>
                      <div className="bg-[#141b16] rounded p-1.5 border border-white/10">
                        <div className="text-[10px] text-[#9cb09e]">Tốc</div>
                        <div className="font-bold text-[#74c0fc]">{curHeroComputed.speed}</div>
                      </div>
                      <div className="bg-[#141b16] rounded p-1.5 border border-white/10">
                        <div className="text-[10px] text-[#9cb09e]">ST</div>
                        <div className="font-bold text-[#ffd43b]">{curHeroComputed.baseDmg}</div>
                      </div>
                      <div className="bg-[#141b16] rounded p-1.5 border border-white/10">
                        <div className="text-[10px] text-[#9cb09e]">Giáp</div>
                        <div className="font-bold text-[#69db7c]">{Math.round(curHeroComputed.armorPct * 100)}%</div>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        if (!curHeroUnlocked) {
                          if (state.coins < curHero.unlockCost) return;
                          audioEngine.upgrade();
                          onUpdateState((prev) => ({
                            ...prev,
                            coins: prev.coins - curHero.unlockCost,
                            unlockedHeroes: { ...prev.unlockedHeroes, [curHero.id]: true },
                          }));
                        } else if (curHeroStars < 5 && state.coins >= curHeroUpgradeCost) {
                          audioEngine.upgrade();
                          onUpdateState((prev) => ({
                            ...prev,
                            coins: prev.coins - curHeroUpgradeCost,
                            heroStars: { ...prev.heroStars, [curHero.id]: curHeroStars + 1 },
                          }));
                        }
                      }}
                      disabled={
                        curHeroUnlocked
                          ? curHeroStars >= 5 || state.coins < curHeroUpgradeCost
                          : state.coins < curHero.unlockCost
                      }
                      className="pixel-btn min-h-[40px] w-full py-2 px-3 bg-[#fab005] text-[#111412] font-bold text-xs font-mono-num"
                    >
                      {!curHeroUnlocked
                        ? `MỞ KHÓA TƯỚNG (${curHero.unlockCost.toLocaleString()} XU)`
                        : curHeroStars >= 5
                        ? 'ĐÃ ĐẠT TỐI ĐA 5★'
                        : `NÂNG SAO LÊN ${curHeroStars + 1}★ (${curHeroUpgradeCost.toLocaleString()} XU)`}
                    </button>
                  </div>
                </div>

                {/* Right Column: Direct Hand Guns, Melee Weapon, Shield & Boss Armor Loadout */}
                <div className="lg:col-span-7 flex flex-col gap-3">
                  {/* 1. Primary & Secondary Hand Guns */}
                  <div className="pixel-panel p-3.5 bg-[#1a241e] border border-[#ffd43b]/35 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-arcade text-sm font-bold text-[#ffd43b]">
                        1. GẮN SÚNG LÊN HAI TAY NHÂN VẬT
                      </h4>
                      <span className="text-[11px] text-[#c2d4c5] font-mono-num">
                        Tay Phải: <strong className="text-[#69db7c]">{currentGun ? currentGun.name : 'Trống'}</strong> · Tay Trái:{' '}
                        <strong className="text-[#a5d8ff]">{secondaryGun ? secondaryGun.name : 'Trống'}</strong>
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto custom-scroll pr-1">
                      {GUNS.map((g) => {
                        const unl = !!state.unlockedGuns?.[g.id];
                        const owned = getGunOwnedCount(state, g.id);
                        const rem = getGunRemainingCount(state, g.id);
                        const wrongHero = !!g.heroRestricted && g.heroRestricted !== state.selectedHeroId;
                        const isMain = state.equippedGunId === g.id;
                        const isSec = state.secondaryGunId === g.id;
                        return (
                          <div
                            key={g.id}
                            className={`rounded border p-2 flex items-center justify-between gap-2 ${
                              isMain
                                ? 'bg-[#1f3a29] border-[#51cf66]'
                                : isSec
                                ? 'bg-[#261b3a] border-[#b197fc]'
                                : unl
                                ? 'bg-[#141b16] border-white/15'
                                : 'bg-[#111512] border-white/5 opacity-60'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <GunPreviewCanvas
                                gunId={g.id}
                                skinId={state.equippedGunSkins?.[g.id] || 'default'}
                                stars={state.gunStars?.[g.id] || 0}
                                scale={1.7}
                                width={48}
                                height={34}
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-white truncate">{g.name}</div>
                                <div className="text-[10px] font-mono-num text-[#9cb09e]">
                                  {unl ? `Có x${owned} · Còn ${rem}` : `${g.unlockCost.toLocaleString()} XU`}
                                </div>
                              </div>
                            </div>
                            {unl && !wrongHero ? (
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  onClick={() => {
                                    setHeroPreviewStance('gun');
                                    buyOrEquipGun(g.id, 0);
                                  }}
                                  className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                                    isMain
                                      ? 'bg-[#51cf66] text-[#111412]'
                                      : rem > 0
                                      ? 'bg-[#4dabf7] text-[#111412]'
                                      : 'bg-[#2a312c] text-[#868e96]'
                                  }`}
                                >
                                  {isMain ? '✓ Tay 1' : 'Tay 1'}
                                </button>
                                <button
                                  onClick={() => {
                                    setHeroPreviewStance('gun');
                                    toggleSecondaryGun(g.id);
                                  }}
                                  className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                                    isSec
                                      ? 'bg-[#9c36b5] text-white'
                                      : rem > 0
                                      ? 'bg-[#2b4032] text-[#a5d8ff]'
                                      : 'bg-[#212529] text-[#6c757d]'
                                  }`}
                                >
                                  {isSec ? 'Gỡ 2' : 'Tay 2'}
                                </button>
                              </div>
                            ) : (
                              <span className="text-[10px] text-[#868e96] shrink-0">
                                {wrongHero ? 'Riêng Abyss' : 'Chưa mua'}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* 2. Melee Weapon Slot */}
                  <div className="pixel-panel p-3.5 bg-[#231920] border border-[#ff6b8b]/40 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-arcade text-sm font-bold text-[#ff8787]">
                        2. VŨ KHÍ CẬN CHIẾN (THẾ [2] KIẾM / CẬN CHIẾN)
                      </h4>
                      <span className="text-[11px] font-bold text-[#ffd43b]">
                        {equippedMeleeId === 'hero_blade'
                          ? 'Kiếm Chiến Thần'
                          : getGunById(equippedMeleeId).name}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <button
                        onClick={() => {
                          setHeroPreviewStance('sword');
                          equipMeleeWeapon('hero_blade');
                        }}
                        className={`rounded border p-2.5 text-left cursor-pointer transition-colors ${
                          equippedMeleeId === 'hero_blade'
                            ? 'bg-[#3b1c26] border-[#ff6b8b] ring-1 ring-[#ff8787]'
                            : 'bg-[#171216] border-white/15 hover:border-white/35'
                        }`}
                      >
                        <div className="text-xs font-bold text-white">Kiếm Chiến Thần</div>
                        <div className="text-[10px] text-[#c8d8ca] mt-0.5">
                          Vung kiếm chém vòng cung &amp; chém nát đạn địch
                        </div>
                        <div className="text-[10px] font-bold text-[#69db7c] mt-1">
                          {equippedMeleeId === 'hero_blade' ? '✓ ĐANG CẦM' : 'CHỌN CẦM'}
                        </div>
                      </button>

                      {meleeWeaponOptions.map((mw) => {
                        const unl = !!state.unlockedGuns?.[mw.id];
                        const eq = equippedMeleeId === mw.id;
                        const rem = getGunRemainingCount(state, mw.id);
                        return (
                          <button
                            key={mw.id}
                            disabled={!unl}
                            onClick={() => {
                              setHeroPreviewStance('sword');
                              equipMeleeWeapon(mw.id);
                            }}
                            className={`rounded border p-2.5 text-left transition-colors ${
                              eq
                                ? 'bg-[#19333a] border-[#00f0ff] ring-1 ring-[#66d9e8] cursor-pointer'
                                : unl
                                ? 'bg-[#151c20] border-white/15 hover:border-white/40 cursor-pointer'
                                : 'bg-[#111517] border-white/5 opacity-60 cursor-not-allowed'
                            }`}
                          >
                            <div className="text-xs font-bold text-white truncate">{mw.name}</div>
                            <div className="text-[10px] text-[#b7d1d9] mt-0.5 line-clamp-2">{mw.tag}</div>
                            <div className="text-[10px] font-bold mt-1 font-mono-num" style={{ color: eq ? '#69db7c' : '#ffd43b' }}>
                              {eq ? '✓ ĐANG CẦM (GỠ)' : unl ? `CHỌN (Còn ${rem})` : `MUA Ở KHO SÚNG (${mw.unlockCost.toLocaleString()})`}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 3. Shield & Boss Armor Slots */}
                  <div className="pixel-panel p-3.5 bg-[#182422] border border-[#20c997]/40 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-arcade text-sm font-bold text-[#63e6be]">
                        3. KHIÊN BẢO VỆ (THẾ [3]) &amp; GIÁP BOSS
                      </h4>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 max-h-36 overflow-y-auto custom-scroll pr-1">
                      {SHIELDS.map((sh) => {
                        const unl = !!state.unlockedShields?.[sh.id];
                        const eq = state.equippedShieldId === sh.id;
                        return (
                          <button
                            key={sh.id}
                            disabled={!unl}
                            onClick={() => {
                              setHeroPreviewStance('shield');
                              buyOrEquipShield(sh.id, 0);
                            }}
                            className={`rounded border p-1.5 flex flex-col items-center gap-1 text-center ${
                              eq
                                ? 'bg-[#193b32] border-[#38d9a9] cursor-pointer'
                                : unl
                                ? 'bg-[#131c19] border-white/15 hover:border-white/35 cursor-pointer'
                                : 'bg-[#101513] border-white/5 opacity-55 cursor-not-allowed'
                            }`}
                          >
                            <ShieldPreviewCanvas
                              shieldId={sh.id}
                              skinId={state.equippedShieldSkins?.[sh.id] || 'default'}
                              scale={2.0}
                              width={44}
                              height={34}
                            />
                            <div className="text-[10px] font-bold text-white truncate w-full">{sh.name}</div>
                            <div className="text-[9px] font-mono-num text-[#63e6be]">
                              {eq ? '✓ Đeo' : unl ? 'Chọn' : 'Khóa'}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="border-t border-white/10 pt-2">
                      <div className="text-[11px] font-bold text-[#e599f7] mb-1.5">Giáp Boss Đeo Trên Người</div>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          onClick={() => equipBossArmor('none')}
                          className={`px-2.5 py-1 rounded border text-[11px] font-bold cursor-pointer ${
                            state.equippedArmorId === 'none'
                              ? 'bg-[#ffd43b] text-[#111412] border-white'
                              : 'bg-[#151a17] text-[#c2d1c4] border-white/15'
                          }`}
                        >
                          Không mặc giáp
                        </button>
                        {BOSS_ARMORS.map((arm) => {
                          const unl = !!state.unlockedArmors?.[arm.id];
                          const eq = state.equippedArmorId === arm.id;
                          return (
                            <button
                              key={arm.id}
                              disabled={!unl}
                              onClick={() => equipBossArmor(arm.id)}
                              className={`px-2.5 py-1 rounded border text-[11px] font-bold ${
                                eq
                                  ? 'bg-[#7048e8] text-white border-white cursor-pointer'
                                  : unl
                                  ? 'bg-[#1c1626] text-[#e599f7] border-[#7048e8]/40 cursor-pointer hover:border-[#e599f7]'
                                  : 'bg-[#121417] text-[#6c757d] border-white/5 opacity-55 cursor-not-allowed'
                              }`}
                            >
                              {arm.name} {eq ? '✓' : unl ? '' : '(Khóa)'}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* 4. Hero Body Armor Pieces (5 slots, palette adapts per hero & VIP skin) */}
                  {(() => {
                    const heroArmorTotals = getHeroArmorPiecesBonus(state);
                    const unlockedCount = HERO_ARMOR_PIECES.filter((p) => !!state.unlockedHeroArmorPieces?.[p.slot]).length;
                    const equippedCount = HERO_ARMOR_PIECES.filter(
                      (p) => !!state.unlockedHeroArmorPieces?.[p.slot] && !!state.equippedHeroArmorPieces?.[p.slot]
                    ).length;
                    return (
                      <div className="pixel-panel p-3.5 bg-[#1b222a] border border-[#ffd43b]/45 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="font-arcade text-sm font-bold text-[#ffd43b]">
                                4. BỘ THẦN GIÁP CHIẾN THẦN (5 BỘ PHẬN · TỰ ĐỔI MÀU)
                              </h4>
                              <span className="armor-prestige-badge">
                                {equippedCount >= 5 ? 'HOÀNG KIM ĐỈNH PHONG' : equippedCount >= 3 ? 'THÁNH ẤN KÍCH HOẠT' : 'CHẾ TÁC PIXEL CAO CẤP'}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#bfd1e0] mt-0.5">
                              Trang bị hiện ngay lên thân {curHero.name} trong sảnh &amp; trận chiến, tự đồng bộ màu sắc theo tướng &amp; skin!
                            </p>
                          </div>
                          <div className="text-[10.5px] font-mono-num px-2.5 py-1 rounded bg-black/40 border border-[#ffd43b]/35 text-[#ffe066]">
                            Đã mặc {equippedCount}/5 (Sở hữu {unlockedCount}/5) · +{heroArmorTotals.hpBonus} HP · +
                            {Math.round(heroArmorTotals.armorBonus * 100)}% Giáp · +
                            {Math.round(heroArmorTotals.dmgPctBonus * 100)}% ST · +{heroArmorTotals.speedBonus} Tốc
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                          {HERO_ARMOR_PIECES.map((piece) => {
                            const unl = !!state.unlockedHeroArmorPieces?.[piece.slot];
                            const eq = unl && !!state.equippedHeroArmorPieces?.[piece.slot];
                            return (
                              <div
                                key={piece.slot}
                                className={`rounded border p-2.5 flex flex-col justify-between gap-2 ${
                                  eq
                                    ? 'bg-[#2a2515] border-[#ffd43b] ring-1 ring-[#ffd43b]/60'
                                    : unl
                                    ? 'bg-[#161e26] border-white/20'
                                    : 'bg-[#12161c] border-white/10'
                                }`}
                              >
                                <div className="space-y-1">
                                  <div className="flex items-center justify-between gap-1 text-[10px]">
                                    <span className="armor-prestige-badge">
                                      {piece.slot === 'helm'
                                        ? 'Mũ Vương Giả'
                                        : piece.slot === 'chest'
                                        ? 'Chiến Giáp Ngực'
                                        : piece.slot === 'pauldrons'
                                        ? 'Cầu Vai Long Lân'
                                        : piece.slot === 'gauntlets'
                                        ? 'Thiết Găng'
                                        : 'Chiến Hài'}
                                    </span>
                                    <span className={`font-mono-num font-bold ${eq ? 'text-[#51cf66]' : 'text-[#ffd43b]'}`}>
                                      {eq ? '✓ ĐANG MẶC' : unl ? 'ĐÃ CÓ' : `${piece.unlockCost.toLocaleString()} XU`}
                                    </span>
                                  </div>
                                  <div className="text-xs font-bold text-[#fff3bf] tracking-wide">{piece.name}</div>
                                  <div className="text-[10.5px] text-[#bfd1dc] leading-snug">{piece.desc}</div>
                                  <div className="text-[10px] font-mono-num text-[#8ce99a] font-semibold">
                                    +{piece.hpBonus} HP · +{Math.round(piece.armorBonus * 100)}% Giáp · +
                                    {Math.round(piece.dmgPctBonus * 100)}% ST · +{piece.speedBonus} Tốc
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => buyOrToggleHeroArmorPiece(piece.slot, piece.unlockCost)}
                                  disabled={!unl && state.coins < piece.unlockCost}
                                  className={`pixel-btn w-full py-1.5 px-2 text-[11px] font-bold font-mono-num ${
                                    !unl
                                      ? 'bg-[#ffd43b] text-[#111412]'
                                      : eq
                                      ? 'bg-[#51cf66] text-[#111412]'
                                      : 'bg-[#4dabf7] text-[#111412]'
                                  }`}
                                >
                                  {!unl
                                    ? `MUA GIÁP (${piece.unlockCost.toLocaleString()} XU)`
                                    : eq
                                    ? '✓ ĐANG MẶC (GỠ)'
                                    : 'MẶC LÊN NGƯỜI'}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </>
          ) : mode === 'gun' ? (
            <>
              {/* Direct Vehicle Slot Mounting Dock inside Gun Shop */}
              <div className="col-span-full pixel-panel p-3.5 bg-[#1a251e] border border-[#51cf66]/40 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-arcade text-sm sm:text-base font-bold text-[#8ce99a]">
                      Ô Lắp Súng Trên Xe ({equippedVehStats.veh.name} · {equippedVehStats.veh.weaponSlotsCount} Slot)
                    </h3>
                    <p className="text-xs text-[#c2d4c5] mt-0.5">
                      Chọn bất kỳ súng nào đã mua trong kho để lắp vào xe; các ô súng sẽ tự động bắn với 100% sát thương của súng đó.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {Array.from({ length: equippedVehStats.veh.weaponSlotsCount }).map((_, slotIdx) => {
                    const slotGunId = currentVehGunSlots[slotIdx] || 'none';
                    const isEmpty = slotGunId === 'none';
                    return (
                      <div
                        key={slotIdx}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault();
                          const gId = e.dataTransfer.getData('text/plain') as GunId;
                          if (gId) {
                            audioEngine.uiClick();
                            setVehicleSlotGun(slotIdx, gId);
                          }
                        }}
                        className="rounded border border-white/15 bg-[#121914] p-2.5 flex flex-col gap-1.5"
                      >
                        <div className="flex items-center justify-between text-xs font-mono-num">
                          <span className="text-[#8ce99a] font-bold">Ô Súng #{slotIdx + 1}</span>
                          <button
                            onClick={() => setVehicleSlotGun(slotIdx, 'none')}
                            className="text-[10px] text-[#ff6b6b] hover:text-white font-bold cursor-pointer"
                          >
                            [Gỡ Súng]
                          </button>
                        </div>
                        <select
                          value={slotGunId}
                          onChange={(e) => setVehicleSlotGun(slotIdx, e.target.value as GunId | 'none')}
                          className="w-full min-h-[38px] bg-[#1a241d] text-white text-xs rounded border border-[#2f6b47] px-2 py-1"
                        >
                          <option value="none">-- Trống (Chưa gắn) --</option>
                          {GUNS.map((g) => {
                            const unl = !!state.unlockedGuns?.[g.id];
                            const rem = getGunRemainingCount(state, g.id);
                            const isHere = slotGunId === g.id;
                            return (
                              <option key={g.id} value={g.id} disabled={!unl || (!isHere && rem <= 0)}>
                                {g.name} {!unl ? '(Chưa mở)' : isHere ? '(Đang gắn)' : rem > 0 ? `(Còn ${rem})` : '(Hết bản sao)'}
                              </option>
                            );
                          })}
                        </select>
                      </div>
                    );
                  })}
                </div>

                {/* Side Inventory of All Purchased Guns for Direct Drag-and-Drop / Quick Mounting */}
                <div className="bg-[#121914] border border-[#51cf66]/30 rounded p-3 space-y-2 mt-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#8ce99a]">
                    <span>KHO SÚNG ĐÃ MUA (Mỗi khẩu không tự nhân bản · kéo hoặc bấm gắn):</span>
                    <span className="text-[10px] text-[#ffd43b] bg-[#121c18] px-2 py-0.5 rounded border border-[#2f6b47] inline-flex items-center gap-1">
                      <Lightbulb className="w-3 h-3 text-[#ffd43b] shrink-0" />
                      <span>Hết bản sao? Bấm MUA THÊM +1 bên dưới!</span>
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                    {GUNS.map((g) => {
                      const owned = getGunOwnedCount(state, g.id);
                      if (owned <= 0) return null;
                      const rem = getGunRemainingCount(state, g.id);
                      return (
                        <div
                          key={g.id}
                          draggable={rem > 0}
                          onDragStart={(ev) => ev.dataTransfer.setData('text/plain', g.id)}
                          className={`bg-[#1b261e] border rounded p-2 flex flex-col items-center justify-between gap-1 text-center transition-all shadow-md ${
                            rem > 0
                              ? 'border-[#2f6b47] cursor-grab active:cursor-grabbing hover:border-[#ffd43b] hover:scale-[1.03]'
                              : 'border-white/10 opacity-65'
                          }`}
                          title={rem > 0 ? 'Kéo súng này và thả vào ô súng trên xe' : 'Đã lắp hết bản sao — mua thêm hoặc gỡ ở ô khác'}
                        >
                          <div className="text-[9px] font-mono-num font-bold text-[#8ce99a]">
                            Có x{owned} · Còn {rem}
                          </div>
                          <div className="text-[11px] font-bold text-white truncate max-w-full">{g.name}</div>
                          <div className="text-[10px] text-[#ffd43b]">{g.tag}</div>
                          <div className="flex flex-wrap gap-1 w-full justify-center mt-1">
                            {Array.from({ length: equippedVehStats.veh.weaponSlotsCount }).map((_, sIdx) => (
                              <button
                                key={sIdx}
                                disabled={rem <= 0}
                                onClick={() => {
                                  audioEngine.uiClick();
                                  setVehicleSlotGun(sIdx, g.id);
                                }}
                                className={`px-1.5 py-0.5 text-[9px] font-bold rounded ${
                                  rem > 0
                                    ? 'bg-[#2f6b47] hover:bg-[#51cf66] text-[#111412] cursor-pointer'
                                    : 'bg-[#222924] text-[#6c757d] cursor-not-allowed'
                                }`}
                                title={`Gắn vào Ô #${sIdx + 1}`}
                              >
                                Ô #{sIdx + 1}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Search, Quick Category & Stat Compare Bar for Guns */}
              <div className="col-span-full flex flex-wrap items-center justify-between gap-2 bg-[#16201c] border border-white/15 rounded-lg p-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: `Tất cả (${GUNS.length})` },
                      { id: 'owned', label: `Đã sở hữu (${GUNS.filter((g) => !!state.unlockedGuns?.[g.id]).length})` },
                      { id: 'locked', label: `Chưa mở (${GUNS.filter((g) => !state.unlockedGuns?.[g.id]).length})` },
                    ] as Array<{ id: 'all' | 'owned' | 'locked'; label: string }>
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        audioEngine.uiClick();
                        setOwnershipFilter(f.id);
                      }}
                      className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer transition-colors ${
                        ownershipFilter === f.id
                          ? 'bg-[#ffd43b] text-[#111412]'
                          : 'bg-[#212d28] text-[#c7d6c8] hover:bg-[#2c3b35]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                  <span className="w-px h-5 bg-white/10 mx-1 hidden sm:inline-block" />
                  {(
                    [
                      { id: 'all', label: 'Mọi loại' },
                      { id: 'melee', label: 'Cận chiến' },
                      { id: 'aoe', label: 'Nổ / AoE' },
                      { id: 'rapid', label: 'Tốc bắn' },
                      { id: 'biome', label: 'Hợp bản đồ' },
                    ] as Array<{ id: 'all' | 'melee' | 'aoe' | 'rapid' | 'biome'; label: string }>
                  ).map((cf) => (
                    <button
                      key={cf.id}
                      type="button"
                      onClick={() => {
                        audioEngine.uiClick();
                        setGunCategoryFilter(cf.id);
                      }}
                      className={`px-2.5 py-1.5 rounded text-[11px] font-bold cursor-pointer transition-colors ${
                        gunCategoryFilter === cf.id
                          ? 'bg-[#38d9a9] text-[#111412]'
                          : 'bg-[#1a2520] text-[#b4c7b8] hover:bg-[#26342e]'
                      }`}
                    >
                      {cf.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.uiClick();
                      setCompareEnabled((v) => !v);
                    }}
                    className={`px-2.5 py-1.5 rounded text-[11px] font-bold border cursor-pointer transition-colors ${
                      compareEnabled
                        ? 'bg-[#1c334a] border-[#74c0fc] text-[#d0ebff]'
                        : 'bg-[#1a2520] border-white/15 text-[#9cb09e]'
                    }`}
                  >
                    ⚖ So sánh: {compareEnabled ? 'BẬT' : 'TẮT'}
                  </button>
                </div>
                <div className="relative flex-1 min-w-[200px] max-w-xs">
                  <Search className="w-3.5 h-3.5 text-[#9cb09e] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={shopSearch}
                    onChange={(e) => setShopSearch(e.target.value)}
                    placeholder="Tìm súng theo tên, loại..."
                    className="w-full min-h-[34px] pl-8 pr-3 py-1 rounded bg-[#0f1613] border border-white/15 focus:border-[#ffd43b] outline-none text-xs text-white placeholder:text-[#7c9080]"
                  />
                </div>
              </div>

              {(() => {
                const q = shopSearch.trim().toLowerCase();
                const curBiome = state.selectedBiomeId || 'inferno';
                const eqGunStats = state.equippedGunId && state.equippedGunId !== 'none'
                  ? getGunComputedStats(state, state.equippedGunId as GunId)
                  : null;
                const filteredGuns = GUNS.filter((gun) => {
                  const unl = !!state.unlockedGuns?.[gun.id];
                  if (ownershipFilter === 'owned' && !unl) return false;
                  if (ownershipFilter === 'locked' && unl) return false;
                  if (gunCategoryFilter === 'melee' && !gun.isMelee) return false;
                  if (gunCategoryFilter === 'aoe' && !(gun.aoeRadius || gun.pellets >= 3)) return false;
                  if (gunCategoryFilter === 'rapid' && gun.fireRateMult < 1.25) return false;
                  if (gunCategoryFilter === 'biome' && getGunBiomeAffinity(gun.id) !== curBiome) return false;
                  if (!q) return true;
                  return `${gun.name} ${gun.tag} ${gun.desc}`.toLowerCase().includes(q);
                });
                if (filteredGuns.length === 0) {
                  return (
                    <div className="col-span-full pixel-panel p-6 text-center text-xs text-[#9cb09e]">
                      Không tìm thấy khẩu súng nào phù hợp với bộ lọc hiện tại.
                    </div>
                  );
                }
                return filteredGuns.map((gun) => {
                  const affBiome = getGunBiomeAffinity(gun.id);
                  const affMeta = BIOME_ENEMY_TRAIT_META[affBiome];
                  const isAffActive = affBiome === curBiome;
                const unlocked = !!state.unlockedGuns?.[gun.id];
                const ownedCount = getGunOwnedCount(state, gun.id);
                const remainingCount = getGunRemainingCount(state, gun.id);
                const extraCopyCost = getGunExtraCopyCost(gun);
                const equipped = state.equippedGunId === gun.id;
                const secondaryEquipped = state.secondaryGunId === gun.id;
                const gStats = getGunComputedStats(state, gun.id);
                const lv = gStats.lv;
                const skillLv = gStats.skillLv;
                const stars = gStats.stars;
                const upgCost = getGunUpgradeCost(gun, lv);
                const skillCost = getGunSkillCost(gun, skillLv);
                const starCost = getGunStarCost(gun, stars);
                const nextStarMeta = stars < 3 ? GUN_STAR_TIERS[stars] : null;
                const curStarMeta = stars > 0 ? GUN_STAR_TIERS[stars - 1] : null;
                const restrictedHeroLocked = !!gun.heroRestricted && !state.unlockedHeroes?.[gun.heroRestricted];
                const wrongHeroEquipped = !!gun.heroRestricted && state.selectedHeroId !== gun.heroRestricted;

                return (
                  <div
                    key={gun.id}
                    className={`pixel-panel p-3.5 flex flex-col justify-between gap-3 ${
                      equipped
                        ? 'ring-2 ring-[#ffd43b] bg-[#334337]'
                        : secondaryEquipped
                        ? 'ring-2 ring-[#74c0fc] bg-[#24323f]'
                        : gun.heroRestricted
                        ? 'ring-1 ring-[#ff2a4b]/70 bg-[#281a20]'
                        : gun.isNew
                        ? 'ring-1 ring-[#ffa94d]/60 bg-[#2d332a]'
                        : 'bg-[#2a342c]'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span
                          className="font-semibold truncate"
                          style={{ color: gun.heroRestricted ? '#ff4d6d' : gun.isNew ? '#ffa94d' : '#a3b5a4' }}
                        >
                          {gun.heroRestricted ? `ĐỘC QUYỀN · ABYSS` : gun.isNew ? `MỚI · ${gun.tag}` : gun.tag}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                          {unlocked && (
                            <span className="px-1.5 py-0.5 rounded bg-[#142a21] text-[#69db7c] border border-[#38d9a9]/50 text-[10px] font-mono-num font-bold">
                              x{ownedCount} (Còn {remainingCount})
                            </span>
                          )}
                          {gStats.isHalfPower && (
                            <span className="px-1.5 py-0.5 rounded bg-[#3b1518] text-[#ff8787] border border-[#ff6b6b]/60 text-[10px] font-mono-num font-bold">
                              -50% SM
                            </span>
                          )}
                          {gStats.hasRiskSkill && (
                            <span className="px-1.5 py-0.5 rounded bg-[#16333d] text-[#66d9e8] border border-[#00f0ff]/60 text-[10px] font-mono-num font-bold">
                              +CHIÊU MỚI
                            </span>
                          )}
                          {gStats.riskDelta !== 0 && (
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-mono-num font-bold border ${
                                gStats.riskDelta > 0
                                  ? 'bg-[#193622] text-[#8ce99a] border-[#51cf66]/60'
                                  : 'bg-[#381818] text-[#ffa8a8] border-[#ff6b6b]/60'
                              }`}
                            >
                              Chỉ số {gStats.riskDelta > 0 ? `+${gStats.riskDelta}` : gStats.riskDelta}
                            </span>
                          )}
                          {gStats.forgeLv > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-[#36111c] text-[#ff4d6d] border border-[#ff2a4b]/60 text-[10px] font-mono-num font-bold">
                              RÈN +{gStats.forgeLv}
                            </span>
                          )}
                          <span className="font-mono-num text-xs tracking-tight text-[#ffd43b]">
                            {'★'.repeat(stars)}
                            <span className="text-[#4a574d]">{'★'.repeat(3 - stars)}</span>
                          </span>
                          <span className={`font-mono-num font-bold ${equipped ? 'text-[#ffd43b]' : secondaryEquipped ? 'text-[#74c0fc]' : 'text-[#c2d1c4]'}`}>
                            {equipped ? `S1 · LV.${lv}` : secondaryEquipped ? `S2 · LV.${lv}` : unlocked ? `LV.${lv}` : 'CHƯA MỞ'}
                          </span>
                        </div>
                      </div>

                      <div className="relative w-full h-20 bg-[#18201a] border-2 border-[#0e120f] rounded flex items-center justify-center">
                        <GunPreviewCanvas
                          gunId={gun.id}
                          skinId={state.equippedGunSkins?.[gun.id] || 'default'}
                          stars={stars}
                          forgeLv={gStats.forgeLv}
                        />
                        <div
                          className="absolute bottom-1.5 right-1.5 flex items-center gap-1 bg-black/55 px-1.5 py-0.5 rounded border border-white/10"
                          title="Màu đạn hiện tại"
                        >
                          <span
                            className="inline-block w-2.5 h-2.5 rounded-full border border-white/50"
                            style={{
                              backgroundColor: gStats.bulletColor,
                              boxShadow: `0 0 6px ${gStats.bulletGlowColor}`,
                            }}
                          />
                          <span className="text-[9px] text-[#dce8dc] font-mono-num">
                            {gStats.forgeLv > 0 ? `Bóng Tối +${gStats.forgeLv}` : stars >= 3 ? 'Đạn Thần' : stars === 2 ? 'Pha Lê' : stars === 1 ? 'Neon' : 'Cơ bản'}
                          </span>
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-arcade text-base font-bold text-white truncate">{gun.name}</h3>
                          {curStarMeta && (
                            <span className="text-[10px] font-bold text-[#ffd43b] shrink-0">{curStarMeta.title}</span>
                          )}
                        </div>
                        <p className="text-xs text-[#c6d4c7] mt-0.5 leading-relaxed">{gun.desc}</p>
                        <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 font-mono-num text-[11px] text-[#8ce99a] mt-1.5 font-semibold">
                          <span>ST x{gStats.dmgMult.toFixed(2)}</span>
                          <span>Tốc bắn x{gStats.fireRateMult.toFixed(2)}</span>
                          <span className="text-[#74c0fc]">
                            Xuyên {gStats.pierce} · {gStats.pellets} Tia
                          </span>
                          <span className="text-[#ffe066]">
                            Chiêu LV.{skillLv} (x{gStats.skillMult.toFixed(2)})
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-[10px] font-mono-num">
                          <span
                            className="px-1.5 py-0.5 rounded border font-bold"
                            style={{
                              borderColor: `${affMeta.color}80`,
                              color: affMeta.color,
                              backgroundColor: isAffActive ? `${affMeta.color}22` : 'rgba(0,0,0,0.35)',
                            }}
                          >
                            {isAffActive ? `★ +25% ST (${affMeta.label})` : `Hệ: ${affMeta.label}`}
                          </span>
                          {compareEnabled && eqGunStats && !equipped && (
                            <>
                              {Math.abs(gStats.dmgMult - eqGunStats.dmgMult) >= 0.01 && (
                                <span
                                  className={`px-1.5 py-0.5 rounded border font-bold ${
                                    gStats.dmgMult > eqGunStats.dmgMult
                                      ? 'bg-[#173624] border-[#51cf66]/60 text-[#8ce99a]'
                                      : 'bg-[#3b1518] border-[#ff6b6b]/60 text-[#ffa8a8]'
                                  }`}
                                >
                                  ST {gStats.dmgMult > eqGunStats.dmgMult ? '+' : ''}
                                  {(gStats.dmgMult - eqGunStats.dmgMult).toFixed(2)}
                                </span>
                              )}
                              {Math.abs(gStats.fireRateMult - eqGunStats.fireRateMult) >= 0.01 && (
                                <span
                                  className={`px-1.5 py-0.5 rounded border font-bold ${
                                    gStats.fireRateMult > eqGunStats.fireRateMult
                                      ? 'bg-[#173624] border-[#51cf66]/60 text-[#8ce99a]'
                                      : 'bg-[#3b1518] border-[#ff6b6b]/60 text-[#ffa8a8]'
                                  }`}
                                >
                                  Tốc {gStats.fireRateMult > eqGunStats.fireRateMult ? '+' : ''}
                                  {(gStats.fireRateMult - eqGunStats.fireRateMult).toFixed(2)}
                                </span>
                              )}
                              {gStats.pierce !== eqGunStats.pierce && (
                                <span
                                  className={`px-1.5 py-0.5 rounded border font-bold ${
                                    gStats.pierce > eqGunStats.pierce
                                      ? 'bg-[#173624] border-[#51cf66]/60 text-[#8ce99a]'
                                      : 'bg-[#3b1518] border-[#ff6b6b]/60 text-[#ffa8a8]'
                                  }`}
                                >
                                  Xuyên {gStats.pierce > eqGunStats.pierce ? '+' : ''}
                                  {gStats.pierce - eqGunStats.pierce}
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      </div>

                      {nextStarMeta && (
                        <div className="bg-[#232014] border border-[#ffd43b]/40 rounded p-2 text-[11px]">
                          <div className="font-bold text-[#ffd43b]">
                            TIẾN HÓA {nextStarMeta.star}★: {nextStarMeta.title}
                          </div>
                          <div className="text-[#e6dcc0] mt-0.5 leading-snug">{nextStarMeta.detail}</div>
                        </div>
                      )}

                      <div className="bg-[#1d251d] border border-[#ffa94d]/35 rounded p-2">
                        <div className="flex items-center justify-between text-[11px] font-bold text-[#ffa94d]">
                          <span>CHỦ ĐỘNG [R]: {gun.activeSkill.name}</span>
                          <span className="font-mono-num text-[#ffd43b]">
                            {((gun.activeSkill.cooldownSec ?? 7.5) * gStats.cdrMult).toFixed(1)}s
                          </span>
                        </div>
                        <div className="text-[11px] text-[#e3ede3] mt-0.5 leading-snug">
                          {gun.activeSkill.summary}
                        </div>
                      </div>

                      <div className="bg-[#18201a] border border-white/10 rounded p-2">
                        <div className="text-[11px] font-bold text-[#ffd43b]">
                          Nội Tại: {gun.specialSkill.name} (Mỗi {gun.specialSkill.triggerEveryShots} phát)
                        </div>
                        <div className="text-[11px] text-[#c7d6c8] mt-0.5 leading-snug">
                          {gun.specialSkill.summary}
                        </div>
                      </div>

                      <div className="bg-[#141b16] border border-white/10 rounded p-2 space-y-1.5">
                        <div className="text-[11px] font-bold text-[#8ce99a]">
                          3 Chiêu Riêng Mở Khóa (Chiêu LV.{skillLv})
                        </div>
                        {getGunThreeSkills(gun).map((sk) => {
                          const active = unlocked && skillLv >= sk.requiredSkillLv;
                          return (
                            <div
                              key={sk.tier}
                              className={`text-[10px] leading-snug border-t border-white/5 pt-1 ${
                                active ? 'text-[#e8f5e9]' : 'text-[#7e8f80]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1 font-bold">
                                <span style={{ color: active ? sk.color : '#8b998c' }}>{sk.name}</span>
                                <span className="font-mono-num shrink-0">
                                  {active ? 'Đã mở' : `Mở ở Chiêu Lv.${sk.requiredSkillLv}`}
                                </span>
                              </div>
                              <div>{sk.summary}</div>
                            </div>
                          );
                        })}
                      </div>

                      {renderGearSkinSelector('gun', gun.id, unlocked)}
                    </div>

                    <div className="flex flex-col gap-2 pt-1">
                      {!unlocked ? (
                        <button
                          onClick={() => buyOrEquipGun(gun.id, gun.unlockCost)}
                          disabled={restrictedHeroLocked || wrongHeroEquipped || state.coins < gun.unlockCost}
                          className="pixel-btn flex-1 py-2 px-3 bg-[#ffd43b] text-[#111412] text-xs font-bold font-mono-num whitespace-nowrap"
                        >
                          {restrictedHeroLocked || wrongHeroEquipped
                            ? `CẦN CHỌN ABYSS (${gun.unlockCost.toLocaleString()} XU)`
                            : `MUA 1 KHẨU (${gun.unlockCost.toLocaleString()} XU)`}
                        </button>
                      ) : (
                        <>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => buyOrEquipGun(gun.id, 0)}
                              disabled={wrongHeroEquipped}
                              className={`pixel-btn flex-1 py-2 px-2 text-xs font-bold whitespace-nowrap ${
                                equipped
                                  ? 'bg-[#51cf66] text-[#111412]'
                                  : remainingCount > 0
                                  ? 'bg-[#4dabf7] text-[#111412]'
                                  : 'bg-[#2b332d] text-[#868e96]'
                              }`}
                            >
                              {equipped
                                ? '✓ SÚNG 1 (GỠ)'
                                : wrongHeroEquipped
                                ? 'RIÊNG ABYSS'
                                : remainingCount > 0
                                ? 'GẮN SÚNG 1'
                                : 'HẾT BẢN SAO'}
                            </button>
                            <button
                              onClick={() => toggleSecondaryGun(gun.id)}
                              disabled={wrongHeroEquipped}
                              className={`pixel-btn flex-1 py-2 px-2 text-xs font-bold whitespace-nowrap ${
                                secondaryEquipped
                                  ? 'bg-[#9c36b5] text-white'
                                  : remainingCount > 0
                                  ? 'bg-[#2b4032] text-[#a5d8ff]'
                                  : 'bg-[#24282b] text-[#6c757d]'
                              }`}
                            >
                              {secondaryEquipped ? 'GỠ SÚNG 2' : remainingCount > 0 ? 'GẮN SÚNG 2' : 'HẾT BẢN SAO'}
                            </button>
                          </div>
                          <button
                            onClick={() => buyExtraGunCopy(gun.id, extraCopyCost)}
                            disabled={wrongHeroEquipped || state.coins < extraCopyCost}
                            className="pixel-btn w-full py-1.5 px-2 bg-[#12b886] text-[#111412] text-xs font-bold font-mono-num whitespace-nowrap"
                          >
                            + MUA THÊM KHẨU NỮA (x{ownedCount + 1}) · {extraCopyCost.toLocaleString()} XU
                          </button>
                          <button
                            onClick={() => upgradeGun(gun.id, upgCost)}
                            disabled={state.coins < upgCost}
                            className="pixel-btn w-full py-1.5 px-2 bg-[#fab005] text-[#111412] text-xs font-bold font-mono-num whitespace-nowrap"
                          >
                            NÂNG CẤP SÚNG LV.{lv + 1} ({upgCost.toLocaleString()} XU)
                          </button>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => upgradeGunSkill(gun.id, skillCost)}
                              disabled={state.coins < skillCost}
                              className="pixel-btn flex-1 py-1.5 px-2 bg-[#e8590c] text-white text-[11px] font-bold font-mono-num whitespace-nowrap"
                            >
                              CHIÊU LV.{skillLv + 1} ({skillCost.toLocaleString()})
                            </button>
                            <button
                              onClick={() => upgradeGunStar(gun.id, stars, starCost)}
                              disabled={stars >= 3 || state.coins < starCost}
                              className={`pixel-btn flex-1 py-1.5 px-2 text-[11px] font-bold font-mono-num whitespace-nowrap ${
                                stars >= 3
                                  ? 'bg-[#364238] text-[#ffd43b]'
                                  : 'bg-gradient-to-r from-[#f59f00] to-[#ffd43b] text-[#111412]'
                              }`}
                            >
                              {stars >= 3 ? 'ĐẠT 3★ THẦN KHÍ' : `${stars + 1}★ (${starCost.toLocaleString()})`}
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                );
              });
              })()}
            </>
          ) : mode === 'car' ? (
            <>
              {/* TOP-OF-GARAGE GIANT SELECTED VEHICLE SHOWCASE & REAL INTERACTIVE SLOTS */}
              <div className="col-span-full pixel-panel p-4 bg-[#18252b] border-2 border-[#ffd43b]/60 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                  <div>
                    <div className="text-[11px] font-bold text-[#ffd43b] tracking-wide">
                      {equippedVehStats.veh.isTank
                        ? 'XE TĂNG HẠNG NẶNG · 4 LOẠI ĐẠN (LASER · BĂNG · LỬA · PHÁO) · [C] CHUI VÔ / NGÓ LÊN'
                        : 'XE ĐANG LÁI TRÊN ĐẦU GARAGE · GẮN SÚNG & ĐỒ HỖ TRỢ TRỰC TIẾP'}
                    </div>
                    <h3 className="font-arcade text-lg sm:text-xl font-bold text-white flex flex-wrap items-center gap-2">
                      <span>
                        {equippedVehStats.veh.name} · LV.{equippedVehStats.lv}{' '}
                        <span className="text-[#ffd43b]">{'★'.repeat(equippedVehStats.stars)}</span>
                      </span>
                      {equippedVehStats.veh.isTank && (
                        <span className="px-2 py-0.5 text-[10px] rounded bg-[#ff922b] text-[#111412] font-black">
                          XE TĂNG VIP · {equippedVehStats.veh.weaponSlotsCount} Ô SÚNG
                        </span>
                      )}
                    </h3>
                  </div>
                  <div className="text-xs font-mono-num text-[#8ce99a] font-bold">
                    {equippedVehStats.veh.weaponSlotsCount} Ô Súng Gắn Xe · Giáp{' '}
                    {Math.round(equippedVehStats.armorPct * 100)}% · ST x{equippedVehStats.dmgMult.toFixed(2)}
                  </div>
                </div>

                {equippedVehStats.veh.isTank && equippedVehStats.veh.tankSkills && (
                  <div className="bg-[#121c21] border border-[#ff922b]/45 rounded-lg p-2.5 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-[#ffe066]">
                      <span>5 CHIÊU ĐẶC BIỆT RIÊNG CỦA {equippedVehStats.veh.name.toUpperCase()} (HIỆN Ở DƯỚI TRONG TRẬN · PHÍM [4]–[8])</span>
                      <span className="text-[#74c0fc]">
                        Pháo Tháp Đạn x{equippedVehStats.veh.tankAmmoBonus?.toFixed(1) || '3.0'} ST (Laser · Băng · Lửa · Đạn Pháo)
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-5 gap-1.5">
                      {equippedVehStats.veh.tankSkills.map((ts, idx) => (
                        <div
                          key={ts.id}
                          className="rounded border px-2 py-1.5 bg-[#182429]"
                          style={{ borderColor: `${ts.color}88` }}
                        >
                          <div className="flex items-center justify-between text-[10px] font-bold" style={{ color: ts.color }}>
                            <span>[{idx + 4}] {ts.name}</span>
                            <span className="font-mono-num text-[#ffd43b]">{ts.cooldownSec}s</span>
                          </div>
                          <div className="text-[10px] text-[#cfe0e6] mt-0.5 leading-snug">{ts.summary}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  {/* Giant Live Vehicle Display */}
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const data = e.dataTransfer.getData('text/plain');
                      if (data.startsWith('attachment:')) {
                        const attId = data.replace('attachment:', '') as VehicleAttachmentId;
                        audioEngine.uiClick();
                        buyOrToggleAttachment(attId, 0);
                      } else if (data.startsWith('gun:')) {
                        const droppedGunId = data.replace('gun:', '') as GunId;
                        const emptyIdx = currentVehGunSlots.findIndex((g) => g === 'none');
                        if (emptyIdx >= 0) {
                          setVehicleSlotGun(emptyIdx, droppedGunId);
                        } else {
                          showNotice('Xe đã đầy ô súng! Hãy kéo thả trực tiếp đè lên 1 ô súng cụ thể bên phải.');
                        }
                      }
                    }}
                    className="lg:col-span-5 bg-[#10181c] border-2 border-[#0e120f] rounded-lg p-3 flex flex-col items-center justify-center relative cursor-pointer"
                  >
                    <VehiclePreviewCanvas
                      vehicleId={equippedVehStats.veh.id}
                      skinId={state.equippedVehicleSkins?.[equippedVehStats.veh.id] || 'default'}
                      stars={equippedVehStats.stars}
                      forgeLv={equippedVehStats.forgeLv}
                      dir={previewDir}
                      slotGuns={currentVehGunSlots}
                      slotGunStars={state.gunStars}
                      slotGunSkins={state.equippedGunSkins}
                      equippedAttachments={state.equippedAttachments}
                      equippedArmorPlates={state.equippedVehicleArmorPlates}
                      auxGunId={state.vehicleAuxGunId}
                      scale={4.7}
                      width={310}
                      height={168}
                    />
                    <div className="text-[11px] text-[#9ec5d1] mt-1 font-mono-num text-center">
                      Hiển thị trực tiếp súng từng ô, skin xe, tháp pháo &amp; cưa/gai quanh xe
                    </div>
                    <div className="w-full mt-2">
                      {renderGearSkinSelector('vehicle', equippedVehStats.veh.id, true)}
                    </div>
                  </div>

                  {/* Real Interactive Equipment Slots Surrounding Vehicle */}
                  <div className="lg:col-span-7 space-y-3">
                    {/* Gun Slots + Aux Turret Slot */}
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <div className="text-[11px] font-bold text-[#ffe066]">
                          Ô TRỐNG GẮN SÚNG ({equippedVehStats.veh.weaponSlotsCount} Ô · KÉO SÚNG TỪ KHO BÊN DƯỚI THẢ VÀO ĐÂY)
                        </div>
                        <button
                          type="button"
                          onClick={() => quickFillVehicleSlots()}
                          className="px-2.5 py-1 rounded bg-[#2f9e44] hover:bg-[#37b24d] text-white text-[10px] font-bold cursor-pointer whitespace-nowrap inline-flex items-center gap-1"
                        >
                          <Zap className="w-3 h-3" />
                          <span>LẮP NHANH ĐẦY Ô TRỐNG</span>
                        </button>
                      </div>
                      <div
                        className={`grid gap-1.5 ${
                          equippedVehStats.veh.weaponSlotsCount >= 8
                            ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 max-h-56 overflow-y-auto custom-scroll pr-1'
                            : 'grid-cols-2 sm:grid-cols-3'
                        }`}
                      >
                        {Array.from({ length: equippedVehStats.veh.weaponSlotsCount }).map((_, slotIdx) => {
                          const gId = currentVehGunSlots[slotIdx] || 'none';
                          const isEmpty = gId === 'none';
                          const gCfg = !isEmpty ? getGunById(gId) : null;
                          const selectedSlot = activeGarageSlot?.kind === 'gun' && activeGarageSlot.idx === slotIdx;
                          return (
                            <div
                              key={slotIdx}
                              draggable={!isEmpty}
                              onDragStart={(ev) => ev.dataTransfer.setData('text/plain', `gun:${gId}`)}
                              onDragOver={(e) => e.preventDefault()}
                              onDrop={(e) => {
                                e.preventDefault();
                                const raw = e.dataTransfer.getData('text/plain');
                                if (!raw || raw.startsWith('attachment:') || raw.startsWith('hero:')) return;
                                const droppedGunId = (raw.startsWith('gun:') ? raw.replace('gun:', '') : raw) as GunId;
                                if (GUNS.some((g) => g.id === droppedGunId)) {
                                  audioEngine.uiClick();
                                  setVehicleSlotGun(slotIdx, droppedGunId);
                                }
                              }}
                              onClick={() => {
                                audioEngine.uiClick();
                                setActiveGarageSlot(selectedSlot ? null : { kind: 'gun', idx: slotIdx });
                              }}
                              className={`rounded border-2 p-1.5 flex items-center gap-1.5 text-left cursor-grab active:cursor-grabbing hover:scale-[1.02] transition-all ${
                                selectedSlot
                                  ? 'bg-[#283b2e] border-[#ffd43b] ring-1 ring-[#ffd43b]'
                                  : isEmpty
                                  ? 'bg-[#151c18] border-dashed border-[#2f6b47] hover:border-[#ffd43b]'
                                  : 'bg-[#121c18] border-[#2f6b47] hover:border-[#ffd43b]'
                              }`}
                            >
                              {!isEmpty && gCfg ? (
                                <>
                                  <GunPreviewCanvas
                                    gunId={gCfg.id}
                                    skinId={state.equippedGunSkins?.[gCfg.id] || 'default'}
                                    stars={state.gunStars?.[gCfg.id] || 0}
                                    scale={1.4}
                                    width={38}
                                    height={28}
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="text-[9px] font-bold text-[#ffd43b]">Ô #{slotIdx + 1} ⇄</div>
                                    <div className="text-[11px] font-bold text-white truncate">{gCfg.name}</div>
                                  </div>
                                </>
                              ) : (
                                <div className="py-1 text-center w-full">
                                  <div className="text-[9px] font-bold text-[#8ce99a]">Ô SÚNG #{slotIdx + 1}</div>
                                  <div className="text-[10px] font-bold text-[#adb5bd]">+ Thả súng vào</div>
                                </div>
                              )}
                            </div>
                          );
                        })}

                        {/* Aux Turret Real Slot */}
                        <button
                          onClick={() => {
                            audioEngine.uiClick();
                            setActiveGarageSlot(activeGarageSlot?.kind === 'aux' ? null : { kind: 'aux' });
                          }}
                          className={`rounded border-2 p-1.5 flex flex-col justify-center text-left cursor-pointer transition-colors ${
                            activeGarageSlot?.kind === 'aux'
                              ? 'bg-[#173640] border-[#00f0ff] ring-1 ring-[#66d9e8]'
                              : 'bg-[#121b20] border-[#22b8cf]/55 hover:border-[#66d9e8]'
                          }`}
                        >
                          <div className="text-[9px] font-bold text-[#66d9e8]">THÁP PHÁO NÓC</div>
                          <div className="text-[11px] font-bold text-white truncate mt-0.5">
                            {state.vehicleAuxGunId && state.vehicleAuxGunId !== 'none'
                              ? getVehicleAuxGunById(state.vehicleAuxGunId)?.name
                              : 'Trống (Chọn)'}
                          </div>
                        </button>
                      </div>
                    </div>

                    {/* Direct Draggable Gun Inventory Shelf */}
                    <div className="bg-[#111916] border-2 border-[#ffd43b]/40 rounded-lg p-2.5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-[#ffd43b] inline-flex items-center gap-1.5">
                          <Package className="w-3.5 h-3.5 shrink-0" />
                          <span>KHO SÚNG ĐÃ MUA — KÉO TRỰC TIẾP THẢ VÀO Ô SÚNG XE (HOẶC BẤM ĐỂ LẮP)</span>
                        </span>
                        <span className="text-[10px] text-[#9cb09e] font-mono-num">
                          Đang chọn: {activeGarageSlot?.kind === 'gun' ? `Ô #${activeGarageSlot.idx + 1}` : 'Tự tìm ô trống'}
                        </span>
                      </div>
                      <div className="flex gap-2 overflow-x-auto custom-scroll pb-1">
                        {GUNS.filter((g) => !!state.unlockedGuns?.[g.id]).map((g) => {
                          const owned = getGunOwnedCount(state, g.id);
                          const rem = getGunRemainingCount(state, g.id);
                          const wrongHero = !!g.heroRestricted && g.heroRestricted !== state.selectedHeroId;
                          const canUse = !wrongHero && rem > 0;
                          return (
                            <div
                              key={g.id}
                              draggable={canUse}
                              onDragStart={(ev) => {
                                if (!canUse) return;
                                ev.dataTransfer.setData('text/plain', `gun:${g.id}`);
                              }}
                              onClick={() => {
                                if (!canUse) {
                                  showNotice(
                                    wrongHero
                                      ? `Súng ${g.name} chỉ dành cho Abyss!`
                                      : `Bạn đã lắp hết ${owned}/${owned} khẩu ${g.name}! Mua thêm bản sao trong Kho Súng để gắn nhiều ô hơn.`
                                  );
                                  return;
                                }
                                const targetSlot =
                                  activeGarageSlot?.kind === 'gun'
                                    ? activeGarageSlot.idx
                                    : currentVehGunSlots.findIndex((x) => x === 'none');
                                if (targetSlot >= 0) {
                                  setVehicleSlotGun(targetSlot, g.id);
                                } else {
                                  showNotice('Tất cả ô súng đã đầy! Hãy bấm vào 1 ô để chọn thay thế hoặc kéo thả trực tiếp đè lên ô đó.');
                                }
                              }}
                              className={`shrink-0 w-28 rounded border p-1.5 flex flex-col items-center gap-1 select-none transition-transform ${
                                canUse
                                  ? 'bg-[#1a2620] border-[#51cf66]/60 hover:border-[#ffd43b] hover:-translate-y-0.5 cursor-grab active:cursor-grabbing'
                                  : 'bg-[#16181a] border-white/10 opacity-55 cursor-not-allowed'
                              }`}
                              title={canUse ? `Kéo ${g.name} thả vào ô súng trên xe tăng!` : `${g.name} (Đã lắp hết ${owned}/${owned})`}
                            >
                              <GunPreviewCanvas
                                gunId={g.id}
                                skinId={state.equippedGunSkins?.[g.id] || 'default'}
                                stars={state.gunStars?.[g.id] || 0}
                                scale={1.45}
                                width={48}
                                height={28}
                              />
                              <div className="text-[10px] font-bold text-white truncate w-full text-center">{g.name}</div>
                              <div
                                className={`text-[9px] font-mono-num font-bold px-1.5 rounded ${
                                  canUse ? 'bg-[#193b25] text-[#8ce99a]' : 'bg-[#2c191c] text-[#ffa8a8]'
                                }`}
                              >
                                Còn {rem}/{owned}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Inline Picker Drawer for Selected Slot */}
                    {activeGarageSlot?.kind === 'gun' && (
                      <div className="bg-[#111815] border border-[#51cf66]/45 rounded p-2.5 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <div className="text-[11px] font-bold text-[#8ce99a]">
                            Chọn súng gắn vào Ô #{activeGarageSlot.idx + 1}:
                          </div>
                          <button
                            onClick={() => {
                              audioEngine.uiClick();
                              setVehicleSlotGun(activeGarageSlot.idx, 'none' as GunId);
                            }}
                            className="px-2 py-0.5 bg-[#e03131] hover:bg-[#f03e3e] text-white text-[10px] font-bold rounded"
                          >
                            Gỡ Súng (Trống)
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto custom-scroll pr-1">
                          {GUNS.filter((g) => !!state.unlockedGuns?.[g.id]).map((g) => {
                            const isAssigned = currentVehGunSlots[activeGarageSlot.idx] === g.id;
                            const wrongHero = !!g.heroRestricted && g.heroRestricted !== state.selectedHeroId;
                            const rem = getGunRemainingCount(state, g.id);
                            const blocked = wrongHero || (!isAssigned && rem <= 0);
                            return (
                              <button
                                key={g.id}
                                disabled={blocked}
                                onClick={() => setVehicleSlotGun(activeGarageSlot.idx, g.id)}
                                className={`px-2 py-1 rounded border text-[11px] font-bold flex items-center gap-1.5 ${
                                  isAssigned
                                    ? 'bg-[#51cf66] text-[#111412] border-white cursor-pointer'
                                    : blocked
                                    ? 'bg-[#1a1518] text-[#7a646b] border-white/10 cursor-not-allowed'
                                    : 'bg-[#1b2720] text-[#e8f5e9] border-white/15 hover:border-[#ffd43b] cursor-pointer'
                                }`}
                              >
                                <span>
                                  {g.name} ({isAssigned ? 'Đang gắn' : `Còn ${rem}`})
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {activeGarageSlot?.kind === 'aux' && (
                      <div className="bg-[#111a1e] border border-[#3bc9db]/45 rounded p-2.5 space-y-1.5">
                        <div className="text-[11px] font-bold text-[#66d9e8]">
                          Chọn Súng Phụ Nóc Xe (đã mở khóa):
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            onClick={() => {
                              audioEngine.uiClick();
                              onUpdateState((prev) => ({ ...prev, vehicleAuxGunId: 'none' }));
                            }}
                            className={`px-2.5 py-1 rounded border text-[11px] font-bold cursor-pointer ${
                              !state.vehicleAuxGunId || state.vehicleAuxGunId === 'none'
                                ? 'bg-[#ffd43b] text-[#111412] border-white'
                                : 'bg-[#172126] text-[#b7d1d9] border-white/15'
                            }`}
                          >
                            Để Trống
                          </button>
                          {VEHICLE_AUX_GUNS.map((aux) => {
                            const unl = !!state.unlockedVehicleAuxGuns?.[aux.id];
                            const eq = state.vehicleAuxGunId === aux.id;
                            return (
                              <button
                                key={aux.id}
                                disabled={!unl && state.coins < aux.unlockCost}
                                onClick={() => buyOrEquipAuxGun(aux.id as Exclude<VehicleAuxGunId, 'none'>, aux.unlockCost)}
                                className={`px-2.5 py-1 rounded border text-[11px] font-bold cursor-pointer ${
                                  eq
                                    ? 'bg-[#22b8cf] text-[#111412] border-white'
                                    : unl
                                    ? 'bg-[#182a32] text-[#a5f3fc] border-[#22b8cf]/50'
                                    : 'bg-[#1c1a14] text-[#ffe066] border-[#ffd43b]/40'
                                }`}
                              >
                                {aux.name} {!unl ? `(Mua ${aux.unlockCost.toLocaleString()})` : eq ? '✓' : ''}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Melee / Defense Attachment Slots Right on Top Showcase */}
                    <div>
                      <div className="text-[11px] font-bold text-[#ffa94d] mb-1.5">
                        5 Ô ĐỒ HỖ TRỢ CẬN CHIẾN &amp; PHÒNG THỦ QUANH XE (CƯA · THÉP GAI · GAI · ĐIỆN · LƯỠI LIỀM)
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                        {VEHICLE_ATTACHMENTS.map((att) => {
                          const unl = !!state.unlockedAttachments?.[att.id];
                          const eq = !!state.equippedAttachments?.[att.id];
                          return (
                            <button
                              key={att.id}
                              draggable
                              onDragStart={(ev) => ev.dataTransfer.setData('text/plain', 'attachment:' + att.id)}
                              disabled={!unl && state.coins < att.unlockCost}
                              onClick={() => buyOrToggleAttachment(att.id, att.unlockCost)}
                              className={`rounded border p-2 text-left cursor-grab transition-colors ${
                                eq
                                  ? 'bg-[#233b28] border-[#51cf66] ring-1 ring-[#69db7c]'
                                  : unl
                                  ? 'bg-[#161e19] border-white/20 hover:border-[#ffa94d]'
                                  : 'bg-[#1a1514] border-white/10 hover:border-[#ffd43b]/50'
                              }`}
                            >
                              <div className="text-[10px] font-bold truncate" style={{ color: att.badgeColor }}>
                                {att.name}
                              </div>
                              <div className="text-[10px] font-mono-num mt-0.5 font-bold text-white">
                                {eq ? '✓ Đang gắn' : unl ? '+ Gắn vào xe' : `Mua ${att.unlockCost.toLocaleString()}`}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Garage Filter & Search Bar: All / 5 Heavy Tanks / Regular Vehicles + Ownership + Search */}
              <div className="col-span-full flex flex-wrap items-center justify-between gap-2 bg-[#16201c] border border-white/15 rounded-lg p-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: `Tất cả (${VEHICLES.length})` },
                      { id: 'tanks', label: `5 Xe Tăng (${VEHICLES.filter((v) => v.isTank).length})` },
                      { id: 'cars', label: `Xe Thường (${VEHICLES.filter((v) => !v.isTank).length})` },
                    ] as Array<{ id: 'all' | 'tanks' | 'cars'; label: string }>
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        audioEngine.uiClick();
                        setGarageFilter(f.id);
                      }}
                      className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer transition-colors inline-flex items-center gap-1 ${
                        garageFilter === f.id
                          ? f.id === 'tanks'
                            ? 'bg-[#ff922b] text-[#111412]'
                            : 'bg-[#ffd43b] text-[#111412]'
                          : 'bg-[#212d28] text-[#c7d6c8] hover:bg-[#2c3b35]'
                      }`}
                    >
                      {f.id === 'tanks' ? <Shield className="w-3.5 h-3.5" /> : f.id === 'cars' ? <Car className="w-3.5 h-3.5" /> : null}
                      <span>{f.label}</span>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.uiClick();
                      setCompareEnabled((v) => !v);
                    }}
                    className={`px-2.5 py-1.5 rounded text-[11px] font-bold border cursor-pointer transition-colors ${
                      compareEnabled
                        ? 'bg-[#1c334a] border-[#74c0fc] text-[#d0ebff]'
                        : 'bg-[#1a2520] border-white/15 text-[#9cb09e]'
                    }`}
                  >
                    ⚖ So sánh: {compareEnabled ? 'BẬT' : 'TẮT'}
                  </button>
                  <span className="w-px h-5 bg-white/10 mx-1 hidden sm:inline-block" />
                  {(
                    [
                      { id: 'owned', label: 'Đã có' },
                      { id: 'locked', label: 'Chưa mở' },
                    ] as Array<{ id: 'owned' | 'locked'; label: string }>
                  ).map((of) => (
                    <button
                      key={of.id}
                      type="button"
                      onClick={() => {
                        audioEngine.uiClick();
                        setOwnershipFilter((cur) => (cur === of.id ? 'all' : of.id));
                      }}
                      className={`px-2.5 py-1.5 rounded text-xs font-bold cursor-pointer transition-colors ${
                        ownershipFilter === of.id
                          ? 'bg-[#38d9a9] text-[#111412]'
                          : 'bg-[#212d28] text-[#9cb09e] hover:bg-[#2c3b35]'
                      }`}
                    >
                      {of.label}
                    </button>
                  ))}
                </div>
                <div className="relative flex-1 min-w-[200px] max-w-xs">
                  <Search className="w-3.5 h-3.5 text-[#9cb09e] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={shopSearch}
                    onChange={(e) => setShopSearch(e.target.value)}
                    placeholder="Tìm xe hoặc xe tăng..."
                    className="w-full min-h-[34px] pl-8 pr-3 py-1 rounded bg-[#0f1613] border border-white/15 focus:border-[#74c0fc] outline-none text-xs text-white placeholder:text-[#7c9080]"
                  />
                </div>
              </div>

                <div className="col-span-full pixel-panel p-3.5 bg-[#19262c] border-2 border-[#3bc9db]/55 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-arcade text-sm sm:text-base font-bold text-[#66d9e8]">
                        SÚNG PHỤ HỖ TRỢ GẮN XE (LASER · LỬA · ĐIỆN · TỰ ĐỘNG BẮN)
                      </h3>
                      <p className="text-xs text-[#b7d1d9] mt-0.5">
                        Tháp pháo gắn trên nóc xe tự động khóa mục tiêu &amp; hỗ trợ xả đạn kể cả khi bạn đang cầm Kiếm hoặc Khiên!
                      </p>
                    </div>
                    <div className="text-xs font-mono-num px-2.5 py-1 rounded bg-[#11191d] border border-white/15 text-[#ffe066]">
                      Đang gắn:{' '}
                      <strong>
                        {state.vehicleAuxGunId && state.vehicleAuxGunId !== 'none'
                          ? getVehicleAuxGunById(state.vehicleAuxGunId)?.name
                          : 'Chưa gắn súng phụ'}
                      </strong>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                    {VEHICLE_AUX_GUNS.map((aux) => {
                      const auxUnlocked = !!state.unlockedVehicleAuxGuns?.[aux.id];
                      const auxEquipped = state.vehicleAuxGunId === aux.id;
                      const auxStats = getVehicleAuxGunComputedStats(state, aux.id) || {
                        cfg: aux,
                        lv: 1,
                        dmgMult: aux.dmgMult,
                        cooldownSec: aux.cooldownSec,
                      };
                      const auxUpCost = getVehicleAuxGunUpgradeCost(aux, auxStats.lv);
                      return (
                        <div
                          key={aux.id}
                          className={`rounded border p-2.5 flex flex-col justify-between gap-2 ${
                            auxEquipped
                              ? 'bg-[#173640] border-[#3bc9db] ring-1 ring-[#66d9e8]'
                              : 'bg-[#151e22] border-white/10'
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-1 text-[10px]">
                              <span className="font-bold truncate" style={{ color: aux.coreColor }}>
                                {aux.tag}
                              </span>
                              <span className="font-mono-num font-bold text-[#ffe066] shrink-0">
                                {auxUnlocked ? `LV.${auxStats.lv}` : `${aux.unlockCost} XU`}
                              </span>
                            </div>
                            <div className="font-arcade text-xs font-bold text-white truncate">{aux.name}</div>
                            <div className="text-[11px] text-[#bfd1d6] leading-snug">{aux.desc}</div>
                            <div className="text-[10px] font-mono-num text-[#8ce99a] font-semibold">
                              ST x{auxStats.dmgMult.toFixed(2)} · Hồi {aux.cooldownSec}s
                            </div>
                          </div>
                          {!auxUnlocked ? (
                            <button
                              onClick={() => buyOrEquipAuxGun(aux.id as Exclude<VehicleAuxGunId, 'none'>, aux.unlockCost)}
                              disabled={state.coins < aux.unlockCost}
                              className="pixel-btn w-full py-1.5 px-2 bg-[#ffd43b] text-[#111412] text-[11px] font-bold font-mono-num"
                            >
                              MUA ({aux.unlockCost} XU)
                            </button>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => buyOrEquipAuxGun(aux.id as Exclude<VehicleAuxGunId, 'none'>, aux.unlockCost)}
                                className={`pixel-btn flex-1 py-1.5 px-1.5 text-[10px] font-bold whitespace-nowrap ${
                                  auxEquipped ? 'bg-[#51cf66] text-[#111412]' : 'bg-[#22b8cf] text-[#111412]'
                                }`}
                              >
                                {auxEquipped ? 'ĐANG GẮN (GỠ)' : 'GẮN LÊN XE'}
                              </button>
                              <button
                                onClick={() => upgradeAuxGun(aux.id as Exclude<VehicleAuxGunId, 'none'>, auxUpCost)}
                                disabled={state.coins < auxUpCost}
                                className="pixel-btn py-1.5 px-2 bg-[#fab005] text-[#111412] text-[10px] font-bold font-mono-num whitespace-nowrap"
                              >
                                +{auxUpCost}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
                {(() => {
                  const q = shopSearch.trim().toLowerCase();
                  const filteredVehs = VEHICLES.filter((v) => {
                    if (garageFilter === 'tanks' && !v.isTank) return false;
                    if (garageFilter === 'cars' && v.isTank) return false;
                    const unl = !!state.unlockedVehicles?.[v.id];
                    if (ownershipFilter === 'owned' && !unl) return false;
                    if (ownershipFilter === 'locked' && unl) return false;
                    if (!q) return true;
                    return `${v.name} ${v.tag} ${v.desc}`.toLowerCase().includes(q);
                  });
                  if (filteredVehs.length === 0) {
                    return (
                      <div className="col-span-full pixel-panel p-6 text-center text-xs text-[#9cb09e]">
                        Không tìm thấy chiến xa nào phù hợp với bộ lọc hiện tại.
                      </div>
                    );
                  }
                  return filteredVehs.map((veh) => {
                const unlocked = !!state.unlockedVehicles?.[veh.id];
                const equipped = state.equippedVehicleId === veh.id;
                const vStats = getVehicleComputedStats(state, veh.id);
                const lv = vStats.lv;
                const stars = vStats.stars;
                const upgCost = getVehicleUpgradeCost(veh, lv);
                const armorCost = getVehicleArmorCost(veh, vStats.armorLv);
                const speedCost = getVehicleSpeedCost(veh, vStats.speedLv);
                const skillCost = getVehicleSkillCost(veh, vStats.skillLv);
                const starCost = getVehicleStarCost(veh, stars);
                const nextStarMeta = stars < 3 ? VEHICLE_STAR_TIERS[stars] : null;
                const curStarMeta = stars > 0 ? VEHICLE_STAR_TIERS[stars - 1] : null;
                const mountedGun = state.mountedGunId !== 'none' && !!state.unlockedGuns?.[state.mountedGunId]
                  ? getGunById(state.mountedGunId as GunId)
                  : null;
                const mountedGunStars = mountedGun ? state.gunStars?.[mountedGun.id] || 0 : 0;
                const alreadyMounted = equipped && !!currentGun && state.mountedGunId === currentGun.id;
                const restrictedHeroLocked = !!veh.heroRestricted && !state.unlockedHeroes?.[veh.heroRestricted];
                const wrongHeroEquipped = !!veh.heroRestricted && state.selectedHeroId !== veh.heroRestricted;
                const thisVehSlots = getVehicleGunSlots(state, veh.id);

                return (
                  <div
                    key={veh.id}
                    className={`pixel-panel p-3.5 flex flex-col justify-between gap-3 ${
                      equipped
                        ? 'ring-2 ring-[#74c0fc] bg-[#2c3f4a]'
                        : veh.isTank
                        ? 'ring-2 ring-[#ff922b]/80 bg-[#252820]'
                        : veh.heroRestricted
                        ? 'ring-1 ring-[#ff2a4b]/70 bg-[#261920]'
                        : veh.isNew
                        ? 'ring-1 ring-[#74c0fc]/55 bg-[#29353c]'
                        : 'bg-[#2a342c]'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span
                          className="font-semibold truncate"
                          style={{
                            color: veh.isTank
                              ? '#ffa94d'
                              : veh.heroRestricted
                              ? '#ff4d6d'
                              : veh.isNew
                              ? '#74c0fc'
                              : '#a3b5a4',
                          }}
                        >
                          {veh.isTank
                            ? `XE TĂNG VIP · ${veh.weaponSlotsCount} Ô SÚNG`
                            : veh.heroRestricted
                            ? 'ĐỘC QUYỀN · ABYSS'
                            : veh.isNew
                            ? `XE MỚI · ${veh.tag}`
                            : veh.tag}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                          {vStats.isHalfPower && (
                            <span className="px-1.5 py-0.5 rounded bg-[#3b1518] text-[#ff8787] border border-[#ff6b6b]/60 text-[10px] font-mono-num font-bold">
                              -50% SM
                            </span>
                          )}
                          {vStats.hasRiskSkill && (
                            <span className="px-1.5 py-0.5 rounded bg-[#16333d] text-[#66d9e8] border border-[#00f0ff]/60 text-[10px] font-mono-num font-bold">
                              +CHIÊU MỚI
                            </span>
                          )}
                          {vStats.riskDelta !== 0 && (
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-mono-num font-bold border ${
                                vStats.riskDelta > 0
                                  ? 'bg-[#193622] text-[#8ce99a] border-[#51cf66]/60'
                                  : 'bg-[#381818] text-[#ffa8a8] border-[#ff6b6b]/60'
                              }`}
                            >
                              Chỉ số {vStats.riskDelta > 0 ? `+${vStats.riskDelta}` : vStats.riskDelta}
                            </span>
                          )}
                          {vStats.forgeLv > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-[#36111c] text-[#ff4d6d] border border-[#ff2a4b]/60 text-[10px] font-mono-num font-bold">
                              RÈN +{vStats.forgeLv}
                            </span>
                          )}
                          <span className="font-mono-num text-xs tracking-tight text-[#ffd43b]">
                            {'★'.repeat(stars)}
                            <span className="text-[#4a574d]">{'★'.repeat(3 - stars)}</span>
                          </span>
                          <span className={`font-mono-num font-bold ${equipped ? 'text-[#74c0fc]' : 'text-[#c2d1c4]'}`}>
                            {equipped ? `LÁI · LV.${lv}` : unlocked ? `LV.${lv}` : 'CHƯA MỞ'}
                          </span>
                        </div>
                      </div>

                      <div className="w-full h-24 bg-[#18201a] border-2 border-[#0e120f] rounded flex items-center justify-center relative">
                        <VehiclePreviewCanvas
                          vehicleId={veh.id}
                          skinId={state.equippedVehicleSkins?.[veh.id] || 'default'}
                          stars={stars}
                          forgeLv={vStats.forgeLv}
                          dir={previewDir}
                          slotGuns={thisVehSlots}
                          slotGunStars={state.gunStars}
                          slotGunSkins={state.equippedGunSkins}
                          equippedAttachments={equipped ? state.equippedAttachments : undefined}
                          equippedArmorPlates={equipped ? state.equippedVehicleArmorPlates : undefined}
                          mountedGunId={equipped && mountedGun ? mountedGun.id : undefined}
                          mountedGunSkinId={mountedGun ? state.equippedGunSkins?.[mountedGun.id] || 'default' : 'default'}
                          mountedGunStars={mountedGunStars}
                          auxGunId={equipped ? state.vehicleAuxGunId : undefined}
                        />
                        {veh.isTank && (
                          <span className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-[#2b1a0c]/90 border border-[#ff922b] text-[9px] font-bold text-[#ffd43b]">
                            Laser · Băng · Lửa · Pháo
                          </span>
                        )}
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-arcade text-base font-bold text-white truncate">{veh.name}</h3>
                          {curStarMeta && (
                            <span className="text-[10px] font-bold text-[#ffd43b] shrink-0">{curStarMeta.title}</span>
                          )}
                        </div>
                        <p className="text-xs text-[#c6d4c7] mt-0.5 leading-relaxed">{veh.desc}</p>
                        <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 font-mono-num text-[11px] text-[#8ce99a] mt-1.5 font-semibold">
                          <span>+{vStats.speedBonus} Tốc · +{vStats.hpBonus} HP</span>
                          <span>ST x{vStats.dmgMult.toFixed(2)}</span>
                          <span className="text-[#74c0fc]">
                            Giáp {Math.round(vStats.armorPct * 100)}% (Lv.{vStats.armorLv})
                          </span>
                          <span className="text-[#ffe066]">
                            Tốc Lv.{vStats.speedLv} · Chiêu x{vStats.skillMult.toFixed(2)}
                          </span>
                        </div>
                        {compareEnabled && !equipped && (() => {
                          const eqV = getVehicleComputedStats(state, state.equippedVehicleId);
                          const hpD = vStats.hpBonus - eqV.hpBonus;
                          const dmgD = vStats.dmgMult - eqV.dmgMult;
                          const spdD = vStats.speedBonus - eqV.speedBonus;
                          return (
                            <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px] font-mono-num">
                              {hpD !== 0 && (
                                <span className={`px-1.5 py-0.5 rounded border font-bold ${hpD > 0 ? 'bg-[#173624] border-[#51cf66]/60 text-[#8ce99a]' : 'bg-[#3b1518] border-[#ff6b6b]/60 text-[#ffa8a8]'}`}>
                                  HP {hpD > 0 ? `+${hpD}` : hpD}
                                </span>
                              )}
                              {Math.abs(dmgD) >= 0.01 && (
                                <span className={`px-1.5 py-0.5 rounded border font-bold ${dmgD > 0 ? 'bg-[#173624] border-[#51cf66]/60 text-[#8ce99a]' : 'bg-[#3b1518] border-[#ff6b6b]/60 text-[#ffa8a8]'}`}>
                                  ST {dmgD > 0 ? `+${dmgD.toFixed(2)}` : dmgD.toFixed(2)}
                                </span>
                              )}
                              {spdD !== 0 && (
                                <span className={`px-1.5 py-0.5 rounded border font-bold ${spdD > 0 ? 'bg-[#173624] border-[#51cf66]/60 text-[#8ce99a]' : 'bg-[#3b1518] border-[#ff6b6b]/60 text-[#ffa8a8]'}`}>
                                  Tốc {spdD > 0 ? `+${spdD}` : spdD}
                                </span>
                              )}
                            </div>
                          );
                        })()}
                        {veh.isTank && (
                          <div className="mt-1 text-[10px] font-bold text-[#74c0fc]">
                            Tháp Pháo Đa Đạn: x{veh.tankAmmoBonus?.toFixed(1) || '3.0'} ST · Chui vô (+26% Giáp) / Ngó lên (+25% Sức Mạnh)
                          </div>
                        )}
                        <div className="text-[11px] text-[#ffe066] mt-0.5">
                          Súng gắn: {mountedGun ? mountedGun.name : 'Chưa gắn'}
                        </div>
                      </div>

                      {nextStarMeta && (
                        <div className="bg-[#1b2630] border border-[#74c0fc]/40 rounded p-2 text-[11px]">
                          <div className="font-bold text-[#74c0fc]">
                            BỌC GIÁP {nextStarMeta.star}★: {nextStarMeta.title}
                          </div>
                          <div className="text-[#d6e4f0] mt-0.5 leading-snug">{nextStarMeta.detail}</div>
                        </div>
                      )}

                      <div className="bg-[#1b241d] border border-white/10 rounded p-2.5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-[#74c0fc]">
                          <span>
                            Kỹ Năng Xe [{veh.specialSkill.keyLabel}]: {veh.specialSkill.name}
                          </span>
                          <span className="font-mono-num text-[#ffd43b]">
                            {((veh.specialSkill.cooldownSec ?? 8) * vStats.cdrMult).toFixed(1)}s
                          </span>
                        </div>
                        <div className="text-xs text-[#d6e3d7] mt-0.5 leading-snug">{veh.specialSkill.summary}</div>
                      </div>

                      {veh.isTank && veh.tankSkills && (
                        <div className="bg-[#181f17] border border-[#ff922b]/45 rounded p-2 space-y-1">
                          <div className="text-[11px] font-bold text-[#ffa94d]">
                            5 Chiêu Đặc Biệt Xe Tăng ([4]–[8])
                          </div>
                          {veh.tankSkills.map((ts, tsIdx) => (
                            <div key={ts.id} className="text-[10px] leading-snug border-t border-white/5 pt-1">
                              <div className="flex items-center justify-between gap-1 font-bold">
                                <span style={{ color: ts.color }}>[{tsIdx + 4}] {ts.name}</span>
                                <span className="font-mono-num text-[#ffd43b] shrink-0">{ts.cooldownSec}s</span>
                              </div>
                              <div className="text-[#d6e3d7]">{ts.summary}</div>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="bg-[#141b16] border border-white/10 rounded p-2 space-y-1.5">
                        <div className="text-[11px] font-bold text-[#66d9e8]">
                          3 Chiêu Riêng Của Xe (Chiêu LV.{vStats.skillLv})
                        </div>
                        {getVehicleThreeSkills(veh).map((sk) => {
                          const active = unlocked && vStats.skillLv >= sk.requiredSkillLv;
                          return (
                            <div
                              key={sk.tier}
                              className={`text-[10px] leading-snug border-t border-white/5 pt-1 ${
                                active ? 'text-[#e8f5e9]' : 'text-[#7e8f80]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1 font-bold">
                                <span style={{ color: active ? sk.color : '#8b998c' }}>{sk.name}</span>
                                <span className="font-mono-num shrink-0">
                                  {active ? 'Đã mở' : `Mở ở Chiêu Lv.${sk.requiredSkillLv}`}
                                </span>
                              </div>
                              <div>{sk.summary}</div>
                            </div>
                          );
                        })}
                      </div>

                      {unlocked && (
                        <div className="bg-[#141c16] border border-[#2f6b47] rounded p-2 text-xs space-y-1.5">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-bold text-[#ffd43b] text-[11px]">
                              Ô LẮP SÚNG ({veh.weaponSlotsCount} Ô · THẢ SÚNG VÀO ĐÂY):
                            </span>
                            <button
                              type="button"
                              onClick={() => quickFillVehicleSlots(veh.id)}
                              className="px-1.5 py-0.5 rounded bg-[#2f9e44] text-white text-[9px] font-bold cursor-pointer inline-flex items-center gap-0.5"
                            >
                              <Zap className="w-2.5 h-2.5" />
                              <span>Lắp nhanh</span>
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto custom-scroll pr-1">
                            {Array.from({ length: veh.weaponSlotsCount }).map((_, slotIdx) => {
                              const assignedGunId = thisVehSlots[slotIdx] || 'none';
                              return (
                                <div
                                  key={slotIdx}
                                  onDragOver={(e) => e.preventDefault()}
                                  onDrop={(e) => {
                                    e.preventDefault();
                                    const raw = e.dataTransfer.getData('text/plain');
                                    if (!raw || raw.startsWith('attachment:') || raw.startsWith('hero:')) return;
                                    const droppedGunId = (raw.startsWith('gun:') ? raw.replace('gun:', '') : raw) as GunId;
                                    if (GUNS.some((g) => g.id === droppedGunId)) {
                                      setVehicleSlotGun(slotIdx, droppedGunId, veh.id);
                                    }
                                  }}
                                  className="flex items-center gap-1 bg-[#1b261d] border border-white/20 hover:border-[#ffd43b] rounded px-1.5 py-1"
                                >
                                  <span className="text-[10px] text-[#8ce99a]">#{slotIdx + 1}</span>
                                  <select
                                    value={assignedGunId}
                                    onChange={(e) => setVehicleSlotGun(slotIdx, e.target.value as GunId | 'none', veh.id)}
                                    className="bg-[#111612] text-white text-[11px] rounded border border-[#2f6b47] px-1 py-0.5 max-w-[110px]"
                                  >
                                    <option value="none">-- Trống --</option>
                                    {GUNS.map((g) => {
                                      const unl = !!state.unlockedGuns?.[g.id];
                                      const rem = getGunRemainingCount(state, g.id);
                                      const isHere = assignedGunId === g.id;
                                      return (
                                        <option
                                          key={g.id}
                                          value={g.id}
                                          disabled={!unl || (equipped && !isHere && rem <= 0)}
                                        >
                                          {g.name} {!unl ? '(Khóa)' : isHere ? '(Gắn)' : equipped && rem <= 0 ? '(Hết)' : ''}
                                        </option>
                                      );
                                    })}
                                  </select>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                      {renderGearSkinSelector('vehicle', veh.id, unlocked)}
                    </div>

                    <div className="flex flex-col gap-2 pt-1">
                      {!unlocked ? (
                        <button
                          onClick={() => buyVehicle(veh.id, veh.unlockCost)}
                          disabled={restrictedHeroLocked || wrongHeroEquipped || state.coins < veh.unlockCost}
                          className="pixel-btn w-full py-2 px-3 bg-[#ffd43b] text-[#111412] text-xs font-bold font-mono-num whitespace-nowrap"
                        >
                          {restrictedHeroLocked || wrongHeroEquipped
                            ? `CẦN CHỌN ABYSS (${veh.unlockCost} XU)`
                            : `MUA XE (${veh.unlockCost} XU)`}
                        </button>
                      ) : (
                        <>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => equipVehicle(veh.id)}
                              disabled={equipped || wrongHeroEquipped}
                              className={`pixel-btn flex-1 py-2 px-2 text-xs font-bold whitespace-nowrap ${
                                equipped ? 'bg-[#51cf66] text-[#111412]' : 'bg-[#4dabf7] text-[#111412]'
                              }`}
                            >
                              {equipped ? 'ĐANG CHỌN' : wrongHeroEquipped ? 'RIÊNG ABYSS' : 'CHỌN XE'}
                            </button>
                            <button
                              onClick={() => upgradeVehicle(veh.id, upgCost)}
                              disabled={state.coins < upgCost}
                              className="pixel-btn flex-1 py-2 px-2 bg-[#fab005] text-[#111412] text-xs font-bold font-mono-num whitespace-nowrap"
                            >
                              NÂNG LV ({upgCost})
                            </button>
                          </div>
                          <div className="grid grid-cols-3 gap-1.5">
                            <button
                              onClick={() => upgradeVehicleArmor(veh.id, armorCost)}
                              disabled={state.coins < armorCost}
                              className="pixel-btn py-1.5 px-1 bg-[#364fc7] text-white text-[10px] font-bold font-mono-num leading-tight"
                              title="Nâng Độ Giáp & HP"
                            >
                              +GIÁP Lv.{vStats.armorLv + 1}
                              <div className="text-[#ffd43b]">{armorCost}</div>
                            </button>
                            <button
                              onClick={() => upgradeVehicleSpeed(veh.id, speedCost)}
                              disabled={state.coins < speedCost}
                              className="pixel-btn py-1.5 px-1 bg-[#0c8599] text-white text-[10px] font-bold font-mono-num leading-tight"
                              title="Nâng Tốc Độ Xe"
                            >
                              +TỐC Lv.{vStats.speedLv + 1}
                              <div className="text-[#ffd43b]">{speedCost}</div>
                            </button>
                            <button
                              onClick={() => upgradeVehicleSkill(veh.id, skillCost)}
                              disabled={state.coins < skillCost}
                              className="pixel-btn py-1.5 px-1 bg-[#9c36b5] text-white text-[10px] font-bold font-mono-num leading-tight"
                              title="Nâng Chiêu Xe [SPACE]"
                            >
                              +CHIÊU Lv.{vStats.skillLv + 1}
                              <div className="text-[#ffd43b]">{skillCost}</div>
                            </button>
                          </div>
                          <button
                            onClick={() => upgradeVehicleStar(veh.id, stars, starCost)}
                            disabled={stars >= 3 || state.coins < starCost}
                            className={`pixel-btn w-full py-1.5 px-2 text-xs font-bold font-mono-num whitespace-nowrap ${
                              stars >= 3
                                ? 'bg-[#364238] text-[#ffd43b]'
                                : 'bg-gradient-to-r from-[#339af0] to-[#74c0fc] text-[#111412]'
                            }`}
                          >
                            {stars >= 3
                              ? 'ĐÃ ĐẠT 3★ GIÁP TỐI ĐA'
                              : `BỌC GIÁP ${stars + 1}★ (${starCost} XU)`}
                          </button>
                          <button
                            onClick={() => mountCurrentGunOnVehicle(veh.id)}
                            disabled={wrongHeroEquipped || !currentGun}
                            className={`pixel-btn w-full py-1.5 px-2 text-xs font-bold whitespace-nowrap ${
                              alreadyMounted
                                ? 'bg-[#3b6e4c] text-[#d8f5a2]'
                                : currentGun
                                ? 'bg-[#e67700] text-white'
                                : 'bg-[#2a312c] text-[#868e96]'
                            }`}
                          >
                            {!currentGun
                              ? 'CHƯA CHỌN SÚNG 1'
                              : alreadyMounted
                              ? `✓ ĐÃ GẮN: ${currentGun.name}`
                              : `GẮN ${currentGun.name} LÊN XE`}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              });
              })()}
              </>
          ) : mode === 'wings' ? (
            <>
              <div className="col-span-full pixel-panel p-3 bg-[#151c28] border-2 border-[#74c0fc]/55 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-arcade text-sm font-bold text-[#74c0fc]">
                    KHO 20 ĐÔI CÁNH CHIẾN THẦN ({WINGS.filter((w) => !!state.unlockedWings?.[w.id]).length}/20 ĐÃ SỞ HỮU)
                  </h3>
                  <p className="text-xs text-[#c8d8e6]">
                    Mua và đeo cánh để hiện trực tiếp trên lưng nhân vật, tăng mạnh HP, Sát Thương, Tốc Độ và Giáp Thép!
                  </p>
                </div>
                {state.equippedWingId && state.equippedWingId !== 'none' && (
                  <button
                    onClick={() => {
                      audioEngine.uiClick();
                      onUpdateState((prev) => ({ ...prev, equippedWingId: 'none' }));
                    }}
                    className="pixel-btn px-3 py-1.5 bg-[#343a40] text-white text-xs font-bold cursor-pointer"
                  >
                    Tháo Cánh Đang Đeo
                  </button>
                )}
              </div>
              {WINGS.map((w) => {
                const owned = !!state.unlockedWings?.[w.id];
                const equipped = state.equippedWingId === w.id;
                const rarityBorder =
                  w.rarity === 'MYTHIC' ? 'border-[#ffd43b]'
                  : w.rarity === 'LEGENDARY' ? 'border-[#ff922b]'
                  : w.rarity === 'EPIC' ? 'border-[#cc5de8]'
                  : w.rarity === 'RARE' ? 'border-[#38bdf8]'
                  : 'border-white/20';
                return (
                  <div
                    key={w.id}
                    className={`pixel-panel p-3 bg-[#121820] border-2 ${equipped ? 'border-[#51cf66] ring-2 ring-[#51cf66]/40' : rarityBorder} flex flex-col gap-2`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-bold text-xs truncate" style={{ color: w.glowColor }}>{w.name}</span>
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-black/55 text-[#ffe066] shrink-0">{w.tag}</span>
                    </div>
                    <div className="bg-[#0b1016] border border-white/10 rounded p-1 flex items-center justify-center">
                      <WingPreviewCanvas wingId={w.id} />
                    </div>
                    <div className="text-[10.5px] font-mono-num text-[#8ce99a] font-bold">
                      +{w.hpBonus} HP · +{Math.round(w.dmgPctBonus * 100)}% ST · +{w.speedBonus} Tốc · +{Math.round(w.armorBonus * 100)}% Giáp
                    </div>
                    <p className="text-[10px] text-[#c5d3de] leading-snug">{w.desc}</p>
                    {owned ? (
                      <button
                        onClick={() => {
                          audioEngine.uiClick();
                          onUpdateState((prev) => ({
                            ...prev,
                            equippedWingId: equipped ? 'none' : w.id,
                          }));
                        }}
                        className={`pixel-btn w-full py-2 text-xs font-bold cursor-pointer ${
                          equipped ? 'bg-[#51cf66] text-[#111412]' : 'bg-[#364fc7] text-white'
                        }`}
                      >
                        {equipped ? '✓ ĐANG ĐEO CÁNH NÀY' : 'ĐEO CÁNH LÊN LƯNG'}
                      </button>
                    ) : (
                      <div className="grid grid-cols-2 gap-1.5 mt-auto">
                        <button
                          disabled={state.coins < w.unlockCostCoins}
                          onClick={() => {
                            audioEngine.gachaWin(true);
                            onUpdateState((prev) => ({
                              ...prev,
                              coins: prev.coins - w.unlockCostCoins,
                              unlockedWings: { ...(prev.unlockedWings || {}), [w.id]: true },
                              equippedWingId: w.id,
                            }));
                          }}
                          className="pixel-btn py-1.5 px-1 bg-[#fab005] disabled:bg-[#2a2e35] disabled:text-[#6c757d] text-[#111412] text-[10px] font-bold font-mono-num cursor-pointer disabled:cursor-not-allowed"
                        >
                          {w.unlockCostCoins.toLocaleString()} Xu
                        </button>
                        <button
                          disabled={(state.diamonds || 0) < w.unlockCostDiamonds}
                          onClick={() => {
                            audioEngine.gachaWin(true);
                            onUpdateState((prev) => ({
                              ...prev,
                              diamonds: (prev.diamonds || 0) - w.unlockCostDiamonds,
                              unlockedWings: { ...(prev.unlockedWings || {}), [w.id]: true },
                              equippedWingId: w.id,
                            }));
                          }}
                          className="pixel-btn py-1.5 px-1 bg-[#22b8cf] disabled:bg-[#2a2e35] disabled:text-[#6c757d] text-[#111412] text-[10px] font-bold font-mono-num cursor-pointer disabled:cursor-not-allowed inline-flex items-center justify-center gap-0.5"
                        >
                          <span>{w.unlockCostDiamonds}</span>
                          <Diamond className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          ) : mode === 'attachments' ? (
            <>
              {/* 5 Universal Vehicle Armor Plates (Drop from Bosses or Buy/Upgrade here) */}
              <div className="col-span-full pixel-panel p-4 bg-[#172329] border-2 border-[#ffd43b]/55 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-arcade text-sm sm:text-base font-bold text-[#ffd43b]">
                      5 MẢNH GIÁP XE CƠ GIỚI CHỐNG ĐẠN BOSS (ĐẦU · ĐUÔI · BÁNH · GẦM · THÂN)
                    </h3>
                    <p className="text-xs text-[#c5d7e0] mt-0.5">
                      Dùng chung cho mọi xe, tự động đổi tông màu &amp; chi tiết khớp theo xe đang lái! Rơi miễn phí từ Rương Boss/Thần hoặc mua trực tiếp, hấp thụ sát thương (-X) và có tỷ lệ làm chệch đạn Boss!
                    </p>
                  </div>
                  <div className="text-xs font-mono-num px-2.5 py-1 rounded bg-black/45 border border-[#ffd43b]/40 text-[#8ce99a]">
                    Đang lắp:{' '}
                    {VEHICLE_ARMOR_PLATES.filter((p) => !!state.unlockedVehicleArmorPlates?.[p.slot] && !!state.equippedVehicleArmorPlates?.[p.slot]).length}/5 mảnh
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                  {VEHICLE_ARMOR_PLATES.map((plate) => {
                    const unlocked = !!state.unlockedVehicleArmorPlates?.[plate.slot];
                    const equipped = unlocked && !!state.equippedVehicleArmorPlates?.[plate.slot];
                    const pStats = getVehiclePlateStats(state, plate.slot);
                    const upgCost = Math.round(plate.upgradeBaseCost * Math.pow(1.45, pStats.lv - 1));
                    return (
                      <div
                        key={plate.slot}
                        className={`rounded-lg border p-3 flex flex-col justify-between gap-2.5 ${
                          equipped
                            ? 'bg-[#1d312a] border-[#51cf66] ring-1 ring-[#51cf66]/60'
                            : unlocked
                            ? 'bg-[#152026] border-white/20'
                            : 'bg-[#11181c] border-white/10'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-1 text-[10px]">
                            <span className="px-1.5 py-0.5 rounded bg-black/45 border border-[#ffd43b]/40 text-[#ffd43b] font-bold">
                              {plate.shortLabel}
                            </span>
                            <span className="font-mono-num font-bold text-[#8ce99a]">
                              {equipped ? `ĐÃ LẮP · LV.${pStats.lv}` : unlocked ? `LV.${pStats.lv}` : `${plate.unlockCost.toLocaleString()} Xu`}
                            </span>
                          </div>
                          <h4 className="font-arcade text-xs sm:text-sm font-bold text-white leading-snug">{plate.name}</h4>
                          <p className="text-[11px] text-[#bfd1da] leading-snug">{plate.desc}</p>
                          <div className="grid grid-cols-1 gap-0.5 text-[10.5px] font-mono-num pt-1">
                            <span className="text-[#ff8787] font-bold">Máu giáp: {pStats.maxHp} HP</span>
                            <span className="text-[#74c0fc] font-bold">
                              Hấp thụ {Math.round(plate.absorbPct * 100)}% ST · Chệch đạn {Math.round(pStats.deflectChance * 100)}%
                            </span>
                          </div>
                        </div>

                        {!unlocked ? (
                          <button
                            type="button"
                            onClick={() => buyOrToggleVehiclePlate(plate.slot, plate.unlockCost)}
                            disabled={state.coins < plate.unlockCost}
                            className="pixel-btn w-full py-2 px-2 bg-[#ffd43b] text-[#111412] text-[11px] font-bold font-mono-num"
                          >
                            MUA GIÁP ({plate.unlockCost.toLocaleString()} Xu)
                          </button>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => buyOrToggleVehiclePlate(plate.slot, 0)}
                              className={`pixel-btn flex-1 py-1.5 px-1.5 text-[10px] font-bold whitespace-nowrap ${
                                equipped ? 'bg-[#51cf66] text-[#111412]' : 'bg-[#4dabf7] text-[#111412]'
                              }`}
                            >
                              {equipped ? '✓ Đang Lắp' : 'Lắp Vào Xe'}
                            </button>
                            <button
                              type="button"
                              onClick={() => upgradeVehiclePlate(plate.slot, upgCost)}
                              disabled={state.coins < upgCost}
                              className="pixel-btn py-1.5 px-2 bg-[#fab005] text-[#111412] text-[10px] font-bold font-mono-num whitespace-nowrap"
                              title={`Nâng Lv.${pStats.lv + 1}`}
                            >
                              +Lv ({upgCost.toLocaleString()})
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {VEHICLE_ATTACHMENTS.map((att) => {
                const unlocked = !!state.unlockedAttachments?.[att.id];
                const equipped = !!state.equippedAttachments?.[att.id];
                const attStats = getAttachmentComputedStats(state, att.id);
                const lv = attStats.lv;
                const upgCost = getAttachmentUpgradeCost(att, lv);

                return (
                  <div
                    key={att.id}
                    className={`pixel-panel p-4 flex flex-col justify-between gap-3 ${
                      equipped ? 'ring-2 ring-[#51cf66] bg-[#213326]' : 'bg-[#222a24]'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold truncate" style={{ color: att.badgeColor }}>
                          {att.tag}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {attStats.isHalfPower && (
                            <span className="px-1.5 py-0.5 rounded bg-[#3b1518] text-[#ff8787] border border-[#ff6b6b]/60 text-[10px] font-mono-num font-bold">
                              -50% SM
                            </span>
                          )}
                          {attStats.hasRiskSkill && (
                            <span className="px-1.5 py-0.5 rounded bg-[#16333d] text-[#66d9e8] border border-[#00f0ff]/60 text-[10px] font-mono-num font-bold">
                              +CHIÊU MỚI
                            </span>
                          )}
                          {attStats.riskDelta !== 0 && (
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-mono-num font-bold border ${
                                attStats.riskDelta > 0
                                  ? 'bg-[#193622] text-[#8ce99a] border-[#51cf66]/60'
                                  : 'bg-[#381818] text-[#ffa8a8] border-[#ff6b6b]/60'
                              }`}
                            >
                              Chỉ số {attStats.riskDelta > 0 ? `+${attStats.riskDelta}` : attStats.riskDelta}
                            </span>
                          )}
                          <span className="font-mono-num font-bold tabular-nums text-[#ffd43b]">
                            {equipped ? `Đang Gắn · LV.${lv}` : unlocked ? `LV.${lv}` : `${att.unlockCost.toLocaleString()} Xu`}
                          </span>
                        </div>
                      </div>

                      <h3 className="font-arcade text-base font-bold text-white">{att.name}</h3>
                      <p className="text-xs text-[#c8d8ca] leading-relaxed">{att.desc}</p>

                      <div className="flex items-center gap-3 text-xs font-mono-num tabular-nums text-[#8ce99a] pt-1">
                        <span>Uy lực x{attStats.dmgMult.toFixed(2)}</span>
                        <span aria-hidden="true">·</span>
                        <span>Bán kính {attStats.radius}px</span>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 pt-2">
                      {!unlocked ? (
                        <button
                          onClick={() => buyOrToggleAttachment(att.id, att.unlockCost)}
                          disabled={state.coins < att.unlockCost}
                          className="pixel-btn min-h-[42px] w-full py-2 px-3 bg-[#ffd43b] text-[#111412] text-xs font-bold font-mono-num tabular-nums"
                        >
                          Mua Trang Bị ({att.unlockCost.toLocaleString()} Xu)
                        </button>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => buyOrToggleAttachment(att.id, 0)}
                            className={`pixel-btn min-h-[40px] flex-1 py-2 px-2 text-xs font-bold whitespace-nowrap ${
                              equipped ? 'bg-[#51cf66] text-[#111412]' : 'bg-[#4dabf7] text-[#111412]'
                            }`}
                          >
                            {equipped ? 'Đang Gắn (Gỡ)' : 'Gắn Lên Xe'}
                          </button>
                          <button
                            onClick={() => upgradeAttachment(att.id, upgCost)}
                            disabled={state.coins < upgCost}
                            className="pixel-btn min-h-[40px] flex-1 py-2 px-2 bg-[#fab005] text-[#111412] text-xs font-bold font-mono-num tabular-nums whitespace-nowrap"
                          >
                            Nâng Lv.{lv + 1} ({upgCost.toLocaleString()})
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </>
          ) : (
            <>
              {/* Search, Quick Filter & Compare Bar for Shields */}
              <div className="col-span-full flex flex-wrap items-center justify-between gap-2 bg-[#16201c] border border-white/15 rounded-lg p-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: `Tất cả (${SHIELDS.length})` },
                      { id: 'owned', label: `Đã sở hữu (${SHIELDS.filter((s) => !!state.unlockedShields?.[s.id]).length})` },
                      { id: 'locked', label: `Chưa mở (${SHIELDS.filter((s) => !state.unlockedShields?.[s.id]).length})` },
                    ] as Array<{ id: 'all' | 'owned' | 'locked'; label: string }>
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        audioEngine.uiClick();
                        setOwnershipFilter(f.id);
                      }}
                      className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer transition-colors ${
                        ownershipFilter === f.id
                          ? 'bg-[#38d9a9] text-[#111412]'
                          : 'bg-[#212d28] text-[#c7d6c8] hover:bg-[#2c3b35]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                  <span className="w-px h-5 bg-white/10 mx-1 hidden sm:inline-block" />
                  {(
                    [
                      { id: 'all', label: 'Mọi loại' },
                      { id: 'reflect', label: 'Phản ST' },
                      { id: 'tank', label: 'Giáp cao' },
                      { id: 'bash', label: 'Đẩy lùi rộng' },
                    ] as Array<{ id: 'all' | 'reflect' | 'tank' | 'bash'; label: string }>
                  ).map((sf) => (
                    <button
                      key={sf.id}
                      type="button"
                      onClick={() => {
                        audioEngine.uiClick();
                        setShieldCategoryFilter(sf.id);
                      }}
                      className={`px-2.5 py-1.5 rounded text-[11px] font-bold cursor-pointer transition-colors ${
                        shieldCategoryFilter === sf.id
                          ? 'bg-[#ffd43b] text-[#111412]'
                          : 'bg-[#1a2520] text-[#b4c7b8] hover:bg-[#26342e]'
                      }`}
                    >
                      {sf.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.uiClick();
                      setCompareEnabled((v) => !v);
                    }}
                    className={`px-2.5 py-1.5 rounded text-[11px] font-bold border cursor-pointer transition-colors ${
                      compareEnabled
                        ? 'bg-[#1c334a] border-[#74c0fc] text-[#d0ebff]'
                        : 'bg-[#1a2520] border-white/15 text-[#9cb09e]'
                    }`}
                  >
                    ⚖ So sánh: {compareEnabled ? 'BẬT' : 'TẮT'}
                  </button>
                </div>
                <div className="relative flex-1 min-w-[200px] max-w-xs">
                  <Search className="w-3.5 h-3.5 text-[#9cb09e] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={shopSearch}
                    onChange={(e) => setShopSearch(e.target.value)}
                    placeholder="Tìm khiên theo tên, hiệu ứng..."
                    className="w-full min-h-[34px] pl-8 pr-3 py-1 rounded bg-[#0f1613] border border-white/15 focus:border-[#38d9a9] outline-none text-xs text-white placeholder:text-[#7c9080]"
                  />
                </div>
              </div>

              {(() => {
                const q = shopSearch.trim().toLowerCase();
                const eqShieldStats = state.equippedShieldId && state.equippedShieldId !== 'none'
                  ? getShieldComputedStats(state, state.equippedShieldId as ShieldId)
                  : null;
                const filteredShields = SHIELDS.filter((sh) => {
                  const unl = !!state.unlockedShields?.[sh.id];
                  if (ownershipFilter === 'owned' && !unl) return false;
                  if (ownershipFilter === 'locked' && unl) return false;
                  if (shieldCategoryFilter === 'reflect' && sh.reflectDmgMult < 1.2) return false;
                  if (shieldCategoryFilter === 'tank' && sh.armorBonus < 0.2) return false;
                  if (shieldCategoryFilter === 'bash' && sh.bashRadius < 95) return false;
                  if (!q) return true;
                  return `${sh.name} ${sh.tag} ${sh.desc}`.toLowerCase().includes(q);
                });
                if (filteredShields.length === 0) {
                  return (
                    <div className="col-span-full pixel-panel p-6 text-center text-xs text-[#9cb09e]">
                      Không tìm thấy khiên nào phù hợp với bộ lọc hiện tại.
                    </div>
                  );
                }
                return filteredShields.map((sh) => {
                const unlocked = !!state.unlockedShields?.[sh.id];
                const equipped = state.equippedShieldId === sh.id;
                const isAssDark = sh.id === 'ass_dark';
                const shStats = getShieldComputedStats(state, sh.id);
                const lvCost = getShieldUpgradeCost(sh, shStats.lv);
                const armCost = getShieldArmorCost(sh, shStats.armorLv);
                const hpCost = getShieldHpCost(sh, shStats.hpLv);
                const refCost = getShieldReflectCost(sh, shStats.reflectLv);

                return (
                  <div
                    key={sh.id}
                    className={`pixel-panel p-3.5 flex flex-col justify-between gap-3 ${
                      equipped
                        ? 'ring-2 ring-[#38d9a9] bg-[#1e352e]'
                        : isAssDark
                        ? 'ring-2 ring-[#ff2a4b] bg-[#24111b]'
                        : 'bg-[#252f28]'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold truncate" style={{ color: sh.badgeColor }}>
                          {sh.tag}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                          {shStats.isHalfPower && (
                            <span className="px-1.5 py-0.5 rounded bg-[#3b1518] text-[#ff8787] border border-[#ff6b6b]/60 text-[10px] font-mono-num font-bold">
                              -50% SM
                            </span>
                          )}
                          {shStats.hasRiskSkill && (
                            <span className="px-1.5 py-0.5 rounded bg-[#16333d] text-[#66d9e8] border border-[#00f0ff]/60 text-[10px] font-mono-num font-bold">
                              +CHIÊU MỚI
                            </span>
                          )}
                          {shStats.riskDelta !== 0 && (
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-mono-num font-bold border ${
                                shStats.riskDelta > 0
                                  ? 'bg-[#193622] text-[#8ce99a] border-[#51cf66]/60'
                                  : 'bg-[#381818] text-[#ffa8a8] border-[#ff6b6b]/60'
                              }`}
                            >
                              Chỉ số {shStats.riskDelta > 0 ? `+${shStats.riskDelta}` : shStats.riskDelta}
                            </span>
                          )}
                          {shStats.forgeLv > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-[#36111c] text-[#ff4d6d] border border-[#ff2a4b]/60 text-[10px] font-mono-num font-bold">
                              RÈN +{shStats.forgeLv}
                            </span>
                          )}
                          <span className={`font-mono-num font-bold ${equipped ? 'text-[#69db7c]' : 'text-[#c2d1c4]'}`}>
                            {equipped ? `ĐANG ĐEO · LV.${shStats.lv}` : unlocked ? `LV.${shStats.lv}` : 'CHƯA MỞ'}
                          </span>
                        </div>
                      </div>

                      <div className="w-full h-22 bg-[#141a16] border-2 border-[#0e120f] rounded flex items-center justify-center relative">
                        <ShieldPreviewCanvas
                          shieldId={sh.id}
                          skinId={state.equippedShieldSkins?.[sh.id] || 'default'}
                          forgeLv={shStats.forgeLv}
                        />
                        {isAssDark && (
                          <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-[#ff1e3c] text-white text-[9px] font-arcade font-bold">
                            KHIÊN CUỐI
                          </span>
                        )}
                      </div>

                      <div>
                        <h3 className="font-arcade text-base font-bold text-white truncate">{sh.name}</h3>
                        <p className="text-xs text-[#c6d4c7] mt-0.5 leading-relaxed">{sh.desc}</p>
                        <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 font-mono-num text-[11px] mt-1.5 font-semibold">
                          <span className="text-[#74c0fc]">
                            +{Math.round(shStats.armorBonus * 100)}% Giáp (Lv.{shStats.armorLv})
                          </span>
                          <span className="text-[#ff8787]">
                            +{shStats.hpBonus} HP (Lv.{shStats.hpLv})
                          </span>
                          <span className="text-[#e599f7]">
                            Phản x{shStats.reflectMult} (Lv.{shStats.reflectLv})
                          </span>
                          <span className="text-[#ffe066]">Đẩy lùi {shStats.bashRadius}px</span>
                        </div>
                        {compareEnabled && eqShieldStats && !equipped && (
                          <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px] font-mono-num">
                            {Math.round((shStats.armorBonus - eqShieldStats.armorBonus) * 100) !== 0 && (
                              <span className={`px-1.5 py-0.5 rounded border font-bold ${shStats.armorBonus > eqShieldStats.armorBonus ? 'bg-[#173624] border-[#51cf66]/60 text-[#8ce99a]' : 'bg-[#3b1518] border-[#ff6b6b]/60 text-[#ffa8a8]'}`}>
                                Giáp {shStats.armorBonus > eqShieldStats.armorBonus ? '+' : ''}{Math.round((shStats.armorBonus - eqShieldStats.armorBonus) * 100)}%
                              </span>
                            )}
                            {shStats.hpBonus !== eqShieldStats.hpBonus && (
                              <span className={`px-1.5 py-0.5 rounded border font-bold ${shStats.hpBonus > eqShieldStats.hpBonus ? 'bg-[#173624] border-[#51cf66]/60 text-[#8ce99a]' : 'bg-[#3b1518] border-[#ff6b6b]/60 text-[#ffa8a8]'}`}>
                                HP {shStats.hpBonus > eqShieldStats.hpBonus ? '+' : ''}{shStats.hpBonus - eqShieldStats.hpBonus}
                              </span>
                            )}
                            {Math.abs(shStats.reflectMult - eqShieldStats.reflectMult) >= 0.05 && (
                              <span className={`px-1.5 py-0.5 rounded border font-bold ${shStats.reflectMult > eqShieldStats.reflectMult ? 'bg-[#173624] border-[#51cf66]/60 text-[#8ce99a]' : 'bg-[#3b1518] border-[#ff6b6b]/60 text-[#ffa8a8]'}`}>
                                Phản {shStats.reflectMult > eqShieldStats.reflectMult ? '+' : ''}{(shStats.reflectMult - eqShieldStats.reflectMult).toFixed(2)}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {renderGearSkinSelector('shield', sh.id, unlocked)}
                    </div>

                    <div className="flex flex-col gap-2 pt-1">
                      {!unlocked ? (
                        <button
                          onClick={() => buyOrEquipShield(sh.id, sh.unlockCost)}
                          disabled={state.coins < sh.unlockCost}
                          className={`pixel-btn w-full py-2 px-3 text-xs font-bold font-mono-num whitespace-nowrap ${
                            isAssDark ? 'bg-[#ff2a4b] text-white' : 'bg-[#ffd43b] text-[#111412]'
                          }`}
                        >
                          MUA KHIÊN ({sh.unlockCost} XU)
                        </button>
                      ) : (
                        <>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => buyOrEquipShield(sh.id, 0)}
                              disabled={equipped}
                              className={`pixel-btn flex-1 py-2 px-2 text-xs font-bold whitespace-nowrap ${
                                equipped ? 'bg-[#51cf66] text-[#111412]' : 'bg-[#20c997] text-[#111412]'
                              }`}
                            >
                              {equipped ? '✓ ĐANG TRANG BỊ' : 'TRANG BỊ KHIÊN'}
                            </button>
                            <button
                              onClick={() => upgradeShieldLevel(sh.id, lvCost)}
                              disabled={state.coins < lvCost}
                              className="pixel-btn flex-1 py-2 px-2 bg-[#fab005] text-[#111412] text-xs font-bold font-mono-num whitespace-nowrap"
                            >
                              NÂNG LV ({lvCost})
                            </button>
                          </div>
                          <div className="grid grid-cols-3 gap-1.5">
                            <button
                              onClick={() => upgradeShieldArmor(sh.id, armCost)}
                              disabled={state.coins < armCost}
                              className="pixel-btn py-1.5 px-1 bg-[#364fc7] text-white text-[10px] font-bold font-mono-num leading-tight"
                            >
                              +GIÁP Lv.{shStats.armorLv + 1}
                              <div className="text-[#ffd43b]">{armCost}</div>
                            </button>
                            <button
                              onClick={() => upgradeShieldHp(sh.id, hpCost)}
                              disabled={state.coins < hpCost}
                              className="pixel-btn py-1.5 px-1 bg-[#c92a2a] text-white text-[10px] font-bold font-mono-num leading-tight"
                            >
                              +MÁU Lv.{shStats.hpLv + 1}
                              <div className="text-[#ffd43b]">{hpCost}</div>
                            </button>
                            <button
                              onClick={() => upgradeShieldReflect(sh.id, refCost)}
                              disabled={state.coins < refCost}
                              className="pixel-btn py-1.5 px-1 bg-[#9c36b5] text-white text-[10px] font-bold font-mono-num leading-tight"
                            >
                              +PHẢN Lv.{shStats.reflectLv + 1}
                              <div className="text-[#ffd43b]">{refCost}</div>
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                );
              });
              })()}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
