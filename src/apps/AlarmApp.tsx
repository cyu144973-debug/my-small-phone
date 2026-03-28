import { useState, useEffect } from 'react';
import { Plus, Bell, Trash2, VolumeX, Play } from 'lucide-react';
import { useTranslation } from '../utils/i18n';
import { usePhoneStore } from '../store/usePhoneStore';
import { globalEventBus, EVENTS } from '../utils/eventBus';

interface Alarm {
  id: string;
  time: string;
  label: string;
  enabled: boolean;
}

import { AppHeader } from '../components/AppHeader';

export function AlarmApp() {
  const t = useTranslation().alarm;
  const { alarms, toggleAlarm, deleteAlarm, addAlarm, updateAlarm } = usePhoneStore();
  const [isRinging, setIsRinging] = useState(false);
  const [editingAlarm, setEditingAlarm] = useState<Alarm | null>(null);

  const handleAddAlarm = () => {
    addAlarm({
      time: '12:00',
      label: t.newAlarm,
      enabled: true,
    });
  };

  const startTestAlarm = () => {
    setIsRinging(true);
    globalEventBus.publish(EVENTS.PLAY_SOUND, 'alarm_long');
  };

  const stopAlarm = () => {
    setIsRinging(false);
    globalEventBus.publish(EVENTS.STOP_SOUND, 'alarm_long');
  };

  return (
    <div className="h-full w-full bg-transparent text-gray-800 flex flex-col">
      <AppHeader title={t.title}>
        <div className="flex items-center gap-2">
          <button onClick={startTestAlarm} className="p-2 text-blue-500" title="Test Alarm">
            <Play size={20} />
          </button>
          <button onClick={handleAddAlarm} className="p-2 text-pink-500">
            <Plus size={24} />
          </button>
        </div>
      </AppHeader>

      {/* Ringing Modal */}
      {isRinging && (
        <div className="absolute inset-0 z-50 bg-pink-100/90 backdrop-blur-md flex flex-col items-center justify-center gap-8">
          <div className="text-6xl animate-bounce">⏰</div>
          <h2 className="text-3xl font-bold text-pink-600">闹钟响起！</h2>
          <div className="flex gap-4">
            <button onClick={stopAlarm} className="px-8 py-4 bg-pink-500 text-white rounded-full text-xl font-bold shadow-lg">停止</button>
            <button onClick={stopAlarm} className="px-8 py-4 bg-gray-300 text-gray-700 rounded-full text-xl font-bold shadow-lg">稍后</button>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editingAlarm && (
        <div className="absolute inset-0 z-40 bg-black/20 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-xl">
            <h3 className="text-xl font-bold mb-4">编辑闹钟</h3>
            <input 
              type="time" 
              value={editingAlarm.time} 
              onChange={e => setEditingAlarm({...editingAlarm, time: e.target.value})}
              className="w-full p-3 text-2xl border rounded-xl mb-4"
            />
            <input 
              type="text" 
              value={editingAlarm.label} 
              onChange={e => setEditingAlarm({...editingAlarm, label: e.target.value})}
              className="w-full p-3 border rounded-xl mb-6"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setEditingAlarm(null)} className="px-4 py-2 text-gray-500">取消</button>
              <button onClick={() => { updateAlarm(editingAlarm.id, editingAlarm); setEditingAlarm(null); }} className="px-4 py-2 bg-pink-500 text-white rounded-xl">保存</button>
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto no-scrollbar px-4 space-y-4 pt-4">
        {alarms.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-gray-500 gap-2">
            <Bell size={48} className="opacity-50" />
            <p>{t.noAlarms}</p>
          </div>
        ) : (
          alarms.map((alarm) => (
            <div
              key={alarm.id}
              className="bg-white/40 backdrop-blur-sm rounded-3xl p-5 flex items-center justify-between border border-white/20 shadow-sm"
            >
              <div onClick={() => setEditingAlarm(alarm)} className="cursor-pointer">
                <div className={`text-5xl font-light tracking-tighter ${alarm.enabled ? 'text-gray-800' : 'text-gray-400'}`}>
                  {alarm.time}
                </div>
                <div className={`text-sm mt-1 font-medium ${alarm.enabled ? 'text-gray-600' : 'text-gray-400'}`}>
                  {alarm.label}
                </div>
                <div className="text-[10px] text-gray-400 mt-1">点击修改时间</div>
              </div>
              <div className="flex items-center gap-4">
                <button
                  onClick={() => deleteAlarm(alarm.id)}
                  className="text-red-400 hover:text-red-500 p-2 transition-colors"
                >
                  <Trash2 size={20} />
                </button>
                <button
                  onClick={() => toggleAlarm(alarm.id)}
                  className={`w-12 h-7 rounded-full relative transition-colors ${
                    alarm.enabled ? 'bg-pink-400' : 'bg-gray-300'
                  }`}
                >
                  <div
                    className={`w-6 h-6 rounded-full bg-white absolute top-0.5 transition-transform ${
                      alarm.enabled ? 'translate-x-5.5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
