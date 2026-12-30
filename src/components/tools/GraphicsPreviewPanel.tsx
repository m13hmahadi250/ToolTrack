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
  AlertTriangle,
  Terminal,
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
  onOpenConsole?: () => void;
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
  onOpenConsole,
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
  const [runtimeError, setRuntimeError] = useState<string | null>(null);
  const [forceFallbackMode, setForceFallbackMode] = useState<boolean>(false);

  const callbacksRef = useRef({ onStdout, onStderr, onTitleUpdate });
  callbacksRef.current = { onStdout, onStderr, onTitleUpdate };

  const activeMode: 'emscripten' | 'fallback' =
    forceFallbackMode || session?.mode === 'fallback' ? 'fallback' : 'emscripten';

  useEffect(() => {
    setRuntimeError(null);
    setForceFallbackMode(false);
    if (session) {
      setLiveTitle(session.windowTitle || 'ToolTracker OpenGL Preview');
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
    if (!session || activeMode !== 'emscripten' || !session.isRunning) return '';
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
    width: auto;
    height: auto;
    max-width: 100%;
    max-height: 100%;
    aspect-ratio: ${initW} / ${initH};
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
  var webglContextCreated = false;

  function post(type, payload) {
    try {
      window.parent.postMessage(Object.assign({ type: type, sessionId: SESSION_ID }, payload || {}), '*');
    } catch (e) {}
  }

  var origGetContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function(type, attrs) {
    if (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') {
      attrs = Object.assign({}, attrs || {}, {
        preserveDrawingBuffer: true,
        alpha: false,
        antialias: attrs && attrs.antialias !== undefined ? attrs.antialias : true
      });
      var glCtx = origGetContext.call(this, type, attrs);
      if (glCtx) {
        webglContextCreated = true;
      } else if (type === 'webgl' || type === 'experimental-webgl') {
        if (!webglContextCreated) {
          post('gl-runtime-error', {
            message: 'WebGL context initialization failed. Your browser or device may have WebGL disabled.'
          });
        }
      }
      return glCtx;
    }
    return origGetContext.call(this, type, attrs);
  };

  canvas.addEventListener('webglcontextlost', function(e) {
    e.preventDefault();
    post('gl-runtime-error', {
      message: 'WebGL graphics context was lost by the browser GPU driver.'
    });
  }, false);

  canvas.addEventListener('webglcontextrestored', function() {
    post('gl-context-restored', {});
    window.dispatchEvent(new Event('resize'));
  }, false);

  window.__tooltrackSetTitle = function(title) {
    post('gl-title', { title: String(title || '') });
  };

  window.__tooltrackInitSize = function(w, h) {
    var nw = Math.max(100, Math.min(2560, Number(w) || ${initW}));
    var nh = Math.max(100, Math.min(2560, Number(h) || ${initH}));
    if (canvas.width !== nw || canvas.height !== nh) {
      canvas.width = nw;
      canvas.height = nh;
    }
    canvas.style.aspectRatio = nw + ' / ' + nh;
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
      var nw = Math.max(100, Math.min(2560, Number(msg.width) || 600));
      var nh = Math.max(100, Math.min(2560, Number(msg.height) || 600));
      // Only resize the backing WebGL buffer when dimensions actually changed
      // so we never wipe a freshly drawn GLUT_SINGLE frame to black.
      if (canvas.width !== nw || canvas.height !== nh) {
        canvas.width = nw;
        canvas.height = nh;
        canvas.style.aspectRatio = nw + ' / ' + nh;
        window.dispatchEvent(new Event('resize'));
      }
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
          var missMsg = 'Emscripten module factory missing.';
          post('gl-stderr', { text: '[OpenGL Boot Error]: ' + missMsg + '\\n' });
          post('gl-runtime-error', { message: missMsg });
          return;
        }

        if (!msg.wasmBase64) {
          var noWasmMsg = 'WebAssembly binary payload missing.';
          post('gl-stderr', { text: '[OpenGL Boot Error]: ' + noWasmMsg + '\\n' });
          post('gl-runtime-error', { message: noWasmMsg });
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
            if (s.toLowerCase().indexOf('webgl') !== -1 || s.toLowerCase().indexOf('could not create canvas context') !== -1) {
              post('gl-runtime-error', { message: s });
            }
          },
          onAbort: function(what) {
            var abortMsg = String(what || 'WebGL runtime aborted');
            post('gl-stderr', { text: '[WebGL Runtime Aborted]: ' + abortMsg + '\\n' });
            post('gl-runtime-error', { message: abortMsg });
          }
        };

        ToolTrackGLModule(moduleConfig).then(function() {
          if (!webglContextCreated) {
            post('gl-runtime-error', {
              message: 'OpenGL runtime exited before creating a WebGL context.'
            });
            return;
          }
          focusCanvas();
        }).catch(function(err) {
          if (err === 'unwind' || (err && err.name === 'ExitStatus' && err.status === 0)) {
            focusCanvas();
            return;
          }
          var errText = String(err && err.message ? err.message : err);
          post('gl-stderr', { text: '[OpenGL Runtime Error]: ' + errText + '\\n' });
          post('gl-runtime-error', { message: errText });
        });
      } catch (bootErr) {
        var bootMsg = String(bootErr && bootErr.message ? bootErr.message : bootErr);
        post('gl-stderr', { text: '[OpenGL Init Error]: ' + bootMsg + '\\n' });
        post('gl-runtime-error', { message: bootMsg });
      }
    }
  });

  post('gl-iframe-ready', {});
})();
</script>
</body>
</html>`;
  }, [session?.sessionId, activeMode, session?.isRunning, localReloadKey]);

  useEffect(() => {
    if (!session || activeMode !== 'emscripten' || !session.isRunning) return;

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
      } else if (msg.type === 'gl-runtime-error' && typeof msg.message === 'string') {
        setRuntimeError(msg.message);
      } else if (msg.type === 'gl-context-restored') {
        setRuntimeError(null);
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
  }, [session, activeMode, liveTitle]);

  useEffect(() => {
    if (!session || !session.isRunning) return;
    if (activeMode === 'emscripten' && iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        {
          type: 'gl-resize',
          sessionId: session.sessionId,
          width: targetDimensions.w,
          height: targetDimensions.h,
        },
        '*'
      );
    } else if (activeMode === 'fallback' && fallbackRunnerRef.current) {
      fallbackRunnerRef.current.triggerResize(targetDimensions.w, targetDimensions.h);
    }
  }, [targetDimensions, session, activeMode]);

  useEffect(() => {
    if (!session || activeMode !== 'fallback' || !session.isRunning) {
      if (fallbackRunnerRef.current) {
        fallbackRunnerRef.current.stop();
        fallbackRunnerRef.current = null;
      }
      return;
    }

    const canvas = fallbackCanvasRef.current;
    if (!canvas) return;
    setRuntimeError(null);
    canvas.width = targetDimensions.w;
    canvas.height = targetDimensions.h;

    const runner = runClientOpenGL(session.sourceCode, canvas, {
      onStdout: (txt) => callbacksRef.current.onStdout(txt),
      onStderr: (txt) => callbacksRef.current.onStderr(txt),
      onError: (msg) => setRuntimeError(msg),
      onTitleChange: (title) => {
        setLiveTitle(title);
        callbacksRef.current.onTitleUpdate?.(title);
      },
      onSizeChange: (w, h) => {
        setNativeDims((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
      },
    });
    fallbackRunnerRef.current = runner;

    return () => {
      runner.stop();
      if (fallbackRunnerRef.current === runner) {
        fallbackRunnerRef.current = null;
      }
    };
  }, [session?.sessionId, activeMode, session?.isRunning, localReloadKey]);

  const handleFocusCanvas = useCallback(() => {
    if (!session || !session.isRunning) return;
    if (activeMode === 'emscripten') {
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
  }, [session, activeMode]);

  const handleRefreshCanvas = useCallback(() => {
    if (!session || !session.isRunning) return;
    if (activeMode === 'emscripten') {
      iframeRef.current?.contentWindow?.postMessage(
        { type: 'gl-refresh', sessionId: session.sessionId },
        '*'
      );
      handleFocusCanvas();
    } else {
      fallbackRunnerRef.current?.triggerRedisplay();
      handleFocusCanvas();
    }
  }, [session, activeMode, handleFocusCanvas]);

  const handleSavePng = useCallback(() => {
    if (!session || !session.isRunning) return;
    if (activeMode === 'emscripten') {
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
  }, [session, activeMode, liveTitle]);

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
      <div className="h-full min-h-[300px] flex flex-col items-center justify-center text-center text-slate-500 dark:text-slate-400 p-8 font-sans bg-slate-50 dark:bg-[#080B14] rounded-xl">
        <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-500 dark:text-indigo-400 flex items-center justify-center mb-3.5">
          <Monitor className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">OpenGL / GLUT Viewport</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed">
          Open or write a C/C++ program using{' '}
          <code className="text-slate-700 dark:text-slate-300 font-mono">&lt;GL/glut.h&gt;</code> and press{' '}
          <strong className="text-emerald-600 dark:text-emerald-400">Run</strong> to render interactive graphics.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="h-full min-h-[320px] flex flex-col bg-[#080B14] rounded-xl border border-slate-200 dark:border-[#1F2A3E] overflow-hidden font-sans"
    >
      <div className="px-3 py-2 bg-[#101522] border-b border-[#1F2A3E] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Monitor className="w-4 h-4 text-indigo-400 shrink-0" />
          <span className="text-xs font-semibold text-slate-100 truncate" title={liveTitle}>
            {liveTitle}
          </span>
          {session && (
            <span className="hidden sm:inline text-[11px] text-slate-400 whitespace-nowrap">
              · {forceFallbackMode ? '2D Canvas GL' : session.engine}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {session?.isRunning && (
            <button
              onClick={handleFocusCanvas}
              title="Click to capture keyboard input (WASD, Arrows, Escape) inside the OpenGL window"
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition cursor-pointer ${
                canvasFocused
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                  : 'bg-amber-500/15 text-amber-300 border-amber-500/35 hover:bg-amber-500/25'
              }`}
            >
              <Keyboard className="w-3 h-3" />
              <span>{canvasFocused ? 'Keys Active' : 'Focus Canvas'}</span>
            </button>
          )}

          <select
            value={sizeMode}
            onChange={(e) => setSizeMode(e.target.value as CanvasSizeMode)}
            title="Canvas Resolution Mode"
            className="px-2 py-1 rounded-lg bg-[#080B14] border border-[#1F2A3E] text-[11px] text-slate-200 focus:outline-none focus:border-indigo-500/60 cursor-pointer tabular-nums"
          >
            <option value="auto">Auto Fit ({nativeDims.w}×{nativeDims.h})</option>
            <option value="native">Native ({nativeDims.w}×{nativeDims.h})</option>
            <option value="500x500">500×500</option>
            <option value="640x480">640×480</option>
            <option value="800x600">800×600</option>
          </select>

          <button
            onClick={handleRefreshCanvas}
            disabled={!session?.isRunning}
            title="Refresh / Redraw OpenGL Canvas"
            className="p-1.5 rounded-lg bg-[#080B14] hover:bg-white/[0.06] disabled:opacity-40 text-slate-300 border border-[#1F2A3E] cursor-pointer transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => {
              setRuntimeError(null);
              if (session?.isRunning) {
                setLocalReloadKey((k) => k + 1);
              } else {
                onRestart();
              }
            }}
            title="Restart OpenGL Window"
            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#080B14] hover:bg-white/[0.06] text-slate-200 border border-[#1F2A3E] text-[11px] font-medium cursor-pointer transition"
          >
            <RotateCcw className="w-3 h-3 text-indigo-400" />
            <span className="hidden md:inline">Restart</span>
          </button>

          {session?.isRunning ? (
            <button
              onClick={onStop}
              title="Stop Graphics Session"
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600/90 hover:bg-rose-600 text-white text-[11px] font-semibold cursor-pointer transition"
            >
              <Square className="w-3 h-3 fill-current" />
              <span className="hidden md:inline">Stop</span>
            </button>
          ) : (
            <button
              onClick={onRestart}
              title="Re-run Graphics Program"
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold cursor-pointer transition"
            >
              <Play className="w-3 h-3 fill-current" />
              <span className="hidden md:inline">Re-Run</span>
            </button>
          )}

          <button
            onClick={handleSavePng}
            disabled={!session?.isRunning}
            title="Save Canvas Snapshot as PNG"
            className="p-1.5 rounded-lg bg-[#080B14] hover:bg-white/[0.06] disabled:opacity-40 text-slate-300 border border-[#1F2A3E] cursor-pointer transition"
          >
            <Download className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={handleToggleFullscreen}
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Graphics Window'}
            className="p-1.5 rounded-lg bg-[#080B14] hover:bg-white/[0.06] text-slate-300 border border-[#1F2A3E] cursor-pointer transition"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      <div className="flex-1 relative min-h-[280px] flex bg-[#05070E] overflow-auto p-2.5">
        {isCompiling ? (
          <div className="m-auto flex flex-col items-center gap-2.5 text-indigo-300 text-xs">
            <RefreshCw className="w-6 h-6 animate-spin" />
            <span>Compiling OpenGL &amp; GLUT graphics…</span>
          </div>
        ) : !session?.isRunning ? (
          <div className="m-auto text-center text-slate-400 text-xs space-y-2.5">
            <p>Graphics session stopped.</p>
            <button
              onClick={onRestart}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer transition"
            >
              Restart Graphics
            </button>
          </div>
        ) : activeMode === 'emscripten' ? (
          <iframe
            key={`${session.sessionId}-${localReloadKey}`}
            ref={iframeRef}
            title={liveTitle}
            srcDoc={emscriptenSrcDoc}
            sandbox="allow-scripts"
            className={
              sizeMode === 'auto'
                ? 'w-full h-full min-h-[260px] flex-1 border-0 rounded-lg'
                : 'm-auto border border-[#1F2A3E] rounded-lg shrink-0'
            }
            style={
              sizeMode === 'auto'
                ? undefined
                : { width: `${targetDimensions.w}px`, height: `${targetDimensions.h}px` }
            }
          />
        ) : (
          <canvas
            key={`${session.sessionId}-${activeMode}-${localReloadKey}`}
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
            className="m-auto bg-black outline-none border border-[#1F2A3E] rounded-lg shadow-2xl max-w-full max-h-full object-contain"
            style={
              sizeMode === 'auto'
                ? { aspectRatio: `${targetDimensions.w} / ${targetDimensions.h}` }
                : { width: `${targetDimensions.w}px`, height: `${targetDimensions.h}px` }
            }
          />
        )}

        {runtimeError && !isCompiling && session?.isRunning && (
          <div className="absolute inset-3 flex items-center justify-center bg-[#080B14]/92 backdrop-blur-sm rounded-xl border border-rose-500/35 p-4 z-20">
            <div className="max-w-md w-full space-y-3 text-center">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-400">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-semibold text-rose-200">
                  OpenGL Graphics Runtime Error
                </h4>
                <p className="text-xs text-slate-300 font-mono break-words bg-[#101522] border border-[#1F2A3E] rounded-lg p-2.5 text-left max-h-28 overflow-y-auto">
                  {runtimeError}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {activeMode === 'emscripten' && (
                  <button
                    onClick={() => {
                      setRuntimeError(null);
                      setForceFallbackMode(true);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Run with 2D Canvas Engine
                  </button>
                )}
                <button
                  onClick={() => {
                    setRuntimeError(null);
                    setLocalReloadKey((k) => k + 1);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#101522] hover:bg-white/[0.06] text-slate-200 border border-[#1F2A3E] text-xs font-medium cursor-pointer"
                >
                  Retry
                </button>
                {onOpenConsole && (
                  <button
                    onClick={onOpenConsole}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#101522] hover:bg-white/[0.06] text-slate-200 border border-[#1F2A3E] text-xs font-medium cursor-pointer"
                  >
                    <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                    <span>View Console</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {session?.isRunning && (
        <div className="px-3 py-1.5 bg-[#101522] border-t border-[#1F2A3E] flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 shrink-0">
          <span>
            Click canvas for <strong className="text-slate-200">WASD</strong>, arrow keys, and mouse events.
          </span>
          <span className="font-mono text-slate-400 tabular-nums">
            {targetDimensions.w}×{targetDimensions.h} px
          </span>
        </div>
      )}
    </div>
  );
}

export default GraphicsPreviewPanel;
