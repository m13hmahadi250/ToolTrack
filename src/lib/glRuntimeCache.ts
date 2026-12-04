/**
 * ToolTrack OpenGL / GLUT WebAssembly Cache & Project Detector
 *
 * 1. Detects C/C++ OpenGL/GLUT/FreeGLUT graphical projects cleanly without false positives.
 * 2. Extracts window title, initial window size, and shader usage hints.
 * 3. Caches compiled Emscripten WebAssembly + JS bundles locally in IndexedDB
 *    for instant re-runs and offline availability.
 */

export interface CachedGraphicsBinary {
  codeHash: string;
  language: 'c' | 'cpp';
  jsCode: string;
  wasmBase64: string;
  windowTitle: string;
  initWidth: number;
  initHeight: number;
  ffpOnly: boolean;
  engine: string;
  cachedAt: number;
}

const GL_CACHE_DB = 'tooltrack_gl_wasm_cache_v1';
const GL_CACHE_STORE = 'binaries';
const MAX_CACHED_GL_ENTRIES = 25;

export function detectOpenGLProject(code: string): boolean {
  if (!code) return false;
  return (
    /#\s*include\s*<\s*(?:GL\/(?:glut|freeglut|freeglut_std|gl|glu|glew)|GLUT\/glut|GLFW\/glfw3)\.h\s*>/i.test(
      code
    ) ||
    /\b(?:glutInit|glutCreateWindow|glutMainLoop|glutDisplayFunc|gluOrtho2D)\s*\(/.test(code)
  );
}

export function extractGlutMetadata(code: string): {
  windowTitle: string;
  width: number;
  height: number;
  usesCustomShaders: boolean;
} {
  let windowTitle = 'ToolTrack OpenGL Preview';
  const titleMatch = code.match(/glutCreateWindow\s*\(\s*"([^"\n]{1,120})"\s*\)/);
  if (titleMatch && titleMatch[1]) {
    windowTitle = titleMatch[1];
  }

  let width = 600;
  let height = 600;
  const sizeMatch = code.match(/glutInitWindowSize\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)/);
  if (sizeMatch) {
    const w = parseInt(sizeMatch[1], 10);
    const h = parseInt(sizeMatch[2], 10);
    if (w >= 100 && w <= 2560 && h >= 100 && h <= 2560) {
      width = w;
      height = h;
    }
  }

  const usesCustomShaders = /\b(?:glCreateShader|glShaderSource|glCompileShader|glUseProgram)\b/.test(
    code
  );

  return { windowTitle, width, height, usesCustomShaders };
}

export async function computeGlCodeHash(language: 'c' | 'cpp', code: string): Promise<string> {
  const input = `gl-v1:${language}:${code}`;
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const encoded = new TextEncoder().encode(input);
      const digest = await crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(digest))
        .slice(0, 12)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {}
  let h1 = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h1 ^= input.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193);
  }
  return `fnv-${(h1 >>> 0).toString(16)}-${input.length}`;
}

function openGlCacheDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const req = indexedDB.open(GL_CACHE_DB, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(GL_CACHE_STORE)) {
          db.createObjectStore(GL_CACHE_STORE, { keyPath: 'codeHash' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function getCachedGraphicsBinary(
  codeHash: string
): Promise<CachedGraphicsBinary | null> {
  const db = await openGlCacheDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(GL_CACHE_STORE, 'readonly');
      const req = tx.objectStore(GL_CACHE_STORE).get(codeHash);
      req.onsuccess = () => {
        db.close();
        resolve((req.result as CachedGraphicsBinary) || null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      try {
        db.close();
      } catch {}
      resolve(null);
    }
  });
}

export async function saveCachedGraphicsBinary(entry: CachedGraphicsBinary): Promise<void> {
  const db = await openGlCacheDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(GL_CACHE_STORE, 'readwrite');
      const store = tx.objectStore(GL_CACHE_STORE);
      store.put(entry);

      const getAllReq = store.getAll();
      getAllReq.onsuccess = () => {
        const items = (getAllReq.result as CachedGraphicsBinary[]) || [];
        if (items.length > MAX_CACHED_GL_ENTRIES) {
          items.sort((a, b) => a.cachedAt - b.cachedAt);
          const toDelete = items.length - MAX_CACHED_GL_ENTRIES;
          for (let i = 0; i < toDelete; i++) {
            store.delete(items[i].codeHash);
          }
        }
      };

      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      try {
        db.close();
      } catch {}
      resolve();
    }
  });
}

export async function countCachedGraphicsBinaries(): Promise<number> {
  const db = await openGlCacheDb();
  if (!db) return 0;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(GL_CACHE_STORE, 'readonly');
      const req = tx.objectStore(GL_CACHE_STORE).count();
      req.onsuccess = () => {
        db.close();
        resolve(Number(req.result || 0));
      };
      req.onerror = () => {
        db.close();
        resolve(0);
      };
    } catch {
      try {
        db.close();
      } catch {}
      resolve(0);
    }
  });
}
