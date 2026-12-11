import React, { useState } from 'react';
import { RotateCw } from 'lucide-react';
import {
  getGunById,
  getGunComputedStats,
  getGunStarCost,
  getGunUpgradeCost,
  getVehicleComputedStats,
  getVehicleStarCost,
  getVehicleUpgradeCost,
  GUN_STAR_TIERS,
  GUNS,
  VEHICLE_STAR_TIERS,
  VEHICLES,
} from '../data/gameData';
import { FacingDir, GunId, PersistentState, VehicleId } from '../types/game';
import { audioEngine } from '../utils/audio';
import { GunPreviewCanvas, VehiclePreviewCanvas } from './SpritePreview';

interface ShopModalProps {
  mode: 'gun' | 'car' | null;
  state: PersistentState;
  onUpdateState: (updater: (prev: PersistentState) => PersistentState) => void;
  onClose: () => void;
}

const DIR_ORDER: FacingDir[] = ['right', 'down', 'left', 'up'];
const DIR_LABELS: Record<FacingDir, string> = {
  right: 'Phải',
  down: 'Quay Mặt',
  left: 'Trái',
  up: 'Quay Lưng',
};

export const ShopModal: React.FC<ShopModalProps> = ({ mode, state, onUpdateState, onClose }) => {
  const [previewDir, setPreviewDir] = useState<FacingDir>('right');

  if (!mode) return null;

  const cyclePreviewDir = () => {
    audioEngine.uiClick();
    setPreviewDir((cur) => DIR_ORDER[(DIR_ORDER.indexOf(cur) + 1) % DIR_ORDER.length]);
  };

  const buyOrEquipGun = (gunId: GunId, unlockCost: number) => {
    const unlocked = !!state.unlockedGuns?.[gunId];
    if (!unlocked) {
      if (state.coins < unlockCost) return;
      audioEngine.upgrade();
      onUpdateState((prev) => ({
        ...prev,
        coins: prev.coins - unlockCost,
        unlockedGuns: { ...prev.unlockedGuns, [gunId]: true },
        equippedGunId: gunId,
        mountedGunId: gunId,
      }));
    } else {
      audioEngine.pickupExp();
      onUpdateState((prev) => ({
        ...prev,
        equippedGunId: gunId,
        mountedGunId: gunId,
      }));
    }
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
    audioEngine.pickupExp();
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
    audioEngine.pickupSkill(2);
    onUpdateState((prev) => ({
      ...prev,
      equippedVehicleId: vehId,
      mountedGunId: prev.equippedGunId,
    }));
  };

  const currentGun = getGunById(state.equippedGunId);

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-40 flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-5xl max-h-[90vh] pixel-panel p-4 sm:p-5 flex flex-col gap-4 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-white/10 pb-3">
          <div>
            <h2 className="font-arcade text-lg sm:text-2xl font-bold text-[#ffd43b]">
              {mode === 'gun'
                ? `KHO VŨ KHÍ TỐI TÂN (${GUNS.length} LOẠI SÚNG)`
                : `GARAGE XE CHIẾN ĐẤU (${VEHICLES.length} LOẠI XE)`}
            </h2>
            <p className="text-xs sm:text-sm text-[#b7c7b9]">
              {mode === 'gun'
                ? 'Nâng cấp 1★–3★ đổi màu sắc, gắn ống ngắm laser, tản nhiệt phát sáng, đạn màu mới & tăng tốc bắn.'
                : 'Nâng cấp 1★–3★ bọc thêm giáp thép/vàng, đinh chắn trước, giảm sát thương & giảm hồi chiêu [SPACE].'}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            {mode === 'car' && (
              <button
                onClick={cyclePreviewDir}
                className="pixel-btn px-3 py-1.5 bg-[#2b4032] text-[#d8f5a2] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Hướng: {DIR_LABELS[previewDir]}</span>
              </button>
            )}
            <div className="bg-[#181f1a] border-2 border-[#0e120f] px-3 py-1.5 rounded-md flex items-center gap-2 text-sm">
              <span className="inline-block w-3.5 h-3.5 rounded-full bg-[#ffd43b] border border-[#0e120f]" />
              <span className="font-mono-num text-[#ffd43b] font-bold">{state.coins}</span>
            </div>
            <button
              onClick={onClose}
              className="pixel-btn px-4 py-1.5 bg-[#c92a2a] text-white text-xs sm:text-sm font-bold whitespace-nowrap"
            >
              ĐÓNG
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 overflow-y-auto custom-scroll pr-1">
          {mode === 'gun'
            ? GUNS.map((gun) => {
                const unlocked = !!state.unlockedGuns?.[gun.id];
                const equipped = state.equippedGunId === gun.id;
                const gStats = getGunComputedStats(state, gun.id);
                const lv = gStats.lv;
                const stars = gStats.stars;
                const upgCost = getGunUpgradeCost(gun, lv);
                const starCost = getGunStarCost(gun, stars);
                const nextStarMeta = stars < 3 ? GUN_STAR_TIERS[stars] : null;
                const curStarMeta = stars > 0 ? GUN_STAR_TIERS[stars - 1] : null;

                return (
                  <div
                    key={gun.id}
                    className={`pixel-panel p-3.5 flex flex-col justify-between gap-3 ${
                      equipped
                        ? 'ring-2 ring-[#ffd43b] bg-[#334337]'
                        : gun.isNew
                        ? 'ring-1 ring-[#ffa94d]/60 bg-[#2d332a]'
                        : 'bg-[#2a342c]'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold truncate" style={{ color: gun.isNew ? '#ffa94d' : '#a3b5a4' }}>
                          {gun.isNew ? `MỚI · ${gun.tag}` : gun.tag}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-mono-num text-xs tracking-tight text-[#ffd43b]">
                            {'★'.repeat(stars)}
                            <span className="text-[#4a574d]">{'★'.repeat(3 - stars)}</span>
                          </span>
                          <span className={`font-mono-num font-bold ${equipped ? 'text-[#ffd43b]' : 'text-[#c2d1c4]'}`}>
                            {equipped ? `DÙNG · LV.${lv}` : unlocked ? `LV.${lv}` : 'CHƯA MỞ'}
                          </span>
                        </div>
                      </div>

                      <div className="relative w-full h-20 bg-[#18201a] border-2 border-[#0e120f] rounded flex items-center justify-center">
                        <GunPreviewCanvas gunId={gun.id} stars={stars} />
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
                            {stars >= 3 ? 'Đạn Thần' : stars === 2 ? 'Pha Lê' : stars === 1 ? 'Neon' : 'Cơ bản'}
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
                            +{Math.round(gStats.critBonus * 100)}% CM · Đạn x{gStats.bulletSpeedMult.toFixed(2)}
                          </span>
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
                          NỘI TẠI: {gun.specialSkill.name} (Mỗi {gun.specialSkill.triggerEveryShots} phát)
                        </div>
                        <div className="text-[11px] text-[#c7d6c8] mt-0.5 leading-snug">
                          {gun.specialSkill.summary}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 pt-1">
                      {!unlocked ? (
                        <button
                          onClick={() => buyOrEquipGun(gun.id, gun.unlockCost)}
                          disabled={state.coins < gun.unlockCost}
                          className="pixel-btn flex-1 py-2 px-3 bg-[#ffd43b] text-[#111412] text-xs font-bold font-mono-num whitespace-nowrap"
                        >
                          MUA ({gun.unlockCost} XU)
                        </button>
                      ) : (
                        <>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => buyOrEquipGun(gun.id, 0)}
                              disabled={equipped}
                              className={`pixel-btn flex-1 py-2 px-2 text-xs font-bold whitespace-nowrap ${
                                equipped ? 'bg-[#51cf66] text-[#111412]' : 'bg-[#4dabf7] text-[#111412]'
                              }`}
                            >
                              {equipped ? 'ĐÃ TRANG BỊ' : 'TRANG BỊ'}
                            </button>
                            <button
                              onClick={() => upgradeGun(gun.id, upgCost)}
                              disabled={state.coins < upgCost}
                              className="pixel-btn flex-1 py-2 px-2 bg-[#fab005] text-[#111412] text-xs font-bold font-mono-num whitespace-nowrap"
                            >
                              NÂNG LV ({upgCost})
                            </button>
                          </div>
                          <button
                            onClick={() => upgradeGunStar(gun.id, stars, starCost)}
                            disabled={stars >= 3 || state.coins < starCost}
                            className={`pixel-btn w-full py-1.5 px-2 text-xs font-bold font-mono-num whitespace-nowrap ${
                              stars >= 3
                                ? 'bg-[#364238] text-[#ffd43b]'
                                : 'bg-gradient-to-r from-[#f59f00] to-[#ffd43b] text-[#111412]'
                            }`}
                          >
                            {stars >= 3
                              ? 'ĐÃ ĐẠT 3★ THẦN KHÍ'
                              : `NÂNG ${stars + 1}★ SÚNG (${starCost} XU)`}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            : VEHICLES.map((veh) => {
                const unlocked = !!state.unlockedVehicles?.[veh.id];
                const equipped = state.equippedVehicleId === veh.id;
                const vStats = getVehicleComputedStats(state, veh.id);
                const lv = vStats.lv;
                const stars = vStats.stars;
                const upgCost = getVehicleUpgradeCost(veh, lv);
                const starCost = getVehicleStarCost(veh, stars);
                const nextStarMeta = stars < 3 ? VEHICLE_STAR_TIERS[stars] : null;
                const curStarMeta = stars > 0 ? VEHICLE_STAR_TIERS[stars - 1] : null;
                const mountedGun = getGunById(state.mountedGunId);
                const mountedGunStars = state.gunStars?.[mountedGun.id] || 0;
                const alreadyMounted = equipped && state.mountedGunId === currentGun.id;

                return (
                  <div
                    key={veh.id}
                    className={`pixel-panel p-3.5 flex flex-col justify-between gap-3 ${
                      equipped
                        ? 'ring-2 ring-[#74c0fc] bg-[#2c3f4a]'
                        : veh.isNew
                        ? 'ring-1 ring-[#74c0fc]/55 bg-[#29353c]'
                        : 'bg-[#2a342c]'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold truncate" style={{ color: veh.isNew ? '#74c0fc' : '#a3b5a4' }}>
                          {veh.isNew ? `XE MỚI · ${veh.tag}` : veh.tag}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-mono-num text-xs tracking-tight text-[#ffd43b]">
                            {'★'.repeat(stars)}
                            <span className="text-[#4a574d]">{'★'.repeat(3 - stars)}</span>
                          </span>
                          <span className={`font-mono-num font-bold ${equipped ? 'text-[#74c0fc]' : 'text-[#c2d1c4]'}`}>
                            {equipped ? `LÁI · LV.${lv}` : unlocked ? `LV.${lv}` : 'CHƯA MỞ'}
                          </span>
                        </div>
                      </div>

                      <div className="w-full h-24 bg-[#18201a] border-2 border-[#0e120f] rounded flex items-center justify-center">
                        <VehiclePreviewCanvas
                          vehicleId={veh.id}
                          stars={stars}
                          dir={previewDir}
                          mountedGunId={equipped ? state.mountedGunId : undefined}
                          mountedGunStars={mountedGunStars}
                        />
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
                          <span className="text-[#74c0fc]">Giáp giảm ST: {Math.round(vStats.armorPct * 100)}%</span>
                          <span className="text-[#ffe066]">
                            Hồi [SPACE] -{Math.round((1 - vStats.cdrMult) * 100)}%
                          </span>
                        </div>
                        <div className="text-[11px] text-[#ffe066] mt-0.5">Súng gắn: {mountedGun.name}</div>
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
                            KỸ NĂNG XE [{veh.specialSkill.keyLabel}]: {veh.specialSkill.name}
                          </span>
                          <span className="font-mono-num text-[#ffd43b]">
                            {((veh.specialSkill.cooldownSec ?? 8) * vStats.cdrMult).toFixed(1)}s
                          </span>
                        </div>
                        <div className="text-xs text-[#d6e3d7] mt-0.5 leading-snug">{veh.specialSkill.summary}</div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 pt-1">
                      {!unlocked ? (
                        <button
                          onClick={() => buyVehicle(veh.id, veh.unlockCost)}
                          disabled={state.coins < veh.unlockCost}
                          className="pixel-btn w-full py-2 px-3 bg-[#ffd43b] text-[#111412] text-xs font-bold font-mono-num whitespace-nowrap"
                        >
                          MUA XE ({veh.unlockCost} XU)
                        </button>
                      ) : (
                        <>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => equipVehicle(veh.id)}
                              disabled={equipped}
                              className={`pixel-btn flex-1 py-2 px-2 text-xs font-bold whitespace-nowrap ${
                                equipped ? 'bg-[#51cf66] text-[#111412]' : 'bg-[#4dabf7] text-[#111412]'
                              }`}
                            >
                              {equipped ? 'ĐANG CHỌN' : 'CHỌN XE'}
                            </button>
                            <button
                              onClick={() => upgradeVehicle(veh.id, upgCost)}
                              disabled={state.coins < upgCost}
                              className="pixel-btn flex-1 py-2 px-2 bg-[#fab005] text-[#111412] text-xs font-bold font-mono-num whitespace-nowrap"
                            >
                              NÂNG LV ({upgCost})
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
                            className={`pixel-btn w-full py-1.5 px-2 text-xs font-bold whitespace-nowrap ${
                              alreadyMounted ? 'bg-[#3b6e4c] text-[#d8f5a2]' : 'bg-[#e67700] text-white'
                            }`}
                          >
                            {alreadyMounted
                              ? `✓ ĐÃ GẮN: ${currentGun.name}`
                              : `GẮN ${currentGun.name} LÊN XE`}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
        </div>
      </div>
    </div>
  );
};
