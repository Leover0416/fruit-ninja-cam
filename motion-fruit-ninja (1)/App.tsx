import React, { useState, useRef, useCallback, useEffect } from 'react';
import { GameLayer } from './components/GameLayer';
import { UI } from './components/UI';
import { GameState } from './types';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [permissionError, setPermissionError] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);

  // Load High Score
  useEffect(() => {
    const savedScore = localStorage.getItem('motion-fruit-ninja-highscore');
    if (savedScore) {
      setHighScore(parseInt(savedScore, 10));
    }
  }, []);

  const requestCamera = async () => {
    try {
      setGameState(GameState.LOADING);
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: "user" 
        }, 
        audio: false 
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        videoRef.current.onloadeddata = () => {
          // Give it a second to stabilize auto-exposure
          setTimeout(() => {
            setGameState(GameState.PLAYING);
          }, 1000);
        };
      }
    } catch (err) {
      console.error("Camera denied:", err);
      setPermissionError(true);
      setGameState(GameState.MENU);
    }
  };

  const handleStart = () => {
    requestCamera();
  };

  const handleRestart = () => {
    setScore(0);
    setTimeLeft(60);
    setGameState(GameState.PLAYING);
  };

  const handleGameOver = useCallback((finalScore: number) => {
    setScore(finalScore);
    if (finalScore > highScore) {
      setHighScore(finalScore);
      localStorage.setItem('motion-fruit-ninja-highscore', finalScore.toString());
    }
    setGameState(GameState.GAME_OVER);
  }, [highScore]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-900 select-none">
      {/* Hidden Video Element for Processing */}
      <video 
        ref={videoRef} 
        className="absolute top-0 left-0 w-32 h-24 opacity-0 pointer-events-none -scale-x-100" // Flipped horizontally
        playsInline 
        muted 
      />

      {/* Dynamic Background */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-800 via-slate-900 to-black z-0" />
      
      {/* Game Layer (Canvas) */}
      <GameLayer 
        videoRef={videoRef} 
        gameState={gameState} 
        onScoreUpdate={setScore}
        onTimeUpdate={setTimeLeft}
        onGameOver={handleGameOver}
      />

      {/* UI Layer */}
      <UI 
        gameState={gameState} 
        score={score} 
        highScore={highScore}
        timeLeft={timeLeft}
        onStart={handleStart}
        onRestart={handleRestart}
        permissionError={permissionError}
      />
    </div>
  );
};

export default App;