import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  Monitor,
  RefreshCw,
  RotateCcw,
  Square,
  Maximize2,
  Minimize2,
  Download,
  Keyboard,
  Play,
} from 'lucide-react';
import { runClientOpenGL, ClientGLSession } from '../../lib/clientOpenGLRunner';

export interface GraphicsSessionPayload {
  sessionId: string;
  mode: 'emscripten' | 'fallback';
  jsCode?: string;
  wasmBase64?: string;
  sourceCode: string;
  windowTitle: string;
  initWidth: number;
  initHeight: number;
  engine: string;
  isRunning: boolean;
}

interface GraphicsPreviewPanelProps {
  session: GraphicsSessionPayload | null;
  isCompiling?: boolean;
  onStdout: (text: string) => void;
  onStderr: (text: string) => void;
  onRestart: () => void;
  onStop: () => void;
  onTitleUpdate?: (title: string) => void;
}

type CanvasSizeMode = 'auto' | 'native' | '500x500' | '640x480' | '800x600';

export function GraphicsPreviewPanel({
  session,
  isCompiling = false,
  onStdout,
  onStderr,
  onRestart,
  onStop,
  onTitleUpdate,
}: GraphicsPreviewPanelProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const fallbackCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fallbackRunnerRef = useRef<ClientGLSession | null>(null);

  const [sizeMode, setSizeMode] = useState<CanvasSizeMode>('auto');
  const [liveTitle, setLiveTitle] = useState<string>(session?.windowTitle || 'OpenGL Preview');
  const [nativeDims, setNativeDims] = useState<{ w: number; h: number }>({
    w: session?.initWidth || 600,
    h: session?.initHeight || 600,
  });
  const [canvasFocused, setCanvasFocused] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [localReloadKey, setLocalReloadKey] = useState<number>(0);

  const callbacksRef = useRef({ onStdout, onStderr, onTitleUpdate });
  callbacksRef.current = { onStdout, onStderr, onTitleUpdate };

  useEffect(() => {
    if (session) {
      setLiveTitle(session.windowTitle || 'ToolTrack OpenGL Preview');
      setNativeDims({
        w: session.initWidth || 600,
        h: session.initHeight || 600,
      });
    }
  }, [session?.sessionId, session?.windowTitle, session?.initWidth, session?.initHeight]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement === containerRef.current));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const targetDimensions = useMemo(() => {
    if (sizeMode === '500x500') return { w: 500, h: 500 };
    if (sizeMode === '640x480') return { w: 640, h: 480 };
    if (sizeMode === '800x600') return { w: 800, h: 600 };
    return nativeDims;
  }, [sizeMode, nativeDims]);

  const emscriptenSrcDoc = useMemo(() => {
    if (!session || session.mode !== 'emscripten' || !session.isRunning) return '';
    const initW = Math.max(100, Math.min(2560, targetDimensions.w || 600));
    const initH = Math.max(100, Math.min(2560, targetDimensions.h || 600));
    const sid = JSON.stringify(session.sessionId);

    return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    background: #020617;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    user-select: none;
  }
  canvas#canvas {
    display: block;
    background: #000000;
    outline: none;
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.55);
  }
</style>
</head>
<body>
<canvas id="canvas" width="${initW}" height="${initH}" tabindex="0"></canvas>
<script>
(function() {
  var SESSION_ID = ${sid};
  var canvas = document.getElementById('canvas');
  var moduleStarted = false;

  var origGetContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function(type, attrs) {
    if (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') {
      attrs = Object.assign({}, attrs || {}, {
        preserveDrawingBuffer: true,
        alpha: false,
        antialias: attrs && attrs.antialias !== undefined ? attrs.antialias : true
      });
    }
    return origGetContext.call(this, type, attrs);
  };

  function post(type, payload) {
    try {
      window.parent.postMessage(Object.assign({ type: type, sessionId: SESSION_ID }, payload || {}), '*');
    } catch (e) {}
  }

  window.__tooltrackSetTitle = function(title) {
    post('gl-title', { title: String(title || '') });
  };

  window.__tooltrackInitSize = function(w, h) {
    var nw = Math.max(100, Math.min(2560, Number(w) || ${initW}));
    var nh = Math.max(100, Math.min(2560, Number(h) || ${initH}));
    canvas.width = nw;
    canvas.height = nh;
    post('gl-size', { width: nw, height: nh });
  };

  function focusCanvas() {
    try {
      window.focus();
      canvas.focus();
      post('gl-focus', { focused: true });
    } catch (e) {}
  }

  canvas.addEventListener('mousedown', focusCanvas);
  canvas.addEventListener('pointerdown', focusCanvas);
  window.addEventListener('focus', function() { post('gl-focus', { focused: true }); });
  window.addEventListener('blur', function() { post('gl-focus', { focused: false }); });

  window.addEventListener('keydown', function(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].indexOf(e.key) !== -1) {
      e.preventDefault();
    }
  }, true);

  function base64ToUint8Array(b64) {
    var bin = atob(b64);
    var len = bin.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  }

  window.addEventListener('message', function(event) {
    var msg = event.data;
    if (!msg || msg.sessionId !== SESSION_ID) return;

    if (msg.type === 'gl-focus-request') {
      focusCanvas();
      return;
    }

    if (msg.type === 'gl-refresh') {
      window.dispatchEvent(new Event('resize'));
      return;
    }

    if (msg.type === 'gl-resize' && msg.width && msg.height) {
      canvas.width = Number(msg.width);
      canvas.height = Number(msg.height);
      window.dispatchEvent(new Event('resize'));
      return;
    }

    if (msg.type === 'gl-snapshot') {
      try {
        var dataUrl = canvas.toDataURL('image/png');
        post('gl-snapshot-data', { dataUrl: dataUrl });
      } catch (err) {
        post('gl-stderr', { text: '[Snapshot Error]: ' + String(err) + '\\n' });
      }
      return;
    }

    if (msg.type === 'gl-boot' && !moduleStarted) {
      moduleStarted = true;
      try {
        var factoryFn = new Function(msg.jsCode + '\\nreturn typeof ToolTrackGLModule === "function" ? ToolTrackGLModule : null;');
        var ToolTrackGLModule = factoryFn();
        if (typeof ToolTrackGLModule !== 'function') {
          post('gl-stderr', { text: '[OpenGL Boot Error]: Emscripten module factory missing.\\n' });
          return;
        }

        var wasmBytes = base64ToUint8Array(msg.wasmBase64);
        var moduleConfig = {
          canvas: canvas,
          wasmBinary: wasmBytes,
          print: function(text) {
            post('gl-stdout', { text: String(text) + '\\n' });
          },
          printErr: function(text) {
            var s = String(text || '');
            if (s === 'unwind' || s.indexOf('Program terminated with exit(0)') !== -1) return;
            post('gl-stderr', { text: s + '\\n' });
          },
          onAbort: function(what) {
            post('gl-stderr', { text: '[WebGL Runtime Aborted]: ' + String(what) + '\\n' });
          }
        };

        ToolTrackGLModule(moduleConfig).then(function() {
          focusCanvas();
        }).catch(function(err) {
          if (err === 'unwind' || (err && err.name === 'ExitStatus' && err.status === 0)) {
            focusCanvas();
            return;
          }
          post('gl-stderr', { text: '[OpenGL Runtime Error]: ' + String(err && err.message ? err.message : err) + '\\n' });
        });
      } catch (bootErr) {
        post('gl-stderr', { text: '[OpenGL Init Error]: ' + String(bootErr && bootErr.message ? bootErr.message : bootErr) + '\\n' });
      }
    }
  });

  post('gl-iframe-ready', {});
})();
</script>
</body>
</html>`;
  }, [session?.sessionId, session?.mode, session?.isRunning, localReloadKey]);

  useEffect(() => {
    if (!session || session.mode !== 'emscripten' || !session.isRunning) return;

    const handleMessage = (event: MessageEvent) => {
      const iframeWin = iframeRef.current?.contentWindow;
      if (!iframeWin || event.source !== iframeWin) return;
      const msg = event.data;
      if (!msg || msg.sessionId !== session.sessionId) return;

      if (msg.type === 'gl-iframe-ready') {
        iframeWin.postMessage(
          {
            type: 'gl-boot',
            sessionId: session.sessionId,
            jsCode: session.jsCode || '',
            wasmBase64: session.wasmBase64 || '',
          },
          '*'
        );
      } else if (msg.type === 'gl-stdout' && typeof msg.text === 'string') {
        callbacksRef.current.onStdout(msg.text);
      } else if (msg.type === 'gl-stderr' && typeof msg.text === 'string') {
        callbacksRef.current.onStderr(msg.text);
      } else if (msg.type === 'gl-title' && typeof msg.title === 'string' && msg.title.trim()) {
        setLiveTitle(msg.title);
        callbacksRef.current.onTitleUpdate?.(msg.title);
      } else if (msg.type === 'gl-size' && msg.width && msg.height) {
        setNativeDims({ w: Number(msg.width), h: Number(msg.height) });
      } else if (msg.type === 'gl-focus') {
        setCanvasFocused(Boolean(msg.focused));
      } else if (msg.type === 'gl-snapshot-data' && typeof msg.dataUrl === 'string') {
        const a = document.createElement('a');
        a.href = msg.dataUrl;
        a.download = `${(liveTitle || 'opengl_output').toLowerCase().replace(/[^a-z0-9]+/g, '_')}.png`;
        a.click();
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [session, liveTitle]);

  useEffect(() => {
    if (!session || !session.isRunning) return;
    if (session.mode === 'emscripten' && iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        {
          type: 'gl-resize',
          sessionId: session.sessionId,
          width: targetDimensions.w,
          height: targetDimensions.h,
        },
        '*'
      );
    } else if (session.mode === 'fallback' && fallbackRunnerRef.current) {
      fallbackRunnerRef.current.triggerResize(targetDimensions.w, targetDimensions.h);
    }
  }, [targetDimensions, session]);

  useEffect(() => {
    if (!session || session.mode !== 'fallback' || !session.isRunning) {
      if (fallbackRunnerRef.current) {
        fallbackRunnerRef.current.stop();
        fallbackRunnerRef.current = null;
      }
      return;
    }

    const canvas = fallbackCanvasRef.current;
    if (!canvas) return;
    canvas.width = targetDimensions.w;
    canvas.height = targetDimensions.h;

    const runner = runClientOpenGL(session.sourceCode, canvas, {
      onStdout: (txt) => callbacksRef.current.onStdout(txt),
      onStderr: (txt) => callbacksRef.current.onStderr(txt),
      onTitleChange: (title) => {
        setLiveTitle(title);
        callbacksRef.current.onTitleUpdate?.(title);
      },
      onSizeChange: (w, h) => setNativeDims({ w, h }),
    });
    fallbackRunnerRef.current = runner;

    return () => {
      runner.stop();
      if (fallbackRunnerRef.current === runner) {
        fallbackRunnerRef.current = null;
      }
    };
  }, [session?.sessionId, session?.mode, session?.isRunning, localReloadKey]);

  const handleFocusCanvas = useCallback(() => {
    if (!session || !session.isRunning) return;
    if (session.mode === 'emscripten') {
      iframeRef.current?.focus();
      iframeRef.current?.contentWindow?.postMessage(
        { type: 'gl-focus-request', sessionId: session.sessionId },
        '*'
      );
      setCanvasFocused(true);
    } else {
      fallbackCanvasRef.current?.focus();
      setCanvasFocused(true);
    }
  }, [session]);

  const handleRefreshCanvas = useCallback(() => {
    if (!session || !session.isRunning) return;
    if (session.mode === 'emscripten') {
      iframeRef.current?.contentWindow?.postMessage(
        { type: 'gl-refresh', sessionId: session.sessionId },
        '*'
      );
      handleFocusCanvas();
    } else {
      fallbackRunnerRef.current?.triggerRedisplay();
      handleFocusCanvas();
    }
  }, [session, handleFocusCanvas]);

  const handleSavePng = useCallback(() => {
    if (!session || !session.isRunning) return;
    if (session.mode === 'emscripten') {
      iframeRef.current?.contentWindow?.postMessage(
        { type: 'gl-snapshot', sessionId: session.sessionId },
        '*'
      );
    } else if (fallbackCanvasRef.current) {
      const a = document.createElement('a');
      a.href = fallbackCanvasRef.current.toDataURL('image/png');
      a.download = `${(liveTitle || 'opengl_output').toLowerCase().replace(/[^a-z0-9]+/g, '_')}.png`;
      a.click();
    }
  }, [session, liveTitle]);

  const handleToggleFullscreen = useCallback(async () => {
    if (!containerRef.current) return;
    try {
      if (document.fullscreenElement === containerRef.current) {
        await document.exitFullscreen();
      } else {
        await containerRef.current.requestFullscreen();
      }
    } catch {}
  }, []);

  if (!session && !isCompiling) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 p-6 font-sans">
        <Monitor className="w-10 h-10 mb-3 text-blue-400/50" />
        <h3 className="text-sm font-semibold text-slate-200 mb-1">OpenGL / GLUT Graphics Window</h3>
        <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
          Write or load a C/C++ OpenGL program using{' '}
          <code className="text-slate-300 font-mono">&lt;GL/glut.h&gt;</code> and press{' '}
          <strong className="text-emerald-400">Run Code</strong> to render interactive graphics here.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="h-full flex flex-col bg-[#020617] rounded-lg border border-slate-800 overflow-hidden font-sans"
    >
      <div className="px-3 py-2 bg-[#111827] border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Monitor className="w-4 h-4 text-blue-400 shrink-0" />
          <span className="text-xs font-semibold text-slate-100 truncate" title={liveTitle}>
            {liveTitle}
          </span>
          {session && (
            <span className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px] font-mono text-slate-300 whitespace-nowrap">
              {session.engine}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {session?.isRunning && (
            <button
              onClick={handleFocusCanvas}
              title="Click to capture keyboard input (WASD, Arrows, Escape) inside the OpenGL window"
              className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium border transition cursor-pointer ${
                canvasFocused
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                  : 'bg-amber-500/15 text-amber-300 border-amber-500/40 hover:bg-amber-500/25'
              }`}
            >
              <Keyboard className="w-3 h-3" />
              <span>{canvasFocused ? 'Keys Active (WASD)' : 'Focus Canvas'}</span>
            </button>
          )}

          <select
            value={sizeMode}
            onChange={(e) => setSizeMode(e.target.value as CanvasSizeMode)}
            title="Canvas Resolution Mode"
            className="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-[11px] text-slate-200 focus:outline-none cursor-pointer"
          >
            <option value="auto">Auto Fit ({nativeDims.w}×{nativeDims.h})</option>
            <option value="native">GLUT Native ({nativeDims.w}×{nativeDims.h})</option>
            <option value="500x500">500×500</option>
            <option value="640x480">640×480</option>
            <option value="800x600">800×600</option>
          </select>

          <button
            onClick={handleRefreshCanvas}
            disabled={!session?.isRunning}
            title="Refresh / Redraw OpenGL Canvas"
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-300 border border-slate-700 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => {
              if (session?.isRunning) {
                setLocalReloadKey((k) => k + 1);
              } else {
                onRestart();
              }
            }}
            title="Restart OpenGL Window"
            className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] font-medium cursor-pointer"
          >
            <RotateCcw className="w-3 h-3 text-blue-400" />
            <span className="hidden md:inline">Restart</span>
          </button>

          {session?.isRunning ? (
            <button
              onClick={onStop}
              title="Stop Graphics Session"
              className="flex items-center gap-1 px-2 py-1 rounded bg-rose-600/80 hover:bg-rose-600 text-white text-[11px] font-medium cursor-pointer"
            >
              <Square className="w-3 h-3 fill-current" />
              <span className="hidden md:inline">Stop</span>
            </button>
          ) : (
            <button
              onClick={onRestart}
              title="Re-run Graphics Program"
              className="flex items-center gap-1 px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-medium cursor-pointer"
            >
              <Play className="w-3 h-3 fill-current" />
              <span className="hidden md:inline">Re-Run</span>
            </button>
          )}

          <button
            onClick={handleSavePng}
            disabled={!session?.isRunning}
            title="Save Canvas Snapshot as PNG"
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-300 border border-slate-700 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={handleToggleFullscreen}
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Graphics Window'}
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      <div className="flex-1 relative min-h-[260px] flex items-center justify-center bg-[#020617] overflow-auto p-2">
        {isCompiling ? (
          <div className="flex flex-col items-center gap-2 text-blue-300 text-xs">
            <RefreshCw className="w-6 h-6 animate-spin" />
            <span>Compiling C/C++ OpenGL &amp; GLUT to WebAssembly + WebGL...</span>
          </div>
        ) : !session?.isRunning ? (
          <div className="text-center text-slate-400 text-xs space-y-2">
            <p>Graphics session stopped.</p>
            <button
              onClick={onRestart}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
            >
              Restart Graphics Program
            </button>
          </div>
        ) : session.mode === 'emscripten' ? (
          <iframe
            key={`${session.sessionId}-${localReloadKey}`}
            ref={iframeRef}
            title={liveTitle}
            srcDoc={emscriptenSrcDoc}
            sandbox="allow-scripts"
            className={
              sizeMode === 'auto'
                ? 'w-full h-full border-0 rounded'
                : 'border border-slate-800 rounded shrink-0'
            }
            style={
              sizeMode === 'auto'
                ? undefined
                : { width: `${targetDimensions.w}px`, height: `${targetDimensions.h}px` }
            }
          />
        ) : (
          <canvas
            key={`${session.sessionId}-${localReloadKey}`}
            ref={fallbackCanvasRef}
            tabIndex={0}
            onFocus={() => setCanvasFocused(true)}
            onBlur={() => setCanvasFocused(false)}
            onKeyDown={(e) => {
              if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
                e.preventDefault();
              }
              fallbackRunnerRef.current?.triggerKeyDown(e.key, e.keyCode);
            }}
            onMouseDown={(e) => {
              fallbackCanvasRef.current?.focus();
              const rect = e.currentTarget.getBoundingClientRect();
              const x = Math.round(((e.clientX - rect.left) / Math.max(1, rect.width)) * e.currentTarget.width);
              const y = Math.round(((e.clientY - rect.top) / Math.max(1, rect.height)) * e.currentTarget.height);
              fallbackRunnerRef.current?.triggerMouse(e.button, 0, x, y);
            }}
            onMouseUp={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const x = Math.round(((e.clientX - rect.left) / Math.max(1, rect.width)) * e.currentTarget.width);
              const y = Math.round(((e.clientY - rect.top) / Math.max(1, rect.height)) * e.currentTarget.height);
              fallbackRunnerRef.current?.triggerMouse(e.button, 1, x, y);
            }}
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const x = Math.round(((e.clientX - rect.left) / Math.max(1, rect.width)) * e.currentTarget.width);
              const y = Math.round(((e.clientY - rect.top) / Math.max(1, rect.height)) * e.currentTarget.height);
              fallbackRunnerRef.current?.triggerMotion(x, y);
            }}
            className="bg-black outline-none border border-slate-800 rounded shadow-2xl max-w-full max-h-full object-contain"
            style={
              sizeMode === 'auto'
                ? { aspectRatio: `${targetDimensions.w} / ${targetDimensions.h}` }
                : { width: `${targetDimensions.w}px`, height: `${targetDimensions.h}px` }
            }
          />
        )}
      </div>

      {session?.isRunning && (
        <div className="px-3 py-1.5 bg-[#0f172a] border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 shrink-0">
          <span>
            Click canvas for interactive <strong className="text-slate-200">WASD</strong>, arrow keys, and mouse events.
          </span>
          <span className="font-mono text-slate-400">
            {targetDimensions.w}×{targetDimensions.h} px
          </span>
        </div>
      )}
    </div>
  );
}

export default GraphicsPreviewPanel;
