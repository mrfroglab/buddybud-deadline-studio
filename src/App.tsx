import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Cpu,
  Download,
  Pause,
  Play,
  RefreshCw,
  RotateCw,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { GameOverModal, VictoryModal } from './components/CertificateModal';
import { CrisisOverlay } from './components/CrisisOverlay';
import { PiecePreview } from './components/PiecePreview';
import {
  BlockCellArtwork,
  CoffeeCupIcon,
  CutterKnifeIcon,
  GlueBottleIcon,
  HeadphonesIcon,
  LaptopFanIcon,
  SetSquareRuler,
  StudentAvatar,
} from './components/StudioIcons';
import { studioAudio } from './game/audio';
import {
  downloadCertificatePng,
  getBestScore,
  reportPlay,
  updateBestScore,
} from './game/hub';
import {
  DIFFICULTIES,
  DOSBING_MESSAGES,
  EMERGENCY_ACTIONS,
  GRID_SIZE,
  STORAGE_KEY_CERTIFICATES,
  STORAGE_KEY_MUTED,
} from './game/constants';
import {
  ActiveCrisis,
  BlockPiece,
  CertificateRecord,
  CrisisType,
  DifficultyKey,
  EmergencyActionKey,
  FloatingText,
  GameOverReason,
  GameScreen,
  GameStats,
  GridMatrix,
} from './game/types';
import {
  calculateGrade,
  canPlacePiece,
  checkCrossVentilationCombo,
  clamp,
  createEmptyGrid,
  createRandomPiece,
  formatRemainingMMSS,
  formatStudioClock,
  getClearableLines,
  getMeterStatus,
  getTemplate,
  hasAnyValidPlacement,
  loadCertificates,
  nextUid,
  rotateMatrix90,
  saveCertificate,
} from './game/utils';

const INITIAL_STATS: GameStats = {
  score: 0,
  linesCleared: 0,
  combosTriggered: 0,
  blocksPlaced: 0,
  crisesSurvived: 0,
  rendersClicked: 0,
};

const INITIAL_COOLDOWNS: Record<EmergencyActionKey, number> = {
  kopi: 0,
  kipas: 0,
  lem: 0,
  musik: 0,
};

export default function App() {
  // Core screen & config state
  const [screen, setScreen] = useState<GameScreen>('TITLE');
  const [difficulty, setDifficulty] = useState<DifficultyKey>('SEM5');
  const [muted, setMuted] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_MUTED) === '1';
    } catch {
      return false;
    }
  });

  // Archive
  const [certificates, setCertificates] = useState<CertificateRecord[]>(() =>
    loadCertificates(),
  );
  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const [latestCertificate, setLatestCertificate] = useState<CertificateRecord | null>(null);
  const [gameOverReason, setGameOverReason] = useState<GameOverReason>('TIMEOUT');

  // Gameplay state
  const [grid, setGrid] = useState<GridMatrix>(() => createEmptyGrid());
  const [queue, setQueue] = useState<BlockPiece[]>(() => [
    createRandomPiece(),
    createRandomPiece(),
    createRandomPiece(),
  ]);
  const [progress, setProgress] = useState(0);
  const [remainingSec, setRemainingSec] = useState(DIFFICULTIES.SEM5.durationSec);
  const [caffeine, setCaffeine] = useState(100);
  const [laptopTemp, setLaptopTemp] = useState(18);
  const [mental, setMental] = useState(100);
  const [lofiBuffSec, setLofiBuffSec] = useState(0);
  const [renderCooldownSec, setRenderCooldownSec] = useState(0);
  const [cooldowns, setCooldowns] =
    useState<Record<EmergencyActionKey, number>>(INITIAL_COOLDOWNS);
  const [stats, setStats] = useState<GameStats>(INITIAL_STATS);
  const [bestScore, setBestScore] = useState<number>(() => getBestScore());

  useEffect(() => {
    if (stats.score > 0) {
      setBestScore(updateBestScore(stats.score));
    }
  }, [stats.score]);
  const [activeCrisis, setActiveCrisis] = useState<ActiveCrisis | null>(null);
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
  const [shaking, setShaking] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [clearingCoords, setClearingCoords] = useState<Set<string>>(new Set());

  // Pointer / keyboard ghost preview anchor on 6x6 grid
  const [hoverCell, setHoverCell] = useState<{ row: number; col: number } | null>(null);

  // Refs to avoid stale closures inside timer loop
  const gridRef = useRef(grid);
  const screenRef = useRef(screen);
  const activeCrisisRef = useRef(activeCrisis);
  const progressRef = useRef(progress);
  const remainingRef = useRef(remainingSec);
  const caffeineRef = useRef(caffeine);
  const tempRef = useRef(laptopTemp);
  const mentalRef = useRef(mental);
  const statsRef = useRef(stats);
  const lofiRef = useRef(lofiBuffSec);
  const difficultyRef = useRef(difficulty);
  const crisisTimerRef = useRef(0);
  const lastCrisisTypeRef = useRef<CrisisType | null>(null);
  const lastTickSecRef = useRef<number>(-1);
  const mosquitoMoveTimerRef = useRef<number | null>(null);
  const clearLineTimeoutRef = useRef<number | null>(null);
  const cooldownsRef = useRef<Record<EmergencyActionKey, number>>(INITIAL_COOLDOWNS);
  const touchActiveRef = useRef(false);
  const skipClickUntilRef = useRef(0);

  gridRef.current = grid;
  screenRef.current = screen;
  activeCrisisRef.current = activeCrisis;
  progressRef.current = progress;
  remainingRef.current = remainingSec;
  caffeineRef.current = caffeine;
  tempRef.current = laptopTemp;
  mentalRef.current = mental;
  statsRef.current = stats;
  lofiRef.current = lofiBuffSec;
  difficultyRef.current = difficulty;
  cooldownsRef.current = cooldowns;

  const diffConfig = DIFFICULTIES[difficulty];
  const currentPiece = queue[0] ?? null;
  const elapsedSec = diffConfig.durationSec - remainingSec;
  const studioClock = formatStudioClock(elapsedSec, diffConfig.durationSec);
  const isFinal30s = screen === 'PLAYING' && remainingSec <= 30;

  // Keep audio muted flag synced
  useEffect(() => {
    studioAudio.setMuted(muted);
    try {
      localStorage.setItem(STORAGE_KEY_MUTED, muted ? '1' : '0');
    } catch {
      // ignore
    }
  }, [muted]);

  // Manage continuous fan hum when temp > 80%
  useEffect(() => {
    studioAudio.updateFanNoise(laptopTemp, screen === 'PLAYING');
    if (screen !== 'PLAYING') {
      studioAudio.stopFan();
    }
  }, [laptopTemp, screen]);

  useEffect(() => {
    return () => {
      studioAudio.stopFan();
      if (mosquitoMoveTimerRef.current) {
        window.clearInterval(mosquitoMoveTimerRef.current);
      }
      if (clearLineTimeoutRef.current) {
        window.clearTimeout(clearLineTimeoutRef.current);
      }
    };
  }, []);

  const triggerShake = useCallback(() => {
    setShaking(true);
    window.setTimeout(() => setShaking(false), 360);
  }, []);

  const showBanner = useCallback((msg: string) => {
    setStatusBanner(msg);
    window.setTimeout(() => {
      setStatusBanner((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  const addFloatingText = useCallback(
    (text: string, row: number, col: number, colorClass = 'text-yellow-300', subtext?: string) => {
      const id = nextUid('ft');
      setFloatingTexts((prev) => [
        ...prev.slice(-6),
        { id, text, subtext, row, col, colorClass },
      ]);
      window.setTimeout(() => {
        setFloatingTexts((prev) => prev.filter((item) => item.id !== id));
      }, 1150);
    },
    [],
  );

  // Win & Game Over transitions
  const finishVictory = useCallback(
    (overrideRemaining?: number, overrideMental?: number, overrideStats?: GameStats) => {
      if (screenRef.current !== 'PLAYING') return;
      screenRef.current = 'VICTORY';
      studioAudio.stopFan();
      studioAudio.playVictory();
      setActiveCrisis(null);

      const cfg = DIFFICULTIES[difficultyRef.current];
      const rem = overrideRemaining ?? remainingRef.current;
      const men = overrideMental ?? mentalRef.current;
      const st = overrideStats ?? statsRef.current;
      const gradeInfo = calculateGrade(rem, men);
      const finishedClock = formatStudioClock(cfg.durationSec - rem, cfg.durationSec);

      const record: CertificateRecord = {
        id: nextUid('cert'),
        dateLabel: new Date().toLocaleDateString('id-ID', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
        difficulty: cfg.key,
        difficultyLabel: `${cfg.label} (${cfg.subtitle})`,
        grade: gradeInfo.grade,
        predicateTitle: gradeInfo.predicateTitle,
        predicateTag: gradeInfo.predicateTag,
        finishedClock,
        remainingSec: rem,
        totalSec: cfg.durationSec,
        score: st.score + Math.round(rem * 10) + Math.round(men * 5),
        linesCleared: st.linesCleared,
        combosTriggered: st.combosTriggered,
        blocksPlaced: st.blocksPlaced,
        finalCaffeine: caffeineRef.current,
        finalTemp: tempRef.current,
        finalMental: men,
      };

      const updated = saveCertificate(record);
      setBestScore(updateBestScore(record.score));
      setCertificates(updated);
      setLatestCertificate(record);
      setProgress(100);
      setScreen('VICTORY');
    },
    [],
  );

  const finishGameOver = useCallback((reason: GameOverReason) => {
    if (screenRef.current !== 'PLAYING') return;
    screenRef.current = 'GAME_OVER';
    studioAudio.stopFan();
    studioAudio.playGameOver(reason);
    setActiveCrisis(null);
    setGameOverReason(reason);
    setScreen('GAME_OVER');
  }, []);

  const addProgress = useCallback(
    (delta: number, scoreDelta: number, nextStatsPatch?: Partial<GameStats>) => {
      const nextP = clamp(progressRef.current + delta, 0, 100);
      progressRef.current = nextP;
      setProgress(nextP);

      const nextStats: GameStats = {
        ...statsRef.current,
        score: statsRef.current.score + scoreDelta,
        linesCleared: statsRef.current.linesCleared + (nextStatsPatch?.linesCleared ?? 0),
        combosTriggered:
          statsRef.current.combosTriggered + (nextStatsPatch?.combosTriggered ?? 0),
        blocksPlaced: statsRef.current.blocksPlaced + (nextStatsPatch?.blocksPlaced ?? 0),
        crisesSurvived:
          statsRef.current.crisesSurvived + (nextStatsPatch?.crisesSurvived ?? 0),
        rendersClicked:
          statsRef.current.rendersClicked + (nextStatsPatch?.rendersClicked ?? 0),
      };
      statsRef.current = nextStats;
      setStats(nextStats);

      if (nextP >= 100) {
        finishVictory(remainingRef.current, mentalRef.current, nextStats);
      }
    },
    [finishVictory],
  );

  // Check & clear full rows / columns ("Zona Denah Selesai / Approved!")
  const checkAndClearLines = useCallback(
    (workingGrid: GridMatrix) => {
      const { rows, cols } = getClearableLines(workingGrid);
      const totalLines = rows.length + cols.length;
      if (totalLines === 0) return;

      const coords = new Set<string>();
      rows.forEach((r) => {
        for (let c = 0; c < GRID_SIZE; c++) coords.add(`${r}-${c}`);
      });
      cols.forEach((c) => {
        for (let r = 0; r < GRID_SIZE; r++) coords.add(`${r}-${c}`);
      });

      setClearingCoords(coords);
      studioAudio.playRowClear();
      triggerShake();

      const anchorR = rows[0] ?? 2;
      const anchorC = cols[0] ?? 2;
      addFloatingText(
        `APPROVED! +${totalLines * 20}%`,
        anchorR,
        anchorC,
        'text-emerald-200',
        totalLines > 1 ? `${totalLines} Zona Sekaligus!` : 'Zona Denah Selesai',
      );
      showBanner(`Zona Denah Approved! +${totalLines * 20}% Progress`);

      if (clearLineTimeoutRef.current) {
        window.clearTimeout(clearLineTimeoutRef.current);
      }
      clearLineTimeoutRef.current = window.setTimeout(() => {
        clearLineTimeoutRef.current = null;
        setGrid((prev) => {
          const cloned = prev.map((r) => r.map((cell) => (cell ? { ...cell } : null)));
          coords.forEach((key) => {
            const [r, c] = key.split('-').map(Number);
            if (!Number.isNaN(r) && !Number.isNaN(c)) {
              cloned[r][c] = null;
            }
          });
          gridRef.current = cloned;
          return cloned;
        });
        setClearingCoords(new Set());
      }, 320);

      addProgress(totalLines * 20, totalLines * 300, { linesCleared: totalLines });
    },
    [addFloatingText, addProgress, showBanner, triggerShake],
  );

  // Start / reset game
  const startGame = useCallback(
    (selectedDiff?: DifficultyKey) => {
      const chosen = selectedDiff ?? difficulty;
      setDifficulty(chosen);
      difficultyRef.current = chosen;
      studioAudio.unlock();
      reportPlay();

      const cfg = DIFFICULTIES[chosen];
      const freshGrid = createEmptyGrid();
      const p1 = createRandomPiece();
      const p2 = createRandomPiece(p1.type);
      const p3 = createRandomPiece(p2.type);

      setGrid(freshGrid);
      gridRef.current = freshGrid;
      setQueue([p1, p2, p3]);
      setProgress(0);
      progressRef.current = 0;
      setRemainingSec(cfg.durationSec);
      remainingRef.current = cfg.durationSec;
      setCaffeine(100);
      caffeineRef.current = 100;
      setLaptopTemp(18);
      tempRef.current = 18;
      setMental(100);
      mentalRef.current = 100;
      setLofiBuffSec(0);
      lofiRef.current = 0;
      if (clearLineTimeoutRef.current) {
        window.clearTimeout(clearLineTimeoutRef.current);
        clearLineTimeoutRef.current = null;
      }
      setRenderCooldownSec(0);
      setCooldowns({ ...INITIAL_COOLDOWNS });
      cooldownsRef.current = { ...INITIAL_COOLDOWNS };
      setStats({ ...INITIAL_STATS });
      statsRef.current = { ...INITIAL_STATS };
      setActiveCrisis(null);
      activeCrisisRef.current = null;
      setFloatingTexts([]);
      setClearingCoords(new Set());
      setHoverCell(null);
      setLatestCertificate(null);
      setShowArchiveModal(false);
      crisisTimerRef.current = 0;
      lastCrisisTypeRef.current = null;
      lastTickSecRef.current = -1;
      screenRef.current = 'PLAYING';
      setScreen('PLAYING');
      showBanner(`Mulai Lembur ${cfg.label}! Target: 100% sebelum 07:00 WIB.`);
    },
    [difficulty, showBanner],
  );

  // Spawn random mini-boss / studio disaster
  const triggerCrisis = useCallback(() => {
    if (screenRef.current !== 'PLAYING' || activeCrisisRef.current !== null) return;

    const cfg = DIFFICULTIES[difficultyRef.current];
    const pool: CrisisType[] = ['DOSBING_WA', 'AUTOCAD_FREEZE', 'NYAMUK', 'ANGIN_KIPAS'];
    const filtered = pool.filter((t) => t !== lastCrisisTypeRef.current);
    const chosen = filtered[Math.floor(Math.random() * filtered.length)] ?? 'DOSBING_WA';
    lastCrisisTypeRef.current = chosen;

    const clock = formatStudioClock(
      cfg.durationSec - remainingRef.current,
      cfg.durationSec,
    );

    if (chosen === 'DOSBING_WA') {
      studioAudio.playDosbingWA();
      triggerShake();
      const msg =
        DOSBING_MESSAGES[Math.floor(Math.random() * DOSBING_MESSAGES.length)] ??
        DOSBING_MESSAGES[0];

      // Destroy up to 2 random non-locked cells
      const currentGrid = gridRef.current;
      const destructible: { r: number; c: number }[] = [];
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const cell = currentGrid[r][c];
          if (cell && !cell.locked) destructible.push({ r, c });
        }
      }

      const toRemove: { r: number; c: number }[] = [];
      for (let i = 0; i < 2 && destructible.length > 0; i++) {
        const idx = Math.floor(Math.random() * destructible.length);
        const picked = destructible.splice(idx, 1)[0];
        if (picked) toRemove.push(picked);
      }

      if (toRemove.length > 0) {
        const cloned = currentGrid.map((r) => r.map((cell) => (cell ? { ...cell } : null)));
        toRemove.forEach(({ r, c }) => {
          cloned[r][c] = null;
          addFloatingText('REVISI!', r, c, 'text-rose-300');
        });
        gridRef.current = cloned;
        setGrid(cloned);
      }

      const mentalHit =
        toRemove.length > 0 ? cfg.mentalCrisisPenalty : Math.round(cfg.mentalCrisisPenalty * 1.25);
      const nextMental = clamp(mentalRef.current - mentalHit, 0, 100);
      mentalRef.current = nextMental;
      setMental(nextMental);

      setActiveCrisis({
        id: nextUid('crisis'),
        type: 'DOSBING_WA',
        title: 'Chat WA Dosbing',
        sender: 'Dosen Pembimbing',
        timeStamp: `${clock} WIB`,
        message: msg,
        effectNote:
          toRemove.length > 0
            ? `${toRemove.length} blok dibongkar · -${mentalHit}% Mental`
            : `Blok aman Lem Korea · -${mentalHit}% Mental`,
        createdAt: Date.now(),
      });

      if (nextMental <= 0) finishGameOver('BURNOUT');
      return;
    }

    if (chosen === 'AUTOCAD_FREEZE') {
      studioAudio.playInvalid();
      triggerShake();
      const nextMental = clamp(mentalRef.current - Math.round(cfg.mentalCrisisPenalty * 0.7), 0, 100);
      mentalRef.current = nextMental;
      setMental(nextMental);

      setActiveCrisis({
        id: nextUid('crisis'),
        type: 'AUTOCAD_FREEZE',
        title: 'AutoCAD 2026 (Not Responding)',
        message:
          'Viewport nge-freeze saat kamu mau save! Spam klik CTRL + S sebelum file corrupt!',
        clicksRequired: 6,
        clicksDone: 0,
        createdAt: Date.now(),
        expiresAt: Date.now() + 4500,
      });

      if (nextMental <= 0) finishGameOver('BURNOUT');
      return;
    }

    if (chosen === 'NYAMUK') {
      studioAudio.playDosbingWA();
      setActiveCrisis({
        id: nextUid('crisis'),
        type: 'NYAMUK',
        title: 'Nyamuk Studio Raksasa',
        message: 'Tepuk 3x biar pandangan cutting mat bersih!',
        hp: 3,
        maxHp: 3,
        posX: 28 + Math.random() * 44,
        posY: 32 + Math.random() * 34,
        createdAt: Date.now(),
      });
      return;
    }

    // ANGIN_KIPAS: shifts unlocked blocks 1 column left or right into empty cells
    studioAudio.playAction('kipas');
    triggerShake();
    const dir = Math.random() < 0.5 ? -1 : 1;
    let movedCount = 0;
    const cloned = gridRef.current.map((r) => r.map((c) => (c ? { ...c } : null)));
    for (let r = 0; r < GRID_SIZE; r++) {
      if (dir === -1) {
        for (let c = 1; c < GRID_SIZE; c++) {
          const cell = cloned[r][c];
          if (cell && !cell.locked && cloned[r][c - 1] === null) {
            cloned[r][c - 1] = cell;
            cloned[r][c] = null;
            movedCount += 1;
          }
        }
      } else {
        for (let c = GRID_SIZE - 2; c >= 0; c--) {
          const cell = cloned[r][c];
          if (cell && !cell.locked && cloned[r][c + 1] === null) {
            cloned[r][c + 1] = cell;
            cloned[r][c] = null;
            movedCount += 1;
          }
        }
      }
    }
    gridRef.current = cloned;
    setGrid(cloned);

    const nextMental = clamp(mentalRef.current - Math.round(cfg.mentalCrisisPenalty * 0.5), 0, 100);
    mentalRef.current = nextMental;
    setMental(nextMental);

    setActiveCrisis({
      id: nextUid('crisis'),
      type: 'ANGIN_KIPAS',
      title: 'Angin Kipas Terlalu Kencang!',
      message:
        movedCount > 0
          ? `${movedCount} blok yang belum dilem geser ke ${dir === -1 ? 'kiri' : 'kanan'}!`
          : 'Untung semua blok sudah rapi atau terkunci Lem Korea!',
      createdAt: Date.now(),
      expiresAt: Date.now() + 3400,
    });

    if (nextMental <= 0) finishGameOver('BURNOUT');
  }, [addFloatingText, finishGameOver, triggerShake]);

  // Move mosquito periodically so it's lively and funny
  useEffect(() => {
    if (screen === 'PLAYING' && activeCrisis?.type === 'NYAMUK') {
      mosquitoMoveTimerRef.current = window.setInterval(() => {
        setActiveCrisis((prev) => {
          if (!prev || prev.type !== 'NYAMUK') return prev;
          return {
            ...prev,
            posX: 22 + Math.random() * 56,
            posY: 28 + Math.random() * 42,
          };
        });
      }, 1500);
      return () => {
        if (mosquitoMoveTimerRef.current) {
          window.clearInterval(mosquitoMoveTimerRef.current);
          mosquitoMoveTimerRef.current = null;
        }
      };
    }
  }, [screen, activeCrisis?.type]);

  // Main real-time game tick loop (100ms precision)
  useEffect(() => {
    if (screen !== 'PLAYING') return;

    const interval = window.setInterval(() => {
      if (screenRef.current !== 'PLAYING') return;
      const dt = 0.1;
      const cfg = DIFFICULTIES[difficultyRef.current];

      // 1. Countdown clock
      const nextRem = Math.max(0, remainingRef.current - dt);
      remainingRef.current = nextRem;
      setRemainingSec(nextRem);

      // Final 30s urgent ticking clock sound
      const wholeSec = Math.ceil(nextRem);
      if (nextRem <= 30 && nextRem > 0 && wholeSec !== lastTickSecRef.current) {
        lastTickSecRef.current = wholeSec;
        studioAudio.playTick(nextRem <= 10);
      }

      if (nextRem <= 0) {
        finishGameOver('TIMEOUT');
        return;
      }

      // 2. Survival meter decay / passive heat
      const hasLofi = lofiRef.current > 0;
      const nextLofi = Math.max(0, lofiRef.current - dt);
      lofiRef.current = nextLofi;
      setLofiBuffSec(nextLofi);

      const caffDecay = cfg.caffeineDecayPerSec * (hasLofi ? 0.35 : 1) * dt;
      const nextCaff = clamp(caffeineRef.current - caffDecay, 0, 100);
      caffeineRef.current = nextCaff;
      setCaffeine(nextCaff);

      // Laptop cools slightly when calm, or slowly heats up on harder stages
      const nextTemp = clamp(tempRef.current + cfg.passiveTempRisePerSec * dt, 0, 100);
      tempRef.current = nextTemp;
      setLaptopTemp(nextTemp);

      // 3. Cooldowns tick down
      setCooldowns((prev) => {
        if (prev.kopi === 0 && prev.kipas === 0 && prev.lem === 0 && prev.musik === 0) {
          return prev;
        }
        return {
          kopi: Math.max(0, prev.kopi - dt),
          kipas: Math.max(0, prev.kipas - dt),
          lem: Math.max(0, prev.lem - dt),
          musik: Math.max(0, prev.musik - dt),
        };
      });
      setRenderCooldownSec((prev) => (prev > 0 ? Math.max(0, prev - dt) : 0));

      // 4. Auto-expire AutoCAD freeze (4.5s) or Angin Kipas toast
      const curCrisis = activeCrisisRef.current;
      if (curCrisis && curCrisis.expiresAt && Date.now() >= curCrisis.expiresAt) {
        if (curCrisis.type === 'AUTOCAD_FREEZE') {
          // Took too long: minor heat penalty
          const hotter = clamp(tempRef.current + 10, 0, 100);
          tempRef.current = hotter;
          setLaptopTemp(hotter);
          showBanner('AutoCAD pulih sendiri... tapi laptop makin panas (+10°C)!');
        }
        activeCrisisRef.current = null;
        setActiveCrisis(null);
      }

      // 5. Mosquito mildly drains mental while buzzing
      if (curCrisis && curCrisis.type === 'NYAMUK') {
        const nextMental = clamp(mentalRef.current - 1.6 * dt, 0, 100);
        mentalRef.current = nextMental;
        setMental(nextMental);
        if (nextMental <= 0) {
          finishGameOver('BURNOUT');
          return;
        }
      }

      // 6. Crisis spawn timer
      if (!activeCrisisRef.current) {
        crisisTimerRef.current += dt;
        // First crisis slightly sooner so gameplay feels lively
        const target =
          statsRef.current.crisesSurvived === 0
            ? Math.min(18, cfg.crisisIntervalSec)
            : cfg.crisisIntervalSec;
        if (crisisTimerRef.current >= target) {
          crisisTimerRef.current = 0;
          triggerCrisis();
        }
      }

      // 7. Check fatal survival thresholds
      if (caffeineRef.current <= 0) {
        finishGameOver('BLACKOUT');
        return;
      }
      if (tempRef.current >= 100) {
        finishGameOver('BSOD');
        return;
      }
      if (mentalRef.current <= 0) {
        finishGameOver('BURNOUT');
      }
    }, 100);

    return () => window.clearInterval(interval);
  }, [screen, finishGameOver, showBanner, triggerCrisis]);

  // Rotate current polyomino piece 90° clockwise
  const rotateCurrentPiece = useCallback(() => {
    if (screenRef.current !== 'PLAYING') return;
    studioAudio.playRotate();
    setQueue((prev) => {
      if (prev.length === 0) return prev;
      const first = prev[0];
      return [
        {
          ...first,
          matrix: rotateMatrix90(first.matrix),
          rotation: (first.rotation + 90) % 360,
        },
        ...prev.slice(1),
      ];
    });
  }, []);

  // Discard unplaceable block if board is tight
  const discardCurrentPiece = useCallback(() => {
    if (screenRef.current !== 'PLAYING') return;
    studioAudio.playInvalid();
    const nextMental = clamp(mentalRef.current - 4, 0, 100);
    mentalRef.current = nextMental;
    setMental(nextMental);
    setQueue((prev) => {
      const next = prev.slice(1);
      while (next.length < 3) {
        next.push(createRandomPiece(next[next.length - 1]?.type));
      }
      return next;
    });
    showBanner('Blok dibuang & ganti baru (-4% Mental).');
    if (nextMental <= 0) finishGameOver('BURNOUT');
  }, [finishGameOver, showBanner]);

  // Place active polyomino onto cutting mat
  const placePieceAt = useCallback(
    (anchorRow: number, anchorCol: number) => {
      if (screenRef.current !== 'PLAYING') return;
      if (activeCrisisRef.current?.type === 'AUTOCAD_FREEZE') return;
      if (!currentPiece) return;

      const currentGrid = gridRef.current;
      if (!canPlacePiece(currentGrid, currentPiece.matrix, anchorRow, anchorCol)) {
        studioAudio.playInvalid();
        triggerShake();
        return;
      }

      const tpl = getTemplate(currentPiece.type);
      const cloned = currentGrid.map((r) => r.map((c) => (c ? { ...c } : null)));
      const placedCoords: { row: number; col: number }[] = [];

      for (let r = 0; r < currentPiece.matrix.length; r++) {
        for (let c = 0; c < currentPiece.matrix[r].length; c++) {
          if (currentPiece.matrix[r][c] === 0) continue;
          const gr = anchorRow + r;
          const gc = anchorCol + c;
          cloned[gr][gc] = {
            id: nextUid('cell'),
            type: currentPiece.type,
            pieceGroupId: currentPiece.uid,
            locked: false,
            placedAt: Date.now(),
          };
          placedCoords.push({ row: gr, col: gc });
        }
      }

      studioAudio.playPlaceCutter();
      gridRef.current = cloned;
      setGrid(cloned);

      // Update laptop heat & mental bonus (RTH relieves stress!)
      const cfg = DIFFICULTIES[difficultyRef.current];
      const nextTemp = clamp(tempRef.current + tpl.heatCost * cfg.heatMultiplier, 0, 100);
      tempRef.current = nextTemp;
      setLaptopTemp(nextTemp);

      if (tpl.mentalBonus > 0) {
        const nextMental = clamp(mentalRef.current + tpl.mentalBonus, 0, 100);
        mentalRef.current = nextMental;
        setMental(nextMental);
      }

      // Check Cross-Ventilation Combo (RTH adjacent to Massa)
      const isCombo = checkCrossVentilationCombo(cloned, placedCoords, currentPiece.type);
      const gainedProgress = tpl.progressValue + (isCombo ? 5 : 0);
      const gainedScore = tpl.progressValue * 10 + (isCombo ? 120 : 0);

      if (isCombo) {
        studioAudio.playCombo();
        addFloatingText(
          `+${gainedProgress}%`,
          anchorRow,
          anchorCol,
          'text-lime-200',
          'Cross-Ventilation!',
        );
        showBanner('Cross-Ventilation Combo! (+5% ekstra)');
      } else {
        addFloatingText(
          `+${tpl.progressValue}%`,
          anchorRow,
          anchorCol,
          'text-amber-200',
          tpl.mentalBonus > 0 ? `+${tpl.mentalBonus}% Mental` : undefined,
        );
      }

      // Advance piece queue
      setQueue((prev) => {
        const rest = prev.slice(1);
        while (rest.length < 3) {
          rest.push(createRandomPiece(rest[rest.length - 1]?.type));
        }
        return rest;
      });

      if (nextTemp >= 100) {
        finishGameOver('BSOD');
        return;
      }

      addProgress(gainedProgress, gainedScore, {
        blocksPlaced: 1,
        combosTriggered: isCombo ? 1 : 0,
      });

      // Check row/col clears immediately after placing
      if (progressRef.current < 100) {
        checkAndClearLines(cloned);
      }
    },
    [
      addFloatingText,
      addProgress,
      checkAndClearLines,
      currentPiece,
      finishGameOver,
      showBanner,
      triggerShake,
    ],
  );

  // Manual Render push-your-luck button (+7% progress, +14% laptop heat)
  const handleRenderClick = useCallback(() => {
    if (screenRef.current !== 'PLAYING' || renderCooldownSec > 0) return;
    if (activeCrisisRef.current?.type === 'AUTOCAD_FREEZE') return;

    studioAudio.playRenderClick();
    setRenderCooldownSec(1.4);

    const cfg = DIFFICULTIES[difficultyRef.current];
    const heatAdd = Math.round(14 * cfg.heatMultiplier);
    const nextTemp = clamp(tempRef.current + heatAdd, 0, 100);
    tempRef.current = nextTemp;
    setLaptopTemp(nextTemp);

    addFloatingText('RENDER +7%', 2, 2, 'text-sky-200', `Suhu +${heatAdd}°C`);

    if (nextTemp >= 100) {
      finishGameOver('BSOD');
      return;
    }

    addProgress(7, 85, { rendersClicked: 1 });
  }, [addFloatingText, addProgress, finishGameOver, renderCooldownSec]);

  // Emergency Actions (cooldown system)
  const handleEmergencyAction = useCallback(
    (key: EmergencyActionKey) => {
      if (screenRef.current !== 'PLAYING') return;
      if (cooldownsRef.current[key] > 0) return;
      if (activeCrisisRef.current?.type === 'AUTOCAD_FREEZE') return;

      const cfg = EMERGENCY_ACTIONS.find((a) => a.key === key);
      if (!cfg) return;

      studioAudio.playAction(key);
      setCooldowns((prev) => {
        const next = { ...prev, [key]: cfg.cooldownSec };
        cooldownsRef.current = next;
        return next;
      });

      if (key === 'kopi') {
        const nextCaff = clamp(caffeineRef.current + 30, 0, 100);
        const nextMen = clamp(mentalRef.current - 5, 0, 100);
        caffeineRef.current = nextCaff;
        mentalRef.current = nextMen;
        setCaffeine(nextCaff);
        setMental(nextMen);
        showBanner('Sruput Kopi Sachet! +30% Kafein (-5% Mental deg-degan)');
        if (nextMen <= 0) finishGameOver('BURNOUT');
      } else if (key === 'kipas') {
        const nextTemp = clamp(tempRef.current - 35, 0, 100);
        const nextRem = Math.max(0.5, remainingRef.current - 3);
        tempRef.current = nextTemp;
        remainingRef.current = nextRem;
        setLaptopTemp(nextTemp);
        setRemainingSec(nextRem);
        showBanner('Kipas & Es Batu! -35% Suhu Laptop (-3 dtk waktu)');
      } else if (key === 'lem') {
        const nextMen = clamp(mentalRef.current - 10, 0, 100);
        mentalRef.current = nextMen;
        setMental(nextMen);

        const currentGrid = gridRef.current;
        const empties: { r: number; c: number }[] = [];
        for (let r = 0; r < GRID_SIZE; r++) {
          for (let c = 0; c < GRID_SIZE; c++) {
            if (currentGrid[r][c] === null) empties.push({ r, c });
          }
        }

        const cloned = currentGrid.map((r) => r.map((c) => (c ? { ...c } : null)));
        let patched = 0;
        for (let i = 0; i < 2 && empties.length > 0; i++) {
          const idx = Math.floor(Math.random() * empties.length);
          const spot = empties.splice(idx, 1)[0];
          if (spot) {
            cloned[spot.r][spot.c] = {
              id: nextUid('lem'),
              type: 'lem',
              pieceGroupId: 'lem',
              locked: true,
              placedAt: Date.now(),
            };
            addFloatingText('LEM!', spot.r, spot.c, 'text-yellow-300');
            patched += 1;
          }
        }

        gridRef.current = cloned;
        setGrid(cloned);

        showBanner(
          patched > 0
            ? `Lem Korea menambal ${patched} blok permanen! (-10% Mental)`
            : 'Grid penuh! Jari terlanjur lengket Lem Korea (-10% Mental)',
        );

        if (nextMen <= 0) {
          finishGameOver('BURNOUT');
          return;
        }
        if (patched > 0) {
          addProgress(patched * 4, patched * 50);
          if (progressRef.current < 100) checkAndClearLines(cloned);
        }
      } else if (key === 'musik') {
        const nextMen = clamp(mentalRef.current + 25, 0, 100);
        mentalRef.current = nextMen;
        setMental(nextMen);
        lofiRef.current = 8;
        setLofiBuffSec(8);
        showBanner('Playlist Lo-Fi / Dangdut Koplo ON! +25% Mental · Kafein melambat 8 dtk');
      }
    },
    [addFloatingText, addProgress, checkAndClearLines, finishGameOver, showBanner],
  );

  // Crisis handlers
  const handleDismissCrisis = useCallback(() => {
    statsRef.current = {
      ...statsRef.current,
      crisesSurvived: statsRef.current.crisesSurvived + 1,
    };
    setStats(statsRef.current);
    activeCrisisRef.current = null;
    setActiveCrisis(null);
  }, []);

  const handleCtrlSClick = useCallback(() => {
    studioAudio.playCtrlS();
    setActiveCrisis((prev) => {
      if (!prev || prev.type !== 'AUTOCAD_FREEZE') return prev;
      const nextClicks = (prev.clicksDone ?? 0) + 1;
      const req = prev.clicksRequired ?? 6;
      if (nextClicks >= req) {
        studioAudio.playRowClear();
        statsRef.current = {
          ...statsRef.current,
          crisesSurvived: statsRef.current.crisesSurvived + 1,
          score: statsRef.current.score + 100,
        };
        setStats(statsRef.current);
        showBanner('CTRL+S Berhasil! File AutoCAD terselamatkan (+100 pts)');
        activeCrisisRef.current = null;
        return null;
      }
      return { ...prev, clicksDone: nextClicks };
    });
  }, [showBanner]);

  const handleSwatMosquito = useCallback(() => {
    studioAudio.playMosquitoSwat();
    triggerShake();
    setActiveCrisis((prev) => {
      if (!prev || prev.type !== 'NYAMUK') return prev;
      const nextHp = (prev.hp ?? 3) - 1;
      if (nextHp <= 0) {
        studioAudio.playCombo();
        statsRef.current = {
          ...statsRef.current,
          crisesSurvived: statsRef.current.crisesSurvived + 1,
          score: statsRef.current.score + 120,
        };
        setStats(statsRef.current);
        showBanner('PLAK! Nyamuk studio tamat (+120 pts)');
        activeCrisisRef.current = null;
        return null;
      }
      return {
        ...prev,
        hp: nextHp,
        posX: 20 + Math.random() * 60,
        posY: 26 + Math.random() * 44,
      };
    });
  }, [showBanner, triggerShake]);

  // Keyboard shortcuts (R = rotate, Ctrl+S / Space during AutoCAD freeze, 1-4 = actions)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screenRef.current !== 'PLAYING') return;

      if (activeCrisisRef.current?.type === 'AUTOCAD_FREEZE') {
        if ((e.ctrlKey && e.key.toLowerCase() === 's') || e.key === ' ') {
          e.preventDefault();
          handleCtrlSClick();
        }
        return;
      }

      if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        rotateCurrentPiece();
      } else if (e.key === '1') {
        handleEmergencyAction('kopi');
      } else if (e.key === '2') {
        handleEmergencyAction('kipas');
      } else if (e.key === '3') {
        handleEmergencyAction('lem');
      } else if (e.key === '4') {
        handleEmergencyAction('musik');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleCtrlSClick, handleEmergencyAction, rotateCurrentPiece]);

  // Ghost preview cell map
  const ghostInfo = useMemo(() => {
    if (!hoverCell || !currentPiece || screen !== 'PLAYING') {
      return { valid: false, coords: new Set<string>() };
    }
    const valid = canPlacePiece(grid, currentPiece.matrix, hoverCell.row, hoverCell.col);
    const coords = new Set<string>();
    for (let r = 0; r < currentPiece.matrix.length; r++) {
      for (let c = 0; c < currentPiece.matrix[r].length; c++) {
        if (currentPiece.matrix[r][c] === 0) continue;
        const gr = hoverCell.row + r;
        const gc = hoverCell.col + c;
        if (gr >= 0 && gr < GRID_SIZE && gc >= 0 && gc < GRID_SIZE) {
          coords.add(`${gr}-${gc}`);
        }
      }
    }
    return { valid, coords };
  }, [currentPiece, grid, hoverCell, screen]);

  const canCurrentFitAnywhere = useMemo(() => {
    if (!currentPiece || screen !== 'PLAYING') return true;
    return hasAnyValidPlacement(grid, currentPiece.matrix);
  }, [currentPiece, grid, screen]);

  const handleClearHistory = () => {
    try {
      localStorage.removeItem(STORAGE_KEY_CERTIFICATES);
    } catch {
      // ignore
    }
    setCertificates([]);
  };

  const parseCellAtPoint = useCallback(
    (clientX: number, clientY: number): { row: number; col: number } | null => {
      const el = document.elementFromPoint(clientX, clientY);
      const cellEl = el?.closest<HTMLElement>('[data-grid-cell]');
      const key = cellEl?.dataset.gridCell;
      if (!key) return null;
      const [row, col] = key.split('-').map(Number);
      if (Number.isNaN(row) || Number.isNaN(col)) return null;
      return { row, col };
    },
    [],
  );

  const handleGridPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType !== 'touch') return;
      if (screenRef.current !== 'PLAYING') return;
      if (activeCrisisRef.current?.type === 'AUTOCAD_FREEZE') return;
      const cell = parseCellAtPoint(e.clientX, e.clientY);
      if (!cell) return;
      touchActiveRef.current = true;
      setHoverCell(cell);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore if capture unsupported
      }
    },
    [parseCellAtPoint],
  );

  const handleGridPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType !== 'touch' || !touchActiveRef.current) return;
      const cell = parseCellAtPoint(e.clientX, e.clientY);
      setHoverCell(cell);
    },
    [parseCellAtPoint],
  );

  const handleGridPointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType !== 'touch' || !touchActiveRef.current) return;
      touchActiveRef.current = false;
      skipClickUntilRef.current = Date.now() + 350;
      const cell = parseCellAtPoint(e.clientX, e.clientY);
      setHoverCell(null);
      if (
        cell &&
        currentPiece &&
        canPlacePiece(gridRef.current, currentPiece.matrix, cell.row, cell.col)
      ) {
        placePieceAt(cell.row, cell.col);
      }
    },
    [currentPiece, parseCellAtPoint, placePieceAt],
  );

  const handleGridPointerCancel = useCallback(() => {
    touchActiveRef.current = false;
    setHoverCell(null);
  }, []);

  const caffStatus = getMeterStatus(caffeine, false);
  const tempStatus = getMeterStatus(laptopTemp, true);
  const mentalStatus = getMeterStatus(mental, false);

  const isPlayingShell = screen === 'PLAYING' || screen === 'PAUSED';

  return (
    <div
      className={`studio-desk-bg relative flex w-full flex-col overflow-x-hidden px-1.5 sm:px-4 ${
        isPlayingShell
          ? 'game-shell-playing pt-[max(6px,env(safe-area-inset-top))] pb-[max(6px,env(safe-area-inset-bottom))] sm:py-2.5'
          : 'game-shell-title pt-[max(8px,env(safe-area-inset-top))] pb-[max(10px,env(safe-area-inset-bottom))] sm:py-4'
      }`}
    >
      {/* Subtle desk props on desktop edges to enhance top-down studio atmosphere */}
      <SetSquareRuler className="pointer-events-none fixed bottom-4 left-4 hidden h-44 w-44 -rotate-6 opacity-90 lg:block" />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-10 right-8 hidden h-28 w-28 rounded-full border-[5px] border-amber-950/20 lg:block"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed right-6 bottom-12 hidden -rotate-12 lg:block"
      >
        <CutterKnifeIcon className="h-16 w-16 drop-shadow-md" />
      </div>

      {/* Main centered workspace (max-w-lg, responsive on mobile & desktop) */}
      <main
        className={`relative z-10 mx-auto flex w-full max-w-lg flex-col ${
          isPlayingShell ? 'min-h-0 flex-1' : 'my-auto'
        } ${shaking ? 'animate-shake' : ''}`}
      >
        {/* Top architectural drafting title strip */}
        <header
          className={`flex shrink-0 items-center justify-between border-2 border-slate-900 bg-[#f8f5ec] px-2.5 shadow-[3px_3px_0_#0f172a] sm:px-3 ${
            isPlayingShell ? 'mb-1.5 py-1' : 'mb-2 py-1.5'
          }`}
        >
          <div className="min-w-0 truncate font-mono-tech text-[10px] font-bold tracking-wider text-slate-800 sm:text-[11px]">
            PROYEK: {diffConfig.projectCode} | SKALA 1:100
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {isPlayingShell && (
              <span className="hidden font-mono-tech text-[10px] font-bold text-slate-600 sm:inline">
                Terbaik: <strong className="text-slate-950">{Math.max(bestScore, stats.score)}</strong>
              </span>
            )}
            {screen === 'PLAYING' && (
              <button
                type="button"
                onClick={() => setScreen('PAUSED')}
                aria-label="Pause permainan"
                className={`flex items-center justify-center border-2 border-slate-900 bg-white hover:bg-slate-100 cursor-pointer ${
                  isPlayingShell ? 'h-6 w-6 sm:h-7 sm:w-7' : 'h-7 w-7'
                }`}
              >
                <Pause className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Aktifkan suara' : 'Bisukan suara'}
              className={`flex items-center justify-center border-2 border-slate-900 bg-white hover:bg-slate-100 cursor-pointer ${
                isPlayingShell ? 'h-6 w-6 sm:h-7 sm:w-7' : 'h-7 w-7'
              }`}
            >
              {muted ? (
                <VolumeX className="h-3.5 w-3.5 text-rose-700" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-slate-900" />
              )}
            </button>
          </div>
        </header>

        {/* ============ TITLE SCREEN ============ */}
        {screen === 'TITLE' && (
          <section className="kalkir-panel border-2 border-slate-900 p-3 shadow-[6px_6px_0_#0f172a] sm:p-5">
            {/* Hero lockup */}
            <div className="flex items-center gap-2.5 border-b-2 border-slate-900 pb-2.5 sm:gap-3 sm:pb-3.5">
              <StudentAvatar caffeine={75} mental={70} temp={45} size={56} />
              <div className="min-w-0 flex-1">
                <p className="font-mono-tech text-[9px] font-bold tracking-wider text-emerald-900 sm:text-[10px]">
                  21:00 WIB → 07:00 WIB · H-1 SIDANG
                </p>
                <h1 className="font-display text-xl font-extrabold leading-[1.08] text-slate-900 sm:text-3xl">
                  DEADLINE STUDIO
                </h1>
                <p className="mt-0.5 text-[11px] font-medium italic leading-snug text-slate-700 sm:mt-1 sm:text-xs">
                  "Render 98%, Lem Korea lengket di jari, Dosbing chat &lsquo;Bisa revisi dikit?&rsquo;"
                </p>
              </div>
            </div>

            {/* Mini preview of cutting mat vibe */}
            <div className="cutting-mat mt-2.5 flex items-center justify-between border-2 border-slate-900 px-2.5 py-2 text-white sm:mt-3.5 sm:px-3 sm:py-2.5">
              <div className="flex items-center gap-2">
                <CutterKnifeIcon className="h-7 w-7 shrink-0 sm:h-8 sm:w-8" />
                <div>
                  <p className="font-display text-xs font-bold leading-tight sm:text-sm">
                    Target: 100% Progress Sidang
                  </p>
                  <p className="font-mono-tech text-[9px] text-emerald-100 sm:text-[10px]">
                    Susun blok di grid 6x6 · RTH + Massa = Combo!
                  </p>
                </div>
              </div>
              <CoffeeCupIcon className="h-7 w-7 shrink-0 sm:h-8 sm:w-8" />
            </div>

            {/* Rules digest */}
            <div className="mt-2 grid grid-cols-3 gap-1.5 text-center font-mono-tech sm:mt-3 sm:gap-2">
              <div className="border border-slate-900 bg-white/90 p-1.5 sm:p-2">
                <p className="text-[9px] font-bold text-emerald-800 sm:text-[10px]">BARIS PENUH</p>
                <p className="text-[11px] font-extrabold text-slate-900 sm:text-xs">+20% Prog</p>
              </div>
              <div className="border border-slate-900 bg-white/90 p-1.5 sm:p-2">
                <p className="text-[9px] font-bold text-amber-800 sm:text-[10px]">RTH + MASSA</p>
                <p className="text-[11px] font-extrabold text-slate-900 sm:text-xs">+5% Combo</p>
              </div>
              <div className="border border-slate-900 bg-white/90 p-1.5 sm:p-2">
                <p className="text-[9px] font-bold text-rose-800 sm:text-[10px]">JAGA 3 BAR</p>
                <p className="text-[11px] font-extrabold text-slate-900 sm:text-xs">Kafein/Suhu</p>
              </div>
            </div>

            {/* Difficulty selector */}
            <div className="mt-2.5 sm:mt-4">
              <p className="mb-1 font-mono-tech text-[10px] font-bold text-slate-800 sm:mb-1.5 sm:text-[11px]">
                PILIH TINGKAT KESULITAN:
              </p>
              <div className="grid grid-cols-1 gap-1.5 sm:gap-2">
                {(['SEM3', 'SEM5', 'TA'] as DifficultyKey[]).map((key) => {
                  const cfg = DIFFICULTIES[key];
                  const active = difficulty === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setDifficulty(key)}
                      className={`btn-tactile flex items-center justify-between gap-2 border-2 border-slate-900 px-2.5 py-2 text-left cursor-pointer sm:px-3 sm:py-2.5 ${
                        active
                          ? 'bg-emerald-700 text-white'
                          : 'bg-white text-slate-900 hover:bg-amber-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-display text-xs font-extrabold leading-tight sm:text-sm">
                          {cfg.label} — {cfg.subtitle}
                        </p>
                        <p
                          className={`truncate font-mono-tech text-[9px] sm:text-[10px] ${
                            active ? 'text-emerald-100' : 'text-slate-600'
                          }`}
                        >
                          {key === 'SEM3'
                            ? 'Suhu stabil, Dosbing jarang chat'
                            : key === 'SEM5'
                              ? 'Gangguan seimbang, tempo standar'
                              : 'Laptop cepat panas, Dosbing sering revisi!'}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 border px-1.5 py-0.5 font-mono-tech text-[9px] font-bold sm:px-2 sm:text-[10px] ${
                          active
                            ? 'border-emerald-200 bg-emerald-800 text-white'
                            : 'border-slate-900 bg-slate-100 text-slate-900'
                        }`}
                      >
                        {cfg.badgeText}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Primary CTA */}
            <button
              type="button"
              onClick={() => startGame(difficulty)}
              className="btn-tactile mt-3 flex w-full items-center justify-center gap-2 border-2 border-slate-900 bg-amber-400 px-4 py-3 font-display text-base font-extrabold text-slate-950 hover:bg-amber-300 cursor-pointer sm:mt-4 sm:py-3.5 sm:text-lg"
            >
              <Play className="h-5 w-5 fill-slate-950" />
              Mulai Lembur Sekarang
            </button>

            {/* Archive certificates & best score */}
            <div className="mt-2 flex items-center justify-between gap-2 border border-slate-900 bg-white/90 px-2.5 py-1 font-mono-tech text-[10px] sm:mt-2.5 sm:px-3 sm:py-1.5 sm:text-[11px]">
              <span className="text-slate-600">Skor Terbaik Lokal</span>
              <strong className="text-slate-900">{bestScore} pts</strong>
            </div>

            {certificates.length > 0 && (
              <button
                type="button"
                onClick={() => setShowArchiveModal(true)}
                className="mt-1.5 flex min-h-[38px] w-full items-center justify-center gap-1.5 border border-slate-900 bg-white/90 py-1.5 font-mono-tech text-[11px] font-bold text-slate-800 hover:bg-slate-100 cursor-pointer sm:mt-2 sm:min-h-[40px] sm:text-xs"
              >
                <Trophy className="h-3.5 w-3.5 text-amber-600" />
                Lihat Arsip Sertifikat Sidang ({certificates.length})
              </button>
            )}
          </section>
        )}

        {/* ============ ACTIVE GAMEPLAY ============ */}
        {(screen === 'PLAYING' || screen === 'PAUSED') && (
          <div className="flex min-h-0 flex-1 flex-col gap-1.5 sm:gap-2">
            {/* HUD Card: Clock + Progress + Avatar */}
            <section className="kalkir-panel shrink-0 border-2 border-slate-900 p-1.5 shadow-[3px_3px_0_#0f172a] sm:p-2 sm:shadow-[4px_4px_0_#0f172a]">
              <div className="flex items-center gap-2">
                <div className="shrink-0 sm:hidden">
                  <StudentAvatar
                    caffeine={caffeine}
                    mental={mental}
                    temp={laptopTemp}
                    size={36}
                  />
                </div>
                <div className="hidden shrink-0 sm:block">
                  <StudentAvatar
                    caffeine={caffeine}
                    mental={mental}
                    temp={laptopTemp}
                    size={44}
                  />
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex min-w-0 items-baseline gap-1">
                      <span
                        className={`font-mono-tech text-sm font-extrabold leading-none sm:text-lg ${
                          isFinal30s ? 'text-rose-700' : 'text-slate-900'
                        }`}
                      >
                        {studioClock} WIB
                      </span>
                      <span className="font-mono-tech text-[10px] font-bold text-slate-600">
                        ({formatRemainingMMSS(remainingSec)})
                      </span>
                    </div>
                    <div className="shrink-0 font-mono-tech text-xs font-extrabold text-slate-900">
                      {stats.score} PTS
                    </div>
                  </div>

                  {/* Main Sidang Progress bar */}
                  <div>
                    <div className="mb-0.5 flex justify-between font-mono-tech text-[9px] font-bold sm:text-[10px]">
                      <span className="truncate text-emerald-900">
                        PROGRESS SIDANG
                      </span>
                      <span className="shrink-0 text-slate-900">
                        {Math.round(progress)}% / 100%
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden border-2 border-slate-900 bg-white sm:h-3">
                      <div
                        className="h-full bg-emerald-600 transition-all duration-200"
                        style={{ width: `${Math.min(100, progress)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* 3 Survival Meters */}
              <div className="mt-1.5 grid grid-cols-3 gap-1.5 sm:gap-2">
                {/* Kafein */}
                <div className="border border-slate-900 bg-white px-1.5 py-1">
                  <div className="flex items-center justify-between gap-0.5">
                    <CoffeeCupIcon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" steaming={caffeine > 30} />
                    <span className="font-mono-tech text-[8px] font-bold text-slate-700 sm:text-[9px]">
                      KAFEIN
                    </span>
                    <span className="font-mono-tech text-[9px] font-extrabold text-slate-900 sm:text-[10px]">
                      {Math.round(caffeine)}%
                    </span>
                  </div>
                  <div className="mt-0.5 h-1.5 w-full overflow-hidden border border-slate-900 bg-slate-100 sm:mt-1 sm:h-2">
                    <div
                      className={`h-full transition-all duration-150 ${caffStatus.colorClass}`}
                      style={{ width: `${caffeine}%` }}
                    />
                  </div>
                  <p className={`hide-on-short mt-0.5 font-mono-tech text-[8px] font-bold ${caffStatus.textClass}`}>
                    {caffStatus.label}{lofiBuffSec > 0 ? ' · REM' : ''}
                  </p>
                </div>

                {/* Suhu Laptop */}
                <div className="border border-slate-900 bg-white px-1.5 py-1">
                  <div className="flex items-center justify-between gap-0.5">
                    <LaptopFanIcon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" hot={laptopTemp >= 75} />
                    <span className="font-mono-tech text-[8px] font-bold text-slate-700 sm:text-[9px]">
                      SUHU
                    </span>
                    <span className="font-mono-tech text-[9px] font-extrabold text-slate-900 sm:text-[10px]">
                      {Math.round(laptopTemp)}°
                    </span>
                  </div>
                  <div className="mt-0.5 h-1.5 w-full overflow-hidden border border-slate-900 bg-slate-100 sm:mt-1 sm:h-2">
                    <div
                      className={`h-full transition-all duration-150 ${tempStatus.colorClass}`}
                      style={{ width: `${laptopTemp}%` }}
                    />
                  </div>
                  <p className={`hide-on-short mt-0.5 font-mono-tech text-[8px] font-bold ${tempStatus.textClass}`}>
                    {tempStatus.label}
                  </p>
                </div>

                {/* Mental */}
                <div className="border border-slate-900 bg-white px-1.5 py-1">
                  <div className="flex items-center justify-between gap-0.5">
                    <Zap className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                    <span className="font-mono-tech text-[8px] font-bold text-slate-700 sm:text-[9px]">
                      MENTAL
                    </span>
                    <span className="font-mono-tech text-[9px] font-extrabold text-slate-900 sm:text-[10px]">
                      {Math.round(mental)}%
                    </span>
                  </div>
                  <div className="mt-0.5 h-1.5 w-full overflow-hidden border border-slate-900 bg-slate-100 sm:mt-1 sm:h-2">
                    <div
                      className={`h-full transition-all duration-150 ${mentalStatus.colorClass}`}
                      style={{ width: `${mental}%` }}
                    />
                  </div>
                  <p className={`hide-on-short mt-0.5 font-mono-tech text-[8px] font-bold ${mentalStatus.textClass}`}>
                    {mentalStatus.label}
                  </p>
                </div>
              </div>
            </section>

            {/* 6x6 Architectural Cutting Mat Board (flexible height inside viewport) */}
            <section className="cutting-mat relative flex min-h-0 flex-1 flex-col border-2 border-slate-900 p-1.5 shadow-[4px_4px_0_#0f172a] sm:p-2 sm:shadow-[5px_5px_0_#0f172a]">
              {/* Top utility strip inside cutting mat */}
              <div className="mb-1 flex shrink-0 items-center justify-between gap-2">
                <div className="font-mono-tech text-[10px] font-bold text-amber-300">
                  CUTTING MAT 6x6
                </div>
                <button
                  type="button"
                  onClick={handleRenderClick}
                  disabled={renderCooldownSec > 0}
                  className={`btn-tactile flex items-center gap-1 border-2 border-slate-900 px-2 py-0.5 font-mono-tech text-[10px] font-extrabold cursor-pointer sm:px-2.5 sm:py-0.5 ${
                    renderCooldownSec > 0
                      ? 'bg-slate-300 text-slate-600 cursor-not-allowed'
                      : 'bg-sky-300 text-slate-950 hover:bg-sky-200'
                  }`}
                >
                  <Cpu className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  {renderCooldownSec > 0
                    ? `Render (${renderCooldownSec.toFixed(1)}s)`
                    : 'Render (+7% | +Suhu)'}
                </button>
              </div>

              {/* Ruler top indices + Grid scaled via container query units */}
              <div className="mat-grid-stage flex min-h-0 flex-1 items-center justify-center">
                <div className="mat-grid-box">
                  <div className="mb-0.5 grid grid-cols-[14px_repeat(6,1fr)] gap-[3px] text-center font-mono-tech text-[8px] font-bold text-white/75 sm:mb-1 sm:grid-cols-[18px_repeat(6,1fr)] sm:gap-1 sm:text-[9px]">
                    <span />
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <span key={n}>{n}</span>
                    ))}
                  </div>

                  <div
                    className="relative touch-none select-none"
                    onMouseLeave={() => setHoverCell(null)}
                    onPointerDown={handleGridPointerDown}
                    onPointerMove={handleGridPointerMove}
                    onPointerUp={handleGridPointerUp}
                    onPointerCancel={handleGridPointerCancel}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      rotateCurrentPiece();
                    }}
                  >
                    <div className="grid gap-[3px] sm:gap-1">
                      {grid.map((rowArr, r) => (
                        <div
                          key={r}
                          className="grid grid-cols-[14px_repeat(6,1fr)] items-center gap-[3px] sm:grid-cols-[18px_repeat(6,1fr)] sm:gap-1"
                        >
                          <span className="text-center font-mono-tech text-[8px] font-bold text-white/75 sm:text-[9px]">
                            {String.fromCharCode(65 + r)}
                          </span>
                          {rowArr.map((cell, c) => {
                            const coordKey = `${r}-${c}`;
                            const isGhost = ghostInfo.coords.has(coordKey);
                            const isClearing = clearingCoords.has(coordKey);
                            const tpl =
                              cell && cell.type !== 'lem' ? getTemplate(cell.type) : null;

                            let cellBg = 'bg-emerald-950/35 border-white/25 hover:border-amber-300/70';
                            if (cell) {
                              cellBg =
                                cell.type === 'lem'
                                  ? 'bg-yellow-300 border-slate-900'
                                  : `${tpl?.fillClass ?? 'bg-slate-400'} ${tpl?.borderClass ?? 'border-slate-900'}`;
                            }
                            if (isGhost) {
                              cellBg = ghostInfo.valid
                                ? 'bg-emerald-400/70 border-lime-200 ring-1 ring-lime-200'
                                : 'bg-rose-500/70 border-rose-200 ring-1 ring-rose-200';
                            }

                            return (
                              <button
                                key={coordKey}
                                type="button"
                                data-grid-cell={coordKey}
                                onMouseEnter={() => setHoverCell({ row: r, col: c })}
                                onFocus={() => setHoverCell({ row: r, col: c })}
                                onClick={() => {
                                  if (Date.now() < skipClickUntilRef.current) return;
                                  placePieceAt(r, c);
                                }}
                                aria-label={`Sel ${String.fromCharCode(65 + r)}${c + 1}${cell ? `, terisi ${cell.type}` : ', kosong'}`}
                                className={`relative aspect-square w-full overflow-hidden border-[1.5px] transition-colors duration-75 cursor-pointer sm:border-2 ${cellBg} ${
                                  isClearing
                                    ? 'animate-line-clear'
                                    : cell
                                      ? 'animate-cell-pop shadow-[inset_0_-2px_0_rgba(15,23,42,0.3)]'
                                      : ''
                                }`}
                              >
                                {cell && (
                                  <BlockCellArtwork
                                    type={cell.type}
                                    locked={cell.locked}
                                  />
                                )}
                                {isGhost && !cell && currentPiece && (
                                  <div className="flex h-full w-full items-center justify-center font-mono-tech text-[10px] font-bold text-slate-950/70">
                                    {ghostInfo.valid ? '+' : '×'}
                                  </div>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      ))}
                    </div>

                    {/* Floating Score / Combo texts */}
                    {floatingTexts.map((ft) => (
                      <div
                        key={ft.id}
                        style={{
                          left: `${((ft.col + 0.8) / 6.4) * 100}%`,
                          top: `${((ft.row + 0.4) / 6) * 100}%`,
                        }}
                        className="animate-float-up pointer-events-none absolute z-30 text-center"
                      >
                        <div
                          className={`font-display text-sm font-extrabold drop-shadow-[0_2px_0_#0f172a] sm:text-base ${ft.colorClass}`}
                        >
                          {ft.text}
                        </div>
                        {ft.subtext && (
                          <div className="whitespace-nowrap font-mono-tech text-[9px] font-bold text-white drop-shadow-[0_1px_0_#0f172a]">
                            {ft.subtext}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-1 flex h-[18px] shrink-0 items-center justify-between gap-2 font-mono-tech text-[9px] text-emerald-100/90">
                {statusBanner ? (
                  <span className="min-w-0 flex-1 truncate border border-slate-900 bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold leading-none text-slate-950">
                    {statusBanner}
                  </span>
                ) : (
                  <span className="truncate">Ketuk/geser blok · R / klik kanan = putar</span>
                )}
                <span className="shrink-0 font-bold">Approved: {stats.linesCleared}</span>
              </div>
            </section>

            {/* Active Piece & Queue Tray (compact single-row on mobile!) */}
            {currentPiece && (
              <section className="kalkir-panel compact-on-short shrink-0 border-2 border-slate-900 p-1.5 shadow-[3px_3px_0_#0f172a] sm:p-2 sm:shadow-[4px_4px_0_#0f172a]">
                <div className="flex items-center gap-2 sm:gap-2.5">
                  {/* Active Piece Display */}
                  <div className="flex h-[54px] w-[54px] shrink-0 items-center justify-center border-2 border-slate-900 bg-emerald-950/10 p-0.5 sm:h-[66px] sm:w-[66px] sm:p-1">
                    <div className="flex items-center justify-center sm:hidden">
                      <PiecePreview
                        type={currentPiece.type}
                        matrix={currentPiece.matrix}
                        cellSize={13}
                      />
                    </div>
                    <div className="hidden items-center justify-center sm:flex">
                      <PiecePreview
                        type={currentPiece.type}
                        matrix={currentPiece.matrix}
                        cellSize={16}
                      />
                    </div>
                  </div>

                  {/* Piece Info + Inline Next Queue on mobile */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <p className="truncate font-mono-tech text-[9px] font-bold text-slate-600">
                        AKTIF ({currentPiece.rotation}°) · {getTemplate(currentPiece.type).description}
                      </p>
                    </div>
                    <p className="font-display truncate text-xs font-extrabold leading-tight text-slate-900 sm:text-sm">
                      {getTemplate(currentPiece.type).name}
                    </p>
                    {!canCurrentFitAnywhere ? (
                      <button
                        type="button"
                        onClick={discardCurrentPiece}
                        className="mt-0.5 inline-flex items-center gap-1 border border-rose-900 bg-rose-100 px-1.5 py-0.5 font-mono-tech text-[9px] font-bold text-rose-900 hover:bg-rose-200 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                        Buang (-4% Mental)
                      </button>
                    ) : (
                      <div className="mt-0.5 flex items-center gap-1.5 sm:hidden">
                        <span className="font-mono-tech text-[8px] font-bold text-slate-500">NEXT:</span>
                        {queue.slice(1, 3).map((item) => (
                          <div
                            key={item.uid}
                            className="flex items-center gap-1 border border-slate-400 bg-white/85 px-1 py-0.5"
                          >
                            <PiecePreview
                              type={item.type}
                              matrix={item.matrix}
                              cellSize={5}
                            />
                            <span className="font-mono-tech text-[8px] font-bold text-slate-700">
                              {getTemplate(item.type).shortName}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Rotate Button */}
                  <button
                    type="button"
                    onClick={rotateCurrentPiece}
                    className="btn-tactile flex h-[54px] shrink-0 flex-col items-center justify-center gap-0.5 border-2 border-slate-900 bg-amber-300 px-2.5 font-mono-tech text-[9px] font-extrabold text-slate-950 hover:bg-amber-200 cursor-pointer sm:h-[60px] sm:px-3 sm:text-[10px]"
                  >
                    <RotateCw className="h-4 w-4 sm:h-5 sm:w-5" />
                    <span>Putar</span>
                  </button>

                  {/* Next Queue (desktop/sm+) */}
                  <div className="hidden border-l-2 border-dashed border-slate-400 pl-2 sm:flex sm:flex-col sm:items-center sm:gap-1">
                    <span className="font-mono-tech text-[8px] font-bold text-slate-500">
                      BERIKUTNYA
                    </span>
                    <div className="flex items-center gap-1.5">
                      {queue.slice(1, 3).map((item) => (
                        <div
                          key={item.uid}
                          className="flex h-9 w-9 items-center justify-center border border-slate-400 bg-white/80 p-0.5 opacity-85"
                        >
                          <PiecePreview
                            type={item.type}
                            matrix={item.matrix}
                            cellSize={8}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* 4 Emergency Action Buttons (always 1 compact 4-col row!) */}
            <section className="grid shrink-0 grid-cols-4 gap-1.5 sm:gap-2">
              {EMERGENCY_ACTIONS.map((action) => {
                const cd = cooldowns[action.key];
                const ready = cd <= 0;
                const shortLabel =
                  action.key === 'kopi'
                    ? 'Kopi'
                    : action.key === 'kipas'
                      ? 'Kipas'
                      : action.key === 'lem'
                        ? 'Lem'
                        : 'Musik';
                const shortEffect =
                  action.key === 'kopi'
                    ? '+30% Kaf'
                    : action.key === 'kipas'
                      ? '-35° Suhu'
                      : action.key === 'lem'
                        ? 'Tambal 2'
                        : '+25% Men';
                return (
                  <button
                    key={action.key}
                    type="button"
                    disabled={!ready}
                    onClick={() => handleEmergencyAction(action.key)}
                    aria-label={`${action.label}: ${action.effectText} (${action.costText})`}
                    className={`btn-tactile compact-on-short relative flex min-h-[52px] flex-col items-center justify-center overflow-hidden border-2 px-1 py-1 text-center cursor-pointer sm:min-h-[56px] sm:p-1.5 ${
                      ready
                        ? action.accentClass
                        : 'border-slate-700 bg-slate-200 opacity-75 cursor-not-allowed'
                    }`}
                  >
                    <div className="mb-0.5 flex items-center gap-1">
                      {action.key === 'kopi' && <CoffeeCupIcon className="h-4 w-4 sm:h-5 sm:w-5" steaming={ready} />}
                      {action.key === 'kipas' && <Wind className="h-4 w-4 text-sky-700 sm:h-5 sm:w-5" />}
                      {action.key === 'lem' && <GlueBottleIcon className="h-4 w-4 sm:h-5 sm:w-5" />}
                      {action.key === 'musik' && <HeadphonesIcon className="h-4 w-4 sm:h-5 sm:w-5" />}
                    </div>
                    <span className="font-display text-[10px] font-extrabold leading-tight text-slate-900 sm:hidden">
                      {shortLabel}
                    </span>
                    <span className="hidden font-display text-[11px] font-extrabold leading-tight text-slate-900 sm:inline">
                      {action.label}
                    </span>
                    <span className="font-mono-tech text-[8px] font-bold leading-tight text-slate-800 sm:hidden">
                      {ready ? shortEffect : `CD ${Math.ceil(cd)}s`}
                    </span>
                    <span className="hidden font-mono-tech text-[9px] font-bold leading-tight text-slate-800 sm:inline">
                      {ready ? action.effectText : `CD ${Math.ceil(cd)}s`}
                    </span>
                    <span className="hidden font-mono-tech text-[8px] font-medium text-slate-600 sm:inline">
                      [{action.hotkey}] {action.costText}
                    </span>
                  </button>
                );
              })}
            </section>
          </div>
        )}

        {/* Footer kredit & navigasi Buddybud */}
        {isPlayingShell ? (
          <footer className="mt-1.5 flex shrink-0 items-center justify-between gap-2 border-2 border-slate-900 bg-[#f8f5ec] px-2.5 py-1 font-mono-tech text-[10px] text-slate-700 shadow-[2px_2px_0_#0f172a]">
            <span className="truncate">
              Karya{' '}
              <a
                href="https://github.com/nabighahnailatulchrisnagara/nabighahnailatulchrisnagara"
                target="_blank"
                rel="noreferrer"
                className="font-bold text-slate-900 underline hover:text-emerald-800"
              >
                Nabighah
              </a>
              <span className="mx-1 text-slate-400">·</span>
              <a
                href="https://buddybud.hallojanu.me"
                className="font-bold text-slate-900 underline hover:text-emerald-800"
              >
                Buddybud
              </a>
            </span>
            <a
              href="https://buddybud.hallojanu.me/?vote=sidang"
              className="shrink-0 border border-slate-900 bg-amber-300 px-1.5 py-0.5 text-[9px] font-bold text-slate-950 hover:bg-amber-200"
            >
              Vote
            </a>
          </footer>
        ) : (
          <footer className="mt-2.5 flex shrink-0 flex-wrap items-center justify-between gap-2 border-2 border-slate-900 bg-[#f8f5ec] px-3 py-2 font-mono-tech text-[11px] text-slate-700 shadow-[3px_3px_0_#0f172a]">
            <div className="leading-snug">
              <span>Terbaik: </span>
              <strong className="text-slate-950">{Math.max(bestScore, stats.score)}</strong>
              <span className="mx-1.5 text-slate-400">·</span>
              <span>
                Karya asli{' '}
                <a
                  href="https://github.com/nabighahnailatulchrisnagara/nabighahnailatulchrisnagara"
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-slate-900 underline hover:text-emerald-800"
                >
                  Nabighah
                </a>
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href="https://buddybud.hallojanu.me"
                className="font-bold text-slate-900 underline hover:text-emerald-800"
              >
                Kembali ke Buddybud
              </a>
              <a
                href="https://buddybud.hallojanu.me/?vote=sidang"
                className="border-2 border-slate-900 bg-amber-300 px-2 py-0.5 font-bold text-slate-950 hover:bg-amber-200"
              >
                Vote game ini
              </a>
            </div>
          </footer>
        )}
      </main>

      {/* Pause Overlay */}
      {screen === 'PAUSED' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-[2px]">
          <div className="kalkir-panel w-full max-w-xs border-2 border-slate-900 p-5 text-center shadow-[6px_6px_0_#0f172a]">
            <h2 className="font-display text-2xl font-extrabold text-slate-900">
              Studio Dijeda
            </h2>
            <p className="mt-1 text-xs text-slate-700">
              Tarik napas dulu, tapi jangan kelamaan keburu subuh!
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setScreen('PLAYING')}
                className="btn-tactile flex w-full items-center justify-center gap-2 border-2 border-slate-900 bg-emerald-600 px-4 py-2.5 font-mono-tech text-sm font-extrabold text-white hover:bg-emerald-500 cursor-pointer"
              >
                <Play className="h-4 w-4 fill-white" />
                Lanjut Lembur
              </button>
              <button
                type="button"
                onClick={() => startGame(difficulty)}
                className="btn-tactile flex w-full items-center justify-center gap-2 border-2 border-slate-900 bg-amber-300 px-4 py-2 font-mono-tech text-xs font-extrabold text-slate-950 hover:bg-amber-200 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Ulang dari 21:00
              </button>
              <button
                type="button"
                onClick={() => setScreen('TITLE')}
                className="border-2 border-slate-900 bg-white px-4 py-2 font-mono-tech text-xs font-bold text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                Kembali ke Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active Crisis Mini-Action Overlay */}
      {screen === 'PLAYING' && activeCrisis && (
        <CrisisOverlay
          crisis={activeCrisis}
          onDismiss={handleDismissCrisis}
          onCtrlSClick={handleCtrlSClick}
          onSwatMosquito={handleSwatMosquito}
        />
      )}

      {/* Victory Certificate Modal */}
      {screen === 'VICTORY' && latestCertificate && (
        <VictoryModal
          certificate={latestCertificate}
          history={certificates}
          bestScore={bestScore}
          onPlayAgain={() => startGame(difficulty)}
          onGoHome={() => setScreen('TITLE')}
          onClearHistory={handleClearHistory}
        />
      )}

      {/* Game Over Modal (with 3 specific endings + Timeout) */}
      {screen === 'GAME_OVER' && (
        <GameOverModal
          reason={gameOverReason}
          progress={progress}
          clock={studioClock}
          stats={stats}
          bestScore={bestScore}
          onPlayAgain={() => startGame(difficulty)}
          onGoHome={() => setScreen('TITLE')}
        />
      )}

      {/* Certificate Archive Viewer from Title Screen */}
      {showArchiveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <div className="kalkir-panel my-auto max-h-[92dvh] w-full max-w-md overflow-y-auto border-2 border-slate-900 p-4 shadow-[6px_6px_0_#0f172a]">
            <div className="flex items-center justify-between border-b-2 border-slate-900 pb-2">
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5 text-emerald-800" />
                <h2 className="font-display text-lg font-extrabold text-slate-900">
                  Arsip Sertifikat Sidang
                </h2>
              </div>
              <button
                type="button"
                onClick={handleClearHistory}
                className="font-mono-tech text-[10px] font-bold text-rose-700 hover:underline cursor-pointer"
              >
                Hapus Semua
              </button>
            </div>
            <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
              {certificates.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-600">
                  Belum ada sertifikat kelulusan tersimpan.
                </p>
              ) : (
                certificates.map((cert) => (
                  <div
                    key={cert.id}
                    className="flex items-center justify-between gap-2 border-2 border-slate-900 bg-white p-2.5"
                  >
                    <div className="min-w-0">
                      <p className="font-display text-sm font-extrabold text-slate-900">
                        {cert.predicateTitle} · &ldquo;{cert.predicateTag}&rdquo;
                      </p>
                      <p className="font-mono-tech text-[10px] text-slate-600">
                        {cert.difficultyLabel} · {cert.finishedClock} WIB · {cert.dateLabel}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 text-right font-mono-tech">
                      <div>
                        <div className="border-2 border-slate-900 bg-emerald-100 px-2 py-0.5 text-sm font-extrabold text-emerald-900">
                          {cert.grade}
                        </div>
                        <div className="mt-0.5 text-[10px] font-bold text-slate-700">
                          {cert.score} pts
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => downloadCertificatePng(cert)}
                        aria-label={`Unduh sertifikat grade ${cert.grade} skor ${cert.score}`}
                        className="flex h-9 w-9 items-center justify-center border-2 border-slate-900 bg-sky-100 text-slate-900 hover:bg-sky-200 cursor-pointer"
                      >
                        <Download className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowArchiveModal(false)}
              className="btn-tactile mt-3 min-h-[40px] w-full border-2 border-slate-900 bg-slate-900 py-2 font-mono-tech text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
            >
              Tutup Arsip
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
