import React from 'react';
import { GameState } from '../types';

interface UIProps {
  gameState: GameState;
  score: number;
  highScore: number;
  timeLeft: number;
  onStart: () => void;
  onRestart: () => void;
  permissionError: boolean;
}

export const UI: React.FC<UIProps> = ({ 
  gameState, 
  score, 
  highScore,
  timeLeft, 
  onStart, 
  onRestart,
  permissionError 
}) => {
  return (
    <div className="absolute inset-0 z-20 pointer-events-none flex flex-col justify-between p-6">
      {/* HUD (Heads Up Display) */}
      <div className="flex justify-between items-start">
        <div className="flex flex-col gap-2">
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20 shadow-lg min-w-[120px]">
            <p className="text-gray-400 text-xs font-bold uppercase tracking-wider">Score</p>
            <p className="text-4xl font-black text-yellow-400 font-mono">{score}</p>
          </div>
          {gameState === GameState.PLAYING && (
            <div className="bg-black/20 backdrop-blur-sm rounded-xl px-4 py-2 border border-white/5">
               <p className="text-gray-400 text-xs font-bold uppercase tracking-wider">Best</p>
               <p className="text-xl font-bold text-white font-mono">{Math.max(score, highScore)}</p>
            </div>
          )}
        </div>
        
        {gameState === GameState.PLAYING && (
          <div className={`bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20 shadow-lg ${timeLeft < 10 ? 'animate-pulse bg-red-500/20 border-red-500/50' : ''}`}>
             <p className="text-gray-300 text-xs font-bold uppercase tracking-wider">Time</p>
             <p className={`text-4xl font-black font-mono ${timeLeft < 10 ? 'text-red-400' : 'text-white'}`}>
               {timeLeft}s
             </p>
          </div>
        )}
      </div>

      {/* Center Screen Overlays */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-auto">
        
        {gameState === GameState.MENU && (
          <div className="bg-black/60 backdrop-blur-xl p-10 rounded-3xl border border-white/10 text-center shadow-2xl max-w-lg">
            <h1 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-500 via-red-500 to-yellow-500 mb-2 filter drop-shadow-lg">
              SLICE IT!
            </h1>
            <p className="text-gray-300 mb-6 text-lg">
              Wave your hands to control the blade. <br/>
              Slice fruits, avoid bombs!
            </p>
            
            {highScore > 0 && (
              <div className="mb-8 inline-block bg-yellow-500/10 border border-yellow-500/50 px-6 py-2 rounded-full">
                <span className="text-yellow-500 font-bold uppercase tracking-widest text-sm mr-2">High Score</span>
                <span className="text-white font-black text-xl">{highScore}</span>
              </div>
            )}

            <div className="mb-6">
              {permissionError ? (
                 <div className="bg-red-500/20 border border-red-500 text-red-200 p-4 rounded-xl text-sm">
                   <p className="font-bold mb-1">Camera Access Denied</p>
                   Please allow camera access in your browser settings. 
                   <br/>Note: If deployed, ensure the site is using <strong>HTTPS</strong>.
                 </div>
              ) : (
                <button 
                  onClick={onStart}
                  className="group relative inline-flex items-center justify-center px-8 py-4 font-bold text-white transition-all duration-200 bg-gradient-to-r from-purple-600 to-indigo-600 rounded-full hover:from-purple-500 hover:to-indigo-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-600 transform hover:scale-105 active:scale-95"
                >
                   <span className="absolute inset-0 w-full h-full -mt-1 rounded-lg opacity-30 bg-gradient-to-b from-transparent via-transparent to-black"></span>
                   <span className="relative text-xl">Start Game</span>
                </button>
              )}
            </div>
            <p className="mt-4 text-xs text-gray-500">
              Works best in a well-lit room. Stand back slightly from the camera.
            </p>
          </div>
        )}

        {gameState === GameState.LOADING && (
          <div className="flex flex-col items-center">
             <div className="w-16 h-16 border-4 border-t-blue-500 border-white/20 rounded-full animate-spin mb-4"></div>
             <p className="text-white font-bold animate-pulse">Calibrating Webcam...</p>
          </div>
        )}

        {gameState === GameState.GAME_OVER && (
          <div className="bg-black/80 backdrop-blur-xl p-10 rounded-3xl border border-white/10 text-center shadow-2xl animate-in zoom-in duration-300">
            <h2 className="text-5xl font-black text-white mb-2">TIME'S UP!</h2>
            <div className="my-8 flex gap-8 justify-center">
               <div>
                 <p className="text-gray-400 uppercase text-xs tracking-widest mb-1">Score</p>
                 <p className="text-6xl font-black text-yellow-400 filter drop-shadow-glow">{score}</p>
               </div>
               {score >= highScore && score > 0 && (
                  <div>
                    <p className="text-purple-400 uppercase text-xs tracking-widest mb-1">New Best!</p>
                    <div className="text-4xl mt-3">🏆</div>
                  </div>
               )}
            </div>
            <button 
                onClick={onRestart}
                className="bg-white text-black font-black py-4 px-10 rounded-full text-xl hover:bg-gray-200 transition-transform transform hover:scale-105 active:scale-95"
              >
                Play Again
              </button>
          </div>
        )}
      </div>

      {/* Footer / Instructions during gameplay */}
      {gameState === GameState.PLAYING && (
         <div className="text-center opacity-50">
            <p className="text-white text-[10px] font-mono uppercase tracking-widest">Motion Sensor Active • Move fast to slice</p>
         </div>
      )}
    </div>
  );
};