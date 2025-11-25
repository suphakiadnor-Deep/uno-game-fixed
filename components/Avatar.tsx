import React from 'react';
import { Star } from 'lucide-react';

interface AvatarProps {
  src: string;
  name: string;
  isCurrentTurn: boolean;
  cardCount: number;
  level: number;
  position: 'bottom' | 'top' | 'left' | 'right';
}

const Avatar: React.FC<AvatarProps> = ({ src, name, isCurrentTurn, cardCount, level, position }) => {
  return (
    <div className={`relative flex flex-col items-center transition-all duration-500 ${isCurrentTurn ? 'scale-110 z-30' : 'scale-100 z-10 opacity-90'}`}>
      
      {/* Active Turn Glow */}
      {isCurrentTurn && (
        <div className="absolute inset-[-10px] bg-green-400 rounded-3xl blur-xl opacity-60 animate-pulse"></div>
      )}

      {/* Main Avatar Box */}
      <div className={`
        relative w-20 h-20 sm:w-24 sm:h-24 rounded-3xl overflow-hidden shadow-[0_8px_0_rgba(0,0,0,0.2)] border-[3px] 
        ${isCurrentTurn ? 'border-green-400 ring-4 ring-green-400/50' : 'border-white'}
        bg-gray-800
      `}>
        <img src={src} alt={name} className="w-full h-full object-cover" />
        
        {/* Dark overlay for inactive players */}
        {!isCurrentTurn && (
          <div className="absolute inset-0 bg-black/20"></div>
        )}
      </div>

      {/* Level Star Badge (Top Right Corner) */}
      <div className="absolute -top-3 -right-3">
        <div className="relative w-10 h-10 flex items-center justify-center">
            <Star className="w-full h-full text-yellow-400 fill-current drop-shadow-md" />
            <span className="absolute text-[10px] font-black text-red-600 mt-1">{level}</span>
        </div>
      </div>

      {/* Card Count Shield (Top Left) */}
      {position !== 'bottom' && (
        <div className="absolute -top-2 -left-2 w-7 h-8 bg-blue-600 rounded-b-lg rounded-t-sm border border-white/50 shadow-md flex items-center justify-center z-10">
          <span className="text-white font-bold text-sm leading-none">{cardCount}</span>
        </div>
      )}

      {/* Player Name Pill */}
      <div className={`
        absolute -bottom-3 
        bg-gradient-to-r from-red-600 to-red-700 
        text-white text-xs sm:text-sm font-bold uppercase tracking-wider
        px-4 py-1 rounded-full border-2 border-white shadow-lg whitespace-nowrap z-20
        ${isCurrentTurn ? 'scale-110' : ''}
      `}>
        {name}
      </div>

      {/* Active Indicator Arrow (Visual aid) */}
      {isCurrentTurn && (
        <div className="absolute -bottom-8 text-green-400 animate-bounce text-2xl">
          ▲
        </div>
      )}

    </div>
  );
};

export default Avatar;