import React, { useState, useEffect, useRef } from 'react';
import { Heart, MessageCircle, Share2, MoreHorizontal, Plus, Image as ImageIcon, X, ChevronLeft } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { zhCN, zhTW, enUS } from 'date-fns/locale';
import { usePhoneStore } from '../store/usePhoneStore';
import { usePhoneDataStore } from '../store/usePhoneDataStore';
import { useChatStore } from '../store/useChatStore';
import { useTranslation } from '../utils/i18n';
import { AppHeader } from '../components/AppHeader';
import { ForumContentEngine, ForumPost, ForumComment } from '../utils/ForumContentEngine';
import { motion, AnimatePresence } from 'motion/react';

export function ForumApp() {
  const { 
    isForumRestarted, 
    setIsForumRestarted, 
    language,
    personalInfo,
    forumNotification,
    setForumNotification
  } = usePhoneStore();
  const {
    forumPosts,
    setForumPosts,
    likeForumPost
  } = usePhoneDataStore();
  const { contacts } = useChatStore();
  const t = useTranslation().forum;
  
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [showPostModal, setShowPostModal] = useState(false);
  const [newPostContent, setNewPostContent] = useState('');
  const [newPostImage, setNewPostImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getDateLocale = () => {
    switch (language) {
      case 'zh-CN': return zhCN;
      case 'zh-TW': return zhTW;
      default: return enUS;
    }
  };

  useEffect(() => {
    if (isForumRestarted) {
      const newPosts = ForumContentEngine.generatePosts(contacts, 20);
      setForumPosts(newPosts);
      setIsForumRestarted(false);

      // Check for special care notification
      const hasSpecialCarePost = (newPosts || []).some(p => {
        const contact = contacts.find(c => c.id === p.authorId);
        return contact?.isSpecialCare;
      });
      if (hasSpecialCarePost) {
        setForumNotification(true);
      }
    }
  }, [isForumRestarted, contacts, setForumPosts, setIsForumRestarted, setForumNotification]);

  // Clear notification when app is active
  useEffect(() => {
    if (forumNotification) {
      setForumNotification(false);
    }
  }, [forumNotification, setForumNotification]);

  const handlePost = () => {
    if (!newPostContent.trim() && !newPostImage) return;
    
    const newPost: ForumPost = {
      id: `post_user_${Date.now()}`,
      authorId: 'user',
      authorName: personalInfo?.username || '我',
      authorAvatar: personalInfo?.avatar || 'https://api.dicebear.com/7.x/notionists/svg?seed=user',
      title: Array.from(newPostContent).slice(0, 20).join(''),
      content: newPostContent,
      category: '日常',
      timestamp: Date.now(),
      likes: 0,
      isLiked: false,
      commentsCount: 0
    };
    
    setForumPosts([newPost, ...forumPosts]);
    setNewPostContent('');
    setNewPostImage(null);
    setShowPostModal(false);
  };

  const selectedPost = forumPosts.find(p => p.id === selectedPostId);

  return (
    <div className="h-full w-full bg-gray-50 flex flex-col relative overflow-hidden">
      <AnimatePresence mode="wait">
        {!selectedPostId ? (
          <motion.div 
            key="list"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex flex-col h-full"
          >
            <AppHeader title={t.title}>
              <button onClick={() => setShowPostModal(true)} className="w-8 h-8 flex items-center justify-center text-gray-800">
                <Plus size={24} />
              </button>
            </AppHeader>

            <div className="flex-1 overflow-y-auto no-scrollbar pb-20">
              <div className="flex flex-col gap-2 p-2">
                {forumPosts.map((post) => (
                  <div 
                    key={post.id} 
                    onClick={() => setSelectedPostId(post.id)}
                    className="bg-white rounded-xl p-4 shadow-sm active:scale-[0.98] transition-transform"
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <img src={post.authorAvatar} alt={post.authorName} className="w-10 h-10 rounded-full object-cover border border-gray-100" />
                      <div>
                        <div className="font-bold text-gray-900 text-sm">{post.authorName}</div>
                        <div className="text-[10px] text-gray-400">
                          {formatDistanceToNow(post.timestamp, { addSuffix: true, locale: getDateLocale() })} · {post.category}
                        </div>
                      </div>
                      <button className="ml-auto text-gray-300">
                        <MoreHorizontal size={18} />
                      </button>
                    </div>

                    <h3 className="font-bold text-gray-900 text-base mb-2 line-clamp-2">{post.title}</h3>
                    <p className="text-gray-600 text-sm mb-3 line-clamp-3 leading-relaxed">{post.content}</p>

                    <div className="flex items-center gap-6 text-gray-400 pt-3 border-t border-gray-50">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          likeForumPost(post.id);
                        }}
                        className={`flex items-center gap-1.5 transition-colors ${post.isLiked ? 'text-red-500' : 'hover:text-red-500'}`}
                      >
                        <Heart size={18} fill={post.isLiked ? "currentColor" : "none"} />
                        <span className="text-xs font-medium">{post.likes}</span>
                      </button>
                      <div className="flex items-center gap-1.5">
                        <MessageCircle size={18} />
                        <span className="text-xs font-medium">{post.commentsCount}</span>
                      </div>
                      <button className="flex items-center gap-1.5 ml-auto">
                        <Share2 size={18} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div 
            key="detail"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="flex flex-col h-full bg-white"
          >
            <AppHeader title={t.detail} onBack={() => setSelectedPostId(null)} />
            
            <div className="flex-1 overflow-y-auto no-scrollbar pb-20">
              {selectedPost && (
                <>
                  <div className="p-4 border-b border-gray-50">
                    <div className="flex items-center gap-3 mb-4">
                      <img src={selectedPost.authorAvatar} alt={selectedPost.authorName} className="w-12 h-12 rounded-full object-cover border border-gray-100" />
                      <div>
                        <div className="font-bold text-gray-900 text-base">{selectedPost.authorName}</div>
                        <div className="text-xs text-gray-400">
                          {formatDistanceToNow(selectedPost.timestamp, { addSuffix: true, locale: getDateLocale() })} · {selectedPost.category}
                        </div>
                      </div>
                    </div>
                    <h2 className="font-bold text-gray-900 text-xl mb-4 leading-tight">{selectedPost.title}</h2>
                    <p className="text-gray-700 text-base leading-relaxed whitespace-pre-wrap mb-6">{selectedPost.content}</p>
                    
                    <div className="flex items-center gap-8 py-4 border-t border-gray-50">
                      <button 
                        onClick={() => likeForumPost(selectedPost.id)}
                        className={`flex flex-col items-center gap-1 transition-colors ${selectedPost.isLiked ? 'text-red-500' : 'text-gray-400'}`}
                      >
                        <Heart size={24} fill={selectedPost.isLiked ? "currentColor" : "none"} />
                        <span className="text-xs font-bold">{selectedPost.likes}</span>
                      </button>
                      <div className="flex flex-col items-center gap-1 text-gray-400">
                        <MessageCircle size={24} />
                        <span className="text-xs font-bold">{selectedPost.commentsCount}</span>
                      </div>
                      <button className="flex flex-col items-center gap-1 text-gray-400">
                        <Share2 size={24} />
                        <span className="text-xs font-bold">分享</span>
                      </button>
                    </div>
                  </div>

                  <div className="p-4 bg-gray-50/50">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-bold text-gray-900">{t.comments} ({selectedPost.commentsCount})</h4>
                    </div>
                    <ForumCommentsList contacts={contacts} count={selectedPost.commentsCount} locale={getDateLocale()} />
                  </div>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Post Modal */}
      {showPostModal && (
        <div className="absolute inset-0 bg-white z-50 flex flex-col">
          <AppHeader title={t.shareNew} onBack={() => { setShowPostModal(false); setNewPostImage(null); setNewPostContent(''); }}>
            <button 
              onClick={handlePost} 
              disabled={!newPostContent.trim() && !newPostImage}
              className="bg-blue-500 text-white px-4 py-1.5 rounded-full text-sm font-bold disabled:opacity-50"
            >
              {t.post}
            </button>
          </AppHeader>
          <div className="flex-1 p-4 flex flex-col overflow-y-auto no-scrollbar">
            <textarea
              autoFocus
              value={newPostContent}
              onChange={e => setNewPostContent(e.target.value)}
              placeholder={t.shareNew}
              className="w-full h-48 resize-none bg-transparent focus:outline-none text-lg mb-4"
            />
            <div className="flex flex-wrap gap-2">
              {newPostImage && (
                <div className="relative w-24 h-24">
                  <img src={newPostImage} alt="Upload" className="w-full h-full object-cover rounded-xl" />
                  <button 
                    onClick={() => setNewPostImage(null)}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-lg"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}
              {!newPostImage && (
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="w-24 h-24 bg-gray-100 flex items-center justify-center rounded-xl text-gray-400 hover:bg-gray-200 transition-colors"
                >
                  <ImageIcon size={32} />
                </button>
              )}
              <input type="file" ref={fileInputRef} onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  const reader = new FileReader();
                  reader.onloadend = () => setNewPostImage(reader.result as string);
                  reader.readAsDataURL(file);
                }
              }} accept="image/*" className="hidden" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ForumCommentsList({ contacts, count, locale }: { contacts: any[], count: number, locale: any }) {
  const [comments, setComments] = useState<ForumComment[]>([]);
  const [visibleCount, setVisibleCount] = useState(5);
  const [loading, setLoading] = useState(true);
  const observerTarget = useRef(null);

  useEffect(() => {
    // Generate comments once per detail view mount
    const timer = setTimeout(() => {
      setComments(ForumContentEngine.generateComments(contacts, count > 0 ? count : Math.floor(Math.random() * 10) + 3));
      setLoading(false);
    }, 500);
    return () => clearTimeout(timer);
  }, [contacts, count]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && visibleCount < comments.length) {
          setVisibleCount(prev => prev + 5);
        }
      },
      { threshold: 1.0 }
    );

    if (observerTarget.current) {
      observer.observe(observerTarget.current);
    }

    return () => observer.disconnect();
  }, [comments, visibleCount]);

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        {[1, 2, 3].map(i => (
          <div key={i} className="animate-pulse flex gap-3">
            <div className="w-8 h-8 bg-gray-200 rounded-full" />
            <div className="flex-1 space-y-2">
              <div className="h-3 bg-gray-200 rounded w-1/4" />
              <div className="h-3 bg-gray-200 rounded w-full" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {comments.slice(0, visibleCount).map((comment) => (
        <div key={comment.id} className="flex gap-3">
          <img src={comment.authorAvatar} alt={comment.authorName} className="w-8 h-8 rounded-full object-cover border border-gray-100" />
          <div className="flex-1">
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-gray-900 text-xs">{comment.authorName}</span>
              <span className="text-[10px] text-gray-400">{formatDistanceToNow(comment.timestamp, { addSuffix: true, locale })}</span>
            </div>
            <p className="text-gray-700 text-sm leading-relaxed mb-2">{comment.content}</p>
            <div className="flex items-center gap-4 text-gray-400">
              <button className="flex items-center gap-1 hover:text-red-500 transition-colors">
                <Heart size={14} />
                <span className="text-[10px] font-bold">{comment.likes}</span>
              </button>
              <button className="text-[10px] font-bold hover:text-blue-500 transition-colors">回复</button>
            </div>
          </div>
        </div>
      ))}
      {visibleCount < comments.length && (
        <div ref={observerTarget} className="h-10 flex items-center justify-center">
          <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      )}
    </div>
  );
}
