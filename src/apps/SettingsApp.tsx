import React, { useState, useRef } from 'react';
import { usePhoneStore } from '../store/usePhoneStore';
import { useTranslation } from '../utils/i18n';
import { ChevronRight, Save, Key, Globe, Lock, User, CheckCircle2, XCircle, Camera, ShieldCheck, Download, Upload, Database } from 'lucide-react';
import { usePhoneDataStore } from '../store/usePhoneDataStore';
import { useChatStore } from '../store/useChatStore';

import { AppHeader } from '../components/AppHeader';

export function SettingsApp() {
  const { 
    language, apiConfig, setLanguage, setApiConfig, 
    password, setPassword, personalInfo, setPersonalInfo,
    hasUsageAccess, setUsageAccess
  } = usePhoneStore();
  const { worldbookCards, setWorldbookCards } = usePhoneDataStore();
  const { contacts, setContacts } = useChatStore();
  const t = useTranslation().settings;

  const [url, setUrl] = useState(apiConfig.url);
  const [key, setKey] = useState(apiConfig.key);
  const [platform, setPlatform] = useState(apiConfig.platform === 'vertex' ? 'siliconflow' : (apiConfig.platform || 'siliconflow'));
  const [model, setModel] = useState(apiConfig.model === 'gemini-2.5-pro' ? 'deepseek-ai/DeepSeek-V3' : (apiConfig.model || 'deepseek-ai/DeepSeek-V3'));
  
  const [username, setUsername] = useState(personalInfo?.username || 'User');
  const [avatar, setAvatar] = useState(personalInfo?.avatar || 'https://i.pravatar.cc/150?u=user');

  const [pwd, setPwd] = useState(password || '');
  const [saved, setSaved] = useState(false);
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const handleSave = () => {
    setApiConfig({ url, key, platform, model });
    setPersonalInfo({ username, avatar });
    setPassword(pwd || null);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleExport = () => {
    const data = {
      worldbookCards,
      contacts: contacts.filter(c => c.id !== 'ai_assistant'), // Don't export built-in
      exportTime: new Date().toISOString(),
      version: '1.0'
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `worldbook_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const data = JSON.parse(event.target?.result as string);
          if (data.worldbookCards && Array.isArray(data.worldbookCards)) {
            // Merge worldbook
            const currentCards = [...worldbookCards];
            data.worldbookCards.forEach((card: any) => {
              if (!currentCards.find(c => c.id === card.id)) {
                currentCards.push(card);
              }
            });
            setWorldbookCards(currentCards);
          }
          if (data.contacts && Array.isArray(data.contacts)) {
            // Merge contacts
            const currentContacts = [...contacts];
            data.contacts.forEach((contact: any) => {
              if (!currentContacts.find(c => c.id === contact.id)) {
                currentContacts.push(contact);
              }
            });
            setContacts(currentContacts);
          }
          alert('导入成功！');
        } catch (err) {
          alert('导入失败，请检查文件格式。');
        }
      };
      reader.readAsText(file);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatar(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleTestConnection = async () => {
    setTestStatus('testing');
    try {
      if (platform === 'siliconflow' || platform === 'openai' || platform === 'deepseek') {
        let testUrl = url;
        if (!testUrl) {
          testUrl = 'https://api.siliconflow.cn/v1';
        }
        
        const response = await fetch(`${testUrl.replace(/\/$/, '')}/models`, {
          headers: {
            'Authorization': `Bearer ${key}`
          }
        });
        
        if (response.ok) {
          setTestStatus('success');
        } else {
          setTestStatus('error');
        }
      }
    } catch (error) {
      setTestStatus('error');
    }
    setTimeout(() => setTestStatus('idle'), 3000);
  };

  return (
    <div className="h-full w-full bg-transparent flex flex-col">
      <AppHeader title={t.title} />
      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pt-6 pb-8">
        <div className="space-y-6">
          {/* Personal Info Section */}
          <section className="bg-white/80 backdrop-blur-sm rounded-3xl p-5 shadow-sm border border-white/50">
            <div className="flex items-center gap-3 mb-5 text-gray-800 font-medium">
              <User size={20} className="text-pink-400" />
              {t.personalInfo}
            </div>
            <div className="flex flex-col items-center gap-4 mb-4">
              <div className="relative">
                <img src={avatar} alt="Avatar" className="w-20 h-20 rounded-full object-cover border-4 border-white shadow-sm" />
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute bottom-0 right-0 p-1.5 bg-pink-400 text-white rounded-full shadow-md hover:bg-pink-500 transition-colors"
                >
                  <Camera size={14} />
                </button>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleImageUpload} 
                  accept="image/*" 
                  className="hidden" 
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1.5 ml-1">{t.username}</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-gray-50/50 border border-gray-100 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-pink-200 transition-all"
                placeholder="Username"
              />
            </div>
          </section>

          {/* Language Section */}
          <section className="bg-white/80 backdrop-blur-sm rounded-3xl p-5 shadow-sm border border-white/50">
            <div className="flex items-center gap-3 mb-4 text-gray-800 font-medium">
              <Globe size={20} className="text-blue-400" />
              {t.language}
            </div>
            <div className="flex flex-col gap-2">
              {(['zh-CN', 'zh-TW', 'en'] as const).map((lang) => (
                <button
                  key={lang}
                  onClick={() => setLanguage(lang)}
                  className={`flex justify-between items-center p-3 rounded-2xl transition-all ${
                    language === lang ? 'bg-blue-50 text-blue-500 font-medium' : 'hover:bg-gray-50 text-gray-600'
                  }`}
                >
                  <span>{lang === 'zh-CN' ? '简体中文' : lang === 'zh-TW' ? '繁體中文' : 'English'}</span>
                  {language === lang && <ChevronRight size={16} />}
                </button>
              ))}
            </div>
          </section>

          {/* API Config Section */}
          <section className="bg-white/80 backdrop-blur-sm rounded-3xl p-5 shadow-sm border border-white/50">
            <div className="flex items-center gap-3 mb-5 text-gray-800 font-medium">
              <Key size={20} className="text-yellow-400" />
              {t.apiConfig}
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-gray-500 mb-1.5 ml-1">{t.modelPlatform}</label>
                <select
                  value={platform}
                  onChange={(e) => {
                    const newPlatform = e.target.value;
                    setPlatform(newPlatform);
                    if (newPlatform === 'siliconflow') {
                      setUrl('https://api.siliconflow.cn/v1');
                      setModel('deepseek-ai/DeepSeek-V3');
                    } else if (newPlatform === 'openai') {
                      setUrl('https://api.openai.com/v1');
                      setModel('gpt-4o-mini');
                    } else if (newPlatform === 'deepseek') {
                      setUrl('https://api.deepseek.com/v1');
                      setModel('deepseek-chat');
                    }
                  }}
                  className="w-full bg-gray-50/50 border border-gray-100 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-200 transition-all appearance-none"
                >
                  <option value="siliconflow">硅基流动 (SiliconFlow)</option>
                  <option value="openai">OpenAI 兼容接口</option>
                  <option value="deepseek">DeepSeek 官方</option>
                </select>
              </div>
              
              {(platform === 'siliconflow' || platform === 'openai' || platform === 'deepseek') && (
                <>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1.5 ml-1">{t.apiUrl}</label>
                    <input
                      type="text"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      className="w-full bg-gray-50/50 border border-gray-100 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-200 transition-all"
                      placeholder="https://api.siliconflow.cn/v1"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1.5 ml-1">{t.apiKey}</label>
                    <input
                      type="password"
                      value={key}
                      onChange={(e) => setKey(e.target.value)}
                      className="w-full bg-gray-50/50 border border-gray-100 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-200 transition-all"
                      placeholder="sk-..."
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs text-gray-500 mb-1.5 ml-1">{t.modelName}</label>
                <input
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full bg-gray-50/50 border border-gray-100 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-200 transition-all"
                  placeholder="deepseek-ai/DeepSeek-V3"
                />
              </div>
              
              <button
                onClick={handleTestConnection}
                disabled={testStatus === 'testing' || !key}
                className={`w-full mt-2 rounded-2xl py-3 font-medium flex items-center justify-center gap-2 transition-all ${
                  testStatus === 'success' ? 'bg-green-100 text-green-600' :
                  testStatus === 'error' ? 'bg-red-100 text-red-600' :
                  'bg-yellow-50 text-yellow-600 hover:bg-yellow-100'
                } disabled:opacity-50`}
              >
                {testStatus === 'testing' ? (
                  <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                ) : testStatus === 'success' ? (
                  <><CheckCircle2 size={18} /> {t.testSuccess}</>
                ) : testStatus === 'error' ? (
                  <><XCircle size={18} /> {t.testFailed}</>
                ) : (
                  t.testConnection
                )}
              </button>
            </div>
          </section>

          {/* Password Section */}
          <section className="bg-white/80 backdrop-blur-sm rounded-3xl p-5 shadow-sm border border-white/50">
            <div className="flex items-center gap-3 mb-5 text-gray-800 font-medium">
              <Lock size={20} className="text-purple-400" />
              {t.password}
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1.5 ml-1">{t.setPassword}</label>
              <input
                type="password"
                maxLength={4}
                value={pwd}
                onChange={(e) => setPwd(e.target.value.replace(/\D/g, ''))}
                className="w-full bg-gray-50/50 border border-gray-100 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-200 transition-all text-center tracking-[1em] font-mono"
                placeholder="••••"
              />
            </div>
          </section>

          {/* Privacy Section */}
          <section className="bg-white/80 backdrop-blur-sm rounded-3xl p-5 shadow-sm border border-white/50">
            <div className="flex items-center gap-3 mb-5 text-gray-800 font-medium">
              <ShieldCheck size={20} className="text-green-400" />
              {t.privacy}
            </div>
            <div className="flex items-center justify-between p-3 bg-gray-50/50 rounded-2xl border border-gray-100 mb-4">
              <div className="flex-1 pr-4">
                <div className="text-sm font-medium text-gray-700">{t.usageAccess}</div>
                <div className="text-[10px] text-gray-400 leading-tight mt-0.5">{t.usageAccessDesc}</div>
              </div>
              <button
                onClick={() => setUsageAccess(!hasUsageAccess)}
                className={`w-12 h-6 rounded-full transition-colors relative ${hasUsageAccess ? 'bg-green-400' : 'bg-gray-200'}`}
              >
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${hasUsageAccess ? 'left-7' : 'left-1'}`} />
              </button>
            </div>

            {/* Background Stability Guide */}
            <button
              onClick={() => {
                import('../utils/eventBus').then(({ globalEventBus, EVENTS }) => {
                  globalEventBus.publish(EVENTS.SHOW_PERMISSION_GUIDE);
                });
              }}
              className="w-full flex items-center justify-between p-4 bg-blue-50/50 rounded-2xl border border-blue-100 group active:scale-[0.98] transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center text-blue-500">
                  <ShieldCheck size={20} />
                </div>
                <div className="text-left">
                  <div className="text-sm font-bold text-blue-700">后台运行稳定性</div>
                  <div className="text-[10px] text-blue-400">适配国产系统，防止应用被杀</div>
                </div>
              </div>
              <ChevronRight size={18} className="text-blue-300 group-hover:translate-x-1 transition-transform" />
            </button>
          </section>

          {/* Backup & Restore Section */}
          <section className="bg-white/80 backdrop-blur-sm rounded-3xl p-5 shadow-sm border border-white/50">
            <div className="flex items-center gap-3 mb-5 text-gray-800 font-medium">
              <Database size={20} className="text-blue-500" />
              数据备份与恢复
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleExport}
                className="flex flex-col items-center gap-2 p-4 bg-blue-50/50 rounded-2xl border border-blue-100 active:scale-95 transition-all"
              >
                <Download size={24} className="text-blue-500" />
                <span className="text-xs font-bold text-blue-700">导出数据</span>
              </button>
              <button
                onClick={() => importInputRef.current?.click()}
                className="flex flex-col items-center gap-2 p-4 bg-green-50/50 rounded-2xl border border-green-100 active:scale-95 transition-all"
              >
                <Upload size={24} className="text-green-500" />
                <span className="text-xs font-bold text-green-700">导入数据</span>
                <input 
                  type="file" 
                  ref={importInputRef} 
                  onChange={handleImport} 
                  accept=".json" 
                  className="hidden" 
                />
              </button>
            </div>
            <p className="text-[10px] text-gray-400 mt-4 leading-relaxed px-1">
              * 导出功能会将您的世界书词条和角色设定保存为 JSON 文件。建议定期备份以防数据丢失。
            </p>
          </section>

          <button
            onClick={handleSave}
            className="w-full bg-[#faadac] text-white rounded-3xl py-4 font-bold text-lg flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-all mb-8 hover:bg-[#f99c9b]"
          >
            <Save size={20} />
            {saved ? t.saved : t.save}
          </button>
        </div>
      </div>
    </div>
  );
}
