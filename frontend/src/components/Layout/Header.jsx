import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useAuthStore } from '../../store/authStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useNotificationStore } from '../../store/notificationStore';
import { Bell, Search, Settings, LogOut, User, Monitor, Shield, Palette, Volume2, X, Check, Trash2 } from 'lucide-react';

// ─── Hooks ──────────────────────────────────────────────────

function useClickOutside(ref, handler) {
  const savedHandler = useRef(handler);
  savedHandler.current = handler;

  useEffect(() => {
    const listener = (e) => {
      if (!ref.current || ref.current.contains(e.target)) return;
      savedHandler.current();
    };
    document.addEventListener('mousedown', listener);
    return () => document.removeEventListener('mousedown', listener);
  }, [ref]);
}

function useAudioDevices() {
  const [devices, setDevices] = useState([]);

  useEffect(() => {
    async function enumerate() {
      try {
        // Need a brief getUserMedia to trigger permission prompt for device labels
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());

        const allDevices = await navigator.mediaDevices.enumerateDevices();
        setDevices(allDevices.filter((d) => d.kind === 'audioinput'));
      } catch {
        setDevices([]);
      }
    }
    enumerate();
  }, []);

  return devices;
}

// ─── Notifications Panel ────────────────────────────────────

function NotificationsPanel({ onClose }) {
  const panelRef = useRef(null);
  useClickOutside(panelRef, onClose);

  const { notifications, markAsRead, markAllAsRead, dismiss } = useNotificationStore();
  const unreadCount = notifications.filter((n) => n.unread).length;
  const [expandedId, setExpandedId] = useState(null);

  const formatTime = (iso) => {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  const handleClick = (n) => {
    if (n.unread) markAsRead(n.id);
    setExpandedId((prev) => (prev === n.id ? null : n.id));
  };

  return (
    <div ref={panelRef} className="absolute right-0 top-full mt-2 w-80 bg-dark-800 border border-dark-700 rounded-xl shadow-2xl z-50 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-dark-700">
        <h3 className="text-sm font-semibold text-white">
          Notifications{unreadCount > 0 && <span className="ml-1.5 text-xs text-primary-400">({unreadCount})</span>}
        </h3>
        <button onClick={onClose} className="text-dark-400 hover:text-white">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="max-h-80 overflow-y-auto">
        {notifications.length === 0 ? (
          <div className="px-4 py-8 text-center text-dark-500 text-sm">No notifications</div>
        ) : (
          notifications.map((n) => {
            const isExpanded = expandedId === n.id;
            return (
              <div
                key={n.id}
                onClick={() => handleClick(n)}
                className={`group border-b border-dark-700/50 cursor-pointer transition-colors ${
                  isExpanded ? 'bg-dark-700/40' : n.unread ? 'bg-primary-500/5 hover:bg-dark-700/30' : 'hover:bg-dark-700/30'
                }`}
              >
                {/* Collapsed row */}
                <div className="flex items-start gap-3 px-4 py-3">
                  <span className={`mt-1.5 w-2 h-2 rounded-full flex-shrink-0 ${n.unread ? 'bg-primary-500' : 'bg-dark-600'}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className={`text-sm font-medium ${isExpanded ? 'text-white' : 'text-dark-200'} ${isExpanded ? '' : 'truncate'}`}>{n.title}</p>
                      <div className="flex items-center gap-1 ml-2 flex-shrink-0">
                        <span className="text-xs text-dark-500">{formatTime(n.time)}</span>
                        <button
                          onClick={(e) => { e.stopPropagation(); dismiss(n.id); }}
                          className="opacity-0 group-hover:opacity-100 text-dark-500 hover:text-red-400 transition-opacity p-0.5"
                          title="Dismiss"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    {!isExpanded && (
                      <p className="text-xs text-dark-400 mt-0.5 truncate">{n.message}</p>
                    )}
                  </div>
                </div>

                {/* Expanded detail */}
                {isExpanded && (
                  <div className="px-4 pb-3 pl-9">
                    <p className="text-sm text-dark-300 leading-relaxed">{n.message}</p>
                    <div className="flex items-center gap-3 mt-2">
                      <button
                        onClick={(e) => { e.stopPropagation(); dismiss(n.id); }}
                        className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" /> Dismiss
                      </button>
                      {n.unread && (
                        <button
                          onClick={(e) => { e.stopPropagation(); markAsRead(n.id); }}
                          className="text-xs text-primary-400 hover:text-primary-300 flex items-center gap-1"
                        >
                          <Check className="w-3 h-3" /> Mark as read
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {notifications.length > 0 && (
        <div className="px-4 py-2 border-t border-dark-700">
          <button
            onClick={markAllAsRead}
            disabled={unreadCount === 0}
            className={`text-xs w-full text-center flex items-center justify-center gap-1 ${unreadCount > 0 ? 'text-primary-400 hover:text-primary-300' : 'text-dark-600 cursor-default'}`}
          >
            <Check className="w-3 h-3" /> Mark all as read
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Settings Panel ─────────────────────────────────────────

function SettingsPanel({ onClose }) {
  const panelRef = useRef(null);
  useClickOutside(panelRef, onClose);

  const settings = useSettingsStore();
  const audioDevices = useAudioDevices();
  const [saved, setSaved] = useState(false);

  const handleUpdate = useCallback((key, value) => {
    settings.update(key, value);
    setSaved(true);
    const timer = setTimeout(() => setSaved(false), 1500);
    return () => clearTimeout(timer);
  }, [settings]);

  // Apply theme to document
  useEffect(() => {
    const root = document.documentElement;
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

    if (settings.theme === 'light' || (settings.theme === 'system' && !prefersDark)) {
      root.classList.add('light-theme');
    } else {
      root.classList.remove('light-theme');
    }
  }, [settings.theme]);

  return (
    <div ref={panelRef} className="absolute right-0 top-full mt-2 w-80 bg-dark-800 border border-dark-700 rounded-xl shadow-2xl z-50 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-dark-700">
        <h3 className="text-sm font-semibold text-white">Settings</h3>
        <div className="flex items-center gap-2">
          {saved && (
            <span className="text-xs text-green-400 flex items-center gap-1">
              <Check className="w-3 h-3" /> Saved
            </span>
          )}
          <button onClick={onClose} className="text-dark-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="max-h-96 overflow-y-auto p-4 space-y-4">
        {/* Video Quality */}
        <div>
          <label className="flex items-center gap-2 text-xs font-medium text-dark-300 mb-1.5">
            <Monitor className="w-3.5 h-3.5" /> Video Quality
          </label>
          <select
            value={settings.videoQuality}
            onChange={(e) => handleUpdate('videoQuality', e.target.value)}
            className="w-full px-3 py-1.5 bg-dark-700 border border-dark-600 rounded-lg text-sm text-dark-200 focus:outline-none focus:border-primary-500"
          >
            <option value="low">Low (360p)</option>
            <option value="medium">Medium (720p)</option>
            <option value="high">High (1080p)</option>
            <option value="adaptive">Adaptive</option>
          </select>
        </div>

        {/* Audio Input */}
        <div>
          <label className="flex items-center gap-2 text-xs font-medium text-dark-300 mb-1.5">
            <Volume2 className="w-3.5 h-3.5" /> Audio Device
          </label>
          <select
            value={settings.audioInput}
            onChange={(e) => handleUpdate('audioInput', e.target.value)}
            className="w-full px-3 py-1.5 bg-dark-700 border border-dark-600 rounded-lg text-sm text-dark-200 focus:outline-none focus:border-primary-500"
          >
            <option value="default">System Default</option>
            {audioDevices.map((d) => (
              <option key={d.deviceId} value={d.deviceId}>
                {d.label || `Microphone (${d.deviceId.slice(0, 8)}...)`}
              </option>
            ))}
          </select>
        </div>

        {/* Theme */}
        <div>
          <label className="flex items-center gap-2 text-xs font-medium text-dark-300 mb-1.5">
            <Palette className="w-3.5 h-3.5" /> Theme
          </label>
          <select
            value={settings.theme}
            onChange={(e) => handleUpdate('theme', e.target.value)}
            className="w-full px-3 py-1.5 bg-dark-700 border border-dark-600 rounded-lg text-sm text-dark-200 focus:outline-none focus:border-primary-500"
          >
            <option value="dark">Dark</option>
            <option value="light">Light</option>
            <option value="system">System</option>
          </select>
        </div>

        {/* Toggles */}
        <div className="space-y-3 pt-1">
          <ToggleSetting
            icon={Bell}
            label="Push Notifications"
            checked={settings.notifications}
            onChange={(v) => handleUpdate('notifications', v)}
          />
          <ToggleSetting
            icon={Volume2}
            label="Sound Effects"
            checked={settings.sounds}
            onChange={(v) => handleUpdate('sounds', v)}
          />
          <ToggleSetting
            icon={Shield}
            label="Auto-Connect on Launch"
            checked={settings.autoConnect}
            onChange={(v) => handleUpdate('autoConnect', v)}
          />
        </div>
      </div>
    </div>
  );
}

function ToggleSetting({ icon: Icon, label, checked, onChange }) {
  return (
    <div className="flex items-center justify-between">
      <label className="flex items-center gap-2 text-sm text-dark-300">
        <Icon className="w-3.5 h-3.5" /> {label}
      </label>
      <button
        onClick={() => onChange(!checked)}
        className={`w-9 h-5 rounded-full transition-colors flex items-center ${checked ? 'bg-primary-600' : 'bg-dark-600'}`}
      >
        <span className={`w-3.5 h-3.5 bg-white rounded-full shadow transition-transform ${checked ? 'translate-x-[18px]' : 'translate-x-[3px]'}`} />
      </button>
    </div>
  );
}

// ─── Header ─────────────────────────────────────────────────

export default function Header() {
  const { user, logout } = useAuthStore();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const notifications = useNotificationStore((s) => s.notifications);
  const unreadCount = notifications.filter((n) => n.unread).length;

  const toggleNotifications = () => {
    setShowNotifications((v) => !v);
    setShowSettings(false);
  };

  const toggleSettings = () => {
    setShowSettings((v) => !v);
    setShowNotifications(false);
  };

  return (
    <header className="h-16 bg-dark-800 border-b border-dark-700 flex items-center justify-between px-3 md:px-6">
      <span className="text-sm font-semibold text-white md:hidden">RemoteConnect</span>
      <span className="hidden md:block" />
      {/* Right side */}
      <div className="flex items-center gap-4">
        {/* Notifications */}
        <div className="relative">
          <button
            onClick={toggleNotifications}
            className={`relative p-2 rounded-lg transition-colors ${showNotifications ? 'text-primary-400 bg-dark-700' : 'text-dark-400 hover:text-dark-200 hover:bg-dark-700'}`}
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-primary-500 rounded-full" />
            )}
          </button>
          {showNotifications && <NotificationsPanel onClose={() => setShowNotifications(false)} />}
        </div>

        {/* Settings */}
        <div className="relative">
          <button
            onClick={toggleSettings}
            className={`p-2 rounded-lg transition-colors ${showSettings ? 'text-primary-400 bg-dark-700' : 'text-dark-400 hover:text-dark-200 hover:bg-dark-700'}`}
          >
            <Settings className="w-5 h-5" />
          </button>
          {showSettings && <SettingsPanel onClose={() => setShowSettings(false)} />}
        </div>

        {/* User menu */}
        <div className="flex items-center gap-3 pl-4 border-l border-dark-700">
          <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center">
            <User className="w-4 h-4 text-white" />
          </div>
          <div className="hidden md:block text-sm">
            <p className="text-dark-200 font-medium">{user?.firstName} {user?.lastName}</p>
            <p className="text-dark-400 text-xs">{user?.role}</p>
          </div>
          <button
            onClick={logout}
            className="p-2 text-dark-400 hover:text-red-400 rounded-lg hover:bg-dark-700"
            title="Logout"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
