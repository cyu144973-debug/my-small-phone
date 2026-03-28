import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { useTranslation } from '../utils/i18n';
import { useMemoStore, Note } from '../store/useMemoStore';

import { AppHeader } from '../components/AppHeader';

export function MemoApp() {
  const { notes, addNote, updateNote, deleteNote } = useMemoStore();
  const [currentNoteId, setCurrentNoteId] = useState<string | null>(null);
  const t = useTranslation().memo;

  const currentNote = notes.find(n => n.id === currentNoteId);

  const handleAdd = () => {
    const id = Date.now().toString();
    addNote({
      title: t.newNote,
      content: '',
    });
    // The store adds it at the top, so it's the first one
    setCurrentNoteId(useMemoStore.getState().notes[0].id);
  };

  const handleDelete = (id: string) => {
    deleteNote(id);
    if (currentNoteId === id) setCurrentNoteId(null);
  };

  if (currentNote) {
    return (
      <div className="h-full w-full bg-transparent flex flex-col">
        <AppHeader title={t.title} onBack={() => setCurrentNoteId(null)}>
          <button onClick={() => handleDelete(currentNote.id)} className="text-red-400 p-2">
            <Trash2 size={18} />
          </button>
        </AppHeader>
        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4 scrollbar-hide">
          <input
            type="text"
            value={currentNote.title}
            onChange={(e) => updateNote(currentNote.id, { title: e.target.value })}
            className="text-2xl font-bold bg-transparent border-none focus:outline-none text-gray-800 placeholder-gray-300"
            placeholder={t.titlePlaceholder}
          />
          <div className="text-xs text-gray-400 font-medium">
            {format(currentNote.date, 'MMM dd, yyyy HH:mm')}
          </div>
          <textarea
            value={currentNote.content}
            onChange={(e) => updateNote(currentNote.id, { content: e.target.value })}
            className="flex-1 bg-transparent border-none focus:outline-none text-gray-700 resize-none leading-relaxed scrollbar-hide"
            placeholder={t.contentPlaceholder}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full bg-transparent flex flex-col">
      <AppHeader title={t.title}>
        <button onClick={handleAdd} className="text-yellow-600 p-2 bg-yellow-100 rounded-full">
          <Plus size={20} />
        </button>
      </AppHeader>
      <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-hide">
        {notes.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-gray-400">
            <p>{t.noMemos}</p>
            <p className="text-sm">{t.tapToCreate}</p>
          </div>
        ) : (
          notes.map((note) => (
            <div
              key={note.id}
              onClick={() => setCurrentNoteId(note.id)}
              className="bg-white/40 backdrop-blur-sm p-4 rounded-2xl shadow-sm border border-white/10 cursor-pointer active:scale-[0.98] transition-transform"
            >
              <h3 className="font-semibold text-gray-800 truncate">{note.title || t.untitled}</h3>
              <p className="text-sm text-gray-500 truncate mt-1">{note.content || t.noText}</p>
              <div className="text-xs text-gray-400 mt-3 font-medium">
                {format(note.date, 'MMM dd, yyyy')}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
