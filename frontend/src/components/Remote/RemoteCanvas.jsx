import React, { useRef, useEffect, useCallback } from 'react';

/**
 * RemoteCanvas - Displays the remote desktop stream and captures input events
 * Renders the WebRTC video stream and forwards keyboard/mouse events to the host
 */
export default function RemoteCanvas({ videoRef, onInput, isConnected }) {
  const containerRef = useRef(null);
  const scaleRef = useRef({ x: 1, y: 1 });

  // Calculate scale between canvas and remote screen
  const updateScale = useCallback(() => {
    if (!videoRef?.current || !containerRef.current) return;
    const video = videoRef.current;
    const container = containerRef.current;

    if (video.videoWidth && video.videoHeight) {
      scaleRef.current = {
        x: video.videoWidth / container.clientWidth,
        y: video.videoHeight / container.clientHeight,
      };
    }
  }, [videoRef]);

  useEffect(() => {
    const handleResize = () => updateScale();
    window.addEventListener('resize', handleResize);

    const video = videoRef?.current;
    if (video) {
      video.addEventListener('loadedmetadata', updateScale);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      if (video) video.removeEventListener('loadedmetadata', updateScale);
    };
  }, [videoRef, updateScale]);

  // Mouse event handlers
  const getScaledPos = useCallback((e) => {
    const rect = containerRef.current.getBoundingClientRect();
    return {
      x: Math.round((e.clientX - rect.left) * scaleRef.current.x),
      y: Math.round((e.clientY - rect.top) * scaleRef.current.y),
    };
  }, []);

  const handleMouseMove = useCallback((e) => {
    if (!isConnected) return;
    const pos = getScaledPos(e);
    onInput({ type: 'mousemove', ...pos });
  }, [isConnected, onInput, getScaledPos]);

  const handleMouseDown = useCallback((e) => {
    if (!isConnected) return;
    e.preventDefault();
    containerRef.current?.focus({ preventScroll: true });
    const pos = getScaledPos(e);
    const button = ['left', 'middle', 'right'][e.button] || 'left';
    onInput({ type: 'mousedown', ...pos, button });
  }, [isConnected, onInput, getScaledPos]);

  const handleMouseUp = useCallback((e) => {
    if (!isConnected) return;
    const pos = getScaledPos(e);
    const button = ['left', 'middle', 'right'][e.button] || 'left';
    onInput({ type: 'mouseup', ...pos, button });
  }, [isConnected, onInput, getScaledPos]);

  const handleWheel = useCallback((e) => {
    if (!isConnected) return;
    e.preventDefault();
    onInput({ type: 'scroll', deltaX: e.deltaX, deltaY: e.deltaY });
  }, [isConnected, onInput]);

  const handleContextMenu = useCallback((e) => {
    e.preventDefault();
  }, []);

  // Keyboard event handlers
  useEffect(() => {
    if (!isConnected) return;

    const handleKeyDown = (e) => {
      if (!containerRef.current?.contains(e.target) || e.key === 'Tab') return;
      e.preventDefault();
      const modifiers = [];
      if (e.ctrlKey) modifiers.push('control');
      if (e.shiftKey) modifiers.push('shift');
      if (e.altKey) modifiers.push('alt');
      if (e.metaKey) modifiers.push('command');

      onInput({ type: 'keydown', key: e.key, code: e.code, modifiers });
    };

    const handleKeyUp = (e) => {
      if (!containerRef.current?.contains(e.target) || e.key === 'Tab') return;
      e.preventDefault();
      onInput({ type: 'keyup', key: e.key, code: e.code });
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [isConnected, onInput]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full relative select-none"
      onMouseMove={handleMouseMove}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onWheel={handleWheel}
      onContextMenu={handleContextMenu}
      tabIndex={0}
    >
      <video
        ref={videoRef}
        autoPlay
        playsInline
        className="w-full h-full object-contain bg-black"
      />
    </div>
  );
}
