import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GameState, GameStatus, Player, Card, Color } from './types';
import { generateDeck, shuffleDeck, COLORS, AVATARS, BOT_NAMES } from './constants';
import CardComponent from './components/CardComponent';
import Avatar from './components/Avatar';
import { getGeminiHint } from './services/geminiService';
import { RefreshCw, Zap, RotateCw } from 'lucide-react';

// Color Picker Modal
const ColorPicker = ({ onSelect }: { onSelect: (c: Color) => void }) => (
  <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 animate-in fade-in zoom-in duration-200">
    <div className="bg-white p-6 rounded-3xl shadow-2xl grid grid-cols-2 gap-6 border-4 border-gray-200">
      {COLORS.map(c => (
        <button 
          key={c}
          onClick={() => onSelect(c)}
          className={`w-24 h-24 rounded-2xl shadow-inner transform transition hover:scale-105 active:scale-95 ring-4 ring-offset-2 ring-transparent hover:ring-gray-300 ${
            c === 'red' ? 'bg-gradient-to-br from-red-400 to-red-600' : 
            c === 'blue' ? 'bg-gradient-to-br from-blue-400 to-blue-600' : 
            c === 'green' ? 'bg-gradient-to-br from-green-400 to-green-600' : 
            'bg-gradient-to-br from-yellow-300 to-yellow-500'
          }`}
        ></button>
      ))}
    </div>
  </div>
);

// Winner Modal
const WinnerModal = ({ winner, onReset }: { winner: Player, onReset: () => void }) => (
  <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
    <div className="bg-gradient-to-b from-yellow-400 to-orange-600 p-8 rounded-[3rem] shadow-2xl text-center max-w-sm w-full mx-4 border-8 border-white animate-bounce-in relative overflow-hidden">
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-30"></div>
      <h2 className="text-5xl font-black text-white mb-4 drop-shadow-[0_4px_0_rgba(0,0,0,0.2)]">WINNER!</h2>
      <div className="w-32 h-32 mx-auto rounded-3xl border-4 border-white overflow-hidden mb-6 shadow-xl rotate-3">
          <img src={winner.avatar} alt="Winner" className="w-full h-full object-cover"/>
      </div>
      <p className="text-3xl font-bold text-white mb-8 drop-shadow-md">{winner.name}</p>
      <button 
        onClick={onReset}
        className="bg-white text-orange-600 font-black text-xl py-4 px-10 rounded-full shadow-[0_6px_0_rgb(209,213,219)] hover:shadow-[0_3px_0_rgb(209,213,219)] hover:translate-y-1 transition-all"
      >
        PLAY AGAIN
      </button>
    </div>
  </div>
);

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>({
    deck: [],
    discardPile: [],
    players: [],
    currentPlayerIndex: 0,
    direction: 1,
    currentColor: 'red',
    status: GameStatus.LOBBY,
    winner: null,
    drawCount: 0
  });

  const [hint, setHint] = useState<string | null>(null);
  const [isLoadingHint, setIsLoadingHint] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [pendingWildCard, setPendingWildCard] = useState<Card | null>(null);
  const [unoShout, setUnoShout] = useState(false);

  // Initialize Game
  const initGame = useCallback(() => {
    const deck = generateDeck();
    const players: Player[] = [
      { id: 0, name: 'You', isBot: false, hand: [], avatar: AVATARS[0], level: 14 },
      { id: 1, name: BOT_NAMES[0], isBot: true, hand: [], avatar: AVATARS[1], level: 41 },
      { id: 2, name: BOT_NAMES[1], isBot: true, hand: [], avatar: AVATARS[2], level: 15 },
      { id: 3, name: BOT_NAMES[2], isBot: true, hand: [], avatar: AVATARS[3], level: 3 }
    ];

    // Deal 7 cards
    players.forEach(p => {
      p.hand = deck.splice(0, 7);
    });

    // Initial discard
    let firstCard = deck.shift()!;
    while (firstCard.color === 'black') {
        deck.push(firstCard);
        deck.slice(0, deck.length-1);
        firstCard = deck.shift()!;
    }

    setGameState({
      deck,
      discardPile: [firstCard],
      players,
      currentPlayerIndex: 0,
      direction: 1,
      currentColor: firstCard.color,
      status: GameStatus.PLAYING,
      winner: null,
      drawCount: 0
    });
    setHint(null);
    setUnoShout(false);
  }, []);

  useEffect(() => {
    initGame();
  }, [initGame]);

  // --- Logic Helpers ---

  const canPlayCard = (card: Card, topCard: Card, currentColor: Color): boolean => {
    if (card.color === 'black') return true;
    if (card.color === currentColor) return true;
    if (card.value === topCard.value) return true;
    return false;
  };

  const nextTurn = (state: GameState, skip: boolean = false): number => {
    let nextIndex = state.currentPlayerIndex + (state.direction * (skip ? 2 : 1));
    if (nextIndex >= state.players.length) nextIndex = nextIndex % state.players.length;
    if (nextIndex < 0) nextIndex = state.players.length + (nextIndex % state.players.length);
    return (nextIndex + state.players.length) % state.players.length;
  };

  const handleDraw = () => {
    setGameState(prev => {
      if (prev.status !== GameStatus.PLAYING) return prev;
      
      const newDeck = [...prev.deck];
      let newDiscard = [...prev.discardPile];
      
      if (newDeck.length === 0) {
        if (newDiscard.length <= 1) return prev; 
        const top = newDiscard.pop()!;
        const recycled = shuffleDeck(newDiscard);
        newDeck.push(...recycled);
        newDiscard = [top];
      }

      const drawnCard = newDeck.shift()!;
      const players = [...prev.players];
      players[prev.currentPlayerIndex].hand.push(drawnCard);

      return {
        ...prev,
        deck: newDeck,
        discardPile: newDiscard,
        players,
        currentPlayerIndex: nextTurn(prev),
      };
    });
  };

  const executeMove = (cardId: string, pickedColor?: Color) => {
    setGameState(prev => {
      const playerIndex = prev.currentPlayerIndex;
      const player = prev.players[playerIndex];
      const cardIndex = player.hand.findIndex(c => c.id === cardId);
      if (cardIndex === -1) return prev;

      const card = player.hand[cardIndex];
      const newHand = [...player.hand];
      newHand.splice(cardIndex, 1);

      const players = [...prev.players];
      players[playerIndex] = { ...player, hand: newHand };

      if (newHand.length === 0) {
        return { ...prev, players, winner: player, status: GameStatus.GAME_OVER };
      }

      const newDiscard = [...prev.discardPile, card];
      
      let nextIndex = prev.currentPlayerIndex;
      let direction = prev.direction;
      let nextColor = card.color === 'black' ? (pickedColor || 'red') : card.color;

      if (card.type === 'reverse') {
        if (players.length === 2) {
            nextIndex = nextTurn({ ...prev, direction }, true);
        } else {
            direction = direction * -1 as 1 | -1;
            nextIndex = nextTurn({ ...prev, direction }, false);
        }
      } else if (card.type === 'skip') {
        nextIndex = nextTurn({ ...prev, direction }, true);
      } else if (card.type === 'draw2') {
        nextIndex = nextTurn({ ...prev, direction }, false);
        const victim = players[nextIndex];
        const deck = [...prev.deck]; 
        for(let i=0; i<2; i++) {
           if(deck.length > 0) victim.hand.push(deck.shift()!);
        }
        nextIndex = nextTurn({ ...prev, direction, currentPlayerIndex: nextIndex }, false);
      } else if (card.type === 'wild4') {
        nextIndex = nextTurn({ ...prev, direction }, false);
         const victim = players[nextIndex];
         const deck = [...prev.deck];
         for(let i=0; i<4; i++) {
            if(deck.length > 0) victim.hand.push(deck.shift()!);
         }
         nextIndex = nextTurn({ ...prev, direction, currentPlayerIndex: nextIndex }, false);
      } else {
        nextIndex = nextTurn({ ...prev, direction }, false);
      }

      return {
        ...prev,
        players,
        discardPile: newDiscard,
        currentPlayerIndex: nextIndex,
        direction,
        currentColor: nextColor
      };
    });
  };

  const onCardClick = (card: Card) => {
    if (gameState.currentPlayerIndex !== 0) return;
    if (gameState.status !== GameStatus.PLAYING) return;
    
    const topCard = gameState.discardPile[gameState.discardPile.length - 1];
    
    if (canPlayCard(card, topCard, gameState.currentColor)) {
      if (card.color === 'black') {
        setPendingWildCard(card);
        setShowColorPicker(true);
      } else {
        executeMove(card.id);
        setHint(null);
      }
    }
  };

  const onColorPicked = (color: Color) => {
    if (pendingWildCard) {
      executeMove(pendingWildCard.id, color);
      setShowColorPicker(false);
      setPendingWildCard(null);
      setHint(null);
    }
  };

  useEffect(() => {
    if (gameState.status !== GameStatus.PLAYING) return;
    if (gameState.players.length === 0) return; // Guard against empty players

    const currentPlayer = gameState.players[gameState.currentPlayerIndex];
    if (!currentPlayer.isBot) return;

    const botTurn = setTimeout(() => {
      const topCard = gameState.discardPile[gameState.discardPile.length - 1];
      const playableCards = currentPlayer.hand.filter(c => canPlayCard(c, topCard, gameState.currentColor));

      if (playableCards.length > 0) {
        const chosenCard = playableCards.find(c => c.color === gameState.currentColor) || 
                           playableCards.find(c => c.value === topCard.value) || 
                           playableCards[0];
        
        let pickedColor: Color | undefined = undefined;
        if (chosenCard.color === 'black') {
            const counts = { red: 0, blue: 0, green: 0, yellow: 0 };
            currentPlayer.hand.forEach(c => { if(c.color !== 'black') counts[c.color]++; });
            pickedColor = (Object.keys(counts) as Color[]).reduce((a, b) => counts[a] > counts[b] ? a : b);
        }
        executeMove(chosenCard.id, pickedColor);
      } else {
        handleDraw();
      }
    }, 2000);

    return () => clearTimeout(botTurn);
  }, [gameState.currentPlayerIndex, gameState.status, gameState.deck.length, gameState.players, gameState.currentColor, gameState.discardPile]);


  const fetchHint = async () => {
    if (isLoadingHint) return;
    setIsLoadingHint(true);
    const topCard = gameState.discardPile[gameState.discardPile.length - 1];
    const player = gameState.players[0];
    const opponents = gameState.players.slice(1);
    
    const hintText = await getGeminiHint(player.hand, topCard, gameState.currentColor, opponents);
    setHint(hintText);
    setIsLoadingHint(false);
  };

  // Loading State
  if (gameState.players.length === 0) {
     return <div className="w-full h-screen bg-[#b91c1c] flex flex-col items-center justify-center text-white font-bold text-3xl animate-pulse">Loading UNO Master...</div>;
  }

  const currentPlayer = gameState.players[gameState.currentPlayerIndex];
  const topCard = gameState.discardPile[gameState.discardPile.length - 1];

  return (
    <div className="relative w-full h-screen bg-[#d32f2f] overflow-hidden flex flex-col items-center justify-between p-4">
      {/* Background Texture - Red with dots */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_#ff4d4d_10%,_#b91c1c_80%)]"></div>
      <div className="absolute inset-0 opacity-20" 
           style={{ backgroundImage: 'radial-gradient(circle, #7f1d1d 20%, transparent 20%)', backgroundSize: '40px 40px' }}>
      </div>

      {/* --- Top Player (Index 2) --- */}
      <div className="absolute top-2 left-1/2 transform -translate-x-1/2 flex flex-col items-center z-10">
        <Avatar 
          src={gameState.players[2].avatar} 
          name={gameState.players[2].name} 
          cardCount={gameState.players[2].hand.length} 
          level={gameState.players[2].level}
          position="top"
          isCurrentTurn={gameState.currentPlayerIndex === 2}
        />
        <div className="flex -mt-4 justify-center scale-75 opacity-90">
            {gameState.players[2].hand.map((_, i) => (
               <div key={i} className="-ml-6"><CardComponent small /></div> 
            )).slice(0, 5)} 
        </div>
      </div>

      {/* --- Middle Row: Left Player, Board, Right Player --- */}
      <div className="flex-1 w-full flex items-center justify-between px-2 sm:px-10 z-10 relative mt-10">
        
        {/* Left Player (Index 1) */}
        <div className="flex flex-col items-center z-20 absolute left-2 top-1/2 -translate-y-1/2">
           <Avatar 
            src={gameState.players[1].avatar} 
            name={gameState.players[1].name} 
            cardCount={gameState.players[1].hand.length} 
            level={gameState.players[1].level}
            position="left"
            isCurrentTurn={gameState.currentPlayerIndex === 1}
          />
           <div className="flex flex-col -mt-2 justify-center scale-75 opacity-90 -space-y-12 ml-16 absolute top-10 left-0 rotate-90 origin-top-left">
              {gameState.players[1].hand.map((_, i) => (
                 <div key={i}><CardComponent small /></div> 
              )).slice(0, 5)} 
          </div>
        </div>

        {/* --- CENTER PLAY AREA --- */}
        <div className="relative flex items-center justify-center mx-auto scale-90 sm:scale-100">
          
          {/* Active Color Glow Background */}
          <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] rounded-full blur-3xl opacity-40 transition-colors duration-1000
              ${gameState.currentColor === 'red' ? 'bg-red-500' : 
                gameState.currentColor === 'blue' ? 'bg-blue-500' :
                gameState.currentColor === 'green' ? 'bg-green-500' : 'bg-yellow-400'}
           `}></div>

          {/* Direction Arrows Ring */}
           <div className={`absolute w-[280px] h-[280px] transition-all duration-700 pointer-events-none opacity-80 ${gameState.direction === 1 ? 'rotate-0' : 'rotate-180'}`}>
               <svg viewBox="0 0 100 100" className="w-full h-full fill-current text-yellow-400 drop-shadow-lg">
                   <path d="M 50 5 A 45 45 0 0 1 95 50" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="5,5" />
                   <path d="M 50 95 A 45 45 0 0 1 5 50" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="5,5" />
                   {/* Arrowheads */}
                   <path d="M 95 50 L 88 42 L 102 42 Z" /> 
                   <path d="M 5 50 L -2 58 L 12 58 Z" />
               </svg>
               {/* Decorative Circles */}
               <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full border-2 border-yellow-200/30 rounded-full animate-spin-slow-reverse"></div>
           </div>

          {/* Card Slot Area - Just visual circle */}
          <div className="absolute w-40 h-40 bg-black/20 rounded-full blur-sm"></div>

          <div className="flex gap-4 sm:gap-8 items-center z-10">
            {/* Draw Pile */}
            <div className="relative group cursor-pointer hover:-translate-y-1 transition-transform" onClick={() => gameState.currentPlayerIndex === 0 && handleDraw()}>
              <CardComponent />
              <div className="absolute -top-1 -left-1 w-full h-full bg-white rounded-lg -z-10 shadow-sm"></div>
              <div className="absolute -top-2 -left-2 w-full h-full bg-gray-200 rounded-lg -z-20 shadow-sm"></div>
            </div>

            {/* Discard Pile */}
            <div className="transform rotate-12 transition-all duration-300">
              <CardComponent card={topCard} isPlayable={false} />
            </div>
          </div>
        </div>

        {/* Right Player (Index 3) */}
        <div className="flex flex-col items-center z-20 absolute right-2 top-1/2 -translate-y-1/2">
          <Avatar 
            src={gameState.players[3].avatar} 
            name={gameState.players[3].name} 
            cardCount={gameState.players[3].hand.length} 
            level={gameState.players[3].level}
            position="right"
            isCurrentTurn={gameState.currentPlayerIndex === 3}
          />
          <div className="flex flex-col -mt-2 justify-center scale-75 opacity-90 -space-y-12 mr-16 absolute top-10 right-0 -rotate-90 origin-top-right">
              {gameState.players[3].hand.map((_, i) => (
                 <div key={i}><CardComponent small /></div> 
              )).slice(0, 5)} 
          </div>
        </div>
      </div>

      {/* --- Bottom: User Player --- */}
      <div className="relative w-full flex flex-col items-center justify-end z-20 pb-2">
        
        {/* Hint Bubble */}
        {hint && (
          <div className="absolute bottom-56 sm:bottom-48 bg-white text-black px-6 py-3 rounded-2xl shadow-2xl max-w-xs text-center animate-in slide-in-from-bottom-5 z-50 border-2 border-yellow-400">
            <p className="font-bold text-sm leading-tight">{hint}</p>
            <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-white border-b-2 border-r-2 border-yellow-400 transform rotate-45"></div>
          </div>
        )}

        {/* Buttons: UNO Shout & AI Hint */}
        <div className="absolute bottom-6 right-6 flex flex-col gap-4 items-center">
           {/* UNO Button - Matching Image */}
           <button 
             onClick={() => setUnoShout(!unoShout)}
             className={`group relative w-20 h-20 sm:w-24 sm:h-24 rounded-full flex items-center justify-center transform transition active:scale-90 duration-200
               ${unoShout ? 'scale-110' : 'hover:scale-105'}
             `}
           >
             <div className="absolute inset-0 bg-gradient-to-b from-yellow-400 to-orange-600 rounded-full shadow-[0_4px_0_rgb(194,65,12)] border-2 border-white/50"></div>
             <div className="absolute inset-1 bg-gradient-to-b from-orange-400 to-orange-600 rounded-full"></div>
             <span className="relative font-black text-white italic transform -rotate-12 text-2xl sm:text-3xl drop-shadow-md">UNO</span>
             
             {/* Sparkle effect if shouted */}
             {unoShout && (
               <>
                <div className="absolute -top-2 -right-2 text-yellow-300 animate-ping">✦</div>
                <div className="absolute -bottom-2 -left-2 text-yellow-300 animate-ping delay-100">✦</div>
               </>
             )}
           </button>
           
           {/* Hint/Boost Button */}
           <button 
             onClick={fetchHint}
             disabled={isLoadingHint || gameState.currentPlayerIndex !== 0}
             className="relative w-14 h-14 bg-blue-500 rounded-2xl shadow-[0_4px_0_rgb(29,78,216)] border-2 border-white/30 flex items-center justify-center hover:bg-blue-400 active:translate-y-1 active:shadow-none transition-all disabled:opacity-50 group"
             title="Get AI Hint"
           >
             {isLoadingHint ? <RefreshCw className="animate-spin text-white w-8 h-8"/> : <Zap className="text-white w-8 h-8 fill-current drop-shadow-sm group-hover:scale-110 transition-transform"/>}
             <div className="absolute -bottom-6 bg-black/50 text-white text-[10px] font-bold px-2 py-0.5 rounded-full backdrop-blur-sm">HINT</div>
           </button>
        </div>

        {/* Chat Button (Visual Only) */}
        <div className="absolute bottom-6 right-36 hidden sm:flex">
             <button className="w-12 h-12 bg-sky-400 rounded-full shadow-lg border-2 border-white flex items-center justify-center hover:bg-sky-300">
               <span className="text-white font-bold text-xl">...</span>
             </button>
        </div>

        {/* User Avatar - Positioned Bottom Left like image */}
        <div className="absolute bottom-4 left-4 sm:left-6 z-30">
           <Avatar 
            src={gameState.players[0].avatar} 
            name={gameState.players[0].name} 
            cardCount={gameState.players[0].hand.length} 
            level={gameState.players[0].level}
            position="bottom"
            isCurrentTurn={gameState.currentPlayerIndex === 0}
          />
        </div>

        {/* User Hand - Centered */}
        <div className="flex items-end justify-center -space-x-8 sm:-space-x-12 px-4 pb-6 perspective-1000 z-40 max-w-[70vw]">
          {gameState.players[0].hand.map((card, index) => {
             const isMyTurn = gameState.currentPlayerIndex === 0;
             const valid = isMyTurn && canPlayCard(card, topCard, gameState.currentColor);
             
             const total = gameState.players[0].hand.length;
             const center = (total - 1) / 2;
             const rotate = (index - center) * 4;
             const translateY = Math.abs(index - center) * 6; // Arch effect

             return (
              <div 
                key={card.id} 
                className={`transform transition-all duration-300 origin-bottom hover:z-50 hover:scale-110 hover:-translate-y-12 
                  ${valid ? 'cursor-pointer hover:drop-shadow-[0_0_15px_rgba(255,255,255,0.6)]' : 'opacity-90 brightness-75 hover:brightness-95'}
                `}
                style={{ transform: `rotate(${rotate}deg) translateY(${translateY}px)` }}
              >
                <CardComponent 
                  card={card} 
                  isPlayable={valid}
                  onClick={() => onCardClick(card)}
                />
              </div>
             );
          })}
        </div>
      </div>

      {showColorPicker && <ColorPicker onSelect={onColorPicked} />}
      {gameState.winner && <WinnerModal winner={gameState.winner} onReset={initGame} />}
    </div>
  );
};

export default App;