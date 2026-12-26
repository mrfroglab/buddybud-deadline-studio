import React from 'react';
import { AlertTriangle, CheckCheck, MessageCircle, Save, Wind, X } from 'lucide-react';
import { ActiveCrisis } from '../game/types';
import { MosquitoSvg } from './StudioIcons';

interface CrisisOverlayProps {
  crisis: ActiveCrisis;
  onDismiss: () => void;
  onCtrlSClick: () => void;
  onSwatMosquito: () => void;
}

export const CrisisOverlay: React.FC<CrisisOverlayProps> = ({
  crisis,
  onDismiss,
  onCtrlSClick,
  onSwatMosquito,
}) => {
  // 1. AutoCAD Not Responding (blocks screen until spam-click CTRL+S or timeout)
  if (crisis.type === 'AUTOCAD_FREEZE') {
    const req = crisis.clicksRequired ?? 6;
    const done = crisis.clicksDone ?? 0;
    const pct = Math.min(100, Math.round((done / req) * 100));

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]">
        <div className="w-full max-w-sm border-2 border-slate-900 bg-slate-200 shadow-[6px_6px_0_#0f172a] animate-wa-in">
          {/* Classic frozen CAD title bar */}
          <div className="flex items-center justify-between border-b-2 border-slate-900 bg-slate-700 px-3 py-2 text-white">
            <div className="flex items-center gap-2 font-mono-tech text-xs font-bold">
              <AlertTriangle className="h-4 w-4 text-amber-300" />
              <span>{crisis.title}</span>
            </div>
            <span className="border border-white/40 px-1.5 py-0.5 font-mono-tech text-[10px]">
              FREEZE
            </span>
          </div>

          <div className="space-y-4 bg-slate-100 p-4 text-slate-900">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-slate-900 bg-amber-300">
                <Save className="h-5 w-5" />
              </div>
              <div className="text-sm leading-snug">
                <p className="font-bold">Program tidak merespons!</p>
                <p className="mt-1 text-xs text-slate-700">{crisis.message}</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between font-mono-tech text-[11px] font-bold">
                <span>PROGRES RECOVERY</span>
                <span>
                  {done}/{req} KLIK
                </span>
              </div>
              <div className="h-3.5 w-full border-2 border-slate-900 bg-white">
                <div
                  className="h-full bg-emerald-500 transition-all duration-100"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={onCtrlSClick}
              className="btn-tactile flex w-full items-center justify-center gap-2 border-2 border-slate-900 bg-amber-400 px-4 py-3 font-mono-tech text-base font-extrabold text-slate-950 hover:bg-amber-300 cursor-pointer"
            >
              <Save className="h-5 w-5" />
              SPAM CTRL + S ({req - done}x)
            </button>

            <p className="text-center font-mono-tech text-[10px] text-slate-600">
              Tips: Bisa juga tekan Spasi / Ctrl+S cepat di keyboard!
            </p>
          </div>
        </div>
      </div>
    );
  }

  // 2. Dosbing WhatsApp Notification
  if (crisis.type === 'DOSBING_WA') {
    return (
      <div className="fixed inset-x-0 top-14 z-50 flex justify-center px-3 pointer-events-none">
        <div className="pointer-events-auto w-full max-w-md border-2 border-slate-900 bg-[#dcf8c6] shadow-[5px_5px_0_#0f172a] animate-wa-in">
          <div className="flex items-center justify-between border-b-2 border-slate-900 bg-[#075e54] px-3 py-1.5 text-white">
            <div className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-emerald-300" />
              <span className="font-mono-tech text-xs font-bold">
                {crisis.sender ?? 'Dosbing Utama (Online)'}
              </span>
            </div>
            <span className="font-mono-tech text-[10px] text-emerald-100">
              {crisis.timeStamp ?? '02:14 WIB'}
            </span>
          </div>
          <div className="p-3 text-slate-900">
            <p className="text-sm font-bold leading-snug">"{crisis.message}"</p>
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 font-mono-tech text-[11px] font-bold text-rose-700">
                <CheckCheck className="h-4 w-4 text-sky-600" />
                {crisis.effectNote ?? '2 blok maket terbongkar!'}
              </span>
              <button
                type="button"
                onClick={onDismiss}
                className="btn-tactile shrink-0 border-2 border-slate-900 bg-white px-3 py-1 font-mono-tech text-xs font-bold hover:bg-slate-100 cursor-pointer"
              >
                Siap Pak!
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3. Angin Kipas Terlalu Kencang
  if (crisis.type === 'ANGIN_KIPAS') {
    return (
      <>
        <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
          <div className="animate-wind absolute top-1/3 left-0 h-2 w-full bg-white/60 blur-sm" />
          <div className="animate-wind absolute top-1/2 left-0 h-3 w-full bg-sky-200/50 blur-sm" style={{ animationDelay: '0.12s' }} />
        </div>
        <div className="fixed inset-x-0 top-14 z-50 flex justify-center px-3 pointer-events-none">
          <div className="pointer-events-auto flex w-full max-w-md items-center gap-3 border-2 border-slate-900 bg-sky-100 p-3 shadow-[5px_5px_0_#0f172a] animate-wa-in">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-slate-900 bg-sky-400">
              <Wind className="h-5 w-5 text-slate-900" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-mono-tech text-xs font-bold text-sky-950">{crisis.title}</p>
              <p className="text-xs font-medium text-slate-800">{crisis.message}</p>
            </div>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Tutup notifikasi angin kipas"
              className="border-2 border-slate-900 bg-white p-1.5 hover:bg-slate-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </>
    );
  }

  // 4. Nyamuk Studio Raksasa (floating target over viewport/grid)
  const hp = crisis.hp ?? 3;
  const maxHp = crisis.maxHp ?? 3;
  const posX = crisis.posX ?? 50;
  const posY = crisis.posY ?? 45;

  return (
    <div className="pointer-events-none fixed inset-0 z-50">
      <div className="fixed inset-x-0 top-14 flex justify-center px-3">
        <div className="border-2 border-slate-900 bg-rose-100 px-3 py-1.5 font-mono-tech text-xs font-bold text-rose-950 shadow-[3px_3px_0_#0f172a]">
          NYAMUK STUDIO RAKSASA! Tepuk {hp}/{maxHp}x biar hilang!
        </div>
      </div>

      <button
        type="button"
        onClick={onSwatMosquito}
        style={{ left: `${posX}%`, top: `${posY}%` }}
        aria-label={`Tepuk nyamuk studio, sisa ${hp} tepukan`}
        className="pointer-events-auto fixed -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-rose-700 bg-white/85 p-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.35)] transition-all duration-150 hover:scale-110 active:scale-90 cursor-pointer"
      >
        <MosquitoSvg className="h-16 w-16 sm:h-20 sm:w-20" />
        <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap border-2 border-slate-900 bg-rose-600 px-1.5 py-0.5 font-mono-tech text-[10px] font-bold text-white">
          TEPUK ({hp}x)
        </span>
      </button>
    </div>
  );
};
