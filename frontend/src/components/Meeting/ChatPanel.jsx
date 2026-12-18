import React, { useState, useRef, useEffect } from 'react';
import { Send, X } from 'lucide-react';

export default function ChatPanel({ messages, onSend, onClose, userId, saved, onEdit }) {
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState('');
  const term = search.trim().toLowerCase();
  const visible = term ? messages.filter(msg =>
    [msg.message, msg.displayName].some(value => String(value || '').toLowerCase().includes(term))) : messages;
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (input.trim()) {
      if (editing) onEdit(editing, input.trim());
      else onSend(input.trim());
      setEditing(null);
      setInput('');
    }
  };

  return (
    <div className="flex flex-col h-full bg-dark-800">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-dark-700">
        <h3 className="text-sm font-medium text-white">Chat</h3>
        <button aria-label="Close chat" onClick={onClose} className="text-dark-400 hover:text-white">
          <X className="w-4 h-4" />
        </button>
      </div>

      <input type="search" value={search} onChange={e => setSearch(e.target.value)}
        placeholder="Search this chat" aria-label="Search this chat"
        className="mx-3 mt-3 rounded-lg bg-dark-700 p-2 text-sm text-white" />
      {term && !visible.length && <p role="status" className="p-3 text-sm">No matching messages.</p>}
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && (
          <p className="text-dark-500 text-sm text-center mt-8">No messages yet</p>
        )}

        {visible.map((msg) => (
          <div key={msg.id} className="group">
            <div className="flex items-baseline gap-2 mb-0.5">
              <span className="text-xs font-medium text-primary-400">{msg.displayName}</span>
              <span className="text-xs text-dark-500">
                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
            <p className="text-sm text-dark-200 break-words">{msg.message}</p>
            {Boolean(msg.edited) && <span className="text-xs text-dark-400">Edited </span>}
            {saved && msg.userId === userId && <button className="text-xs text-primary-400" onClick={() => {
              setEditing(msg.id); setInput(msg.message);
            }}>Edit message</button>}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {editing && <button onClick={() => { setInput(''); setEditing(null); }}>Cancel edit</button>}
      {/* Input */}
      <form onSubmit={handleSubmit} className="p-3 border-t border-dark-700">
        <div className="flex gap-2">
          <input
            type="text"
            maxLength={4000} value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 px-3 py-2 bg-dark-700 border border-dark-600 rounded-lg text-sm text-white placeholder-dark-400 focus:outline-none focus:border-primary-500"
          />
          <button
            aria-label="Send message" type="submit"
            disabled={!input.trim()}
            className="p-2 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white rounded-lg transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
