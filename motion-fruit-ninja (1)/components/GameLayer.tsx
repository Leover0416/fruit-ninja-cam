import React, { useRef, useEffect, useState } from 'react';
import { FRUIT_TYPES, FruitEntity, GameState, Particle, Point, FruitType } from '../types';
import { GRAVITY, GAME_DURATION, SPAWN_RATE_INITIAL, BLADE_LIFETIME } from '../constants';
import { MotionEngine } from '../services/motionEngine';

interface GameLayerProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  gameState: GameState;
  onScoreUpdate: (score: number) => void;
  onTimeUpdate: (time: number) => void;
  onGameOver: (finalScore: number) => void;
}

export const GameLayer: React.FC<GameLayerProps> = ({ 
  videoRef, 
  gameState, 
  onScoreUpdate, 
  onTimeUpdate,
  onGameOver 
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>();
  const motionEngineRef = useRef<MotionEngine | null>(null);
  
  // Game State Refs (Mutable for high-performance loop)
  const scoreRef = useRef(0);
  const timeLeftRef = useRef(GAME_DURATION);
  const fruitsRef = useRef<FruitEntity[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const bladeTrailRef = useRef<Point[]>([]);
  const lastCursorPosRef = useRef<Point>({ x: 0.5, y: 0.5 });
  const frameCountRef = useRef(0);
  const lastTimeTimeRef = useRef(Date.now()); // For the countdown timer

  // Setup Motion Engine
  useEffect(() => {
    if (videoRef.current && !motionEngineRef.current) {
      motionEngineRef.current = new MotionEngine(videoRef.current);
    }
  }, [videoRef]);

  // Reset Game
  useEffect(() => {
    if (gameState === GameState.PLAYING) {
      scoreRef.current = 0;
      timeLeftRef.current = GAME_DURATION;
      fruitsRef.current = [];
      particlesRef.current = [];
      bladeTrailRef.current = [];
      lastTimeTimeRef.current = Date.now();
      onScoreUpdate(0);
      onTimeUpdate(GAME_DURATION);
    }
  }, [gameState, onScoreUpdate, onTimeUpdate]);

  const spawnFruit = (width: number, height: number) => {
    const types = Object.keys(FRUIT_TYPES) as FruitType[];
    // 10% chance of bomb
    const isBomb = Math.random() < 0.1;
    const typeKey = isBomb ? 'BOMB' : types[Math.floor(Math.random() * (types.length - 1))];
    const fruitData = FRUIT_TYPES[typeKey];

    const x = width * 0.1 + Math.random() * (width * 0.8);
    const y = height + 50;
    // Launch towards center-ish
    const vx = (width / 2 - x) * (0.005 + Math.random() * 0.005);
    const vy = -(height * 0.018 + Math.random() * height * 0.005);

    fruitsRef.current.push({
      id: Math.random().toString(36).substr(2, 9),
      x,
      y,
      vx,
      vy,
      rotation: 0,
      rotationSpeed: (Math.random() - 0.5) * 0.2,
      radius: fruitData.radius,
      type: typeKey as FruitType,
      color: fruitData.color,
      emoji: fruitData.emoji,
      sliced: false
    });
  };

  const createParticles = (x: number, y: number, color: string) => {
    for (let i = 0; i < 8; i++) {
      particlesRef.current.push({
        id: Math.random().toString(),
        x,
        y,
        vx: (Math.random() - 0.5) * 10,
        vy: (Math.random() - 0.5) * 10,
        life: 1.0,
        color: color,
        size: Math.random() * 5 + 2
      });
    }
  };

  const checkCollision = (p1: Point, p2: Point, fruit: FruitEntity) => {
    // Line segment vs Circle collision
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.sqrt(dx * dx + dy * dy);
    
    if (len === 0) return false;

    // Dot product to find closest point on line to circle center
    const t = ((fruit.x - p1.x) * dx + (fruit.y - p1.y) * dy) / (len * len);
    
    // Clamp t to segment [0, 1]
    const tClamped = Math.max(0, Math.min(1, t));
    
    const nearestX = p1.x + tClamped * dx;
    const nearestY = p1.y + tClamped * dy;
    
    const distSq = (nearestX - fruit.x) ** 2 + (nearestY - fruit.y) ** 2;
    
    return distSq < (fruit.radius * fruit.radius);
  };

  const loop = () => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 1. Logic Update
    if (gameState === GameState.PLAYING) {
      const now = Date.now();
      if (now - lastTimeTimeRef.current >= 1000) {
        timeLeftRef.current -= 1;
        onTimeUpdate(timeLeftRef.current);
        lastTimeTimeRef.current = now;
        
        if (timeLeftRef.current <= 0) {
          onGameOver(scoreRef.current);
          return; // Stop loop handled by React state change usually, but ensure we don't draw weird stuff
        }
      }

      // Motion Detection
      if (motionEngineRef.current) {
        const motionPoint = motionEngineRef.current.detectMotion();
        if (motionPoint) {
          // Lerp for smoothing
          const targetX = motionPoint.x * canvas.width;
          const targetY = motionPoint.y * canvas.height;
          
          lastCursorPosRef.current.x += (targetX - lastCursorPosRef.current.x) * 0.3;
          lastCursorPosRef.current.y += (targetY - lastCursorPosRef.current.y) * 0.3;
        }
      }

      // Update Blade Trail
      bladeTrailRef.current.push({ ...lastCursorPosRef.current });
      if (bladeTrailRef.current.length > BLADE_LIFETIME) {
        bladeTrailRef.current.shift();
      }

      // Spawn Fruits
      frameCountRef.current++;
      // Spawn rate increases as time decreases
      const currentSpawnRate = Math.max(20, SPAWN_RATE_INITIAL - (GAME_DURATION - timeLeftRef.current));
      if (frameCountRef.current % Math.floor(currentSpawnRate) === 0) {
        spawnFruit(canvas.width, canvas.height);
      }

      // Update Fruits & Collision
      for (let i = fruitsRef.current.length - 1; i >= 0; i--) {
        const fruit = fruitsRef.current[i];
        fruit.x += fruit.vx;
        fruit.y += fruit.vy;
        fruit.vy += GRAVITY;
        fruit.rotation += fruit.rotationSpeed;

        // Remove if out of bounds (below screen)
        if (fruit.y > canvas.height + 60) {
          fruitsRef.current.splice(i, 1);
          continue;
        }

        // Check Collision with Blade
        if (!fruit.sliced && bladeTrailRef.current.length >= 2) {
          const p1 = bladeTrailRef.current[bladeTrailRef.current.length - 2];
          const p2 = bladeTrailRef.current[bladeTrailRef.current.length - 1];
          
          // Speed check: only slice if moving fast enough
          const speed = Math.sqrt((p2.x - p1.x)**2 + (p2.y - p1.y)**2);
          
          if (speed > 5 && checkCollision(p1, p2, fruit)) {
            fruit.sliced = true;
            createParticles(fruit.x, fruit.y, fruit.color);
            
            if (fruit.type === 'BOMB') {
               // Game Over or Heavy Penalty
               createParticles(fruit.x, fruit.y, '#ffffff'); // White smoke
               onGameOver(scoreRef.current);
               return; 
            } else {
               const points = FRUIT_TYPES[fruit.type].score;
               scoreRef.current += points;
               onScoreUpdate(scoreRef.current);
            }
            
            // Remove sliced fruit immediately for now (could split into two distinct objects later)
            fruitsRef.current.splice(i, 1);
          }
        }
      }

      // Update Particles
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += GRAVITY * 0.5;
        p.life -= 0.02;
        if (p.life <= 0) {
          particlesRef.current.splice(i, 1);
        }
      }
    }

    // 2. Rendering
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Blade Trail
    if (bladeTrailRef.current.length > 1) {
      ctx.beginPath();
      ctx.moveTo(bladeTrailRef.current[0].x, bladeTrailRef.current[0].y);
      for (let i = 1; i < bladeTrailRef.current.length; i++) {
        // Quadratic curve for smoothness
        const p0 = bladeTrailRef.current[i - 1];
        const p1 = bladeTrailRef.current[i];
        ctx.lineTo(p1.x, p1.y);
      }
      // Glowing blade effect
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowBlur = 15;
      ctx.shadowColor = 'cyan';
      ctx.strokeStyle = 'white';
      ctx.lineWidth = 8;
      ctx.stroke();
      
      ctx.shadowBlur = 0; // Reset
      ctx.strokeStyle = '#00ffff'; // Inner core color
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // Draw Fruits
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fruitsRef.current.forEach(fruit => {
      ctx.save();
      ctx.translate(fruit.x, fruit.y);
      ctx.rotate(fruit.rotation);
      ctx.font = `${fruit.radius * 2}px serif`; // Scale emoji
      ctx.fillText(fruit.emoji, 0, 0);
      
      // Debug Hitbox
      // ctx.beginPath();
      // ctx.strokeStyle = 'red';
      // ctx.lineWidth = 1;
      // ctx.arc(0, 0, fruit.radius, 0, Math.PI * 2);
      // ctx.stroke();
      
      ctx.restore();
    });

    // Draw Particles
    particlesRef.current.forEach(p => {
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    requestRef.current = requestAnimationFrame(loop);
  };

  useEffect(() => {
    // Handle Canvas Resize
    const handleResize = () => {
      if (canvasRef.current) {
        canvasRef.current.width = window.innerWidth;
        canvasRef.current.height = window.innerHeight;
        // Reset cursor to center
        lastCursorPosRef.current = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
      }
    };
    window.addEventListener('resize', handleResize);
    handleResize();

    // Start Loop
    requestRef.current = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [gameState]);

  return <canvas ref={canvasRef} className="absolute inset-0 z-10 block" />;
};