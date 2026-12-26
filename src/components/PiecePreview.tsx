import React from 'react';
import { BlockType } from '../game/types';
import { getTemplate } from '../game/utils';
import { BlockCellArtwork } from './StudioIcons';

interface PiecePreviewProps {
  type: Exclude<BlockType, 'lem'>;
  matrix: number[][];
  cellSize?: number;
}

export const PiecePreview: React.FC<PiecePreviewProps> = ({
  type,
  matrix,
  cellSize = 22,
}) => {
  const tpl = getTemplate(type);
  const cols = matrix[0]?.length ?? 1;

  return (
    <div
      className="inline-grid gap-[2px]"
      style={{
        gridTemplateColumns: `repeat(${cols}, ${cellSize}px)`,
      }}
      aria-label={`${tpl.name}`}
    >
      {matrix.map((row, r) =>
        row.map((val, c) =>
          val ? (
            <div
              key={`${r}-${c}`}
              style={{ width: cellSize, height: cellSize }}
              className={`border-2 ${tpl.borderClass} ${tpl.fillClass} overflow-hidden shadow-[1px_1px_0_#0f172a]`}
            >
              <BlockCellArtwork type={type} />
            </div>
          ) : (
            <div
              key={`${r}-${c}`}
              style={{ width: cellSize, height: cellSize }}
            />
          ),
        ),
      )}
    </div>
  );
};
