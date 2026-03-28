import { useState, useEffect } from 'react';
import { RotateCcw, Flag, Bomb } from 'lucide-react';
import { useTranslation } from '../utils/i18n';
import { globalEventBus, EVENTS } from '../utils/eventBus';
import { useChatStore } from '../store/useChatStore';
import { usePhoneStore } from '../store/usePhoneStore';

const ROWS = 10;
const COLS = 8;
const MINES = 10;

interface Cell {
  r: number;
  c: number;
  isMine: boolean;
  isRevealed: boolean;
  isFlagged: boolean;
  neighborMines: number;
}

import { AppHeader } from '../components/AppHeader';

export function MinesweeperApp({ chatId }: { chatId?: string | null }) {
  const [board, setBoard] = useState<Cell[][]>([]);
  const [gameOver, setGameOver] = useState(false);
  const [win, setWin] = useState(false);
  const [flagMode, setFlagMode] = useState(false);
  const [startTime, setStartTime] = useState(0);
  const t = useTranslation().minesweeper;
  const { setGameSession, setActiveChatId } = useChatStore();
  const { openApp } = usePhoneStore();

  const playSound = (name: string) => {
    globalEventBus.publish(EVENTS.PLAY_SOUND, name);
  };

  const initBoard = () => {
    let newBoard: Cell[][] = Array(ROWS).fill(null).map((_, r) =>
      Array(COLS).fill(null).map((_, c) => ({
        r, c, isMine: false, isRevealed: false, isFlagged: false, neighborMines: 0
      }))
    );

    let minesPlaced = 0;
    while (minesPlaced < MINES) {
      const r = Math.floor(Math.random() * ROWS);
      const c = Math.floor(Math.random() * COLS);
      if (!newBoard[r][c].isMine) {
        newBoard[r][c].isMine = true;
        minesPlaced++;
      }
    }

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (!newBoard[r][c].isMine) {
          let count = 0;
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nr = r + dr, nc = c + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && newBoard[nr][nc].isMine) {
                count++;
              }
            }
          }
          newBoard[r][c].neighborMines = count;
        }
      }
    }

    setBoard(newBoard);
    setGameOver(false);
    setWin(false);
    setStartTime(Date.now());
  };

  useEffect(() => {
    initBoard();
  }, []);

  const revealCell = (r: number, c: number) => {
    if (gameOver || win || board[r][c].isRevealed || board[r][c].isFlagged) return;

    const newBoard = [...board];
    const cell = newBoard[r][c];

    if (cell.isMine) {
      // Game Over
      newBoard.forEach(row => row.forEach(col => { if (col.isMine) col.isRevealed = true; }));
      setBoard(newBoard);
      setGameOver(true);
      playSound('bomb');
      playSound('game_over');

      // Record game session
      const session = {
        gameId: 'minesweeper',
        timestamp: Date.now(),
        stats: {
          difficulty: 'normal',
          duration: Math.floor((Date.now() - startTime) / 1000),
          hitMine: true,
          win: false
        }
      };
      console.log('[MinesweeperApp] Recording game session (Game Over):', session);
      setGameSession(session as any);
      return;
    }

    playSound('cell_click');
    const revealEmpty = (row: number, col: number) => {
      if (row < 0 || row >= ROWS || col < 0 || col >= COLS || newBoard[row][col].isRevealed) return;
      newBoard[row][col].isRevealed = true;
      if (newBoard[row][col].neighborMines === 0) {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            revealEmpty(row + dr, col + dc);
          }
        }
      }
    };

    revealEmpty(r, c);
    setBoard(newBoard);

    // Check win
    let unrevealedSafe = 0;
    newBoard.forEach(row => row.forEach(col => {
      if (!col.isMine && !col.isRevealed) unrevealedSafe++;
    }));
    if (unrevealedSafe === 0) {
      setWin(true);
      playSound('win');

      // Record game session
      const session = {
        gameId: 'minesweeper',
        timestamp: Date.now(),
        stats: {
          difficulty: 'normal',
          duration: Math.floor((Date.now() - startTime) / 1000),
          hitMine: false,
          win: true
        }
      };
      console.log('[MinesweeperApp] Recording game session (Win):', session);
      setGameSession(session as any);
    }
  };

  const toggleFlag = (r: number, c: number) => {
    if (gameOver || win || board[r][c].isRevealed) return;
    const newBoard = [...board];
    newBoard[r][c].isFlagged = !newBoard[r][c].isFlagged;
    setBoard(newBoard);
    playSound('flag');
  };

  const handleClick = (r: number, c: number) => {
    if (flagMode) toggleFlag(r, c);
    else revealCell(r, c);
  };

  const handleBack = () => {
    if (chatId) {
      setActiveChatId(chatId);
      openApp('chat');
    } else {
      openApp('chat');
    }
  };

  return (
    <div className="h-full w-full bg-transparent flex flex-col items-center">
      <AppHeader title={t.title} onBack={handleBack}>
        <button onClick={initBoard} className="p-2 bg-white rounded-full shadow-sm text-gray-800">
          <RotateCcw size={20} />
        </button>
      </AppHeader>

      <div className="flex-1 flex flex-col items-center justify-center p-4">
        <div className="flex items-center gap-4 mb-6">
          <div className={`text-lg font-bold ${gameOver ? 'text-red-500' : win ? 'text-green-500' : 'text-gray-700'}`}>
            {gameOver ? t.gameOver : win ? t.youWin : `${MINES} ${t.mines}`}
          </div>
          <button
            onClick={() => setFlagMode(!flagMode)}
            className={`px-4 py-2 rounded-full flex items-center gap-2 font-medium transition-colors ${
              flagMode ? 'bg-orange-500 text-white shadow-md' : 'bg-white/50 text-gray-600 shadow-sm'
            }`}
          >
            <Flag size={18} />
            {flagMode ? t.flagMode : t.sweepMode}
          </button>
        </div>

        <div className="bg-gray-300/50 backdrop-blur-sm p-2 rounded-xl shadow-inner border-4 border-gray-400/50">
          <div 
            className="grid gap-1"
            style={{ 
              gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${ROWS}, minmax(0, 1fr))`
            }}
          >
            {board.map((row, r) => (
              row.map((cell, c) => (
                <button
                  key={`${r}-${c}`}
                  onClick={() => handleClick(r, c)}
                  onContextMenu={(e) => { e.preventDefault(); toggleFlag(r, c); }}
                  className={`w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center font-bold text-lg rounded-sm ${
                    cell.isRevealed
                      ? 'bg-gray-200 shadow-inner'
                      : 'bg-gray-100 shadow-[inset_-2px_-2px_0px_rgba(0,0,0,0.2),inset_2px_2px_0px_rgba(255,255,255,0.8)] active:shadow-inner'
                  }`}
                >
                  {cell.isRevealed ? (
                    cell.isMine ? <Bomb size={20} className="text-red-500" /> :
                    cell.neighborMines > 0 ? (
                      <span className={
                        ['text-blue-500', 'text-green-500', 'text-red-500', 'text-purple-500', 'text-yellow-600', 'text-cyan-500', 'text-black', 'text-gray-600'][cell.neighborMines - 1]
                      }>
                        {cell.neighborMines}
                      </span>
                    ) : null
                  ) : cell.isFlagged ? (
                    <Flag size={18} className="text-orange-500" />
                  ) : null}
                </button>
              ))
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
