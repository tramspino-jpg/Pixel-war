import React, { useState } from 'react';
import { Bookmark, Check, Pencil, RefreshCw, Save, Trash2, X } from 'lucide-react';
import {
  applyLoadoutPreset,
  getBiomeById,
  getBossArmorById,
  getGunById,
  getHeroById,
  getPetById,
  getShieldById,
  getVehicleById,
  getWingById,
  snapshotHeroLoadout,
} from '../data/gameData';
import { PersistentState, SavedLoadoutPreset } from '../types/game';
import { audioEngine } from '../utils/audio';

const MAX_PRESETS = 6;
const QUICK_NAME_CHIPS = ['Boss Rush', 'Săn Xu', 'Leo Tháp'];

interface LoadoutPresetsBarProps {
  state: PersistentState;
  onUpdateState: (updater: (prev: PersistentState) => PersistentState) => void;
  variant?: 'full' | 'compact';
}

export const LoadoutPresetsBar: React.FC<LoadoutPresetsBarProps> = ({
  state,
  onUpdateState,
  variant = 'full',
}) => {
  const [presetNameInput, setPresetNameInput] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [feedback, setFeedback] = useState<{ text: string; tone: 'ok' | 'warn' } | null>(null);

  const savedPresets: SavedLoadoutPreset[] = state.loadoutPresets || [];

  const flash = (text: string, tone: 'ok' | 'warn' = 'ok') => {
    setFeedback({ text, tone });
    window.setTimeout(() => {
      setFeedback((cur) => (cur?.text === text ? null : cur));
    }, 2400);
  };

  const handleSave = (forcedName?: string) => {
    if (savedPresets.length >= MAX_PRESETS) {
      audioEngine.uiError();
      flash(`Tối đa ${MAX_PRESETS} bộ. Hãy xóa hoặc ghi đè bộ cũ.`, 'warn');
      return;
    }
    const rawName = (forcedName ?? presetNameInput).trim();
    const heroName = getHeroById(state.selectedHeroId).name;
    const finalName = (rawName || `Bộ #${savedPresets.length + 1} · ${heroName}`).slice(0, 26);
    audioEngine.upgrade();
    onUpdateState((prev) => {
      const existing = prev.loadoutPresets || [];
      if (existing.length >= MAX_PRESETS) return prev;
      const nextPreset: SavedLoadoutPreset = {
        id: `preset_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        name: finalName,
        heroId: prev.selectedHeroId,
        biomeId: prev.selectedBiomeId,
        loadout: snapshotHeroLoadout(prev),
        updatedAt: Date.now(),
      };
      return {
        ...prev,
        loadoutPresets: [...existing, nextPreset],
      };
    });
    setPresetNameInput('');
    flash(`Đã lưu "${finalName}"`);
  };

  const handleApply = (preset: SavedLoadoutPreset) => {
    audioEngine.equip();
    onUpdateState((prev) => applyLoadoutPreset(prev, preset));
    flash(`Đã đổi sang "${preset.name}"`);
  };

  const handleOverwrite = (preset: SavedLoadoutPreset) => {
    audioEngine.upgrade();
    onUpdateState((prev) => ({
      ...prev,
      loadoutPresets: (prev.loadoutPresets || []).map((p) =>
        p.id === preset.id
          ? {
              ...p,
              heroId: prev.selectedHeroId,
              biomeId: prev.selectedBiomeId,
              loadout: snapshotHeroLoadout(prev),
              updatedAt: Date.now(),
            }
          : p
      ),
    }));
    flash(`Đã cập nhật "${preset.name}"`);
  };

  const handleDelete = (preset: SavedLoadoutPreset) => {
    audioEngine.uiClick();
    if (editingId === preset.id) setEditingId(null);
    onUpdateState((prev) => ({
      ...prev,
      loadoutPresets: (prev.loadoutPresets || []).filter((p) => p.id !== preset.id),
    }));
    flash(`Đã xóa "${preset.name}"`);
  };

  const startRename = (preset: SavedLoadoutPreset) => {
    audioEngine.uiClick();
    setEditingId(preset.id);
    setEditingName(preset.name);
  };

  const commitRename = (presetId: string) => {
    const trimmed = editingName.trim().slice(0, 26);
    if (!trimmed) {
      setEditingId(null);
      return;
    }
    audioEngine.uiClick();
    onUpdateState((prev) => ({
      ...prev,
      loadoutPresets: (prev.loadoutPresets || []).map((p) =>
        p.id === presetId ? { ...p, name: trimmed, updatedAt: Date.now() } : p
      ),
    }));
    setEditingId(null);
    flash(`Đã đổi tên thành "${trimmed}"`);
  };

  const isPresetActive = (preset: SavedLoadoutPreset) => {
    const l = preset.loadout;
    return (
      state.selectedHeroId === preset.heroId &&
      state.equippedGunId === l.equippedGunId &&
      (state.secondaryGunId || 'none') === (l.secondaryGunId || 'none') &&
      state.equippedVehicleId === l.equippedVehicleId &&
      (state.equippedShieldId || 'none') === (l.equippedShieldId || 'none') &&
      (state.equippedWingId || 'none') === (l.equippedWingId || 'none') &&
      (state.equippedPetId || 'none') === (l.equippedPetId || 'none') &&
      (!preset.biomeId || state.selectedBiomeId === preset.biomeId)
    );
  };

  if (variant === 'compact') {
    return (
      <div className="shrink-0 rounded-xl border border-[#22b8cf]/35 bg-[#0c1518]/90 px-2.5 py-2 flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-black text-[#e3fafc] uppercase tracking-wide">
            <Bookmark className="w-3.5 h-3.5 text-[#66d9e8]" />
            <span>Đổi Nhanh Bộ Trang Bị</span>
            <span className="font-mono-num text-[10px] text-[#66d9e8]">
              {savedPresets.length}/{MAX_PRESETS}
            </span>
            {feedback && (
              <span
                className={`ml-1 text-[10px] font-bold normal-case ${
                  feedback.tone === 'warn' ? 'text-[#ffd43b]' : 'text-[#69db7c]'
                }`}
              >
                · {feedback.text}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={presetNameInput}
              onChange={(e) => setPresetNameInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSave();
              }}
              maxLength={26}
              placeholder="Tên bộ mới..."
              className="bg-black/45 border border-white/15 focus:border-[#66d9e8] rounded-md px-2 py-1 text-[10.5px] text-white placeholder:text-white/35 outline-none w-28 sm:w-36"
            />
            <button
              type="button"
              onClick={() => handleSave()}
              disabled={savedPresets.length >= MAX_PRESETS}
              className="px-2 py-1 rounded-md bg-[#22b8cf] hover:brightness-110 disabled:opacity-40 text-[#091216] text-[10.5px] font-black flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Save className="w-3 h-3" />
              <span>Lưu bộ</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {savedPresets.length === 0 ? (
            <span className="text-[10.5px] text-[#9eb2a7] py-0.5">
              Chưa có bộ lưu sẵn — nhập tên rồi bấm <strong className="text-white">Lưu bộ</strong> để đổi nhanh mọi lúc.
            </span>
          ) : (
            savedPresets.map((preset) => {
              const active = isPresetActive(preset);
              const pHero = getHeroById(preset.heroId);
              const pGun =
                preset.loadout.equippedGunId && preset.loadout.equippedGunId !== 'none'
                  ? getGunById(preset.loadout.equippedGunId)
                  : null;
              const pVeh = getVehicleById(preset.loadout.equippedVehicleId);
              return (
                <div
                  key={preset.id}
                  className={`shrink-0 flex items-center gap-1 rounded-lg border px-1.5 py-1 transition ${
                    active
                      ? 'bg-[#123036] border-[#22b8cf] shadow-[0_0_10px_rgba(34,184,207,0.28)]'
                      : 'bg-black/40 border-white/12 hover:border-[#ffd43b]/50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleApply(preset)}
                    className="text-left cursor-pointer px-1 flex flex-col leading-tight max-w-[140px]"
                    title={`${pHero.name} · ${pGun ? pGun.name : 'Không súng'} · ${pVeh.name}`}
                  >
                    <span className={`text-[10.5px] font-black truncate ${active ? 'text-[#66d9e8]' : 'text-white'}`}>
                      {active ? '★ ' : ''}
                      {preset.name}
                    </span>
                    <span className="text-[9px] text-[#9eb2a7] truncate">
                      {pHero.name} · {pGun ? pGun.name : 'Trống'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOverwrite(preset)}
                    className="p-1 rounded hover:bg-white/10 text-[#8ce99a] cursor-pointer"
                    title="Ghi đè bằng trang bị hiện tại"
                    aria-label={`Cập nhật ${preset.name}`}
                  >
                    <RefreshCw className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(preset)}
                    className="p-1 rounded hover:bg-rose-500/20 text-[#ffa8a8] cursor-pointer"
                    title="Xóa bộ"
                    aria-label={`Xóa ${preset.name}`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="pixel-panel bg-[#10181b]/92 border-[#22b8cf]/35 p-3 space-y-2.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Bookmark className="w-4 h-4 text-[#66d9e8] shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-black tracking-wide text-[#e3fafc] uppercase flex items-center gap-2">
              <span>Bộ Trang Bị Lưu Sẵn</span>
              <span className="font-mono-num text-[10px] text-[#66d9e8]">
                {savedPresets.length}/{MAX_PRESETS}
              </span>
            </div>
            <p className="text-[10px] text-[#9eb2a7] truncate">
              Lưu nhanh Tướng, Súng 1/2, Xe, Khiên, Giáp, Cánh, Pet &amp; Bản Đồ để đổi chỉ với 1 bấm
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <input
            type="text"
            value={presetNameInput}
            onChange={(e) => setPresetNameInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSave();
            }}
            maxLength={26}
            placeholder="Tên bộ (VD: Boss Rush)"
            className="bg-[#0a1012] border border-white/15 focus:border-[#66d9e8] rounded-md px-2.5 py-1.5 text-[11px] text-white placeholder:text-white/35 outline-none w-36 sm:w-44"
          />
          <button
            type="button"
            onClick={() => handleSave()}
            disabled={savedPresets.length >= MAX_PRESETS}
            className="combat-btn px-2.5 py-1.5 bg-[#22b8cf] text-[#091216] disabled:opacity-45 text-[11px] font-black flex items-center gap-1 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Lưu bộ</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {savedPresets.length < MAX_PRESETS && (
          <>
            <span className="text-[10px] text-[#9eb2a7]">Gợi ý nhanh:</span>
            {QUICK_NAME_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => handleSave(chip)}
                className="px-2 py-0.5 rounded-md border border-white/15 bg-white/5 hover:bg-white/12 text-[10px] font-bold text-[#c5f6fa] cursor-pointer transition"
              >
                + {chip}
              </button>
            ))}
          </>
        )}
        {feedback && (
          <span
            className={`ml-auto text-[10.5px] font-bold ${
              feedback.tone === 'warn' ? 'text-[#ffd43b]' : 'text-[#69db7c]'
            }`}
          >
            {feedback.tone === 'ok' ? '✓ ' : '⚠ '}
            {feedback.text}
          </span>
        )}
      </div>

      {savedPresets.length === 0 ? (
        <div className="rounded-lg border border-dashed border-white/12 bg-black/20 px-3 py-2 text-[11px] text-[#9eb2a7]">
          Chưa có bộ trang bị nào được lưu. Chọn Tướng, Vũ Khí, Xe, Pet rồi bấm{' '}
          <strong className="text-white">&quot;Lưu bộ&quot;</strong>.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {savedPresets.map((preset) => {
            const l = preset.loadout;
            const pHero = getHeroById(preset.heroId);
            const pGun =
              l.equippedGunId && l.equippedGunId !== 'none' ? getGunById(l.equippedGunId) : null;
            const pSecGun =
              l.secondaryGunId && l.secondaryGunId !== 'none' ? getGunById(l.secondaryGunId) : null;
            const pVeh = getVehicleById(l.equippedVehicleId);
            const pShield =
              l.equippedShieldId && l.equippedShieldId !== 'none'
                ? getShieldById(l.equippedShieldId)
                : null;
            const pArmor =
              l.equippedArmorId && l.equippedArmorId !== 'none'
                ? getBossArmorById(l.equippedArmorId)
                : null;
            const pWing =
              l.equippedWingId && l.equippedWingId !== 'none' ? getWingById(l.equippedWingId) : null;
            const pPet =
              l.equippedPetId && l.equippedPetId !== 'none' ? getPetById(l.equippedPetId) : null;
            const pBiome = preset.biomeId ? getBiomeById(preset.biomeId) : null;
            const active = isPresetActive(preset);
            const isEditing = editingId === preset.id;

            return (
              <div
                key={preset.id}
                className={`rounded-lg border p-2.5 flex flex-col justify-between gap-2 transition ${
                  active
                    ? 'bg-[#12262b] border-[#22b8cf] shadow-[0_0_12px_rgba(34,184,207,0.22)]'
                    : 'bg-[#0d1417] border-white/12 hover:border-white/25'
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-1.5">
                    {isEditing ? (
                      <div className="flex items-center gap-1 flex-1 min-w-0">
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitRename(preset.id);
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          maxLength={26}
                          autoFocus
                          className="flex-1 min-w-0 bg-black/50 border border-[#66d9e8] rounded px-1.5 py-0.5 text-[11px] font-bold text-white outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => commitRename(preset.id)}
                          className="p-1 rounded bg-[#22b8cf] text-[#091216] cursor-pointer"
                          aria-label="Lưu tên mới"
                        >
                          <Check className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="p-1 rounded bg-white/10 text-white cursor-pointer"
                          aria-label="Hủy đổi tên"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <span className="text-xs font-black text-white truncate">{preset.name}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          {active && (
                            <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-[#22b8cf] text-[#091216]">
                              ĐANG DÙNG
                            </span>
                          )}
                        </div>
                      </>
                    )}
                  </div>

                  <div className="text-[10px] text-[#dcebe2] truncate">
                    {pHero.name} · {pVeh.name}
                  </div>
                  <div className="flex flex-wrap gap-1 text-[9.5px]">
                    <span className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-[#ffe066] truncate max-w-[140px]">
                      {pGun ? pGun.name : 'Không súng'}
                      {pSecGun ? ` + ${pSecGun.name}` : ''}
                    </span>
                    {pShield && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-400/25 text-emerald-200 truncate max-w-[110px]">
                        {pShield.name}
                      </span>
                    )}
                    {pArmor && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-400/25 text-amber-200 truncate max-w-[110px]">
                        {pArmor.name}
                      </span>
                    )}
                    {pWing && (
                      <span className="px-1.5 py-0.5 rounded bg-sky-500/10 border border-sky-400/25 text-sky-200 truncate max-w-[110px]">
                        {pWing.name}
                      </span>
                    )}
                    {pPet && (
                      <span className="px-1.5 py-0.5 rounded bg-purple-500/10 border border-purple-400/25 text-purple-200 truncate max-w-[110px]">
                        Pet: {pPet.name}
                      </span>
                    )}
                    {pBiome && (
                      <span className="px-1.5 py-0.5 rounded bg-cyan-500/10 border border-cyan-400/25 text-[#66d9e8] truncate max-w-[120px]">
                        {pBiome.name}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleApply(preset)}
                    className={`flex-1 py-1 px-2 rounded-md text-[10.5px] font-black cursor-pointer transition ${
                      active
                        ? 'bg-[#22b8cf] text-[#091216] hover:brightness-110'
                        : 'bg-[#ffd43b] hover:bg-[#ffe066] text-[#111412]'
                    }`}
                  >
                    {active ? 'Đang dùng' : 'Dùng ngay'}
                  </button>
                  <button
                    type="button"
                    onClick={() => startRename(preset)}
                    className="p-1.5 rounded-md border border-white/15 bg-white/5 hover:bg-white/15 text-[#c5f6fa] cursor-pointer transition"
                    title="Đổi tên bộ trang bị"
                    aria-label={`Đổi tên ${preset.name}`}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOverwrite(preset)}
                    className="p-1.5 rounded-md border border-white/15 bg-white/5 hover:bg-white/15 text-[#b2f2bb] cursor-pointer transition"
                    title="Ghi đè bằng trang bị hiện tại"
                    aria-label={`Cập nhật ${preset.name}`}
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(preset)}
                    className="p-1.5 rounded-md border border-[#ff6b6b]/30 bg-[#31121a] hover:bg-[#461824] text-[#ffa8a8] cursor-pointer transition"
                    title="Xóa bộ trang bị"
                    aria-label={`Xóa ${preset.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
