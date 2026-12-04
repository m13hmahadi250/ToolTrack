/**
 * Client-Side Fallback OpenGL / GLUT / GLU Execution Engine
 *
 * Used automatically when `/api/compile-graphics` is unavailable (offline mode
 * or static frontend hosting without cached WASM). Parses and executes C/C++
 * OpenGL/GLUT programs (Liang-Barsky, Cohen-Sutherland, DDA, Bresenham,
 * Midpoint Circle, 2D Transformations, Flood/Boundary Fill, etc.) directly
 * onto an HTML5 Canvas with interactive keyboard (WASD), special keys, mouse,
 * timer, and idle callbacks.
 */

export interface ClientGLCallbacks {
  onStdout?: (text: string) => void;
  onStderr?: (text: string) => void;
  onTitleChange?: (title: string) => void;
  onSizeChange?: (width: number, height: number) => void;
}

export interface ClientGLSession {
  stop: () => void;
  triggerRedisplay: () => void;
  triggerKeyDown: (key: string, keyCode: number) => void;
  triggerMouse: (button: number, state: number, x: number, y: number) => void;
  triggerMotion: (x: number, y: number) => void;
  triggerResize: (width: number, height: number) => void;
}

interface Mat4 {
  m: number[];
}

function mat4Identity(): Mat4 {
  return { m: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] };
}

function mat4Multiply(a: Mat4, b: Mat4): Mat4 {
  const out = new Array(16).fill(0);
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) {
        sum += a.m[k * 4 + row] * b.m[col * 4 + k];
      }
      out[col * 4 + row] = sum;
    }
  }
  return { m: out };
}

function transformPoint(mat: Mat4, x: number, y: number, z: number): [number, number, number, number] {
  const m = mat.m;
  const tx = m[0] * x + m[4] * y + m[8] * z + m[12];
  const ty = m[1] * x + m[5] * y + m[9] * z + m[13];
  const tz = m[2] * x + m[6] * y + m[10] * z + m[14];
  const tw = m[3] * x + m[7] * y + m[11] * z + m[15];
  return [tx, ty, tz, tw === 0 ? 1 : tw];
}

function preprocessGLSource(code: string): string {
  let out = '';
  let i = 0;
  while (i < code.length) {
    const ch = code[i];
    if (ch === '"' || ch === "'") {
      const q = ch;
      out += ch;
      i++;
      while (i < code.length) {
        out += code[i];
        if (code[i] === '\\' && i + 1 < code.length) {
          i++;
          out += code[i];
        } else if (code[i] === q) {
          break;
        }
        i++;
      }
      i++;
      continue;
    }
    if (ch === '/' && code[i + 1] === '/') {
      while (i < code.length && code[i] !== '\n') i++;
      continue;
    }
    if (ch === '/' && code[i + 1] === '*') {
      i += 2;
      while (i < code.length && !(code[i] === '*' && code[i + 1] === '/')) i++;
      i += 2;
      out += ' ';
      continue;
    }
    out += ch;
    i++;
  }

  const defines = new Map<string, string>();
  const lines = out.split(/\r?\n/);
  const kept: string[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    const defMatch = trimmed.match(/^#\s*define\s+([A-Za-z_]\w*)\s+(.+)$/);
    if (defMatch && !trimmed.includes('(')) {
      defines.set(defMatch[1], defMatch[2].trim());
      continue;
    }
    if (trimmed.startsWith('#')) {
      continue;
    }
    if (/^\s*using\s+namespace\s+\w+\s*;/.test(trimmed)) {
      continue;
    }
    kept.push(line);
  }

  let res = kept.join('\n');
  for (const [key, val] of defines.entries()) {
    res = res.replace(new RegExp(`\\b${key}\\b`, 'g'), `(${val})`);
  }
  return res;
}

function findMatchingDelimiter(src: string, openIdx: number, openCh: string, closeCh: string): number {
  let depth = 0;
  for (let i = openIdx; i < src.length; i++) {
    const ch = src[i];
    if (ch === '"' || ch === "'") {
      const q = ch;
      i++;
      while (i < src.length) {
        if (src[i] === '\\') i++;
        else if (src[i] === q) break;
        i++;
      }
      continue;
    }
    if (ch === openCh) depth++;
    else if (ch === closeCh) {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

interface ParsedFn {
  name: string;
  params: string[];
  body: string;
}

function splitTopLevelDecls(src: string): { globals: string[]; functions: Map<string, ParsedFn> } {
  const globals: string[] = [];
  const functions = new Map<string, ParsedFn>();
  let i = 0;
  let stmtStart = 0;

  while (i < src.length) {
    const ch = src[i];
    if (ch === '"' || ch === "'") {
      const q = ch;
      i++;
      while (i < src.length) {
        if (src[i] === '\\') i++;
        else if (src[i] === q) break;
        i++;
      }
      i++;
      continue;
    }
    if (ch === ';') {
      const stmt = src.slice(stmtStart, i).trim();
      if (stmt) globals.push(stmt);
      i++;
      stmtStart = i;
      continue;
    }
    if (ch === '{') {
      const closeBrace = findMatchingDelimiter(src, i, '{', '}');
      if (closeBrace === -1) break;
      const header = src.slice(stmtStart, i).trim();
      const body = src.slice(i + 1, closeBrace);

      const fnMatch = header.match(/([A-Za-z_]\w*)\s*\(([^)]*)\)\s*(?:const)?$/);
      if (fnMatch && !/^(?:struct|class|enum)\b/.test(header)) {
        const fnName = fnMatch[1];
        const rawParams = fnMatch[2].trim();
        const params: string[] = [];
        if (rawParams && rawParams !== 'void') {
          for (const p of rawParams.split(',')) {
            const clean = p.replace(/=[^,]+$/, '').replace(/\[[^\]]*\]/g, '').trim();
            const m = clean.match(/([A-Za-z_]\w*)\s*$/);
            if (m) params.push(m[1]);
          }
        }
        functions.set(fnName, { name: fnName, params, body });
      } else {
        const semiAfter = src[closeBrace + 1] === ';';
        globals.push(src.slice(stmtStart, closeBrace + 1).trim());
        i = closeBrace + (semiAfter ? 2 : 1);
        stmtStart = i;
        continue;
      }

      i = closeBrace + 1;
      stmtStart = i;
      continue;
    }
    i++;
  }

  return { globals, functions };
}

function translateCppStatementsToJs(body: string): string {
  let js = body;

  js = js.replace(/(?:std::)?cout\s*<<([\s\S]*?);/g, (_m, exprChain: string) => {
    const parts = exprChain
      .split('<<')
      .map((p) => p.trim())
      .map((p) => (p === 'endl' || p === 'std::endl' ? '"\\n"' : p));
    return `__glPrint(${parts.join(', ')});`;
  });

  js = js.replace(/\bstd::(min|max|abs|fabs|sin|cos|tan|atan2|sqrt|pow|floor|ceil|round|swap)\b/g, '$1');
  js = js.replace(/(\b\d+(?:\.\d+)?)[fFlLuU]+\b/g, '$1');

  js = js.replace(
    /\b(?:const\s+)?(?:unsigned\s+|long\s+long\s+|long\s+|short\s+|signed\s+)?(?:int|float|double|char|bool|GLfloat|GLdouble|GLint|GLuint|GLenum|GLboolean|GLubyte|auto|size_t)\s+([A-Za-z_]\w*)\s*\[\s*\d*\s*\]\s*=\s*\{([^}]*)\}\s*;/g,
    'let $1 = [$2];'
  );
  js = js.replace(
    /\b(?:unsigned\s+|long\s+long\s+|long\s+|short\s+)?(?:int|float|double|char|bool|GLfloat|GLdouble|GLint|GLuint|GLubyte)\s+([A-Za-z_]\w*)\s*\[\s*([^\]]+)\s*\]\s*;/g,
    'let $1 = new Array($2).fill(0);'
  );

  js = js.replace(/\(\s*(?:GLfloat|GLdouble|float|double)\s*\)/g, 'Number');
  js = js.replace(/\(\s*(?:GLint|int|long|short)\s*\)/g, 'Math.trunc');
  js = js.replace(/\(\s*unsigned\s+char\s*\*\s*\)/g, '');
  js = js.replace(/\(\s*const\s+char\s*\*\s*\)/g, '');

  const typePat =
    '(?:const\\s+)?(?:static\\s+)?(?:unsigned\\s+|long\\s+long\\s+|long\\s+|short\\s+|signed\\s+)?(?:int|float|double|char|bool|std::string|string|GLfloat|GLdouble|GLint|GLuint|GLsizei|GLenum|GLboolean|GLubyte|auto|size_t)';
  js = js.replace(new RegExp(`\\b${typePat}\\s+`, 'g'), 'let ');

  return js;
}

export function runClientOpenGL(
  code: string,
  canvas: HTMLCanvasElement,
  callbacks: ClientGLCallbacks = {}
): ClientGLSession {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  let stopped = false;
  let idleRafId: number | null = null;
  const activeTimers = new Set<number>();

  let clearColor = [0, 0, 0, 1];
  let currentColor = [1, 1, 1, 1];
  let pointSize = 1;
  let lineWidth = 1;
  let matrixMode = 0x1700;
  let modelviewStack: Mat4[] = [mat4Identity()];
  let projectionStack: Mat4[] = [mat4Identity()];
  let activePrimitive: number | null = null;
  let primVertices: Array<{ x: number; y: number; z: number; color: number[] }> = [];
  let viewport = { x: 0, y: 0, w: canvas.width || 600, h: canvas.height || 600 };
  let rasterX = 0;
  let rasterY = 0;
  let rasterZ = 0;
  let redisplayQueued = false;

  let displayFn: (() => void) | null = null;
  let keyboardFn: ((key: number, x: number, y: number) => void) | null = null;
  let specialFn: ((key: number, x: number, y: number) => void) | null = null;
  let mouseFn: ((button: number, state: number, x: number, y: number) => void) | null = null;
  let motionFn: ((x: number, y: number) => void) | null = null;
  let passiveMotionFn: ((x: number, y: number) => void) | null = null;
  let reshapeFn: ((w: number, h: number) => void) | null = null;
  let idleFn: (() => void) | null = null;

  const projectPointToCanvas = (x: number, y: number, z: number): [number, number] => {
    const mv = modelviewStack[modelviewStack.length - 1];
    const pr = projectionStack[projectionStack.length - 1];
    const [mx, my, mz] = transformPoint(mv, x, y, z);
    const [cx, cy, , cw] = transformPoint(pr, mx, my, mz);
    const ndcX = cx / cw;
    const ndcY = cy / cw;
    const px = viewport.x + (ndcX * 0.5 + 0.5) * viewport.w;
    const py = canvas.height - (viewport.y + (ndcY * 0.5 + 0.5) * viewport.h);
    return [px, py];
  };

  const colorToCss = (c: number[]) => {
    const r = Math.max(0, Math.min(255, Math.round(c[0] * 255)));
    const g = Math.max(0, Math.min(255, Math.round(c[1] * 255)));
    const b = Math.max(0, Math.min(255, Math.round(c[2] * 255)));
    const a = Math.max(0, Math.min(1, c[3] ?? 1));
    return `rgba(${r}, ${g}, ${b}, ${a})`;
  };

  const currentMatrixStack = () => (matrixMode === 0x1701 ? projectionStack : modelviewStack);

  const glApi: Record<string, any> = {
    GL_COLOR_BUFFER_BIT: 0x00004000,
    GL_DEPTH_BUFFER_BIT: 0x00000100,
    GL_STENCIL_BUFFER_BIT: 0x00000400,
    GL_POINTS: 0x0000,
    GL_LINES: 0x0001,
    GL_LINE_LOOP: 0x0002,
    GL_LINE_STRIP: 0x0003,
    GL_TRIANGLES: 0x0004,
    GL_TRIANGLE_STRIP: 0x0005,
    GL_TRIANGLE_FAN: 0x0006,
    GL_QUADS: 0x0007,
    GL_QUAD_STRIP: 0x0008,
    GL_POLYGON: 0x0009,
    GL_MODELVIEW: 0x1700,
    GL_PROJECTION: 0x1701,
    GL_TEXTURE: 0x1702,
    GL_DEPTH_TEST: 0x0b71,
    GL_BLEND: 0x0be2,
    GL_SRC_ALPHA: 0x0302,
    GL_ONE_MINUS_SRC_ALPHA: 0x0303,
    GL_SMOOTH: 0x1d01,
    GL_FLAT: 0x1d00,
    GL_RGB: 0x1907,
    GL_RGBA: 0x1908,
    GL_FLOAT: 0x1406,
    GL_UNSIGNED_BYTE: 0x1401,
    GL_TRUE: 1,
    GL_FALSE: 0,
    GLUT_SINGLE: 0x0000,
    GLUT_RGB: 0x0000,
    GLUT_RGBA: 0x0000,
    GLUT_DOUBLE: 0x0002,
    GLUT_DEPTH: 0x0010,
    GLUT_LEFT_BUTTON: 0,
    GLUT_MIDDLE_BUTTON: 1,
    GLUT_RIGHT_BUTTON: 2,
    GLUT_DOWN: 0,
    GLUT_UP: 1,
    GLUT_KEY_F1: 1,
    GLUT_KEY_LEFT: 100,
    GLUT_KEY_UP: 101,
    GLUT_KEY_RIGHT: 102,
    GLUT_KEY_DOWN: 103,
    GLUT_BITMAP_9_BY_15: 1,
    GLUT_BITMAP_8_BY_13: 2,
    GLUT_BITMAP_TIMES_ROMAN_10: 3,
    GLUT_BITMAP_TIMES_ROMAN_24: 4,
    GLUT_BITMAP_HELVETICA_10: 5,
    GLUT_BITMAP_HELVETICA_12: 6,
    GLUT_BITMAP_HELVETICA_18: 7,
    M_PI: Math.PI,

    __glPrint: (...args: any[]) => {
      callbacks.onStdout?.(args.map((a) => String(a ?? '')).join(''));
    },
    printf: (fmt: string, ...args: any[]) => {
      let idx = 0;
      const formatted = String(fmt ?? '').replace(/%(?:[-+ 0#]*)?(?:\d+)?(?:\.(\d+))?(?:ll|l|h)?([dfsucx])/g, (_m, prec, spec) => {
        const val = args[idx++];
        if (spec === 'd' || spec === 'i') return String(Math.trunc(Number(val ?? 0)));
        if (spec === 'f') {
          const p = prec !== undefined ? Number(prec) : 6;
          return Number(val ?? 0).toFixed(p);
        }
        if (spec === 'c') return typeof val === 'number' ? String.fromCharCode(val) : String(val ?? '');
        if (spec === 'x') return Math.trunc(Number(val ?? 0)).toString(16);
        return String(val ?? '');
      });
      callbacks.onStdout?.(formatted);
    },
    abs: Math.abs,
    fabs: Math.abs,
    sin: Math.sin,
    cos: Math.cos,
    tan: Math.tan,
    atan2: Math.atan2,
    sqrt: Math.sqrt,
    pow: Math.pow,
    floor: Math.floor,
    ceil: Math.ceil,
    round: Math.round,
    min: Math.min,
    max: Math.max,
    strlen: (s: string) => String(s ?? '').length,

    glClearColor: (r: number, g: number, b: number, a: number) => {
      clearColor = [r, g, b, a];
    },
    glClear: (mask: number) => {
      if (!ctx) return;
      if (mask & 0x4000) {
        ctx.fillStyle = colorToCss(clearColor);
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
    },
    glColor3f: (r: number, g: number, b: number) => {
      currentColor = [r, g, b, 1];
    },
    glColor3d: (r: number, g: number, b: number) => {
      currentColor = [r, g, b, 1];
    },
    glColor3ub: (r: number, g: number, b: number) => {
      currentColor = [r / 255, g / 255, b / 255, 1];
    },
    glColor4f: (r: number, g: number, b: number, a: number) => {
      currentColor = [r, g, b, a];
    },
    glColor4d: (r: number, g: number, b: number, a: number) => {
      currentColor = [r, g, b, a];
    },
    glPointSize: (s: number) => {
      pointSize = Math.max(1, s);
    },
    glLineWidth: (w: number) => {
      lineWidth = Math.max(1, w);
    },
    glEnable: () => {},
    glDisable: () => {},
    glBlendFunc: () => {},
    glShadeModel: () => {},
    glViewport: (x: number, y: number, w: number, h: number) => {
      viewport = { x, y, w, h };
    },
    glMatrixMode: (mode: number) => {
      matrixMode = mode;
    },
    glLoadIdentity: () => {
      const stack = currentMatrixStack();
      stack[stack.length - 1] = mat4Identity();
    },
    glPushMatrix: () => {
      const stack = currentMatrixStack();
      stack.push({ m: [...stack[stack.length - 1].m] });
    },
    glPopMatrix: () => {
      const stack = currentMatrixStack();
      if (stack.length > 1) stack.pop();
    },
    glOrtho: (l: number, r: number, b: number, t: number, n: number, f: number) => {
      const rl = r - l || 1;
      const tb = t - b || 1;
      const fn = f - n || 1;
      const ortho: Mat4 = {
        m: [
          2 / rl, 0, 0, 0,
          0, 2 / tb, 0, 0,
          0, 0, -2 / fn, 0,
          -(r + l) / rl, -(t + b) / tb, -(f + n) / fn, 1,
        ],
      };
      const stack = currentMatrixStack();
      stack[stack.length - 1] = mat4Multiply(stack[stack.length - 1], ortho);
    },
    gluOrtho2D: (l: number, r: number, b: number, t: number) => {
      glApi.glOrtho(l, r, b, t, -1, 1);
    },
    gluPerspective: (fovy: number, aspect: number, zNear: number, zFar: number) => {
      const f = 1 / Math.tan(((fovy * Math.PI) / 180) / 2);
      const nf = 1 / (zNear - zFar || -1);
      const persp: Mat4 = {
        m: [
          f / (aspect || 1), 0, 0, 0,
          0, f, 0, 0,
          0, 0, (zFar + zNear) * nf, -1,
          0, 0, 2 * zFar * zNear * nf, 0,
        ],
      };
      const stack = currentMatrixStack();
      stack[stack.length - 1] = mat4Multiply(stack[stack.length - 1], persp);
    },
    gluLookAt: (
      ex: number, ey: number, ez: number,
      cx: number, cy: number, cz: number,
      ux: number, uy: number, uz: number
    ) => {
      let fx = cx - ex, fy = cy - ey, fz = cz - ez;
      const fLen = Math.hypot(fx, fy, fz) || 1;
      fx /= fLen; fy /= fLen; fz /= fLen;
      let sx = fy * uz - fz * uy;
      let sy = fz * ux - fx * uz;
      let sz = fx * uy - fy * ux;
      const sLen = Math.hypot(sx, sy, sz) || 1;
      sx /= sLen; sy /= sLen; sz /= sLen;
      const upx = sy * fz - sz * fy;
      const upy = sz * fx - sx * fz;
      const upz = sx * fy - sy * fx;
      const look: Mat4 = {
        m: [
          sx, upx, -fx, 0,
          sy, upy, -fy, 0,
          sz, upz, -fz, 0,
          -(sx * ex + sy * ey + sz * ez),
          -(upx * ex + upy * ey + upz * ez),
          fx * ex + fy * ey + fz * ez,
          1,
        ],
      };
      const stack = currentMatrixStack();
      stack[stack.length - 1] = mat4Multiply(stack[stack.length - 1], look);
    },
    glTranslatef: (tx: number, ty: number, tz: number) => {
      const t: Mat4 = { m: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, tx, ty, tz, 1] };
      const stack = currentMatrixStack();
      stack[stack.length - 1] = mat4Multiply(stack[stack.length - 1], t);
    },
    glTranslated: (tx: number, ty: number, tz: number) => glApi.glTranslatef(tx, ty, tz),
    glScalef: (sx: number, sy: number, sz: number) => {
      const s: Mat4 = { m: [sx, 0, 0, 0, 0, sy, 0, 0, 0, 0, sz, 0, 0, 0, 0, 1] };
      const stack = currentMatrixStack();
      stack[stack.length - 1] = mat4Multiply(stack[stack.length - 1], s);
    },
    glScaled: (sx: number, sy: number, sz: number) => glApi.glScalef(sx, sy, sz),
    glRotatef: (deg: number, ax: number, ay: number, az: number) => {
      const len = Math.hypot(ax, ay, az) || 1;
      const x = ax / len, y = ay / len, z = az / len;
      const rad = (deg * Math.PI) / 180;
      const c = Math.cos(rad), s = Math.sin(rad), t = 1 - c;
      const rot: Mat4 = {
        m: [
          x * x * t + c, y * x * t + z * s, z * x * t - y * s, 0,
          x * y * t - z * s, y * y * t + c, z * y * t + x * s, 0,
          x * z * t + y * s, y * z * t - x * s, z * z * t + c, 0,
          0, 0, 0, 1,
        ],
      };
      const stack = currentMatrixStack();
      stack[stack.length - 1] = mat4Multiply(stack[stack.length - 1], rot);
    },
    glRotated: (deg: number, ax: number, ay: number, az: number) => glApi.glRotatef(deg, ax, ay, az),

    glBegin: (mode: number) => {
      activePrimitive = mode;
      primVertices = [];
    },
    glVertex2f: (x: number, y: number) => {
      primVertices.push({ x, y, z: 0, color: [...currentColor] });
    },
    glVertex2i: (x: number, y: number) => glApi.glVertex2f(x, y),
    glVertex2d: (x: number, y: number) => glApi.glVertex2f(x, y),
    glVertex3f: (x: number, y: number, z: number) => {
      primVertices.push({ x, y, z, color: [...currentColor] });
    },
    glVertex3i: (x: number, y: number, z: number) => glApi.glVertex3f(x, y, z),
    glVertex3d: (x: number, y: number, z: number) => glApi.glVertex3f(x, y, z),

    glEnd: () => {
      if (!ctx || activePrimitive === null || primVertices.length === 0) {
        activePrimitive = null;
        primVertices = [];
        return;
      }

      const pts = primVertices.map((v) => ({
        ...v,
        screen: projectPointToCanvas(v.x, v.y, v.z),
      }));

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = lineWidth;

      const strokeSeg = (a: typeof pts[0], b: typeof pts[0]) => {
        ctx.strokeStyle = colorToCss(a.color);
        ctx.beginPath();
        ctx.moveTo(a.screen[0], a.screen[1]);
        ctx.lineTo(b.screen[0], b.screen[1]);
        ctx.stroke();
      };

      const fillPoly = (polyPts: typeof pts) => {
        if (polyPts.length < 3) return;
        ctx.fillStyle = colorToCss(polyPts[0].color);
        ctx.beginPath();
        ctx.moveTo(polyPts[0].screen[0], polyPts[0].screen[1]);
        for (let k = 1; k < polyPts.length; k++) {
          ctx.lineTo(polyPts[k].screen[0], polyPts[k].screen[1]);
        }
        ctx.closePath();
        ctx.fill();
      };

      switch (activePrimitive) {
        case 0x0000:
          for (const p of pts) {
            ctx.fillStyle = colorToCss(p.color);
            ctx.fillRect(p.screen[0] - pointSize / 2, p.screen[1] - pointSize / 2, pointSize, pointSize);
          }
          break;
        case 0x0001:
          for (let i = 0; i + 1 < pts.length; i += 2) {
            strokeSeg(pts[i], pts[i + 1]);
          }
          break;
        case 0x0003:
          for (let i = 0; i + 1 < pts.length; i++) {
            strokeSeg(pts[i], pts[i + 1]);
          }
          break;
        case 0x0002:
          for (let i = 0; i < pts.length; i++) {
            strokeSeg(pts[i], pts[(i + 1) % pts.length]);
          }
          break;
        case 0x0004:
          for (let i = 0; i + 2 < pts.length; i += 3) {
            fillPoly([pts[i], pts[i + 1], pts[i + 2]]);
          }
          break;
        case 0x0005:
          for (let i = 0; i + 2 < pts.length; i++) {
            fillPoly([pts[i], pts[i + 1], pts[i + 2]]);
          }
          break;
        case 0x0006:
          for (let i = 1; i + 1 < pts.length; i++) {
            fillPoly([pts[0], pts[i], pts[i + 1]]);
          }
          break;
        case 0x0007:
          for (let i = 0; i + 3 < pts.length; i += 4) {
            fillPoly([pts[i], pts[i + 1], pts[i + 2], pts[i + 3]]);
          }
          break;
        case 0x0008:
          for (let i = 0; i + 3 < pts.length; i += 2) {
            fillPoly([pts[i], pts[i + 1], pts[i + 3], pts[i + 2]]);
          }
          break;
        case 0x0009:
          fillPoly(pts);
          break;
      }

      activePrimitive = null;
      primVertices = [];
    },

    glRectf: (x1: number, y1: number, x2: number, y2: number) => {
      glApi.glBegin(0x0007);
      glApi.glVertex2f(x1, y1);
      glApi.glVertex2f(x2, y1);
      glApi.glVertex2f(x2, y2);
      glApi.glVertex2f(x1, y2);
      glApi.glEnd();
    },
    glRecti: (x1: number, y1: number, x2: number, y2: number) => glApi.glRectf(x1, y1, x2, y2),
    glRectd: (x1: number, y1: number, x2: number, y2: number) => glApi.glRectf(x1, y1, x2, y2),

    glRasterPos2f: (x: number, y: number) => {
      rasterX = x;
      rasterY = y;
      rasterZ = 0;
    },
    glRasterPos2i: (x: number, y: number) => glApi.glRasterPos2f(x, y),
    glRasterPos2d: (x: number, y: number) => glApi.glRasterPos2f(x, y),
    glRasterPos3f: (x: number, y: number, z: number) => {
      rasterX = x;
      rasterY = y;
      rasterZ = z;
    },

    glutBitmapCharacter: (font: number, ch: number) => {
      if (!ctx) return;
      const [sx, sy] = projectPointToCanvas(rasterX, rasterY, rasterZ);
      const pxHeight = font === 4 ? 22 : font === 7 ? 18 : font === 1 ? 15 : 13;
      ctx.font = `${pxHeight}px monospace`;
      ctx.fillStyle = colorToCss(currentColor);
      const str = String.fromCharCode(ch & 0x7f);
      ctx.fillText(str, sx, sy);
      const advWorld = (ctx.measureText(str).width / Math.max(1, viewport.w)) * 2;
      rasterX += advWorld;
    },
    glutBitmapString: (font: number, text: string) => {
      for (const ch of String(text ?? '')) {
        glApi.glutBitmapCharacter(font, ch.charCodeAt(0));
      }
    },

    glReadPixels: (x: number, y: number, w: number, h: number, format: number, type: number, outArr: any) => {
      if (!ctx || !outArr) return;
      const img = ctx.getImageData(x, canvas.height - y - h, w, h).data;
      const isFloat = type === 0x1406;
      const comps = format === 0x1907 ? 3 : 4;
      for (let i = 0; i < w * h; i++) {
        for (let c = 0; c < comps; c++) {
          outArr[i * comps + c] = isFloat ? img[i * 4 + c] / 255 : img[i * 4 + c];
        }
      }
    },

    glutSolidCube: (size: number) => {
      const s = size * 0.5;
      const faces = [
        [[-s, -s, s], [s, -s, s], [s, s, s], [-s, s, s]],
        [[-s, -s, -s], [-s, s, -s], [s, s, -s], [s, -s, -s]],
        [[-s, s, -s], [-s, s, s], [s, s, s], [s, s, -s]],
        [[-s, -s, -s], [s, -s, -s], [s, -s, s], [-s, -s, s]],
        [[s, -s, -s], [s, s, -s], [s, s, s], [s, -s, s]],
        [[-s, -s, -s], [-s, -s, s], [-s, s, s], [-s, s, -s]],
      ];
      for (const f of faces) {
        glApi.glBegin(0x0002);
        for (const v of f) glApi.glVertex3f(v[0], v[1], v[2]);
        glApi.glEnd();
      }
    },
    glutWireCube: (size: number) => glApi.glutSolidCube(size),

    glFlush: () => {},
    glutSwapBuffers: () => {},
    glutInit: () => {},
    glutInitDisplayMode: () => {},
    glutInitWindowPosition: () => {},
    glutInitWindowSize: (w: number, h: number) => {
      if (w >= 100 && h >= 100) {
        canvas.width = w;
        canvas.height = h;
        viewport = { x: 0, y: 0, w, h };
        callbacks.onSizeChange?.(w, h);
      }
    },
    glutCreateWindow: (title: string) => {
      if (title) callbacks.onTitleChange?.(String(title));
      return 1;
    },
    glutSetWindowTitle: (title: string) => {
      if (title) callbacks.onTitleChange?.(String(title));
    },
    glutDisplayFunc: (fn: () => void) => {
      displayFn = fn;
    },
    glutKeyboardFunc: (fn: (key: number, x: number, y: number) => void) => {
      keyboardFn = fn;
    },
    glutSpecialFunc: (fn: (key: number, x: number, y: number) => void) => {
      specialFn = fn;
    },
    glutMouseFunc: (fn: (button: number, state: number, x: number, y: number) => void) => {
      mouseFn = fn;
    },
    glutMotionFunc: (fn: (x: number, y: number) => void) => {
      motionFn = fn;
    },
    glutPassiveMotionFunc: (fn: (x: number, y: number) => void) => {
      passiveMotionFn = fn;
    },
    glutReshapeFunc: (fn: (w: number, h: number) => void) => {
      reshapeFn = fn;
    },
    glutIdleFunc: (fn: () => void) => {
      idleFn = fn;
    },
    glutTimerFunc: (ms: number, fn: (val: number) => void, val: number) => {
      if (stopped) return;
      const tid = window.setTimeout(() => {
        activeTimers.delete(tid);
        if (!stopped && fn) {
          try {
            fn(val);
          } catch (err) {
            callbacks.onStderr?.(`[GLUT Timer Error]: ${String(err)}\n`);
          }
        }
      }, Math.max(0, ms));
      activeTimers.add(tid);
    },
    glutPostRedisplay: () => {
      if (stopped || redisplayQueued) return;
      redisplayQueued = true;
      requestAnimationFrame(() => {
        redisplayQueued = false;
        if (!stopped && displayFn) {
          try {
            displayFn();
          } catch (err) {
            callbacks.onStderr?.(`[GLUT Display Error]: ${String(err)}\n`);
          }
        }
      });
    },
    glutMainLoop: () => {
      if (reshapeFn) {
        reshapeFn(canvas.width, canvas.height);
      }
      if (displayFn) {
        displayFn();
      }
      if (idleFn) {
        const tick = () => {
          if (stopped || !idleFn) return;
          idleFn();
          idleRafId = requestAnimationFrame(tick);
        };
        idleRafId = requestAnimationFrame(tick);
      }
    },
  };

  try {
    const pre = preprocessGLSource(code);
    const { globals, functions } = splitTopLevelDecls(pre);

    const globalsJs = globals.map((g) => translateCppStatementsToJs(g) + ';').join('\n');
    const fnDefsJs = Array.from(functions.values())
      .map((fn) => {
        const jsBody = translateCppStatementsToJs(fn.body);
        return `function ${fn.name}(${fn.params.join(', ')}) {\n${jsBody}\n}`;
      })
      .join('\n\n');

    const runnerScript = `
      "use strict";
      ${globalsJs}
      ${fnDefsJs}
      if (typeof main === 'function') {
        main(0, []);
      }
    `;

    const argNames = Object.keys(glApi);
    const argValues = argNames.map((k) => glApi[k]);
    const compiledFn = new Function(...argNames, runnerScript);
    compiledFn(...argValues);
  } catch (err: any) {
    callbacks.onStderr?.(`[Offline OpenGL Fallback Error]: ${err?.message || String(err)}\n`);
  }

  return {
    stop: () => {
      stopped = true;
      if (idleRafId !== null) cancelAnimationFrame(idleRafId);
      activeTimers.forEach((tid) => clearTimeout(tid));
      activeTimers.clear();
    },
    triggerRedisplay: () => {
      if (!stopped && displayFn) displayFn();
    },
    triggerKeyDown: (key: string, keyCode: number) => {
      if (stopped) return;
      if (key.length === 1 && keyboardFn) {
        keyboardFn(key.charCodeAt(0), 0, 0);
      } else if (key === 'ArrowLeft' && specialFn) {
        specialFn(100, 0, 0);
      } else if (key === 'ArrowUp' && specialFn) {
        specialFn(101, 0, 0);
      } else if (key === 'ArrowRight' && specialFn) {
        specialFn(102, 0, 0);
      } else if (key === 'ArrowDown' && specialFn) {
        specialFn(103, 0, 0);
      } else if ((key === 'Escape' || key === 'Enter') && keyboardFn) {
        keyboardFn(key === 'Escape' ? 27 : 13, 0, 0);
      } else if (keyboardFn && keyCode > 0 && keyCode < 128) {
        keyboardFn(keyCode, 0, 0);
      }
    },
    triggerMouse: (button: number, state: number, x: number, y: number) => {
      if (!stopped && mouseFn) mouseFn(button, state, x, y);
    },
    triggerMotion: (x: number, y: number) => {
      if (!stopped && motionFn) motionFn(x, y);
      if (!stopped && passiveMotionFn) passiveMotionFn(x, y);
    },
    triggerResize: (w: number, h: number) => {
      if (!stopped) {
        canvas.width = w;
        canvas.height = h;
        viewport = { x: 0, y: 0, w, h };
        reshapeFn?.(w, h);
        displayFn?.();
      }
    },
  };
}
