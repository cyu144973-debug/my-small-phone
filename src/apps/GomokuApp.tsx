import { useState, useEffect } from 'react';
import { RotateCcw } from 'lucide-react';
import { useTranslation } from '../utils/i18n';
import { useChatStore } from '../store/useChatStore';
import { usePhoneStore } from '../store/usePhoneStore';
import { triggerAiResponse } from '../utils/chatAi';
import { globalEventBus, EVENTS } from '../utils/eventBus';

type Player = 'black' | 'white' | null;

const BOARD_SIZE = 15;

import { AppHeader } from '../components/AppHeader';

export function GomokuApp({ chatId }: { chatId?: string | null }) {
  const [board, setBoard] = useState<Player[][]>(Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(null)));
  const [currentPlayer, setCurrentPlayer] = useState<Player>('black');
  const [winner, setWinner] = useState<Player>(null);
  const [moveCount, setMoveCount] = useState(0);
  const t = useTranslation().gomoku;
  const { chats, sendMessage, setActiveChatId, setGameSession } = useChatStore();
  const { openApp } = usePhoneStore();

  const playSound = (name: string) => {
    globalEventBus.publish(EVENTS.PLAY_SOUND, name);
  };

  // Game end callback
  useEffect(() => {
    if (winner) {
      if (winner === 'black') playSound('win');
      else playSound('lose');
      
      // Record game session
      const session = {
        gameId: 'gomoku',
        timestamp: Date.now(),
        stats: {
          playerColor: 'black',
          moveCount,
          winner: winner === 'black' ? 'user' : 'ai'
        }
      };
      console.log('[GomokuApp] Recording game session:', session);
      setGameSession(session as any);

      const timer = setTimeout(async () => {
        // STRICT: Use the passed chatId, NO FALLBACK
        const targetChatId = chatId;
        
        if (targetChatId) {
          const resultText = winner === 'black' ? '赢' : '输';
          const uiMsg = `五子棋对局结束了...`;
          const aiPrompt = `[系统消息] 玩家刚刚在五子棋对局中${resultText}了。请根据你的性格给出反馈。`;
          
          // 1. Send narrative system message first
          sendMessage(targetChatId, {
            chatId: targetChatId,
            senderId: 'system',
            content: uiMsg,
            type: 'system'
          });
          
          // 2. Immediately switch back to chat room to avoid flicker
          setActiveChatId(targetChatId);
          openApp('chat');
          
          // 3. Trigger AI response in the background
          await triggerAiResponse(targetChatId, aiPrompt);
        } else {
          console.error('[GomokuApp] CRITICAL: No chatId provided for game feedback. Returning to home.');
          openApp('chat'); // Fallback to chat list if no specific chat
        }
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [winner, chatId]);

  const checkWin = (r: number, c: number, player: Player) => {
    const directions = [
      [1, 0], [0, 1], [1, 1], [1, -1]
    ];
    for (const [dr, dc] of directions) {
      let count = 1;
      for (let i = 1; i < 5; i++) {
        const nr = r + dr * i;
        const nc = c + dc * i;
        if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE && board[nr][nc] === player) {
          count++;
        } else break;
      }
      for (let i = 1; i < 5; i++) {
        const nr = r - dr * i;
        const nc = c - dc * i;
        if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE && board[nr][nc] === player) {
          count++;
        } else break;
      }
      if (count >= 5) return true;
    }
    return false;
  };

  const handleClick = (r: number, c: number) => {
    if (board[r][c] || winner || currentPlayer === 'white') return;

    const newBoard = board.map(row => [...row]);
    newBoard[r][c] = 'black';
    setBoard(newBoard);
    setMoveCount(prev => prev + 1);
    playSound('stone_drop');

    if (checkWin(r, c, 'black')) {
      setWinner('black');
      return;
    }

    setCurrentPlayer('white');
  };

  // Heuristic Evaluation Function
  const evaluatePosition = (r: number, c: number, player: Player, currentBoard: Player[][]) => {
    const opponent = player === 'black' ? 'white' : 'black';
    let totalScore = 0;
    const directions = [[1, 0], [0, 1], [1, 1], [1, -1]];

    for (const [dr, dc] of directions) {
      let count = 1;
      let leftBlocked = false;
      let rightBlocked = false;
      let leftEmpty = 0;
      let rightEmpty = 0;

      // Check forward
      for (let i = 1; i < 5; i++) {
        const nr = r + dr * i;
        const nc = c + dc * i;
        if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE) {
          if (currentBoard[nr][nc] === player) count++;
          else if (currentBoard[nr][nc] === opponent) {
            rightBlocked = true;
            break;
          } else {
            rightEmpty++;
            break;
          }
        } else {
          rightBlocked = true;
          break;
        }
      }

      // Check backward
      for (let i = 1; i < 5; i++) {
        const nr = r - dr * i;
        const nc = c - dc * i;
        if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE) {
          if (currentBoard[nr][nc] === player) count++;
          else if (currentBoard[nr][nc] === opponent) {
            leftBlocked = true;
            break;
          } else {
            leftEmpty++;
            break;
          }
        } else {
          leftBlocked = true;
          break;
        }
      }

      // Scoring rules based on user request
      if (count >= 5) {
        totalScore += 100000;
      } else if (count === 4) {
        if (!leftBlocked && !rightBlocked) totalScore += 10000; // 活四
        else if (!leftBlocked || !rightBlocked) totalScore += 1000; // 冲四
      } else if (count === 3) {
        if (!leftBlocked && !rightBlocked) totalScore += 1000; // 活三
        else if (!leftBlocked || !rightBlocked) totalScore += 100; // 眠三
      } else if (count === 2) {
        if (!leftBlocked && !rightBlocked) totalScore += 100; // 活二
      }
    }

    // Center weight: prioritize center, penalize edges
    const distFromCenter = Math.sqrt(Math.pow(r - 7, 2) + Math.pow(c - 7, 2));
    totalScore += Math.max(0, (10 - distFromCenter) * 10);

    return totalScore;
  };

  // Improved AI
  useEffect(() => {
    if (currentPlayer === 'white' && !winner) {
      const timer = setTimeout(() => {
        let bestScore = -1;
        let bestSpot = { r: 7, c: 7 };

        const emptySpots: { r: number, c: number }[] = [];
        for (let r = 0; r < BOARD_SIZE; r++) {
          for (let c = 0; c < BOARD_SIZE; c++) {
            if (!board[r][c]) {
              emptySpots.push({ r, c });
              
              const myScore = evaluatePosition(r, c, 'white', board);
              const opponentScore = evaluatePosition(r, c, 'black', board);
              
              // Combine offensive and defensive scores
              // Defensive score is critical to block player's win
              const totalScore = Math.max(myScore * 1.2, opponentScore);
              
              if (totalScore > bestScore) {
                bestScore = totalScore;
                bestSpot = { r, c };
              }
            }
          }
        }

        if (emptySpots.length > 0) {
          const newBoard = board.map(row => [...row]);
          newBoard[bestSpot.r][bestSpot.c] = 'white';
          setBoard(newBoard);
          setMoveCount(prev => prev + 1);
          playSound('stone_drop');
          
          if (checkWin(bestSpot.r, bestSpot.c, 'white')) {
            setWinner('white');
          } else {
            setCurrentPlayer('black');
          }
        }
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [currentPlayer, board, winner]);

  const reset = () => {
    setBoard(Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(null)));
    setCurrentPlayer('black');
    setWinner(null);
    setMoveCount(0);
  };

  return (
    <div className="h-full w-full bg-transparent flex flex-col items-center">
      <AppHeader title={t.title}>
        <button onClick={reset} className="p-2 bg-white/50 rounded-full text-gray-800">
          <RotateCcw size={20} />
        </button>
      </AppHeader>

      <div className="flex-1 flex flex-col items-center justify-center p-4">
        <div className="text-lg font-medium text-gray-700 mb-6 bg-white/40 backdrop-blur-sm px-4 py-2 rounded-full">
          {winner ? (winner === 'black' ? t.youWin : t.aiWins) : (currentPlayer === 'black' ? t.yourTurn : t.aiThinking)}
        </div>

        <div className="relative bg-[#D2B48C] p-4 rounded-xl shadow-2xl border-4 border-[#8B4513]">
          {/* Board Grid */}
          <div 
            className="grid relative z-10" 
            style={{ 
              gridTemplateColumns: `repeat(${BOARD_SIZE}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${BOARD_SIZE}, minmax(0, 1fr))`
            }}
          >
            {board.map((row, r) => (
              row.map((cell, c) => (
                <div
                  key={`${r}-${c}`}
                  onClick={() => handleClick(r, c)}
                  className="w-6 h-6 sm:w-8 sm:h-8 flex items-center justify-center cursor-pointer relative"
                >
                  {/* Grid Lines */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    {/* Horizontal line */}
                    {c < BOARD_SIZE - 1 && <div className="absolute w-full h-[1px] bg-[#8B4513]/40" />}
                    {/* Vertical line */}
                    {r < BOARD_SIZE - 1 && <div className="absolute h-full w-[1px] bg-[#8B4513]/40" />}
                  </div>
                  
                  {/* Stone */}
                  {cell && (
                    <div className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full shadow-lg z-10 border border-black/20 ${cell === 'black' ? 'bg-gray-900' : 'bg-gray-50'}`} />
                  )}
                </div>
              ))
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
