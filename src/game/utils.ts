import {
  BLOCK_TEMPLATES,
  GRID_SIZE,
  STORAGE_KEY_CERTIFICATES,
} from './constants';
import {
  BlockPiece,
  BlockTemplate,
  BlockType,
  CertificateRecord,
  GradeLetter,
  GridMatrix,
} from './types';

let uidCounter = 1;
export function nextUid(prefix: string): string {
  uidCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${uidCounter}`;
}

export function createEmptyGrid(): GridMatrix {
  return Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () => null),
  );
}

export function getTemplate(type: Exclude<BlockType, 'lem'>): BlockTemplate {
  return BLOCK_TEMPLATES.find((t) => t.type === type) ?? BLOCK_TEMPLATES[0];
}

export function createRandomPiece(avoidType?: BlockType): BlockPiece {
  const pool = avoidType
    ? BLOCK_TEMPLATES.filter((t) => t.type !== avoidType)
    : BLOCK_TEMPLATES;
  // Slightly favor useful varied pieces while keeping all 5 common
  const weighted: BlockTemplate[] = [];
  pool.forEach((tpl) => {
    const count = tpl.type === 'vegetasi' || tpl.type === 'furnitur' ? 2 : 2;
    for (let i = 0; i < count; i++) weighted.push(tpl);
  });
  const picked = weighted[Math.floor(Math.random() * weighted.length)] ?? BLOCK_TEMPLATES[0];
  return {
    uid: nextUid('pc'),
    type: picked.type,
    matrix: picked.matrix.map((row) => [...row]),
    rotation: 0,
  };
}

// Accurate 90-degree clockwise 2D matrix rotation
export function rotateMatrix90(matrix: number[][]): number[][] {
  const rows = matrix.length;
  const cols = matrix[0]?.length ?? 0;
  const rotated: number[][] = Array.from({ length: cols }, () =>
    Array.from({ length: rows }, () => 0),
  );
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      rotated[c][rows - 1 - r] = matrix[r][c];
    }
  }
  return rotated;
}

export function canPlacePiece(
  grid: GridMatrix,
  matrix: number[][],
  anchorRow: number,
  anchorCol: number,
): boolean {
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < (matrix[r]?.length ?? 0); c++) {
      if (matrix[r][c] === 0) continue;
      const gr = anchorRow + r;
      const gc = anchorCol + c;
      if (gr < 0 || gr >= GRID_SIZE || gc < 0 || gc >= GRID_SIZE) {
        return false;
      }
      if (grid[gr][gc] !== null) {
        return false;
      }
    }
  }
  return true;
}

export function hasAnyValidPlacement(grid: GridMatrix, matrix: number[][]): boolean {
  let current = matrix;
  for (let rot = 0; rot < 4; rot++) {
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (canPlacePiece(grid, current, r, c)) {
          return true;
        }
      }
    }
    current = rotateMatrix90(current);
  }
  return false;
}

export function getClearableLines(grid: GridMatrix): {
  rows: number[];
  cols: number[];
} {
  const rows: number[] = [];
  const cols: number[] = [];

  for (let r = 0; r < GRID_SIZE; r++) {
    if (grid[r].every((cell) => cell !== null)) {
      rows.push(r);
    }
  }

  for (let c = 0; c < GRID_SIZE; c++) {
    let full = true;
    for (let r = 0; r < GRID_SIZE; r++) {
      if (grid[r][c] === null) {
        full = false;
        break;
      }
    }
    if (full) cols.push(c);
  }

  return { rows, cols };
}

export function checkCrossVentilationCombo(
  grid: GridMatrix,
  placedCoords: { row: number; col: number }[],
  placedType: BlockType,
): boolean {
  if (placedType !== 'vegetasi' && placedType !== 'massa') return false;
  const targetType: BlockType = placedType === 'vegetasi' ? 'massa' : 'vegetasi';
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];

  for (const { row, col } of placedCoords) {
    for (const [dr, dc] of dirs) {
      const nr = row + dr;
      const nc = col + dc;
      if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) {
        const neighbor = grid[nr][nc];
        if (neighbor && neighbor.type === targetType) {
          return true;
        }
      }
    }
  }
  return false;
}

// Map remaining seconds to in-game clock: 21:00 WIB -> 07:00 WIB (10 hours = 600 minutes)
export function formatStudioClock(elapsedSec: number, durationSec: number): string {
  const ratio = Math.min(1, Math.max(0, elapsedSec / Math.max(1, durationSec)));
  const totalGameMinutes = Math.floor(ratio * 600);
  const startMinutes = 21 * 60;
  const current = (startMinutes + totalGameMinutes) % (24 * 60);
  const hours = Math.floor(current / 60);
  const mins = current % 60;
  return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
}

export function formatRemainingMMSS(sec: number): string {
  const clamped = Math.max(0, Math.ceil(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function calculateGrade(
  remainingSec: number,
  mental: number,
): { grade: GradeLetter; predicateTitle: string; predicateTag: string } {
  if (remainingSec > 30 && mental > 70) {
    return {
      grade: 'A',
      predicateTitle: 'Cum Laude',
      predicateTag: 'The Next Zaha Hadid',
    };
  }
  if (remainingSec > 12 && mental >= 30) {
    return {
      grade: 'B+',
      predicateTitle: 'Lulus Murni',
      predicateTag: 'Arsitek Tahan Banting',
    };
  }
  return {
    grade: 'C',
    predicateTitle: 'Lulus Bersyarat',
    predicateTag: 'Yang Penting Wisuda',
  };
}

export function loadCertificates(): CertificateRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CERTIFICATES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
  } catch {
    return [];
  }
}

export function saveCertificate(record: CertificateRecord): CertificateRecord[] {
  const existing = loadCertificates();
  const next = [record, ...existing].slice(0, 12);
  try {
    localStorage.setItem(STORAGE_KEY_CERTIFICATES, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function clamp(val: number, min = 0, max = 100): number {
  return Math.min(max, Math.max(min, val));
}

export function getMeterStatus(
  value: number,
  invertDanger = false,
): { label: string; colorClass: string; textClass: string } {
  const health = invertDanger ? 100 - value : value;
  if (health >= 55) {
    return {
      label: 'AMAN',
      colorClass: invertDanger ? 'bg-sky-500' : 'bg-emerald-500',
      textClass: 'text-emerald-800',
    };
  }
  if (health >= 28) {
    return {
      label: 'WASPADA',
      colorClass: 'bg-amber-500',
      textClass: 'text-amber-800',
    };
  }
  return {
    label: 'KRITIS',
    colorClass: 'bg-rose-600',
    textClass: 'text-rose-700',
  };
}
