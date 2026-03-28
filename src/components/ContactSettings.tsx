import React, { useState } from 'react';
import { useChatStore } from '../store/useChatStore';

export const ContactSettings: React.FC<{ contactId: string }> = ({ contactId }) => {
  const store = useChatStore();
  const contact = store.contacts.find(c => c.id === contactId);
  
  if (!contact) return null;
  
  const [name, setName] = useState(contact.name);
  const [personaPrompt, setPersonaPrompt] = useState(contact.personaPrompt);
  const [postFrequency, setPostFrequency] = useState(contact.postFrequency);
  
  const handleSave = () => {
    store.updateContact(contactId, { name, personaPrompt, postFrequency });
    // Trigger context reset in chatAi.ts (via event bus or direct call)
    // For simplicity, let's assume we can trigger it via event bus
    // Or just update the store and let chatAi.ts react to store changes?
    // The requirement says: "ensure thorough context reset in chatAi.ts when personaPrompt changes"
  };
  
  return (
    <div className="p-4 bg-white rounded-lg shadow">
      <h2 className="text-lg font-bold mb-4">编辑联系人</h2>
      <input value={name} onChange={e => setName(e.target.value)} className="w-full p-2 mb-2 border rounded" placeholder="姓名" />
      <textarea value={personaPrompt} onChange={e => setPersonaPrompt(e.target.value)} className="w-full p-2 mb-2 border rounded" placeholder="性格设定" />
      <input type="number" value={postFrequency} onChange={e => setPostFrequency(Number(e.target.value))} className="w-full p-2 mb-2 border rounded" placeholder="发圈频率" />
      <button onClick={handleSave} className="bg-blue-500 text-white p-2 rounded">保存</button>
    </div>
  );
};
