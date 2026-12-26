export type GameScreen = 'TITLE' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';

export type DifficultyKey = 'SEM3' | 'SEM5' | 'TA';

export type BlockType = 'massa' | 'sirkulasi' | 'vegetasi' | 'atap' | 'furnitur' | 'lem';

export type GameOverReason = 'BLACKOUT' | 'BSOD' | 'BURNOUT' | 'TIMEOUT';

export type EmergencyActionKey = 'kopi' | 'kipas' | 'lem' | 'musik';

export type CrisisType = 'DOSBING_WA' | 'AUTOCAD_FREEZE' | 'NYAMUK' | 'ANGIN_KIPAS';

export interface GridCell {
  id: string;
  type: BlockType;
  pieceGroupId: string;
  locked: boolean; // Lem Korea blocks are permanent and resist wind/dosbing
  placedAt: number;
  clearing?: boolean;
}

export type GridMatrix = (GridCell | null)[][];

export interface BlockTemplate {
  type: Exclude<BlockType, 'lem'>;
  name: string;
  shortName: string;
  matrix: number[][];
  progressValue: number;
  heatCost: number;
  mentalBonus: number;
  fillClass: string;
  borderClass: string;
  textClass: string;
  accentHex: string;
  description: string;
}

export interface BlockPiece {
  uid: string;
  type: Exclude<BlockType, 'lem'>;
  matrix: number[][];
  rotation: number; // 0, 90, 180, 270
}

export interface DifficultyConfig {
  key: DifficultyKey;
  label: string;
  subtitle: string;
  projectCode: string;
  durationSec: number;
  caffeineDecayPerSec: number;
  passiveTempRisePerSec: number;
  heatMultiplier: number;
  crisisIntervalSec: number;
  mentalCrisisPenalty: number;
  badgeText: string;
}

export interface EmergencyActionConfig {
  key: EmergencyActionKey;
  label: string;
  hotkey: string;
  cooldownSec: number;
  effectText: string;
  costText: string;
  accentClass: string;
}

export interface ActiveCrisis {
  id: string;
  type: CrisisType;
  title: string;
  message: string;
  sender?: string;
  timeStamp?: string;
  createdAt: number;
  // For AutoCAD freeze
  clicksRequired?: number;
  clicksDone?: number;
  expiresAt?: number;
  // For Nyamuk
  hp?: number;
  maxHp?: number;
  posX?: number; // percentage 12..82
  posY?: number; // percentage 15..80
  // Summary of effect
  effectNote?: string;
}

export interface FloatingText {
  id: string;
  text: string;
  subtext?: string;
  row: number;
  col: number;
  colorClass: string;
}

export type GradeLetter = 'A' | 'B+' | 'C';

export interface CertificateRecord {
  id: string;
  dateLabel: string;
  difficulty: DifficultyKey;
  difficultyLabel: string;
  grade: GradeLetter;
  predicateTitle: string;
  predicateTag: string;
  finishedClock: string;
  remainingSec: number;
  totalSec: number;
  score: number;
  linesCleared: number;
  combosTriggered: number;
  blocksPlaced: number;
  finalCaffeine: number;
  finalTemp: number;
  finalMental: number;
}

export interface GameStats {
  score: number;
  linesCleared: number;
  combosTriggered: number;
  blocksPlaced: number;
  crisesSurvived: number;
  rendersClicked: number;
}
