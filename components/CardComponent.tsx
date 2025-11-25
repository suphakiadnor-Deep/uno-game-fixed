import React from 'react';
import { Card } from '../types';
import { Ban, RotateCcw, Plus, Zap } from 'lucide-react';

interface CardProps {
  card?: Card; // If undefined, renders back of card
  onClick?: () => void;
  className?: string;
  isPlayable?: boolean;
  small?: boolean;
}

const CardComponent: React.FC<CardProps> = ({ card, onClick, className = '', isPlayable = false, small = false }) => {
  
  // -- BACK OF CARD --
  if (!card) {
    return (
      <div 
        className={`relative bg-black rounded-lg sm:rounded-xl shadow-lg flex items-center justify-center overflow-hidden select-none border-4 border-white ${className} ${small ? 'w-10 h-14' : 'w-20 h-32 sm:w-24 sm:h-36'}`}
      >
        {/* Red Oval */}
        <div className="w-[85%] h-[60%] bg-gradient-to-br from-red-600 to-red-800 rounded-[50%] transform rotate-45 flex items-center justify-center shadow-inner border border-red-900">
             <span className="text-yellow-400 font-black text-xl sm:text-3xl tracking-tighter shadow-black drop-shadow-md -rotate-45" style={{ textShadow: '2px 2px 0 #000' }}>UNO</span>
        </div>
      </div>
    );
  }

  // -- FRONT OF CARD --

  const colorMap: Record<string, string> = {
    red: 'bg-red-500 from-red-500 to-red-600',
    blue: 'bg-blue-500 from-blue-500 to-blue-600',
    green: 'bg-green-500 from-green-500 to-green-600',
    yellow: 'bg-yellow-400 from-yellow-300 to-yellow-500',
    black: 'bg-gray-800 from-gray-800 to-black',
  };

  const bgClass = colorMap[card.color] || 'bg-gray-800';

  const renderSymbol = () => {
    switch (card.type) {
      case 'skip': return <Ban className="w-8 h-8 sm:w-12 sm:h-12 drop-shadow-md" strokeWidth={3} />;
      case 'reverse': return <RotateCcw className="w-8 h-8 sm:w-12 sm:h-12 drop-shadow-md" strokeWidth={3} />;
      case 'draw2': return (
        <div className="relative">
            <div className="absolute top-0 left-2 w-6 h-9 bg-white/20 border-2 border-white rounded-sm transform rotate-12"></div>
            <div className="relative w-6 h-9 bg-white/20 border-2 border-white rounded-sm flex items-center justify-center">
                <Plus size={16} strokeWidth={4}/>
                <span className="sr-only">2</span>
            </div>
        </div>
      );
      case 'wild4': return (
        <div className="grid grid-cols-2 gap-0.5 p-1 bg-white/10 rounded-lg">
             <div className="w-3 h-4 bg-red-500 rounded-sm"></div>
             <div className="w-3 h-4 bg-blue-500 rounded-sm"></div>
             <div className="w-3 h-4 bg-yellow-400 rounded-sm"></div>
             <div className="w-3 h-4 bg-green-500 rounded-sm"></div>
        </div>
      );
      case 'wild': return (
        <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-red-500 via-yellow-400 to-blue-500 flex items-center justify-center border-4 border-white shadow-md">
             <div className="w-full h-full rounded-full bg-gradient-to-bl from-transparent to-green-500 opacity-50"></div>
        </div>
      );
      default: return <span className="text-5xl sm:text-7xl font-black tracking-tighter drop-shadow-[0_4px_4px_rgba(0,0,0,0.4)] italic">{card.value}</span>;
    }
  };

  return (
    <div 
      onClick={isPlayable ? onClick : undefined}
      className={`
        relative rounded-lg sm:rounded-xl flex flex-col items-center justify-center overflow-hidden select-none transition-all duration-200 border-4 border-white shadow-md
        bg-gradient-to-br ${bgClass}
        ${small ? 'w-12 h-16' : 'w-24 h-36 sm:w-28 sm:h-44'}
        ${isPlayable ? 'cursor-pointer' : ''}
        ${className}
      `}
    >
      {/* Glossy Overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/30 to-transparent pointer-events-none"></div>

      {/* Inner Oval Ring */}
      <div className="absolute inset-2 sm:inset-3 border-4 border-white/20 rounded-[50%] transform rotate-12 pointer-events-none"></div>
      
      {/* Center Content */}
      <div className="z-10 text-white drop-shadow-lg flex items-center justify-center w-full h-full">
        {renderSymbol()}
      </div>

      {/* Corner Values */}
      <div className="absolute top-1 left-1.5 text-white text-sm sm:text-lg font-bold leading-none drop-shadow-md">
        {card.type === 'number' ? card.value : (card.type === 'wild' || card.type === 'wild4' ? 'W' : card.value.charAt(0).toUpperCase())}
      </div>
      <div className="absolute bottom-1 right-1.5 text-white text-sm sm:text-lg font-bold leading-none transform rotate-180 drop-shadow-md">
        {card.type === 'number' ? card.value : (card.type === 'wild' || card.type === 'wild4' ? 'W' : card.value.charAt(0).toUpperCase())}
      </div>

    </div>
  );
};

export default CardComponent;