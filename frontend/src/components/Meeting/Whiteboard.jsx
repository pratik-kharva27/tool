import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Pencil, Square, Circle, Type, Eraser, Trash2, X, Palette } from 'lucide-react';

const TOOLS = [
  { id: 'pen', icon: Pencil, label: 'Pen' },
  { id: 'rectangle', icon: Square, label: 'Rectangle' },
  { id: 'circle', icon: Circle, label: 'Circle' },
  { id: 'text', icon: Type, label: 'Text' },
  { id: 'eraser', icon: Eraser, label: 'Eraser' },
];

const COLORS = ['#ffffff', '#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#ec4899'];

export default function Whiteboard({ socket, roomId, onClose }) {
  const canvasRef = useRef(null);
  const ctxRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [tool, setTool] = useState('pen');
  const [color, setColor] = useState('#ffffff');
  const [lineWidth, setLineWidth] = useState(3);
  const [startPos, setStartPos] = useState(null);
  const drawingsRef = useRef([]);

  // Initialize canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.width = canvas.parentElement.clientWidth;
    canvas.height = canvas.parentElement.clientHeight - 60;

    const ctx = canvas.getContext('2d');
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctxRef.current = ctx;
  }, []);

  // Receive remote drawings
  useEffect(() => {
    if (!socket) return;

    socket.on('whiteboard:draw', ({ drawData }) => {
      applyDraw(drawData);
    });

    socket.on('whiteboard:clear', () => {
      clearCanvas();
    });

    return () => {
      socket.off('whiteboard:draw');
      socket.off('whiteboard:clear');
    };
  }, [socket]);

  const applyDraw = useCallback((data) => {
    const ctx = ctxRef.current;
    if (!ctx) return;

    ctx.strokeStyle = data.color;
    ctx.lineWidth = data.lineWidth;

    if (data.type === 'path') {
      ctx.beginPath();
      data.points.forEach((point, i) => {
        if (i === 0) ctx.moveTo(point.x, point.y);
        else ctx.lineTo(point.x, point.y);
      });
      ctx.stroke();
    } else if (data.type === 'rectangle') {
      ctx.strokeRect(data.x, data.y, data.width, data.height);
    } else if (data.type === 'circle') {
      ctx.beginPath();
      ctx.arc(data.cx, data.cy, data.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }, []);

  const getPos = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const startDraw = (e) => {
    e.preventDefault();
    const pos = getPos(e);
    setIsDrawing(true);
    setStartPos(pos);

    if (tool === 'pen' || tool === 'eraser') {
      const ctx = ctxRef.current;
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
      ctx.strokeStyle = tool === 'eraser' ? '#0f172a' : color;
      ctx.lineWidth = tool === 'eraser' ? lineWidth * 5 : lineWidth;
      drawingsRef.current = [pos];
    }
  };

  const draw = (e) => {
    if (!isDrawing) return;
    e.preventDefault();
    const pos = getPos(e);

    if (tool === 'pen' || tool === 'eraser') {
      const ctx = ctxRef.current;
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      drawingsRef.current.push(pos);
    }
  };

  const endDraw = (e) => {
    if (!isDrawing) return;
    setIsDrawing(false);

    const ctx = ctxRef.current;

    if (tool === 'pen' || tool === 'eraser') {
      const drawData = {
        type: 'path',
        points: drawingsRef.current,
        color: tool === 'eraser' ? '#0f172a' : color,
        lineWidth: tool === 'eraser' ? lineWidth * 5 : lineWidth,
      };
      socket?.emit('whiteboard:draw', { roomId, drawData });
    } else if (tool === 'rectangle' && startPos) {
      const endPos = getPos(e);
      const w = endPos.x - startPos.x;
      const h = endPos.y - startPos.y;
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.strokeRect(startPos.x, startPos.y, w, h);

      socket?.emit('whiteboard:draw', { roomId, drawData: {
        type: 'rectangle', x: startPos.x, y: startPos.y, width: w, height: h, color, lineWidth,
      }});
    } else if (tool === 'circle' && startPos) {
      const endPos = getPos(e);
      const radius = Math.sqrt(Math.pow(endPos.x - startPos.x, 2) + Math.pow(endPos.y - startPos.y, 2));
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      ctx.arc(startPos.x, startPos.y, radius, 0, Math.PI * 2);
      ctx.stroke();

      socket?.emit('whiteboard:draw', { roomId, drawData: {
        type: 'circle', cx: startPos.x, cy: startPos.y, radius, color, lineWidth,
      }});
    }

    drawingsRef.current = [];
  };

  const clearCanvas = () => {
    const ctx = ctxRef.current;
    const canvas = canvasRef.current;
    if (ctx && canvas) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  };

  const handleClear = () => {
    clearCanvas();
    socket?.emit('whiteboard:clear', { roomId });
  };

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="h-14 bg-dark-800 border-b border-dark-700 flex items-center justify-between px-4">
        <div className="flex items-center gap-2">
          {TOOLS.map(({ id, icon: Icon, label }) => (
            <button
              key={id}
              onClick={() => setTool(id)}
              className={`p-2 rounded-lg transition-colors ${tool === id ? 'bg-primary-600 text-white' : 'text-dark-400 hover:bg-dark-700'}`}
              title={label}
            >
              <Icon className="w-4 h-4" />
            </button>
          ))}

          <div className="w-px h-6 bg-dark-600 mx-2" />

          {COLORS.map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              className={`w-6 h-6 rounded-full border-2 transition-all ${color === c ? 'border-white scale-110' : 'border-transparent'}`}
              style={{ backgroundColor: c }}
            />
          ))}

          <div className="w-px h-6 bg-dark-600 mx-2" />

          <input
            type="range"
            min="1"
            max="10"
            value={lineWidth}
            onChange={(e) => setLineWidth(parseInt(e.target.value, 10))}
            className="w-20"
          />

          <button onClick={handleClear} className="p-2 text-dark-400 hover:text-red-400 rounded-lg hover:bg-dark-700" title="Clear">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        <button onClick={onClose} className="p-2 text-dark-400 hover:text-white rounded-lg hover:bg-dark-700">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Canvas */}
      <div className="flex-1 relative">
        <canvas
          ref={canvasRef}
          onMouseDown={startDraw}
          onMouseMove={draw}
          onMouseUp={endDraw}
          onMouseLeave={endDraw}
          onTouchStart={startDraw}
          onTouchMove={draw}
          onTouchEnd={endDraw}
          className="cursor-crosshair"
        />
      </div>
    </div>
  );
}
