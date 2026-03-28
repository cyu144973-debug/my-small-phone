import React from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText: string;
  cancelText: string;
  onConfirm: () => void;
  onCancel: () => void;
  variant?: 'pink' | 'cyan';
}

export function ConfirmModal({
  isOpen,
  title,
  message,
  confirmText,
  cancelText,
  onConfirm,
  onCancel,
  variant = 'pink'
}: ConfirmModalProps) {
  const confirmColor = variant === 'pink' ? 'bg-[#FFB5C2]' : 'bg-[#B5EAD7]';
  const shadowColor = variant === 'pink' ? 'shadow-pink-200' : 'shadow-cyan-100';
  const textColor = variant === 'pink' ? 'text-[#A67D83]' : 'text-[#7D9EA6]';

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCancel}
            className="absolute inset-0 bg-black/10 backdrop-blur-sm"
          />
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="bg-white rounded-[2.5rem] p-8 w-full max-w-[320px] shadow-2xl relative z-10 border border-white/50"
          >
            <h3 className="text-xl font-black text-[#6D7B8D] mb-2">{title}</h3>
            <p className={`text-sm ${textColor} mb-8 leading-relaxed`}>{message}</p>
            <div className="flex gap-4">
              <button
                onClick={onCancel}
                className="flex-1 py-3.5 rounded-2xl bg-gray-50 font-bold text-sm text-gray-400 active:scale-95 transition-transform"
              >
                {cancelText}
              </button>
              <button
                onClick={() => {
                  onConfirm();
                  onCancel();
                }}
                className={`flex-1 py-3.5 rounded-2xl ${confirmColor} text-white font-bold text-sm shadow-lg ${shadowColor} active:scale-95 transition-transform`}
              >
                {confirmText}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
