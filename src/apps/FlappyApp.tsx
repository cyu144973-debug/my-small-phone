import { useState, useEffect, useRef, useCallback } from 'react';
import { Bird, RotateCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useTranslation } from '../utils/i18n';
import { globalEventBus, EVENTS } from '../utils/eventBus';

import { usePhoneStore } from '../store/usePhoneStore';
import { useChatStore } from '../store/useChatStore';

const GRAVITY = 0.25;
const JUMP = -5.5;
const PIPE_SPEED = 3;
const PIPE_WIDTH = 50;
const PIPE_GAP = 200;

import { AppHeader } from '../components/AppHeader';

export function FlappyApp({ chatId }: { chatId?: string | null }) {
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [startTime, setStartTime] = useState(0);
  const t = useTranslation().flappy;
  const { setGameSession, setActiveChatId } = useChatStore();
  const { openApp } = usePhoneStore();
  
  // Use refs for game state to avoid dependency issues in requestAnimationFrame
  const birdPosRef = useRef(250);
  const birdVelocityRef = useRef(0);
  const pipesRef = useRef<{ x: number, topHeight: number }[]>([]);
  const requestRef = useRef<number>();

  // For rendering only
  const [renderTrigger, setRenderTrigger] = useState(0);

  const playSound = (name: string) => {
    globalEventBus.publish(EVENTS.PLAY_SOUND, name);
  };

  const stopSound = (name: string) => {
    globalEventBus.publish(EVENTS.STOP_SOUND, name);
  };

  const jump = useCallback(() => {
    if (gameOver) {
      setGameStarted(true);
      setGameOver(false);
      setScore(0);
      setStartTime(Date.now());
      birdPosRef.current = 250;
      birdVelocityRef.current = JUMP;
      pipesRef.current = [{ x: 400, topHeight: 200 }];
      playSound('bgm_loop');
      return;
    }

    if (!gameStarted) {
      setGameStarted(true);
      setGameOver(false);
      setScore(0);
      setStartTime(Date.now());
      birdPosRef.current = 250;
      birdVelocityRef.current = JUMP;
      pipesRef.current = [{ x: 400, topHeight: 200 }];
      playSound('bgm_loop');
    } else {
      birdVelocityRef.current = JUMP;
      playSound('flap_jump');
    }
  }, [gameStarted, gameOver]);

  const updateGame = useCallback(() => {
    if (!gameStarted || gameOver) return;

    birdPosRef.current += birdVelocityRef.current;
    birdVelocityRef.current += GRAVITY;
    
    // Terminal velocity limit
    birdVelocityRef.current = Math.min(birdVelocityRef.current, 8);

    let newPipes = pipesRef.current.map((p) => ({ ...p, x: p.x - PIPE_SPEED }));

    if (newPipes.length > 0 && newPipes[0].x < -PIPE_WIDTH) {
      newPipes.shift();
      setScore((s) => s + 1);
    }

    if (newPipes.length === 0 || newPipes[newPipes.length - 1].x < 200) {
      newPipes.push({
        x: 400,
        topHeight: Math.floor(Math.random() * (400 - PIPE_GAP - 50)) + 50,
      });
    }
    pipesRef.current = newPipes;

    // Collision detection
    const birdRect = { top: birdPosRef.current, bottom: birdPosRef.current + 30, left: 50, right: 80 };
    if (birdRect.bottom > 500 || birdRect.top < 0) {
      setGameOver(true);
      playSound('crash');
      stopSound('bgm_loop');
      playSound('game_over');

      // Record game session
      const session = {
        gameId: 'flappy',
        timestamp: Date.now(),
        stats: {
          score,
          duration: Math.floor((Date.now() - startTime) / 1000)
        }
      };
      console.log('[FlappyApp] Recording game session (Ground Collision):', session);
      setGameSession(session as any);
    }

    pipesRef.current.forEach((pipe) => {
      if (
        birdRect.right > pipe.x &&
        birdRect.left < pipe.x + PIPE_WIDTH &&
        (birdRect.top < pipe.topHeight || birdRect.bottom > pipe.topHeight + PIPE_GAP)
      ) {
        setGameOver(true);
        playSound('crash');
        stopSound('bgm_loop');
        playSound('game_over');

        // Record game session
        const session = {
          gameId: 'flappy',
          timestamp: Date.now(),
          stats: {
            score,
            duration: Math.floor((Date.now() - startTime) / 1000)
          }
        };
        console.log('[FlappyApp] Recording game session (Pipe Collision):', session);
        setGameSession(session as any);
      }
    });

    setRenderTrigger(prev => prev + 1);
    requestRef.current = requestAnimationFrame(updateGame);
  }, [gameStarted, gameOver]);

  useEffect(() => {
    return () => {
      stopSound('bgm_loop');
    };
  }, []);

  useEffect(() => {
    if (gameStarted && !gameOver) {
      requestRef.current = requestAnimationFrame(updateGame);
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [gameStarted, gameOver, updateGame]);

  const handleBack = () => {
    if (chatId) {
      setActiveChatId(chatId);
      openApp('chat');
    } else {
      openApp('chat');
    }
  };

  return (
    <div 
      className="h-full w-full bg-transparent flex flex-col items-center relative overflow-hidden cursor-pointer touch-none"
      onClick={jump}
    >
      <AppHeader title={t.title} onBack={handleBack}>
        <div className="flex items-center gap-2">
          <button 
            onClick={(e) => { e.stopPropagation(); jump(); }}
            className="p-1.5 rounded-full hover:bg-black/5 active:scale-90 transition-all flex items-center justify-center"
            title={t.tapToRestart}
          >
            <RotateCcw size={18} className="text-gray-600" />
          </button>
          <span className="text-lg font-bold text-gray-700 bg-white/50 px-3 py-0.5 rounded-full shadow-sm border border-white/20 min-w-[40px] text-center">
            {score}
          </span>
        </div>
      </AppHeader>

      <div className="flex-1 w-full relative">
        {!gameStarted && !gameOver && (
          <div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none">
            <div className="text-2xl font-bold text-white drop-shadow-md animate-pulse bg-black/20 px-6 py-3 rounded-2xl backdrop-blur-sm">
              {t.tapToStart}
            </div>
          </div>
        )}

        {gameOver && (
          <div className="absolute inset-0 flex flex-col items-center justify-center z-20 bg-black/60 backdrop-blur-[2px] pointer-events-auto">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="flex flex-col items-center"
            >
              <div className="text-5xl font-black text-white drop-shadow-lg mb-2 tracking-tighter italic">GAME OVER</div>
              <div className="text-2xl font-bold text-white drop-shadow-md mb-8">{t.score}: {score}</div>
              
              <button 
                onClick={(e) => { e.stopPropagation(); jump(); }}
                className="group relative flex flex-col items-center gap-3 active:scale-95 transition-transform"
              >
                <div className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center shadow-2xl border-4 border-white/50 group-hover:bg-blue-50 transition-colors">
                  <RotateCcw size={40} className="text-blue-500 group-hover:rotate-180 transition-transform duration-500" />
                </div>
                <span className="text-white font-bold text-lg drop-shadow-md">{t.tapToRestart}</span>
              </button>
            </motion.div>
          </div>
        )}

        {/* Bird */}
        <div 
          className="absolute left-[50px] w-[35px] h-[35px] bg-[#faadac] rounded-2xl flex items-center justify-center shadow-md z-10 transition-transform duration-75 border-2 border-white"
          style={{ top: birdPosRef.current, transform: `rotate(${Math.min(Math.max(birdVelocityRef.current * 4, -20), 90)}deg)` }}
        >
          <Bird size={22} className="text-white" />
        </div>

        {/* Pipes */}
        {pipesRef.current.map((pipe, i) => (
          <div key={i}>
            {/* Top Pipe */}
            <div 
              className="absolute bg-[#b6e3e7] border-4 border-[#98d4d9] rounded-b-2xl"
              style={{ left: pipe.x, top: 0, width: PIPE_WIDTH, height: pipe.topHeight }}
            />
            {/* Bottom Pipe */}
            <div 
              className="absolute bg-[#b6e3e7] border-4 border-[#98d4d9] rounded-t-2xl"
              style={{ left: pipe.x, top: pipe.topHeight + PIPE_GAP, width: PIPE_WIDTH, height: 500 - (pipe.topHeight + PIPE_GAP) }}
            />
          </div>
        ))}

        {/* Ground */}
        <div className="absolute bottom-0 w-full h-24 bg-[#DED895] border-t-4 border-[#73BF2E] z-20" />
      </div>
    </div>
  );
}
