import React, { useState, useRef } from 'react';
import { useChatStore } from '../../store/useChatStore';
import { UserPlus, Users, MessageSquare, Image as ImageIcon, Pencil, Trash2 } from 'lucide-react';
import { useTranslation } from '../../utils/i18n';
import { ConfirmModal } from '../../components/ConfirmModal';

import { AppHeader } from '../../components/AppHeader';

export function Contacts({ onStartChat }: { onStartChat: (id: string) => void }) {
  const { contacts, addContact, updateContact, deleteContact, createChat, chats } = useChatStore();
  const [showAdd, setShowAdd] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [editingContactId, setEditingContactId] = useState<string | null>(null);
  const [showGroup, setShowGroup] = useState(false);
  const [name, setName] = useState('');
  const [persona, setPersona] = useState('');
  const [avatar, setAvatar] = useState('');
  const [selectedContacts, setSelectedContacts] = useState<string[]>([]);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const t = useTranslation().chat;
  
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const handleAdd = () => {
    if (!name.trim() || !persona.trim()) return;
    addContact({
      name,
      persona,
      avatar: avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${name}`
    });
    setShowAdd(false);
    resetForm();
  };

  const handleEdit = (contact: any) => {
    setEditingContactId(contact.id);
    setName(contact.name);
    setPersona(contact.persona);
    setAvatar(contact.avatar);
    setShowEdit(true);
  };

  const handleSaveEdit = () => {
    if (!editingContactId || !name.trim() || !persona.trim()) return;
    updateContact(editingContactId, {
      name,
      persona,
      personaPrompt: persona, // Ensure prompt is updated too
      avatar
    });
    setShowEdit(false);
    resetForm();
  };

  const resetForm = () => {
    setEditingContactId(null);
    setName('');
    setPersona('');
    setAvatar('');
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatar(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleStartChat = (contactId: string) => {
    const existingChat = chats.find(c => c.type === 'single' && c.participantIds.includes(contactId));
    if (existingChat) {
      onStartChat(existingChat.id);
    } else {
      const newChatId = createChat([contactId], 'single');
      onStartChat(newChatId);
    }
  };

  const handleCreateGroup = () => {
    if (selectedContacts.length < 2) return;
    const newChatId = createChat(selectedContacts, 'group', t.createGroup);
    setShowGroup(false);
    setSelectedContacts([]);
    onStartChat(newChatId);
  };

  return (
    <div className="flex flex-col h-full bg-transparent">
      <AppHeader title={t.contacts}>
        <button onClick={() => setShowGroup(true)} className="text-gray-600 p-2"><Users size={20} /></button>
        <button onClick={() => { resetForm(); setShowAdd(true); }} className="text-gray-600 p-2"><UserPlus size={20} /></button>
      </AppHeader>

      <div className="flex-1 overflow-y-auto no-scrollbar bg-transparent">
        {contacts.map(contact => (
          <div key={contact.id} className="flex items-center p-3 border-b border-white/10 group bg-white/40 backdrop-blur-sm mx-2 my-1 rounded-2xl">
            <img src={contact.avatar} className="w-10 h-10 rounded-xl object-cover" alt={contact.name} />
            <div className="ml-3 flex-1 min-w-0">
              <div className="flex items-center gap-1">
                <h3 className="font-medium text-gray-900 truncate">{contact.name}</h3>
                {contact.isSpecialCare && <span className="text-pink-400 text-xs shrink-0">❤️</span>}
                {contact.isBlocked && <span className="text-[10px] px-1 bg-red-100 text-red-500 rounded shrink-0">已拉黑</span>}
                {contact.blockedByUser && (contact.blockExpiresAt || 0) > Date.now() && <span className="text-[10px] px-1 bg-red-100 text-red-500 rounded shrink-0">被拉黑</span>}
              </div>
              <p className="text-xs text-gray-500 line-clamp-2 overflow-hidden break-all">
                {contact.persona}
              </p>
            </div>
            <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 ml-2">
              <button 
                onClick={() => handleStartChat(contact.id)}
                className="p-2 bg-green-50 text-green-600 rounded-full"
              >
                <MessageSquare size={16} />
              </button>
              <button 
                onClick={() => handleEdit(contact)}
                className="p-2 bg-blue-50 text-blue-600 rounded-full"
              >
                <Pencil size={16} />
              </button>
              <button 
                onClick={() => setDeleteConfirmId(contact.id)}
                className="p-2 bg-red-50 text-red-600 rounded-full"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <ConfirmModal
        isOpen={!!deleteConfirmId}
        title="确认删除联系人？"
        message="删除后将无法找回该联系人，确定要断开这段缘分吗？"
        confirmText="确定删除"
        cancelText="留着吧"
        onConfirm={() => deleteConfirmId && deleteContact(deleteConfirmId)}
        onCancel={() => setDeleteConfirmId(null)}
        variant="cyan"
      />

      {(showAdd || showEdit) && (
        <div className="absolute inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white/80 backdrop-blur-md rounded-2xl p-6 w-full max-w-sm border border-white/20 shadow-xl">
            <h2 className="text-lg font-bold mb-4 text-gray-800">{showEdit ? "编辑角色" : t.addRole}</h2>
            <input 
              value={name} onChange={e => setName(e.target.value)}
              placeholder={t.nickname} className="w-full bg-white/50 border border-gray-200 rounded-lg p-2 mb-3 focus:outline-none focus:border-green-500"
            />
            <textarea 
              value={persona} onChange={e => setPersona(e.target.value)}
              placeholder={t.persona} className="w-full bg-white/50 border border-gray-200 rounded-lg p-2 mb-3 h-24 resize-none focus:outline-none focus:border-green-500"
            />
            <div className="flex items-center gap-3 mb-4">
              <div 
                className="w-12 h-12 rounded-xl bg-white/50 flex items-center justify-center cursor-pointer overflow-hidden shrink-0 border border-gray-200"
                onClick={() => avatarInputRef.current?.click()}
              >
                {avatar ? (
                  <img src={avatar} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <ImageIcon size={20} className="text-gray-400" />
                )}
              </div>
              <input 
                type="file" 
                ref={avatarInputRef} 
                onChange={handleAvatarUpload} 
                accept="image/*" 
                className="hidden" 
              />
              <div className="flex-1">
                <input 
                  value={avatar} onChange={e => setAvatar(e.target.value)}
                  placeholder={t.avatarUrl} className="w-full bg-white/50 border border-gray-200 rounded-lg p-2 text-sm focus:outline-none focus:border-green-500"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <button onClick={() => { setShowAdd(false); setShowEdit(false); resetForm(); }} className="px-4 py-2 text-gray-500 hover:text-gray-700">{t.cancel}</button>
              <button 
                onClick={showEdit ? handleSaveEdit : handleAdd} 
                className="px-4 py-2 bg-green-500 text-white rounded-lg shadow-sm active:scale-95 transition-transform"
              >
                {showEdit ? "保存" : t.add}
              </button>
            </div>
          </div>
        </div>
      )}

      {showGroup && (
        <div className="absolute inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white/80 backdrop-blur-md rounded-2xl p-6 w-full max-w-sm border border-white/20 shadow-xl">
            <h2 className="text-lg font-bold mb-4 text-gray-800">{t.createGroup}</h2>
            <div className="max-h-60 overflow-y-auto no-scrollbar mb-4 border border-gray-200 rounded-lg p-2 bg-white/50">
              {contacts.map(c => (
                <label key={c.id} className="flex items-center gap-3 p-2 hover:bg-white/40 rounded-xl transition-colors cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={selectedContacts.includes(c.id)}
                    onChange={(e) => {
                      if (e.target.checked) setSelectedContacts([...selectedContacts, c.id]);
                      else setSelectedContacts(selectedContacts.filter(id => id !== c.id));
                    }}
                    className="w-4 h-4 text-green-500 rounded focus:ring-green-500"
                  />
                  <img src={c.avatar} className="w-8 h-8 rounded-lg object-cover" />
                  <span className="text-gray-700">{c.name}</span>
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowGroup(false)} className="px-4 py-2 text-gray-500 hover:text-gray-700">{t.cancel}</button>
              <button 
                onClick={handleCreateGroup} 
                disabled={selectedContacts.length < 2}
                className="px-4 py-2 bg-green-500 text-white rounded-lg disabled:opacity-50 shadow-sm active:scale-95 transition-transform"
              >
                {t.create} ({selectedContacts.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
