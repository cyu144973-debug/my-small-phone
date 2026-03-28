import { useEffect, useState, useRef } from 'react';
import { usePhoneStore } from '../store/usePhoneStore';
import { usePhoneDataStore, WorldbookCard, WorldbookCategory } from '../store/usePhoneDataStore';
import { Plus, Trash2, Globe, Key, ChevronLeft, Save } from 'lucide-react';
import { AppHeader } from '../components/AppHeader';

// 1. 定义主题色变量 (匹配主界面磁贴)
const theme = {
  pink: 'bg-[#FFDDE2]',
  mint: 'bg-[#D7F3F3]',
  orange: 'bg-[#FFE6C9]',
  blue: 'bg-[#E2F1FF]',
  text: 'text-[#6D7B8D]', // 柔和的深灰蓝文字
};

const t = {
  basicInfo: '基础信息',
  triggerSettings: '记忆触发',
  contentSettings: '正文内容',
  cardTitle: '请输入角色或词条名称',
  cardContent: '请输入该词条的具体设定，AI 将在对话中参考此内容。',
  mainEntry: '设为本体词条',
  keywords: '关键词（英文逗号分隔）',
  isGlobal: '全局常驻 (Global)',
  isGlobalDesc: '开启后，该词条将无视关键词，在每一轮对话中都作为背景发送给 AI。',
  types: {
    persona: '角色',
    knowledge: '设定',
    logic: '关键词触发'
  }
};

export function WorldbookApp() {
  const { worldbookCards, addWorldbookCard, updateWorldbookCard, deleteWorldbookCard } = usePhoneDataStore();

  const [activeTab, setActiveTab] = useState<WorldbookCategory>('overview');
  const [editingCard, setEditingCard] = useState<WorldbookCard | 'new' | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Form state
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<WorldbookCategory>('overview');
  const [enabled, setEnabled] = useState(true);
  const [keywords, setKeywords] = useState('');
  const [type, setType] = useState<'character' | 'lore' | 'keyword'>('lore');
  const [isMainEntry, setIsMainEntry] = useState(false);
  const [isGlobal, setIsGlobal] = useState(false);

  const categories: { id: WorldbookCategory; label: string }[] = [
    { id: 'overview', label: '概览' },
    { id: 'location', label: '地点' },
    { id: 'event', label: '事件' },
    { id: 'relationship', label: '关系' },
    { id: 'mystory', label: '我的故事' },
  ];

  const handleEdit = (card: WorldbookCard) => {
    setTitle(card.title);
    setContent(card.content);
    setCategory(card.category);
    setEnabled(card.enabled);
    setKeywords((card.keywords || []).join(', '));
    setType(card.type as any);
    setIsMainEntry(card.isMainEntry);
    setIsGlobal(card.isGlobal);
    setEditingCard(card);
  };

  const handleNew = () => {
    setTitle('');
    setContent('');
    setCategory(activeTab);
    setEnabled(true);
    setKeywords('');
    setType('lore');
    setIsMainEntry(false);
    setIsGlobal(false);
    setEditingCard('new');
  };

  const handleSave = () => {
    if (!title.trim() || !content.trim()) return;
    const keywordArray = keywords ? keywords.split(',').map(k => k.trim()).filter(k => k !== '') : [];
    if (editingCard === 'new') {
      addWorldbookCard({ title, content, category, enabled, keywords: keywordArray, type, isMainEntry, isGlobal });
    } else if (editingCard && editingCard !== 'new') {
      updateWorldbookCard(editingCard.id, { title, content, category, enabled, keywords: keywordArray, type, isMainEntry, isGlobal });
    }
    setEditingCard(null);
  };

  if (editingCard) {
    return (
      <div className="h-full w-full bg-[#FAFBFF] flex flex-col font-sans text-[#6D7B8D]">
        {/* 顶部标题栏：浅粉色毛玻璃质感 */}
        <div className="px-4 py-3 flex items-center justify-between bg-white/60 backdrop-blur-md sticky top-0 z-10">
          <button onClick={() => setEditingCard(null)} className="p-2 text-pink-400">
            <ChevronLeft size={24} strokeWidth={3} />
          </button>
          <h2 className="text-base font-bold text-[#8A9BAE]">
            {editingCard === 'new' ? '新建词条' : '编辑词条'}
          </h2>
          {editingCard !== 'new' ? (
            <button 
              onClick={() => setDeleteConfirmId(editingCard.id)} 
              className="p-2 text-red-400 active:scale-90 transition-transform"
            >
              <Trash2 size={20} />
            </button>
          ) : (
            <div className="w-10" />
          )}
        </div>
        
        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-6 pb-28">
          
          {/* 分组一：基础信息 - 使用淡粉色调 */}
          <div className={`p-5 rounded-[2rem] shadow-[0_8px_20px_-4px_rgba(255,221,226,0.5)] border-2 border-white ${theme.pink}`}>
            <div className="flex items-center gap-2 mb-4">
              <span className="text-lg">✨</span>
              <h3 className="text-sm font-black text-[#A67D83]">{t.basicInfo}</h3>
            </div>
            
            <input 
              type="text" 
              value={title} 
              onChange={(e) => setTitle(e.target.value)} 
              className="w-full bg-white/60 border-none rounded-2xl p-4 text-sm mb-4 placeholder-[#A67D83]/50 focus:ring-2 ring-pink-300 transition-all outline-none" 
              placeholder={t.cardTitle} 
            />

            <div className="grid grid-cols-2 gap-3">
              <select 
                value={category} 
                onChange={(e) => setCategory(e.target.value as WorldbookCategory)} 
                className="w-full bg-white/60 rounded-xl p-3 text-xs border-none outline-none text-[#A67D83]"
              >
                {categories.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
              <select 
                value={type} 
                onChange={(e) => {
                  const newType = e.target.value as any;
                  setType(newType);
                  if (newType !== 'character') setIsMainEntry(false);
                }} 
                className="w-full bg-white/60 rounded-xl p-3 text-xs border-none outline-none text-[#A67D83]"
              >
                <option value="character">{t.types.persona}</option>
                <option value="lore">{t.types.knowledge}</option>
                <option value="keyword">{t.types.logic}</option>
              </select>
            </div>
          </div>

          {/* 分组二：记忆触发 - 使用淡青色调 */}
          <div className={`p-5 rounded-[2rem] shadow-[0_8px_20px_-4px_rgba(215,243,243,0.5)] border-2 border-white ${theme.mint}`}>
            <div className="flex items-center gap-2 mb-4">
              <span className="text-lg">🔑</span>
              <h3 className="text-sm font-black text-[#7DA6A6]">{t.triggerSettings}</h3>
            </div>
            
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold text-[#7DA6A6]">{t.isGlobal}</span>
              <button 
                onClick={() => setIsGlobal(!isGlobal)} 
                className={`w-11 h-6 rounded-full transition-all flex items-center p-1 ${isGlobal ? 'bg-[#98DEDD] justify-end' : 'bg-white/80 justify-start'}`}
              >
                <div className="w-4 h-4 bg-white rounded-full shadow-sm" />
              </button>
            </div>
            <p className="text-[10px] text-[#7DA6A6]/70 leading-relaxed mb-4">{t.isGlobalDesc}</p>

            {!isGlobal && (
              <input 
                type="text" 
                value={keywords} 
                onChange={(e) => setKeywords(e.target.value)} 
                className="w-full bg-white/60 border-none rounded-2xl p-4 text-sm mb-4 placeholder-[#7DA6A6]/50 focus:ring-2 ring-cyan-200 outline-none transition-all animate-in fade-in" 
                placeholder={t.keywords} 
              />
            )}

            <div className="space-y-4 px-1">
              {type === 'character' && (
                <div className="flex items-center justify-between animate-in fade-in">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-[#7DA6A6]">{t.mainEntry}</span>
                    <span className="text-[9px] text-[#7DA6A6]/60">设为当前对话的主角人格</span>
                  </div>
                  <button 
                    onClick={() => setIsMainEntry(!isMainEntry)} 
                    className={`w-11 h-6 rounded-full transition-all flex items-center p-1 ${isMainEntry ? 'bg-[#98DEDD] justify-end' : 'bg-white/80 justify-start'}`}
                  >
                    <div className="w-4 h-4 bg-white rounded-full shadow-sm" />
                  </button>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#7DA6A6]">启用状态</span>
                <button 
                  onClick={() => setEnabled(!enabled)} 
                  className={`w-11 h-6 rounded-full transition-all flex items-center p-1 ${enabled ? 'bg-[#98DEDD] justify-end' : 'bg-white/80 justify-start'}`}
                >
                  <div className="w-4 h-4 bg-white rounded-full shadow-sm" />
                </button>
              </div>
            </div>
          </div>

          {/* 分组三：正文 - 使用淡橙色调 */}
          <div className={`p-5 rounded-[2rem] shadow-[0_8px_20px_-4px_rgba(255,230,201,0.5)] border-2 border-white ${theme.orange} flex-1`}>
            <div className="flex items-center gap-2 mb-4">
              <span className="text-lg">📝</span>
              <h3 className="text-sm font-black text-[#A68F7D]">{t.contentSettings}</h3>
            </div>
            <textarea 
              value={content} 
              onChange={(e) => setContent(e.target.value)} 
              className="w-full h-44 bg-white/60 border-none rounded-2xl p-4 text-sm focus:ring-2 ring-orange-200 outline-none resize-none leading-relaxed placeholder-[#A68F7D]/50" 
              placeholder={t.cardContent} 
            />
          </div>
        </div>

        {/* 底部保存按钮：匹配主界面心形粉色 */}
        <div className="p-6 bg-white/40 backdrop-blur-md border-t border-white/50">
          <button 
            onClick={handleSave} 
            className="w-full bg-[#FFB5C2] active:scale-95 text-white py-4 rounded-[1.5rem] font-black text-sm shadow-[0_6px_15px_rgba(255,181,194,0.5)] transition-all flex items-center justify-center gap-2"
          >
            <Save size={20} strokeWidth={3} />
            确认保存
          </button>
        </div>
      </div>
    );
  }

  const filteredCards = worldbookCards.filter(c => c.category === activeTab);

  // 1. 定义分类的彩色主题
  const categoryThemes: Record<WorldbookCategory, string> = {
    overview: 'bg-[#FFDDE2] text-[#A67D83]', // 粉色
    location: 'bg-[#D7F3F3] text-[#7DA6A6]', // 青色
    event: 'bg-[#FFE6C9] text-[#A68F7D]',    // 橙色
    relationship: 'bg-[#E2F1FF] text-[#7D8FA6]', // 蓝色
    mystory: 'bg-[#F3E2FF] text-[#937DA6]',  // 紫色
  };

  return (
    <div className="h-full w-full bg-[#FAFBFF] flex flex-col font-sans text-[#6D7B8D]">
      {/* 顶部标题栏：白色毛玻璃 */}
      <div className="px-5 py-4 flex items-center justify-between bg-white/60 backdrop-blur-md">
        <h2 className="text-xl font-black text-[#8A9BAE] tracking-tight">世界书</h2>
        <button 
          onClick={handleNew} 
          className="w-10 h-10 bg-[#FFB5C2] text-white rounded-full flex items-center justify-center shadow-lg shadow-pink-100 active:scale-90 transition-all"
        >
          <Plus size={24} strokeWidth={3} />
        </button>
      </div>

      {/* 恢复分类选项卡：横向滚动的彩色胶囊 */}
      <div className="flex gap-3 px-5 py-3 overflow-x-auto no-scrollbar">
        {categories.map((cat) => {
          const isActive = activeTab === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setActiveTab(cat.id)}
              className={`px-5 py-2 rounded-full text-xs font-black whitespace-nowrap transition-all duration-300 ${
                isActive 
                ? `${categoryThemes[cat.id]} shadow-md scale-105` 
                : 'bg-white text-[#BAC8D9] border border-[#F0F4F8]'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* 词条列表区 */}
      <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4 pb-20">
        {filteredCards.length > 0 ? (
          filteredCards.map((card) => (
            <div 
              key={card.id}
              onClick={() => handleEdit(card)}
              className="bg-white p-5 rounded-[1.8rem] shadow-[0_10px_25px_-5px_rgba(200,210,230,0.3)] border border-white active:scale-[0.98] transition-all cursor-pointer"
            >
              <div className="flex justify-between items-start mb-2">
                <h4 className="font-black text-[#6D7B8D] text-base">{card.title}</h4>
                {/* 状态小标签 */}
                <span className={`px-2 py-0.5 rounded-md text-[9px] font-bold ${
                  card.type === 'character' ? 'bg-[#FFDDE2] text-[#A67D83]' :
                  card.type === 'lore' ? 'bg-[#D7F3F3] text-[#7DA6A6]' : 'bg-[#FFE6C9] text-[#A68F7D]'
                }`}>
                  {card.type === 'character' ? '人格' : card.type === 'lore' ? '百科' : '逻辑'}
                </span>
              </div>
              <p className="text-xs text-[#9EB0C4] line-clamp-2 leading-relaxed">
                {card.content}
              </p>
            </div>
          ))
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center opacity-40">
            <div className="text-4xl mb-2">🍃</div>
            <p className="text-xs font-bold text-[#BAC8D9]">这个分类下还没有记忆呢...</p>
          </div>
        )}
      </div>

      {/* 删除确认弹窗 */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-black/20 backdrop-blur-sm">
          <div className="bg-white rounded-[2rem] p-6 w-full max-w-xs shadow-2xl animate-in zoom-in duration-200">
            <div className="w-12 h-12 bg-red-50 rounded-2xl flex items-center justify-center text-red-500 mb-4 mx-auto">
              <Trash2 size={24} />
            </div>
            <h3 className="text-base font-black text-gray-800 text-center mb-2">确认删除？</h3>
            <p className="text-xs text-gray-400 text-center mb-6 leading-relaxed">
              删除后该词条将永久消失，AI 也将不再记得这段设定。
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => setDeleteConfirmId(null)}
                className="flex-1 py-3 bg-gray-50 text-gray-400 rounded-xl font-bold text-xs"
              >
                取消
              </button>
              <button 
                onClick={() => {
                  deleteWorldbookCard(deleteConfirmId);
                  setDeleteConfirmId(null);
                  setEditingCard(null);
                }}
                className="flex-1 py-3 bg-red-500 text-white rounded-xl font-bold text-xs shadow-lg shadow-red-100"
              >
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
