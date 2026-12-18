import React, { useState } from 'react';
import {
  Monitor, Clipboard, FolderOpen,
  Settings, Maximize, Minimize, X, Signal, Gauge,
} from 'lucide-react';

export default function Toolbar({ sessionId, connectionStatus, quality, stats, onDisconnect, onQualityChange }) {
  const [expanded, setExpanded] = useState(true);

  const [panel, setPanel] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const connected = connectionStatus === 'connected';
  const trigger = React.useRef(null);
  const details = React.useId();
  const fullscreen = document.fullscreenEnabled && document.documentElement.requestFullscreen && document.exitFullscreen;
  const unavailable = {
    Monitors: 'Switching displays is unavailable. This client cannot select a host monitor.',
    Clipboard: 'Clipboard sync is unavailable. Copy and paste stays on your device.',
    Files: 'Direct transfer is unavailable. Use Files on the dashboard for server uploads.',
  };
  React.useEffect(() => {
    setPanel('');
    setError('');
  }, [sessionId, connectionStatus]);

  function toggle(event, name) {
    trigger.current = event.currentTarget;
    setError('');
    setPanel(panel === name ? '' : name);
  }

  async function changeFullscreen() {
    setBusy(true);
    setError('');
    setPanel('');
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setError('Fullscreen could not change. Check your browser permissions.');
    } finally {
      setBusy(false);
    }
  }

  const statusColors = {
    connected: 'bg-green-500',
    connecting: 'bg-yellow-500 animate-pulse',
    disconnected: 'bg-dark-500',
    error: 'bg-red-500',
  };

  if (!expanded) {
    return (
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20">
        <button
          onClick={() => setExpanded(true)}
          className="px-4 py-2 bg-dark-800/90 backdrop-blur border border-dark-600 rounded-full text-dark-300 text-sm hover:bg-dark-700 flex items-center gap-2"
        >
          <span className={`w-2 h-2 rounded-full ${statusColors[connectionStatus]}`} />
          Show Toolbar
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-14 bg-dark-800/95 backdrop-blur border-b border-dark-700 flex items-center justify-between px-4 z-20">
      {/* Left: Session info */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${statusColors[connectionStatus]}`} />
          <span className="text-sm text-dark-300">{sessionId?.slice(0, 8)}...</span>
        </div>

        {/* Stats */}
        {connectionStatus === 'connected' && (
          <div className="flex items-center gap-4 text-xs text-dark-400 ml-4">
            <span className="flex items-center gap-1">
              <Gauge className="w-3 h-3" />
              {stats.framesPerSecond || '--'} FPS
            </span>
            <span className="flex items-center gap-1">
              <Signal className="w-3 h-3" />
              {stats.roundTripTime ? `${Math.round(stats.roundTripTime * 1000)}ms` : '--'}
            </span>
          </div>
        )}
      </div>

      <div className="relative flex items-center gap-1"
        onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setPanel(''); }}
        onKeyDown={e => {
          if (panel && e.key === 'Escape') {
            setPanel('');
            trigger.current?.focus();
          }
        }}>
        {[[Monitor, 'Monitors'], [Clipboard, 'Clipboard'], [FolderOpen, 'Files'], [Settings, 'Quality']].map(([icon, name]) => (
          <ToolbarButton key={name} icon={icon} label={name}
            hint={name !== 'Quality' ? 'Unavailable' : connected ? 'Preference' : 'Offline'}
            disabled={name === 'Quality' && (!connected || !onQualityChange)}
            aria-expanded={panel === name} aria-controls={panel === name ? details : undefined}
            onClick={event => toggle(event, name)} />
        ))}
        {panel && <div id={details} className="absolute top-full left-0 mt-1 w-64 rounded-lg bg-dark-800 p-3 text-sm text-white">
          {panel === 'Quality' ? <>
            <p>Preferred quality. The host does not confirm stream changes.</p>
            {['adaptive', 'low', 'medium', 'high'].map(q => (
              <button key={q} aria-pressed={quality === q}
                className="block w-full rounded p-2 text-left hover:bg-dark-700 aria-pressed:bg-primary-600"
                onClick={() => {
                  try {
                    onQualityChange(q);
                    setPanel('');
                    trigger.current?.focus();
                  } catch { setError('Could not change quality. Try again.'); }
                }}>{q.charAt(0).toUpperCase() + q.slice(1)}</button>
            ))}
          </> : <p role="status">{unavailable[panel]}</p>}
        </div>}
        <ToolbarButton icon={Maximize} label="Fullscreen" disabled={!fullscreen || busy}
          hint={!fullscreen ? 'Unavailable' : busy ? 'Changing' : ''} onClick={changeFullscreen} />
        {error && <p role="alert" className="absolute top-full right-0 bg-dark-800 p-2 text-white">{error}</p>}
      </div>

      {/* Right: Close */}
      <div className="flex items-center gap-2">
        <button aria-label="Hide toolbar" onClick={() => { setPanel(''); setExpanded(false); }} className="p-1.5 text-dark-400 hover:text-dark-200 rounded">
          <Minimize className="w-4 h-4" />
        </button>
        <button onClick={onDisconnect} className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-sm rounded-lg flex items-center gap-1.5 transition-colors">
          <X className="w-3.5 h-3.5" /> Disconnect
        </button>
      </div>
    </div>
  );
}

function ToolbarButton({ icon: Icon, label, hint, ...props }) {
  return (
    <button
      {...props}
      className="flex flex-col items-center gap-0.5 px-3 py-1 text-dark-400 hover:text-dark-200 rounded-lg hover:bg-dark-700/50 transition-colors"
      title={label}
    >
      <Icon className="w-4 h-4" />
      <span className="text-[10px]">{label}{hint && <span className="block">{hint}</span>}</span>
    </button>
  );
}
