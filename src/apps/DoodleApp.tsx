import React, { useRef, useState, useEffect } from 'react';
import { Eraser, PenTool, Trash2, Download, Share2, Undo, Library, X, Heart, Save, Check, AlertCircle } from 'lucide-react';
import { usePhoneStore } from '../store/usePhoneStore';
import { usePhoneDataStore } from '../store/usePhoneDataStore';
import { usePaintingsStore, Painting } from '../store/usePaintingsStore';
import { AppHeader } from '../components/AppHeader';
import { motion, AnimatePresence } from 'motion/react';

const colors = [
  '#000000', // Black
  '#FFB5B5', // Macaron Pink
  '#FFD8B5', // Macaron Orange
  '#FFF5B5', // Macaron Yellow
  '#D8FFB5', // Macaron Green
  '#B5E8FF', // Macaron Blue
  '#B5B5FF', // Macaron Purple
  '#FFB5E8', // Macaron Magenta
  '#7F8C8D'  // Gray
];

export function DoodleApp() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const isDrawingRef = useRef(false);
  const [history, setHistory] = useState<ImageData[]>([]);
  const [color, setColor] = useState('#000000');
  const [lineWidth, setLineWidth] = useState(5);
  const [isEraser, setIsEraser] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [remark, setRemark] = useState('');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'success'>('idle');

  const openApp = usePhoneStore((state) => state.openApp);
  const setSharedImage = usePhoneDataStore((state) => state.setSharedImage);
  const { paintings, addPainting, removePainting } = usePaintingsStore();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const parent = canvas.parentElement;
    if (parent) {
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      setHistory([ctx.getImageData(0, 0, canvas.width, canvas.height)]);
    }
  }, []);

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    setIsDrawing(true);
    isDrawingRef.current = true;
    draw(e);
  };

  const stopDrawing = () => {
    if (!isDrawingRef.current) return;
    setIsDrawing(false);
    isDrawingRef.current = false;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx && canvas) {
      ctx.beginPath();
      setHistory(prev => [...prev, ctx.getImageData(0, 0, canvas.width, canvas.height)]);
    }
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const rect = canvas.getBoundingClientRect();
    let x, y;

    if ('touches' in e) {
      x = e.touches[0].clientX - rect.left;
      y = e.touches[0].clientY - rect.top;
    } else {
      x = e.clientX - rect.left;
      y = e.clientY - rect.top;
    }

    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = isEraser ? '#ffffff' : color;

    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const undo = () => {
    if (history.length > 1) {
      const newHistory = [...history];
      newHistory.pop();
      const previousState = newHistory[newHistory.length - 1];
      setHistory(newHistory);
      
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx && previousState) {
        ctx.putImageData(previousState, 0, 0);
      }
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      setHistory([ctx.getImageData(0, 0, canvas.width, canvas.height)]);
    }
  };

  const downloadCanvas = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `doodle-${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
    }
  };

  const saveToLibrary = async () => {
    const canvas = canvasRef.current;
    if (canvas) {
      setSaveStatus('saving');
      const dataUrl = canvas.toDataURL('image/png');
      const newPainting: Painting = {
        id: Math.random().toString(36).substr(2, 9),
        timestamp: Date.now(),
        imageData: dataUrl,
      };
      addPainting(newPainting);
      setTimeout(() => {
        setSaveStatus('success');
        setTimeout(() => setSaveStatus('idle'), 2000);
      }, 500);
    }
  };

  const shareCanvas = (imageData?: string) => {
    const canvas = canvasRef.current;
    const finalImageData = imageData || canvas?.toDataURL('image/png');
    if (finalImageData) {
      setSharedImage(finalImageData, remark);
      setRemark('');
      setShowShareModal(false);
      setShowLibrary(false);
      openApp('chat');
    }
  };

  return (
    <div className="h-full w-full bg-[#FAFBFF] flex flex-col relative overflow-hidden font-sans">
      {/* Floating Capsule Toolbar */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-40 w-[90%] max-w-md">
        <div className="bg-white/70 backdrop-blur-md border border-white/40 shadow-lg rounded-full px-4 py-2 flex items-center justify-between">
          <div className="flex items-center gap-1">
            <button 
              onClick={undo} 
              disabled={history.length <= 1} 
              className={`p-2 rounded-full transition-colors ${history.length > 1 ? 'text-[#6D7B8D] hover:bg-black/5' : 'text-gray-300'}`}
            >
              <Undo size={18} />
            </button>
            <button onClick={clearCanvas} className="p-2 text-[#6D7B8D] hover:bg-black/5 rounded-full transition-colors">
              <Trash2 size={18} />
            </button>
          </div>

          <h1 className="text-[#6D7B8D] font-bold text-sm tracking-widest uppercase">Doodle</h1>

          <div className="flex items-center gap-1">
            <button 
              onClick={saveToLibrary} 
              className={`p-2 rounded-full transition-all ${saveStatus === 'success' ? 'text-green-500' : 'text-[#6D7B8D] hover:bg-black/5'}`}
            >
              {saveStatus === 'success' ? <Check size={18} /> : <Save size={18} />}
            </button>
            <button onClick={downloadCanvas} className="p-2 text-[#6D7B8D] hover:bg-black/5 rounded-full transition-colors">
              <Download size={18} />
            </button>
            <button onClick={() => setShowLibrary(true)} className="p-2 text-[#6D7B8D] hover:bg-black/5 rounded-full transition-colors">
              <Library size={18} />
            </button>
            <button onClick={() => setShowShareModal(true)} className="p-2 text-[#6D7B8D] hover:bg-black/5 rounded-full transition-colors">
              <Share2 size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Canvas Area */}
      <div className="flex-1 relative touch-none bg-white">
        <canvas
          ref={canvasRef}
          onMouseDown={startDrawing}
          onMouseUp={stopDrawing}
          onMouseOut={stopDrawing}
          onMouseMove={draw}
          onTouchStart={startDrawing}
          onTouchEnd={stopDrawing}
          onTouchCancel={stopDrawing}
          onTouchMove={draw}
          className="absolute inset-0 cursor-crosshair"
        />
      </div>

      {/* Bottom Controls: Tool Switch & Color Palette */}
      <div className="absolute bottom-6 left-0 right-0 z-40 px-6 flex flex-col items-center gap-4 pointer-events-none">
        {/* Tool Switch */}
        <div className="bg-white/80 backdrop-blur-md border border-white/40 shadow-md rounded-full p-1 flex gap-1 pointer-events-auto">
          <button
            onClick={() => setIsEraser(false)}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${!isEraser ? 'bg-[#B5E8FF] text-white shadow-inner' : 'text-[#6D7B8D] hover:bg-black/5'}`}
          >
            <PenTool size={20} />
          </button>
          <button
            onClick={() => setIsEraser(true)}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${isEraser ? 'bg-[#FFB5B5] text-white shadow-inner' : 'text-[#6D7B8D] hover:bg-black/5'}`}
          >
            <Eraser size={20} />
          </button>
        </div>

        {/* Macaron Color Palette */}
        {!isEraser && (
          <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="bg-white/80 backdrop-blur-md border border-white/40 shadow-md rounded-3xl p-3 flex flex-wrap justify-center gap-3 max-w-[280px] pointer-events-auto"
          >
            {colors.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className={`w-8 h-8 rounded-full shrink-0 transition-all relative ${color === c ? 'scale-110' : 'hover:scale-105'}`}
                style={{ backgroundColor: c }}
              >
                {color === c && (
                  <div className="absolute inset-0 border-2 border-white rounded-full shadow-sm" />
                )}
              </button>
            ))}
          </motion.div>
        )}
      </div>

      {/* Share Modal */}
      <AnimatePresence>
        {showShareModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex items-center justify-center p-6 bg-black/20 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl border border-white/50"
            >
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold text-[#6D7B8D]">分享给角色</h3>
                <button onClick={() => setShowShareModal(false)} className="text-gray-400 hover:text-gray-600">
                  <X size={20} />
                </button>
              </div>
              <textarea
                className="w-full h-32 p-4 bg-[#FAFBFF] border border-gray-100 rounded-2xl mb-4 focus:ring-2 focus:ring-[#B5E8FF] focus:border-transparent outline-none resize-none text-[#6D7B8D]"
                placeholder="写点备注吧..."
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
              />
              <div className="flex gap-3">
                <button
                  onClick={() => setShowShareModal(false)}
                  className="flex-1 py-3 bg-gray-100 text-gray-500 rounded-2xl font-bold hover:bg-gray-200 transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={() => shareCanvas()}
                  className="flex-1 py-3 bg-[#B5E8FF] text-white rounded-2xl font-bold shadow-lg shadow-blue-100 hover:brightness-105 transition-all"
                >
                  发送
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Library Drawer */}
      <AnimatePresence>
        {showLibrary && (
          <motion.div 
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="absolute inset-0 z-50 bg-white/60 backdrop-blur-xl flex flex-col"
          >
            <div className="p-6 flex items-center justify-between">
              <h2 className="text-2xl font-black text-[#6D7B8D] flex items-center gap-2">
                <Library className="text-[#FFB5B5]" /> 画册收藏
              </h2>
              <button 
                onClick={() => setShowLibrary(false)}
                className="w-10 h-10 rounded-full bg-white/80 shadow-sm flex items-center justify-center text-[#6D7B8D]"
              >
                <X size={24} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 pb-10">
              {paintings.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-gray-400 gap-4">
                  <div className="w-20 h-20 rounded-full bg-gray-50 flex items-center justify-center">
                    <Heart size={40} className="opacity-20" />
                  </div>
                  <p className="font-medium">还没有收藏画作哦~</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-6">
                  {paintings.map((p) => (
                    <motion.div 
                      key={p.id}
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="group relative"
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setDeleteId(p.id);
                      }}
                    >
                      {/* Polaroid Style Frame */}
                      <div className="bg-white p-2 pb-8 shadow-xl rounded-sm transform transition-transform group-hover:rotate-1 group-hover:scale-[1.02]">
                        <div className="aspect-square bg-[#FAFBFF] overflow-hidden rounded-sm border border-gray-50">
                          <img 
                            src={p.imageData} 
                            alt="Doodle" 
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div className="mt-2 flex justify-center">
                          <div className="w-12 h-1 bg-gray-100 rounded-full" />
                        </div>
                      </div>

                      {/* Quick Actions Overlay */}
                      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 bg-black/5 rounded-sm">
                        <button 
                          onClick={() => shareCanvas(p.imageData)}
                          className="w-10 h-10 rounded-full bg-white shadow-lg flex items-center justify-center text-blue-500 hover:scale-110 transition-transform"
                        >
                          <Share2 size={18} />
                        </button>
                        <button 
                          onClick={() => setDeleteId(p.id)}
                          className="w-10 h-10 rounded-full bg-white shadow-lg flex items-center justify-center text-red-500 hover:scale-110 transition-transform"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation */}
      <AnimatePresence>
        {deleteId && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-[60] flex items-center justify-center p-6 bg-black/40 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              className="bg-white rounded-3xl p-6 w-full max-w-xs shadow-2xl text-center"
            >
              <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertCircle size={32} />
              </div>
              <h3 className="text-lg font-bold text-gray-800 mb-2">确认删除？</h3>
              <p className="text-gray-500 text-sm mb-6">画作删除后将无法找回哦</p>
              <div className="flex gap-3">
                <button
                  onClick={() => setDeleteId(null)}
                  className="flex-1 py-3 bg-gray-100 text-gray-500 rounded-2xl font-bold"
                >
                  取消
                </button>
                <button
                  onClick={() => {
                    removePainting(deleteId);
                    setDeleteId(null);
                  }}
                  className="flex-1 py-3 bg-red-500 text-white rounded-2xl font-bold shadow-lg shadow-red-100"
                >
                  删除
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
