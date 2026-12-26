import React from 'react';
import { Award, RotateCcw, Home, Trash2, Trophy } from 'lucide-react';
import { GAME_OVER_COPY } from '../game/constants';
import { CertificateRecord, GameOverReason, GameStats } from '../game/types';
import { formatRemainingMMSS } from '../game/utils';
import { StudentAvatar } from './StudioIcons';

interface VictoryModalProps {
  certificate: CertificateRecord;
  history: CertificateRecord[];
  onPlayAgain: () => void;
  onGoHome: () => void;
  onClearHistory: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  certificate,
  history,
  onPlayAgain,
  onGoHome,
  onClearHistory,
}) => {
  const gradeColor =
    certificate.grade === 'A'
      ? 'border-emerald-700 text-emerald-800 bg-emerald-50'
      : certificate.grade === 'B+'
        ? 'border-sky-700 text-sky-800 bg-sky-50'
        : 'border-amber-700 text-amber-800 bg-amber-50';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/70 p-3 sm:p-4">
      <div className="kalkir-panel my-auto w-full max-w-md border-2 border-slate-900 p-4 shadow-[7px_7px_0_#0f172a] sm:p-5">
        {/* Header stamp */}
        <div className="flex items-start justify-between gap-3 border-b-2 border-slate-900 pb-3">
          <div>
            <p className="font-mono-tech text-[11px] font-bold tracking-wider text-slate-600">
              SERTIFIKAT NILAI SIDANG · {certificate.difficultyLabel.toUpperCase()}
            </p>
            <h2 className="font-display mt-0.5 text-2xl font-extrabold leading-tight text-slate-900">
              Sidang Selesai 100%!
            </h2>
          </div>
          <div className={`flex h-16 w-16 shrink-0 -rotate-6 flex-col items-center justify-center border-2 ${gradeColor} shadow-[2px_2px_0_#0f172a]`}>
            <span className="font-mono-tech text-[9px] font-bold leading-none">GRADE</span>
            <span className="font-display text-2xl font-extrabold leading-none">{certificate.grade}</span>
          </div>
        </div>

        {/* Predicate callout */}
        <div className="mt-3 flex items-center gap-3 border-2 border-slate-900 bg-white p-3">
          <StudentAvatar
            caffeine={certificate.finalCaffeine}
            mental={certificate.finalMental}
            temp={certificate.finalTemp}
            size={54}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 font-mono-tech text-xs font-bold text-emerald-800">
              <Award className="h-4 w-4 shrink-0" />
              <span>{certificate.predicateTitle}</span>
            </div>
            <p className="font-display text-lg font-extrabold leading-tight text-slate-900">
              "{certificate.predicateTag}"
            </p>
            <p className="mt-0.5 font-mono-tech text-[11px] text-slate-600">
              Selesai pukul {certificate.finishedClock} WIB (Sisa {formatRemainingMMSS(certificate.remainingSec)})
            </p>
          </div>
        </div>

        {/* Stats grid */}
        <div className="mt-3 grid grid-cols-3 gap-2 font-mono-tech">
          <div className="border-2 border-slate-900 bg-slate-50 p-2 text-center">
            <p className="text-[10px] font-bold text-slate-500">SKOR AKHIR</p>
            <p className="text-base font-extrabold text-slate-900">{certificate.score}</p>
          </div>
          <div className="border-2 border-slate-900 bg-slate-50 p-2 text-center">
            <p className="text-[10px] font-bold text-slate-500">APPROVED</p>
            <p className="text-base font-extrabold text-emerald-800">{certificate.linesCleared} Baris</p>
          </div>
          <div className="border-2 border-slate-900 bg-slate-50 p-2 text-center">
            <p className="text-[10px] font-bold text-slate-500">COMBO</p>
            <p className="text-base font-extrabold text-amber-700">{certificate.combosTriggered}x</p>
          </div>
        </div>

        {/* Final survival snapshot */}
        <div className="mt-2 flex items-center justify-between border border-slate-400 bg-white/80 px-3 py-1.5 font-mono-tech text-[11px] font-semibold text-slate-700">
          <span>Kafein: {Math.round(certificate.finalCaffeine)}%</span>
          <span>Suhu: {Math.round(certificate.finalTemp)}°C</span>
          <span>Mental: {Math.round(certificate.finalMental)}%</span>
        </div>

        {/* Local storage archive */}
        {history.length > 0 && (
          <div className="mt-3 border-t-2 border-dashed border-slate-400 pt-2.5">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1 font-mono-tech text-[11px] font-bold text-slate-700">
                <Trophy className="h-3.5 w-3.5 text-amber-600" />
                ARSIP SERTIFIKAT ({history.length})
              </span>
              <button
                type="button"
                onClick={onClearHistory}
                className="flex items-center gap-1 font-mono-tech text-[10px] font-bold text-rose-700 hover:underline cursor-pointer"
              >
                <Trash2 className="h-3 w-3" />
                Hapus
              </button>
            </div>
            <div className="max-h-24 space-y-1 overflow-y-auto pr-1">
              {history.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between border border-slate-300 bg-white px-2 py-1 font-mono-tech text-[10px]"
                >
                  <span className="font-bold text-slate-900">
                    [{item.grade}] {item.difficultyLabel}
                  </span>
                  <span className="text-slate-600">
                    {item.finishedClock} WIB · {item.score} pts
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={onGoHome}
            className="btn-tactile flex items-center justify-center gap-1.5 border-2 border-slate-900 bg-white px-3.5 py-2.5 font-mono-tech text-xs font-bold text-slate-900 hover:bg-slate-100 cursor-pointer"
          >
            <Home className="h-4 w-4" />
            Menu
          </button>
          <button
            type="button"
            onClick={onPlayAgain}
            className="btn-tactile flex flex-1 items-center justify-center gap-2 border-2 border-slate-900 bg-emerald-600 px-4 py-2.5 font-mono-tech text-sm font-extrabold text-white hover:bg-emerald-500 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Main Lagi
          </button>
        </div>
      </div>
    </div>
  );
};

interface GameOverModalProps {
  reason: GameOverReason;
  progress: number;
  clock: string;
  stats: GameStats;
  onPlayAgain: () => void;
  onGoHome: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  reason,
  progress,
  clock,
  stats,
  onPlayAgain,
  onGoHome,
}) => {
  const copy = GAME_OVER_COPY[reason];
  const isBSOD = reason === 'BSOD';

  if (isBSOD) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0078d7] p-4 text-white">
        <div className="w-full max-w-md space-y-4">
          <div className="font-mono-tech text-6xl font-bold leading-none">:(</div>
          <h2 className="font-display text-2xl font-extrabold leading-tight">
            {copy.title}
          </h2>
          <p className="text-sm text-sky-50 leading-relaxed">{copy.flavor}</p>
          <div className="border border-white/40 bg-white/10 p-3 font-mono-tech text-xs space-y-1">
            <p className="font-bold">{copy.code}</p>
            <p>
              Progress Terakhir: {Math.round(progress)}% · Pukul {clock} WIB
            </p>
            <p>
              Skor: {stats.score} · Baris Approved: {stats.linesCleared}
            </p>
          </div>
          <p className="text-xs font-medium text-sky-100">{copy.advice}</p>
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onGoHome}
              className="border-2 border-white bg-transparent px-4 py-2.5 font-mono-tech text-xs font-bold text-white hover:bg-white/15 cursor-pointer"
            >
              Menu Utama
            </button>
            <button
              type="button"
              onClick={onPlayAgain}
              className="flex flex-1 items-center justify-center gap-2 border-2 border-white bg-white px-4 py-2.5 font-mono-tech text-sm font-extrabold text-[#0078d7] hover:bg-sky-50 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Restart Studio
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4">
      <div className="kalkir-panel w-full max-w-md border-2 border-slate-900 p-5 shadow-[7px_7px_0_#0f172a]">
        <div className="border-b-2 border-slate-900 pb-3">
          <p className="font-mono-tech text-[11px] font-bold text-rose-700">{copy.code}</p>
          <h2 className="font-display mt-0.5 text-2xl font-extrabold leading-tight text-slate-900">
            {copy.title}
          </h2>
          <p className="mt-0.5 text-xs font-semibold text-slate-700">{copy.subtitle}</p>
        </div>

        <div className="mt-3 flex items-center gap-3 border-2 border-slate-900 bg-rose-50 p-3">
          <StudentAvatar
            caffeine={reason === 'BLACKOUT' ? 0 : 35}
            mental={reason === 'BURNOUT' ? 0 : 35}
            temp={55}
            size={56}
          />
          <p className="text-xs leading-relaxed text-slate-800">{copy.flavor}</p>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 font-mono-tech text-center">
          <div className="border-2 border-slate-900 bg-white p-2">
            <p className="text-[10px] font-bold text-slate-500">PROGRESS</p>
            <p className="text-base font-extrabold text-slate-900">{Math.round(progress)}%</p>
          </div>
          <div className="border-2 border-slate-900 bg-white p-2">
            <p className="text-[10px] font-bold text-slate-500">JAM</p>
            <p className="text-base font-extrabold text-rose-700">{clock}</p>
          </div>
          <div className="border-2 border-slate-900 bg-white p-2">
            <p className="text-[10px] font-bold text-slate-500">SKOR</p>
            <p className="text-base font-extrabold text-slate-900">{stats.score}</p>
          </div>
        </div>

        <p className="mt-3 border border-slate-400 bg-white/80 px-3 py-2 text-xs font-medium text-slate-700">
          {copy.advice}
        </p>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={onGoHome}
            className="btn-tactile flex items-center justify-center gap-1.5 border-2 border-slate-900 bg-white px-3.5 py-2.5 font-mono-tech text-xs font-bold text-slate-900 hover:bg-slate-100 cursor-pointer"
          >
            <Home className="h-4 w-4" />
            Menu
          </button>
          <button
            type="button"
            onClick={onPlayAgain}
            className="btn-tactile flex flex-1 items-center justify-center gap-2 border-2 border-slate-900 bg-rose-600 px-4 py-2.5 font-mono-tech text-sm font-extrabold text-white hover:bg-rose-500 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Ulangi H-1
          </button>
        </div>
      </div>
    </div>
  );
};
