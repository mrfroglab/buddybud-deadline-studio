import { CertificateRecord } from './types';

const HUB_BASE_URL = 'https://buddybud.hallojanu.me';
const BEST_SCORE_KEY = 'deadline_studio_best_score_v1';
const PLAYER_NAME_KEY = 'deadline_studio_player_name_v1';

export function getBestScore(): number {
  try {
    const raw = localStorage.getItem(BEST_SCORE_KEY);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
  } catch {
    return 0;
  }
}

export function updateBestScore(score: number): number {
  const current = getBestScore();
  const safe = Number.isFinite(score) && score > 0 ? Math.round(score) : 0;
  const next = Math.max(current, safe);
  try {
    localStorage.setItem(BEST_SCORE_KEY, String(next));
  } catch {
    // Abaikan error kuota atau mode privat browser
  }
  return next;
}

export function getSavedPlayerName(): string {
  try {
    return (localStorage.getItem(PLAYER_NAME_KEY) ?? '').slice(0, 24);
  } catch {
    return '';
  }
}

export function savePlayerName(name: string): void {
  const trimmed = name.trim().slice(0, 24);
  if (!trimmed) return;
  try {
    localStorage.setItem(PLAYER_NAME_KEY, trimmed);
  } catch {
    // Abaikan error storage
  }
}

export function reportPlay(): void {
  try {
    void fetch(`${HUB_BASE_URL}/api/plays`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ game: 'sidang' }),
    }).catch(() => {});
  } catch {
    // Gagal diam-diam saat hub tidak tersedia
  }
}

export async function submitHubScore(name: string, score: number): Promise<boolean> {
  const trimmed = name.trim().slice(0, 24);
  if (!trimmed) return false;
  const safeScore = Math.min(1_000_000_000, Math.max(0, Math.round(Number.isFinite(score) ? score : 0)));
  savePlayerName(trimmed);
  try {
    const res = await fetch(`${HUB_BASE_URL}/api/scores`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        game: 'sidang',
        name: trimmed,
        score: safeScore,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function renderCertificateCanvas(certificate: CertificateRecord): HTMLCanvasElement | null {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Latar meja kayu + kartu kertas kalkir
  ctx.fillStyle = '#7c583c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(48, 48, canvas.width - 80, canvas.height - 80);

  ctx.fillStyle = '#faf8f2';
  ctx.fillRect(34, 34, canvas.width - 80, canvas.height - 80);

  // Garis grid halus kertas kalkir
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.05)';
  ctx.lineWidth = 1;
  for (let x = 34; x < canvas.width - 46; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 34);
    ctx.lineTo(x, canvas.height - 46);
    ctx.stroke();
  }
  for (let y = 34; y < canvas.height - 46; y += 28) {
    ctx.beginPath();
    ctx.moveTo(34, y);
    ctx.lineTo(canvas.width - 46, y);
    ctx.stroke();
  }

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 8;
  ctx.strokeRect(34, 34, canvas.width - 80, canvas.height - 80);

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.strokeRect(54, 54, canvas.width - 120, canvas.height - 120);

  // Header
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 22px monospace';
  ctx.fillText(`SERTIFIKAT NILAI SIDANG · ${certificate.difficultyLabel.toUpperCase()}`, 84, 114);

  ctx.font = 'bold 50px sans-serif';
  ctx.fillText('DEADLINE STUDIO: H-1 SIDANG', 84, 178);

  // Garis pembatas
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(84, 206);
  ctx.lineTo(980, 206);
  ctx.stroke();

  // Stempel grade
  ctx.save();
  ctx.translate(900, 315);
  ctx.rotate(-0.12);
  ctx.fillStyle = certificate.grade === 'A' ? '#ecfdf5' : certificate.grade === 'B+' ? '#f0f9ff' : '#fffbeb';
  ctx.strokeStyle = certificate.grade === 'A' ? '#047857' : certificate.grade === 'B+' ? '#0369a1' : '#b45309';
  ctx.lineWidth = 6;
  ctx.fillRect(-72, -72, 144, 144);
  ctx.strokeRect(-72, -72, 144, 144);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 18px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('GRADE', 0, -28);
  ctx.fillStyle = certificate.grade === 'A' ? '#047857' : certificate.grade === 'B+' ? '#0369a1' : '#b45309';
  ctx.font = 'bold 68px sans-serif';
  ctx.fillText(certificate.grade, 0, 40);
  ctx.restore();
  ctx.textAlign = 'left';

  // Predikat & stat utama
  ctx.fillStyle = '#047857';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(`${certificate.predicateTitle} ("${certificate.predicateTag}")`, 84, 272);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 28px monospace';
  ctx.fillText(`SKOR AKHIR : ${certificate.score} pts`, 84, 344);
  ctx.fillText(`APPROVED   : ${certificate.linesCleared} baris · COMBO ${certificate.combosTriggered}x`, 84, 392);
  ctx.fillText(`SELESAI    : ${certificate.finishedClock} WIB (${certificate.dateLabel})`, 84, 440);

  ctx.fillStyle = '#334155';
  ctx.font = '22px monospace';
  ctx.fillText(
    `Kafein ${Math.round(certificate.finalCaffeine)}% · Suhu ${Math.round(certificate.finalTemp)}°C · Mental ${Math.round(certificate.finalMental)}%`,
    84,
    508,
  );

  // Footer kredit
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(84, 560);
  ctx.lineTo(980, 560);
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('sidang.hallojanu.me · Buddybud Prompt Battle', 84, 608);

  ctx.fillStyle = '#475569';
  ctx.font = '19px monospace';
  ctx.fillText('Karya asli: Nabighah (github.com/nabighahnailatulchrisnagara)', 84, 640);

  return canvas;
}

export function downloadCertificatePng(certificate: CertificateRecord): void {
  const canvas = renderCertificateCanvas(certificate);
  if (!canvas) return;
  const link = document.createElement('a');
  link.download = `sertifikat-sidang-${certificate.grade.replace('+', 'plus')}-${certificate.score}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export async function shareCertificate(
  certificate: CertificateRecord,
): Promise<'shared' | 'copied' | 'failed'> {
  const text = `Aku lulus DEADLINE STUDIO: H-1 Sidang dengan Grade ${certificate.grade} (Skor ${certificate.score})! Main di https://sidang.hallojanu.me`;
  const shareUrl = 'https://sidang.hallojanu.me';

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const canvas = renderCertificateCanvas(certificate);
      if (canvas && typeof navigator.canShare === 'function') {
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, 'image/png'),
        );
        if (blob) {
          const file = new File(
            [blob],
            `sertifikat-sidang-${certificate.grade.replace('+', 'plus')}-${certificate.score}.png`,
            { type: 'image/png' },
          );
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: 'DEADLINE STUDIO: H-1 Sidang',
              text,
              url: shareUrl,
              files: [file],
            });
            return 'shared';
          }
        }
      }
      await navigator.share({
        title: 'DEADLINE STUDIO: H-1 Sidang',
        text,
        url: shareUrl,
      });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'failed';
      }
      // Lanjut fallback clipboard bila Web Share gagal
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return 'copied';
    } catch {
      return 'failed';
    }
  }

  return 'failed';
}
