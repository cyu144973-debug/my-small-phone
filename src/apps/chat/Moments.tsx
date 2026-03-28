import React, { useState, useRef } from 'react';
import { useChatStore } from '../../store/useChatStore';
import { Camera, Heart, MessageCircle, Image as ImageIcon, X } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { zhCN, zhTW, enUS } from 'date-fns/locale';
import { useTranslation } from '../../utils/i18n';
import { usePhoneStore } from '../../store/usePhoneStore';
import { globalEventBus, EVENTS } from '../../utils/eventBus';

import { AppHeader } from '../../components/AppHeader';

export function Moments() {
  const { user, contacts, moments, addMoment, likeMoment, commentMoment, updateUser } = useChatStore();
  const language = usePhoneStore((state) => state.language);
  const [showPost, setShowPost] = useState(false);
  const [showWallet, setShowWallet] = useState(false);
  const [content, setContent] = useState('');
  const [postImage, setPostImage] = useState<string | null>(null);
  const [replyingMomentId, setReplyingMomentId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState("");
  const [newWalletBalance, setNewWalletBalance] = useState(user.walletBalance.toString());
  const [newUserName, setNewUserName] = useState(user.name);
  const [newUserAvatar, setNewUserAvatar] = useState(user.avatar);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const t = useTranslation().chat;

  const handleSendComment = () => {
    if (!replyingMomentId || !commentText.trim()) return;
    commentMoment(replyingMomentId, 'user', commentText);
    setCommentText("");
    setReplyingMomentId(null);
  };

  const getLocale = () => {
    switch (language) {
      case 'zh-CN': return zhCN;
      case 'zh-TW': return zhTW;
      default: return enUS;
    }
  };

  const bgInputRef = useRef<HTMLInputElement>(null);
  const postImageInputRef = useRef<HTMLInputElement>(null);

  const handlePost = () => {
    if (!content.trim() && !postImage) return;
    const moment = { id: `moment_${Date.now()}`, authorId: 'user', content, image: postImage || undefined, timestamp: Date.now(), likes: [], comments: [] };
    addMoment('user', content, postImage || undefined);
    globalEventBus.publish(EVENTS.MOMENT_POSTED, { authorId: 'user', moment });
    setContent('');
    setPostImage(null);
    setShowPost(false);
  };

  // Removed handleComment as it's no longer used.

  const handleUpdateProfile = () => {
    const val = Number(newWalletBalance);
    if (!isNaN(val)) {
      updateUser({ 
        walletBalance: val,
        name: newUserName,
        avatar: newUserAvatar
      });
      setShowWallet(false);
    }
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewUserAvatar(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        updateUser({ momentsBg: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePostImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPostImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="flex flex-col h-full bg-transparent relative">
      <AppHeader title={t.moments}>
        <button 
          onClick={() => setShowPost(true)}
          className="p-2 text-gray-600"
        >
          <Camera size={20} />
        </button>
      </AppHeader>

      <div className="flex-1 overflow-y-auto no-scrollbar pb-20">
        {/* Header/Cover */}
        <div className="relative h-64 bg-gray-200">
          <img 
            src={user.momentsBg} 
            className="w-full h-full object-cover cursor-pointer" 
            alt="Cover" 
            onClick={() => bgInputRef.current?.click()}
          />
          <input type="file" ref={bgInputRef} onChange={handleBgUpload} accept="image/*" className="hidden" />
          
          <div className="absolute -bottom-6 right-4 flex items-end gap-4">
            <span className="text-white font-bold text-lg drop-shadow-md mb-2">{user.name}</span>
            <img 
              src={user.avatar} 
              className="w-16 h-16 rounded-xl border-2 border-white object-cover cursor-pointer shadow-sm" 
              alt="User" 
              onClick={() => setShowWallet(true)}
            />
          </div>
        </div>

        {/* Moments List */}
        <div className="mt-12 px-4 space-y-6">
          {moments.map(moment => {
            const author = moment.authorId === 'user' ? user : contacts.find(c => c.id === moment.authorId);
            if (!author) return null;

            return (
              <div key={moment.id} className="flex gap-3 border-b border-white/10 pb-6 bg-white/40 backdrop-blur-sm p-4 rounded-2xl">
                <img src={author.avatar} className="w-10 h-10 rounded-lg object-cover shrink-0" alt={author.name} />
                <div className="flex-1">
                  <h3 className="font-medium text-[#576b95]">{author.name}</h3>
                  {moment.content && <p className="text-gray-800 mt-1 text-[15px] leading-relaxed break-words">{moment.content}</p>}
                  {moment.image && (
                    <img src={moment.image} alt="Moment" className="mt-2 max-w-[80%] max-h-64 rounded-lg object-cover" />
                  )}
                  
                  <div className="flex justify-between items-center mt-3 relative">
                    <span className="text-xs text-gray-400">{formatDistanceToNow(moment.timestamp, { addSuffix: true, locale: getLocale() })}</span>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => likeMoment(moment.id, 'user')}
                        className="p-1 text-gray-400 hover:bg-white/10 rounded"
                      >
                        <Heart size={18} fill={moment.likes.includes('user') ? 'red' : 'none'} stroke={moment.likes.includes('user') ? 'red' : 'currentColor'} />
                      </button>
                      <button 
                        onClick={() => setReplyingMomentId(moment.id)}
                        className="p-1 text-gray-400 hover:bg-white/10 rounded"
                      >
                        <MessageCircle size={18} />
                      </button>
                    </div>
                  </div>

                  {/* Likes & Comments Box */}
                  {(moment.likes.length > 0 || moment.comments.length > 0) && (
                    <div className="mt-2 bg-white/20 rounded-md p-2 text-[13px]">
                      {moment.likes.length > 0 && (
                        <div className="flex items-center gap-1 text-[#576b95] font-medium border-b border-white/10 pb-1 mb-1">
                          <Heart size={12} />
                          {moment.likes.map(id => id === 'user' ? user.name : contacts.find(c => c.id === id)?.name).join(', ')}
                        </div>
                      )}
                      {moment.comments.map(comment => {
                        const cAuthor = comment.authorId === 'user' ? user : contacts.find(c => c.id === comment.authorId);
                        return (
                          <div key={comment.id} className="mt-1">
                            <span className="text-[#576b95] font-medium">{cAuthor?.name}: </span>
                            <span className="text-gray-800">{comment.content}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Post Modal */}
      {showPost && (
        <div className="absolute inset-0 bg-white/40 backdrop-blur-[20px] z-50 flex flex-col">
          <AppHeader title={t.post} onBack={() => { setShowPost(false); setPostImage(null); setContent(''); }}>
            <button 
              onClick={handlePost} 
              disabled={!content.trim() && !postImage}
              className="bg-[#07c160] text-white px-4 py-1.5 rounded-md text-sm disabled:opacity-50 shadow-sm active:scale-95 transition-transform"
            >
              {t.post}
            </button>
          </AppHeader>
          <div className="flex-1 p-4 flex flex-col overflow-y-auto no-scrollbar">
            <textarea
              autoFocus
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder={t.whatsOnYourMind}
              className="w-full h-32 bg-transparent resize-none focus:outline-none text-[15px] mb-4 text-gray-800"
            />
            <div className="flex flex-wrap gap-2">
              {postImage && (
                <div className="relative w-24 h-24">
                  <img src={postImage} alt="Upload" className="w-full h-full object-cover rounded-xl shadow-sm" />
                  <button 
                    onClick={() => setPostImage(null)}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-md"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}
              {!postImage && (
                <button 
                  onClick={() => postImageInputRef.current?.click()}
                  className="w-24 h-24 bg-white/40 backdrop-blur-sm border border-white/20 flex items-center justify-center rounded-xl text-gray-400 hover:bg-white/60 transition-colors"
                >
                  <ImageIcon size={32} />
                </button>
              )}
              <input type="file" ref={postImageInputRef} onChange={handlePostImageUpload} accept="image/*" className="hidden" />
            </div>
          </div>
        </div>
      )}

      {/* Profile & Wallet Modal */}
      {showWallet && (
        <div className="absolute inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white/95 backdrop-blur-md rounded-2xl p-5 w-full max-w-[260px] flex flex-col items-center border border-white/20 shadow-xl">
            
            {/* Avatar Upload */}
            <div className="relative mb-3 group cursor-pointer" onClick={() => avatarInputRef.current?.click()}>
              <img src={newUserAvatar} className="w-16 h-16 rounded-full object-cover border-2 border-gray-100 shadow-sm" alt="Avatar" />
              <div className="absolute inset-0 bg-black/30 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Camera size={16} className="text-white" />
              </div>
            </div>
            <input type="file" ref={avatarInputRef} onChange={handleAvatarUpload} accept="image/*" className="hidden" />

            {/* Name Input */}
            <input 
              type="text" 
              value={newUserName} 
              onChange={e => setNewUserName(e.target.value)}
              className="w-full bg-transparent border-b border-gray-200 p-1 mb-4 text-center text-lg font-medium text-gray-800 focus:outline-none focus:border-green-500"
              placeholder="昵称"
            />

            {/* Wallet Balance */}
            <div className="w-full bg-gray-50 rounded-xl p-3 mb-5 flex flex-col items-center">
              <span className="text-xs text-gray-500 mb-1">钱包余额</span>
              <div className="flex items-center gap-1">
                <span className="text-lg font-bold text-gray-800">¥</span>
                <input 
                  type="number" 
                  value={newWalletBalance} 
                  onChange={e => setNewWalletBalance(e.target.value)}
                  className="w-20 bg-transparent text-xl font-bold text-gray-800 focus:outline-none text-center"
                />
              </div>
            </div>
            
            <div className="flex w-full gap-2">
              <button onClick={() => setShowWallet(false)} className="flex-1 py-2 text-sm text-gray-500 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">{t.close}</button>
              <button onClick={handleUpdateProfile} className="flex-1 py-2 text-sm bg-[#07c160] text-white rounded-lg shadow-sm active:scale-95 transition-transform">{t.save}</button>
            </div>
          </div>
        </div>
      )}
      {replyingMomentId && (
        <>
          <div className="fixed inset-0 bg-black/20 z-50" onClick={() => setReplyingMomentId(null)} />
          <div className="fixed bottom-0 left-0 right-0 bg-white p-4 pb-8 z-50 flex gap-2 items-center border-t">
            <input
              autoFocus
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder={`${t.comment}...`}
              className="flex-1 bg-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none"
            />
            <button
              onClick={handleSendComment}
              disabled={!commentText.trim()}
              className="bg-[#07c160] text-white px-4 py-2 rounded-lg text-sm disabled:opacity-50"
            >
              {t.add || "Send"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
