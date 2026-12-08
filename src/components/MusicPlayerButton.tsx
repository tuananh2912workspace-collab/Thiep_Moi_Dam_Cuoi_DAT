import React from 'react';

interface MusicPlayerButtonProps {
  isPlaying: boolean;
  onToggle: () => void;
}

export const MusicPlayerButton: React.FC<MusicPlayerButtonProps> = ({ isPlaying, onToggle }) => {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isPlaying ? 'Tạm dừng nhạc' : 'Phát nhạc'}
      title={isPlaying ? 'Tạm dừng nhạc' : 'Phát nhạc'}
      className="fixed bottom-12 right-4 sm:right-6 z-40 flex h-12 w-12 items-center justify-center rounded-full shadow-lg transition-transform hover:scale-105"
      style={{
        background: 'linear-gradient(135deg, rgba(124,106,96,0.85), #7c6a60)',
        border: '2px solid rgba(255,247,243,0.7)',
      }}
    >
      {isPlaying ? (
        <div className="animate-spin-cd flex h-full w-full items-center justify-center rounded-full">
          <div className="flex items-end gap-[2.5px] h-4">
            <span
              className="animate-dance w-[2.5px] h-full rounded-full bg-white"
              style={{ animationDelay: '0s' }}
            />
            <span
              className="animate-dance w-[2.5px] h-full rounded-full bg-white"
              style={{ animationDelay: '0.1s' }}
            />
            <span
              className="animate-dance w-[2.5px] h-full rounded-full bg-white"
              style={{ animationDelay: '0.2s' }}
            />
            <span
              className="animate-dance w-[2.5px] h-full rounded-full bg-white"
              style={{ animationDelay: '0.3s' }}
            />
          </div>
        </div>
      ) : (
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="currentColor">
          <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" />
        </svg>
      )}
    </button>
  );
};
