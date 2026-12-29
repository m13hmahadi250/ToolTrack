/**
 * Client-Side OpenGL / GLUT / GLU Execution Engine
 *
 * Used automatically when `/api/compile-graphics` is unavailable (static Vercel
 * hosting, offline mode, or when WebGL context creation is unavailable).
 * Parses and executes C/C++ OpenGL/GLUT programs (Liang-Barsky, Cohen-Sutherland,
 * Sutherland-Hodgman, DDA, Bresenham, Midpoint Circle, 2D/3D Transformations,
 * Flood/Boundary Fill, etc.) onto an HTML5 Canvas with interactive keyboard
 * (WASD), special keys, mouse, timer, and idle callbacks.
 */

export interface ClientGLCallbacks {
  onStdout?: (text: string) => void;
  onStderr?: (text: string) => void;
  onError?: (message: string) => void;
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
  const joined = code.replace(/\\\r?\n/g, ' ');

  // Strip comments while preserving string/char literals
  let out = '';
  let i = 0;
  while (i < joined.length) {
    const ch = joined[i];
    if (ch === '"' || ch === "'") {
      const q = ch;
      out += ch;
      i++;
      while (i < joined.length) {
        out += joined[i];
        if (joined[i] === '\\' && i + 1 < joined.length) {
          i++;
          out += joined[i];
        } else if (joined[i] === q) {
          break;
        }
        i++;
      }
      i++;
      continue;
    }
    if (ch === '/' && joined[i + 1] === '/') {
      while (i < joined.length && joined[i] !== '\n') i++;
      continue;
    }
    if (ch === '/' && joined[i + 1] === '*') {
      i += 2;
      while (i < joined.length && !(joined[i] === '*' && joined[i + 1] === '/')) i++;
      i += 2;
      out += ' ';
      continue;
    }
    out += ch;
    i++;
  }

  const defines = new Map<string, string>();
  const typeAliases = new Map<string, string>();
  const lines = out.split(/\r?\n/);
  const kept: string[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    const defMatch = trimmed.match(/^#\s*define\s+([A-Za-z_]\w*)\s+(.+)$/);
    if (defMatch && !/^#\s*define\s+[A-Za-z_]\w*\s*\(/.test(trimmed)) {
      defines.set(defMatch[1], defMatch[2].trim());
      continue;
    }
    if (trimmed.startsWith('#')) {
      continue;
    }
    const usingAlias = trimmed.match(/^using\s+([A-Za-z_]\w*)\s*=\s*([^;]+)\s*;$/);
    if (usingAlias) {
      typeAliases.set(usingAlias[1], usingAlias[2].trim());
      continue;
    }
    if (/^using\s+namespace\s+[\w:]+\s*;/.test(trimmed)) {
      continue;
    }
    kept.push(line);
  }

  let res = kept.join('\n');
  for (const [key, val] of defines.entries()) {
    res = res.replace(new RegExp(`(?<!\\.)\\b${key}\\b(?!\\s*=(?!=))`, 'g'), `(${val})`);
  }
  for (const [alias, target] of typeAliases.entries()) {
    res = res.replace(new RegExp(`(?<!\\.)\\b${alias}\\b`, 'g'), target);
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

function findBalancedAngles(src: string, openIdx: number): number {
  let depth = 0;
  for (let i = openIdx; i < src.length; i++) {
    if (src[i] === '<') depth++;
    else if (src[i] === '>') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function splitTopLevelArgs(src: string): string[] {
  const parts: string[] = [];
  let depthParen = 0;
  let depthBrace = 0;
  let depthBracket = 0;
  let depthAngle = 0;
  let start = 0;
  for (let i = 0; i < src.length; i++) {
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
    if (ch === '(') depthParen++;
    else if (ch === ')') depthParen = Math.max(0, depthParen - 1);
    else if (ch === '{') depthBrace++;
    else if (ch === '}') depthBrace = Math.max(0, depthBrace - 1);
    else if (ch === '[') depthBracket++;
    else if (ch === ']') depthBracket = Math.max(0, depthBracket - 1);
    else if (ch === '<' && depthParen === 0 && depthBrace === 0) depthAngle++;
    else if (ch === '>' && depthAngle > 0 && depthParen === 0 && depthBrace === 0) depthAngle--;
    else if (
      ch === ',' &&
      depthParen === 0 &&
      depthBrace === 0 &&
      depthBracket === 0 &&
      depthAngle === 0
    ) {
      parts.push(src.slice(start, i).trim());
      start = i + 1;
    }
  }
  const tail = src.slice(start).trim();
  if (tail) parts.push(tail);
  return parts;
}

interface ParsedFn {
  name: string;
  returnType: string;
  params: string[];
  vectorRefParams: string[];
  vectorParamTypes: Array<[string, string]>;
  body: string;
}

interface ParsedStruct {
  name: string;
  fields: Array<{ name: string; defaultExpr: string }>;
}

function isForwardPrototype(stmt: string): boolean {
  const s = stmt.trim();
  if (!s || s.includes('=') || s.includes('{')) return false;
  return /^(?:(?:static|inline|extern|const|virtual|constexpr)\s+)*(?:(?:std::)?vector\s*<[^>]+>|(?:std::)?pair\s*<[^>]+>|void|bool|char|short|int|long(?:\s+long)?|float|double|unsigned(?:\s+\w+)?|signed(?:\s+\w+)?|size_t|GL\w+|std::\w+|[A-Za-z_]\w*)\s*[*&]*\s*[A-Za-z_]\w*\s*\([^;{}]*\)\s*(?:const)?$/.test(
    s
  );
}

function parseStructDecl(raw: string): ParsedStruct | null {
  const m = raw.match(/^(?:typedef\s+)?struct\s*([A-Za-z_]\w*)?\s*\{([\s\S]*)\}\s*([A-Za-z_]\w*)?$/);
  if (!m) return null;
  const name = m[3] || m[1];
  if (!name) return null;
  const fields: Array<{ name: string; defaultExpr: string }> = [];
  const body = m[2];
  for (const part of body.split(';')) {
    const clean = part.trim();
    if (!clean) continue;
    const stripped = clean.replace(
      /^(?:const\s+|static\s+|unsigned\s+|long\s+long\s+|long\s+|short\s+|signed\s+)*(?:int|float|double|char|bool|std::string|string|GL\w+|size_t)\s+/,
      ''
    );
    if (stripped === clean) continue;
    for (const item of stripped.split(',')) {
      const eqIdx = item.indexOf('=');
      const fname = (eqIdx >= 0 ? item.slice(0, eqIdx) : item)
        .replace(/\[[^\]]*\]/g, '')
        .replace(/[*&]/g, '')
        .trim();
      if (!fname || !/^[A-Za-z_]\w*$/.test(fname)) continue;
      const def = eqIdx >= 0 ? item.slice(eqIdx + 1).trim() : '0';
      fields.push({ name: fname, defaultExpr: def || '0' });
    }
  }
  return { name, fields };
}

function parseEnumDecl(raw: string): string | null {
  const m = raw.match(/^(?:typedef\s+)?enum(?:\s+(?:class\s+)?[A-Za-z_]\w*)?\s*\{([\s\S]*)\}(?:\s*[A-Za-z_]\w*)?$/);
  if (!m) return null;
  const items = m[1]
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
  let nextVal = 0;
  const decls: string[] = [];
  for (const item of items) {
    const eqIdx = item.indexOf('=');
    if (eqIdx >= 0) {
      const k = item.slice(0, eqIdx).trim();
      const vStr = item.slice(eqIdx + 1).trim();
      const num = Number(vStr);
      decls.push(`${k} = ${vStr}`);
      if (Number.isFinite(num)) nextVal = num + 1;
      else nextVal++;
    } else {
      decls.push(`${item} = ${nextVal}`);
      nextVal++;
    }
  }
  return decls.length > 0 ? `let ${decls.join(', ')}` : null;
}

function splitTopLevelDecls(src: string): {
  globals: string[];
  functions: Map<string, ParsedFn>;
  structs: Map<string, ParsedStruct>;
} {
  const globals: string[] = [];
  const functions = new Map<string, ParsedFn>();
  const structs = new Map<string, ParsedStruct>();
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
      if (stmt && !/^typedef\b/.test(stmt) && !isForwardPrototype(stmt)) {
        globals.push(stmt);
      }
      i++;
      stmtStart = i;
      continue;
    }
    if (ch === '{') {
      const closeBrace = findMatchingDelimiter(src, i, '{', '}');
      if (closeBrace === -1) break;
      const header = src.slice(stmtStart, i).trim();
      const body = src.slice(i + 1, closeBrace);

      const fnMatch = header.match(/([\s\S]*?)\b([A-Za-z_]\w*)\s*\(([^)]*)\)\s*(?:const)?$/);
      if (fnMatch && !/^(?:typedef\s+)?(?:struct|class|enum)\b/.test(header) && !header.includes('=')) {
        const returnType = fnMatch[1].trim();
        const fnName = fnMatch[2];
        const rawParams = fnMatch[3].trim();
        const params: string[] = [];
        const vectorRefParams: string[] = [];
        const vectorParamTypes: Array<[string, string]> = [];
        if (rawParams && rawParams !== 'void') {
          const splitParams = splitTopLevelArgs(rawParams);
          splitParams.forEach((p, idx) => {
            const vecTypeMatch = p.match(/\b(?:std::)?vector\s*<([\s\S]+?)>\s*([&*])?/);
            const isVecRef = /\b(?:std::)?vector\s*<[\s\S]+>\s*&/.test(p) && !/^\s*const\b/.test(p);
            const clean = p
              .replace(/=[^,]+$/, '')
              .replace(/\[[^\]]*\]/g, '')
              .replace(/[*&]/g, ' ')
              .trim();
            const tokens = clean.split(/\s+/).filter(Boolean);
            const lastTok = tokens[tokens.length - 1] || '';
            const isTypeOnly =
              tokens.length <= 1 &&
              /^(?:void|int|float|double|char|bool|long|short|unsigned|signed|GL\w+|size_t)$/.test(
                lastTok
              );
            if (!isTypeOnly && /^[A-Za-z_]\w*$/.test(lastTok)) {
              params.push(lastTok);
              if (isVecRef) vectorRefParams.push(lastTok);
              if (vecTypeMatch) {
                vectorParamTypes.push([lastTok, vecTypeMatch[1].replace(/\b(?:const|struct)\b/g, '').trim()]);
              }
            } else {
              params.push(`__unused_arg_${idx}`);
            }
          });
        }
        functions.set(fnName, { name: fnName, returnType, params, vectorRefParams, vectorParamTypes, body });
      } else {
        let endIdx = closeBrace + 1;
        while (endIdx < src.length && /\s/.test(src[endIdx])) endIdx++;
        let tail = '';
        if (src[endIdx] && src[endIdx] !== ';') {
          const semi = src.indexOf(';', endIdx);
          if (semi !== -1) {
            tail = src.slice(endIdx, semi).trim();
            endIdx = semi;
          }
        }
        const fullStmt = (src.slice(stmtStart, closeBrace + 1) + (tail ? ' ' + tail : '')).trim();
        const parsedStruct = parseStructDecl(fullStmt);
        if (parsedStruct) {
          structs.set(parsedStruct.name, parsedStruct);
        } else {
          const parsedEnum = parseEnumDecl(fullStmt);
          if (parsedEnum) {
            globals.push(parsedEnum);
          } else if (!/^typedef\b/.test(fullStmt)) {
            globals.push(fullStmt);
          }
        }
        i = src[endIdx] === ';' ? endIdx + 1 : closeBrace + 1;
        stmtStart = i;
        continue;
      }

      i = closeBrace + 1;
      stmtStart = i;
      continue;
    }
    i++;
  }

  return { globals, functions, structs };
}

function decodeCharLiteral(inner: string): number {
  if (inner.length === 1) return inner.charCodeAt(0);
  if (inner[0] === '\\') {
    const esc = inner[1];
    if (esc === 'n') return 10;
    if (esc === 'r') return 13;
    if (esc === 't') return 9;
    if (esc === '0') return 0;
    if (esc === '\\') return 92;
    if (esc === "'") return 39;
    if (esc === '"') return 34;
    if (esc === 'x') return parseInt(inner.slice(2), 16) || 0;
  }
  return inner.charCodeAt(0) || 0;
}

function replaceCharLiteralsOutsideStrings(code: string): string {
  let out = '';
  let i = 0;
  while (i < code.length) {
    const ch = code[i];
    if (ch === '"') {
      out += ch;
      i++;
      while (i < code.length) {
        out += code[i];
        if (code[i] === '\\' && i + 1 < code.length) {
          i++;
          out += code[i];
        } else if (code[i] === '"') {
          break;
        }
        i++;
      }
      i++;
      continue;
    }
    if (ch === "'") {
      let j = i + 1;
      let inner = '';
      while (j < code.length) {
        if (code[j] === '\\' && j + 1 < code.length) {
          inner += code[j] + code[j + 1];
          j += 2;
        } else if (code[j] === "'") {
          break;
        } else {
          inner += code[j];
          j++;
        }
      }
      if (j < code.length && code[j] === "'") {
        out += String(decodeCharLiteral(inner));
        i = j + 1;
        continue;
      }
    }
    out += ch;
    i++;
  }
  return out;
}

function replaceCStyleCasts(code: string): string {
  const floatTypes = '(?:const\\s+)?(?:GLfloat|GLdouble|GLclampf|float|double)';
  const intTypes =
    '(?:const\\s+)?(?:unsigned\\s+|signed\\s+|long\\s+long\\s+|long\\s+|short\\s+)?(?:GLint|GLuint|GLsizei|int|long|short|size_t|unsigned)';
  const castRe = new RegExp(`\\(\\s*(${floatTypes}|${intTypes})\\s*\\)`, 'g');
  const floatTestRe = new RegExp(`^${floatTypes}$`);

  let result = code;
  let safety = 0;
  while (safety++ < 96) {
    castRe.lastIndex = 0;
    const match = castRe.exec(result);
    if (!match) break;

    const castStart = match.index;
    const castEnd = castRe.lastIndex;
    const before = result.slice(0, castStart).trimEnd();
    if (/(?:^|\b)(?:function|if|for|while|switch)\s*$/.test(before)) {
      break;
    }

    let argStart = castEnd;
    while (argStart < result.length && /\s/.test(result[argStart])) argStart++;
    if (argStart >= result.length) break;

    const wrapper = floatTestRe.test(match[1]) ? 'Number' : 'Math.trunc';
    let argEnd = argStart;

    if (result[argStart] === '(') {
      const closeIdx = findMatchingDelimiter(result, argStart, '(', ')');
      if (closeIdx === -1) break;
      argEnd = closeIdx + 1;
      const inner = result.slice(argStart, argEnd);
      result = result.slice(0, castStart) + `${wrapper}${inner}` + result.slice(argEnd);
    } else {
      const tail = result.slice(argStart);
      const atomMatch = tail.match(
        /^[+-]?\s*(?:[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*|\d+(?:\.\d+)?)/
      );
      if (!atomMatch) {
        result = result.slice(0, castStart) + result.slice(castEnd);
        continue;
      }
      argEnd = argStart + atomMatch[0].length;
      while (argEnd < result.length) {
        if (result[argEnd] === '(') {
          const closeIdx = findMatchingDelimiter(result, argEnd, '(', ')');
          if (closeIdx === -1) break;
          argEnd = closeIdx + 1;
        } else if (result[argEnd] === '[') {
          const closeIdx = findMatchingDelimiter(result, argEnd, '[', ']');
          if (closeIdx === -1) break;
          argEnd = closeIdx + 1;
        } else if (result[argEnd] === '.') {
          const propMatch = result.slice(argEnd + 1).match(/^[A-Za-z_]\w*/);
          if (!propMatch) break;
          argEnd += 1 + propMatch[0].length;
        } else {
          break;
        }
      }
      const expr = result.slice(argStart, argEnd).trim();
      result = result.slice(0, castStart) + `${wrapper}(${expr})` + result.slice(argEnd);
    }
  }
  return result;
}

function convertBraceInitToJsValue(braceStr: string, elemStruct?: string): string {
  const trimmed = braceStr.trim();
  if (!trimmed.startsWith('{')) return trimmed;
  const closeIdx = findMatchingDelimiter(trimmed, 0, '{', '}');
  if (closeIdx === -1) return trimmed;
  const inner = trimmed.slice(1, closeIdx).trim();
  if (!inner) return elemStruct ? `new ${elemStruct}()` : '[]';

  const parts = splitTopLevelArgs(inner);
  if (elemStruct && !parts[0]?.startsWith('{')) {
    return `new ${elemStruct}(${parts.join(', ')})`;
  }
  const mapped = parts.map((p) => {
    if (p.startsWith('{')) {
      return convertBraceInitToJsValue(p, elemStruct);
    }
    return p;
  });
  return `[${mapped.join(', ')}]`;
}

function translateVectorDeclarations(
  code: string,
  structNames: Set<string>,
  vecElemTypes: Map<string, string>
): string {
  let out = code;
  const vecRe = /\b(?:(?:const|static|constexpr)\s+)*(?:std::)?vector\s*</g;
  let safety = 0;
  while (safety++ < 128) {
    vecRe.lastIndex = 0;
    const m = vecRe.exec(out);
    if (!m) break;

    const declStart = m.index;
    const angleOpen = m.index + m[0].length - 1;
    const angleClose = findBalancedAngles(out, angleOpen);
    if (angleClose === -1) break;

    const innerType = out
      .slice(angleOpen + 1, angleClose)
      .replace(/\b(?:const|struct)\b/g, '')
      .trim();
    const elemStruct = structNames.has(innerType) ? innerType : undefined;

    let pos = angleClose + 1;
    while (pos < out.length && /\s/.test(out[pos])) pos++;
    let isRef = false;
    if (out[pos] === '&' || out[pos] === '*') {
      isRef = true;
      pos++;
      while (pos < out.length && /\s/.test(out[pos])) pos++;
    }

    if (out[pos] === '(') {
      // Temporary expression like std::vector<Point>() or std::vector<Point>(n, val)
      const parenClose = findMatchingDelimiter(out, pos, '(', ')');
      if (parenClose === -1) break;
      const argsRaw = out.slice(pos + 1, parenClose).trim();
      const args = argsRaw ? splitTopLevelArgs(argsRaw) : [];
      let exprRepl = '[]';
      if (args.length === 1) {
        exprRepl = `(typeof (${args[0]}) === 'number' ? Array.from({ length: Math.max(0, Math.trunc(${args[0]})) }, () => ${elemStruct ? `new ${elemStruct}()` : '0'}) : __glCloneVec(${args[0]}))`;
      } else if (args.length >= 2) {
        exprRepl = `Array.from({ length: Math.max(0, Math.trunc(${args[0]})) }, () => __glCloneObj(${args[1]}))`;
      }
      out = out.slice(0, declStart) + exprRepl + out.slice(parenClose + 1);
      continue;
    }
    if (out[pos] === '{') {
      // Temporary brace-init expression like std::vector<Point>{...}
      const braceClose = findMatchingDelimiter(out, pos, '{', '}');
      if (braceClose === -1) break;
      const braceText = out.slice(pos, braceClose + 1);
      const exprRepl = convertBraceInitToJsValue(braceText, elemStruct);
      out = out.slice(0, declStart) + exprRepl + out.slice(braceClose + 1);
      continue;
    }

    const nameMatch = out.slice(pos).match(/^([A-Za-z_]\w*)/);
    if (!nameMatch) break;
    const varName = nameMatch[1];
    if (elemStruct) vecElemTypes.set(varName, elemStruct);

    pos += varName.length;
    while (pos < out.length && /\s/.test(out[pos])) pos++;

    let replacement = '';
    let declEnd = pos;

    if (out[pos] === ';') {
      declEnd = pos + 1;
      replacement = `let ${varName} = [];`;
    } else if (out[pos] === ',') {
      const semi = out.indexOf(';', pos);
      if (semi === -1) break;
      const tailRaw = out.slice(pos + 1, semi);
      const extraVars = splitTopLevelArgs(tailRaw)
        .map((x) => x.replace(/^[*&\s]+/, '').trim())
        .filter((x) => /^[A-Za-z_]\w*$/.test(x));
      if (elemStruct) {
        extraVars.forEach((v) => vecElemTypes.set(v, elemStruct));
      }
      declEnd = semi + 1;
      replacement = `let ${[varName, ...extraVars].map((v) => `${v} = []`).join(', ')};`;
    } else if (out[pos] === '(') {
      const parenClose = findMatchingDelimiter(out, pos, '(', ')');
      if (parenClose === -1) break;
      const argsRaw = out.slice(pos + 1, parenClose).trim();
      const args = splitTopLevelArgs(argsRaw);
      let semi = parenClose + 1;
      while (semi < out.length && /\s/.test(out[semi])) semi++;
      declEnd = out[semi] === ';' ? semi + 1 : parenClose + 1;
      if (args.length === 1) {
        // Could be vector<T> v(n) OR vector<T> v(otherVec)
        replacement = `let ${varName} = (typeof (${args[0]}) === 'number' ? Array.from({ length: Math.max(0, Math.trunc(${args[0]})) }, () => ${elemStruct ? `new ${elemStruct}()` : '0'}) : __glCloneVec(${args[0]}));`;
      } else if (args.length >= 2) {
        replacement = `let ${varName} = Array.from({ length: Math.max(0, Math.trunc(${args[0]})) }, () => __glCloneObj(${args[1]}));`;
      } else {
        replacement = `let ${varName} = [];`;
      }
    } else if (out[pos] === '=') {
      let rhsStart = pos + 1;
      while (rhsStart < out.length && /\s/.test(out[rhsStart])) rhsStart++;
      if (out[rhsStart] === '{') {
        const braceClose = findMatchingDelimiter(out, rhsStart, '{', '}');
        if (braceClose === -1) break;
        const braceText = out.slice(rhsStart, braceClose + 1);
        const jsArr = convertBraceInitToJsValue(braceText, elemStruct);
        let semi = braceClose + 1;
        while (semi < out.length && /\s/.test(out[semi])) semi++;
        declEnd = out[semi] === ';' ? semi + 1 : braceClose + 1;
        replacement = `let ${varName} = ${jsArr};`;
      } else {
        const semi = out.indexOf(';', rhsStart);
        if (semi === -1) break;
        const rhsExpr = out.slice(rhsStart, semi).trim();
        declEnd = semi + 1;
        replacement = isRef
          ? `let ${varName} = ${rhsExpr};`
          : `let ${varName} = __glCloneVec(${rhsExpr});`;
      }
    } else if (out[pos] === '{') {
      const braceClose = findMatchingDelimiter(out, pos, '{', '}');
      if (braceClose === -1) break;
      const braceText = out.slice(pos, braceClose + 1);
      const jsArr = convertBraceInitToJsValue(braceText, elemStruct);
      let semi = braceClose + 1;
      while (semi < out.length && /\s/.test(out[semi])) semi++;
      declEnd = out[semi] === ';' ? semi + 1 : braceClose + 1;
      replacement = `let ${varName} = ${jsArr};`;
    } else {
      break;
    }

    out = out.slice(0, declStart) + replacement + out.slice(declEnd);
  }
  return out;
}

function convertBraceInitializersToArrays(code: string, structNames: Set<string>): string {
  let out = code;
  const structPat = structNames.size > 0 ? `|${Array.from(structNames).join('|')}` : '';
  const typeNames = `int|float|double|char|bool|GLfloat|GLdouble|GLclampf|GLint|GLuint|GLsizei|GLenum|GLboolean|GLubyte|auto|size_t${structPat}`;
  const declRe = new RegExp(
    `\\b(?:const\\s+|static\\s+)?(?:unsigned\\s+|long\\s+long\\s+|long\\s+|short\\s+|signed\\s+)?(${typeNames})\\s+([A-Za-z_]\\w*)((?:\\s*\\[[^\\]]*\\])+)\\s*=\\s*\\{`,
    'g'
  );
  let m: RegExpExecArray | null;
  while ((m = declRe.exec(out)) !== null) {
    const elemStruct = structNames.has(m[1]) ? m[1] : undefined;
    const dims = Array.from(m[3].matchAll(/\[\s*([^\]]*)\s*\]/g)).map((d) => d[1].trim());
    const openBraceIdx = out.indexOf('{', m.index + m[0].length - 1);
    if (openBraceIdx === -1) break;
    const closeBraceIdx = findMatchingDelimiter(out, openBraceIdx, '{', '}');
    if (closeBraceIdx === -1) break;
    const braceText = out.slice(openBraceIdx, closeBraceIdx + 1);
    let converted = convertBraceInitToJsValue(braceText, elemStruct);
    if (dims.length === 2 && dims[0]) {
      const cols = dims[1] || '0';
      converted = `__glPadArray2D(${converted}, ${dims[0]}, ${cols}, () => ${elemStruct ? `new ${elemStruct}()` : '0'})`;
    } else if (dims.length === 1 && dims[0]) {
      converted = `__glPadArray1D(${converted}, ${dims[0]}, () => ${elemStruct ? `new ${elemStruct}()` : '0'})`;
    }
    out = out.slice(0, m.index) + `let ${m[2]} = ${converted}` + out.slice(closeBraceIdx + 1);
    declRe.lastIndex = 0;
  }
  return out;
}

const JS_RESERVED_IDENTIFIERS = new Set([
  'in',
  'var',
  'let',
  'function',
  'with',
  'delete',
  'default',
  'debugger',
  'package',
  'implements',
  'interface',
  'private',
  'protected',
  'public',
  'yield',
  'eval',
  'arguments',
]);

function safeIdentifier(name: string): string {
  return JS_RESERVED_IDENTIFIERS.has(name) ? `__cpp_${name}` : name;
}

function renameIdentifiersOutsideStrings(code: string, renames: Map<string, string>): string {
  if (renames.size === 0) return code;
  const pattern = new RegExp(`(?<!\\.)\\b(${Array.from(renames.keys()).join('|')})\\b`, 'g');
  let out = '';
  let i = 0;
  let last = 0;
  while (i < code.length) {
    const ch = code[i];
    if (ch === '"' || ch === "'") {
      out += code.slice(last, i).replace(pattern, (m) => renames.get(m) ?? m);
      const q = ch;
      const start = i;
      i++;
      while (i < code.length) {
        if (code[i] === '\\' && i + 1 < code.length) i += 2;
        else if (code[i] === q) {
          i++;
          break;
        } else i++;
      }
      out += code.slice(start, i);
      last = i;
      continue;
    }
    i++;
  }
  out += code.slice(last).replace(pattern, (m) => renames.get(m) ?? m);
  return out;
}

function replaceVectorAtAndBack(code: string): string {
  let out = code;

  // Replace .at(idx) with [idx] (valid as both lvalue and rvalue in JS)
  const atRe = /\.at\s*\(/g;
  let safety = 0;
  while (safety++ < 128) {
    atRe.lastIndex = 0;
    const m = atRe.exec(out);
    if (!m) break;
    const openParen = m.index + m[0].length - 1;
    const closeParen = findMatchingDelimiter(out, openParen, '(', ')');
    if (closeParen === -1) break;
    const inner = out.slice(openParen + 1, closeParen).trim();
    out = out.slice(0, m.index) + `[${inner}]` + out.slice(closeParen + 1);
  }

  // Replace assignable receiver.back() with receiver[receiver.length - 1]
  // so `poly.back() = p;` and `swap(poly.back(), q)` never throw
  // SyntaxError: Invalid left-hand side in assignment.
  const backAssignableRe = /([A-Za-z_]\w*(?:\.[A-Za-z_]\w*|\[[^\]]*\])*)\.back\s*\(\s*\)/g;
  out = out.replace(backAssignableRe, '$1[$1.length - 1]');
  // Fallback for non-chain receivers like `getVec().back()` (read-only)
  out = out.replace(/\.back\s*\(\s*\)/g, '.at(-1)');

  return out;
}

function replaceArrowOutsideStrings(code: string): string {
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
    if (ch === '-' && code[i + 1] === '>') {
      out += '.';
      i += 2;
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

function replaceConditionalAssignments(code: string): string {
  let out = code;
  let idx = 0;
  let safety = 0;
  while (safety++ < 64) {
    const open = out.indexOf('(', idx);
    if (open === -1) break;
    const close = findMatchingDelimiter(out, open, '(', ')');
    if (close === -1) break;
    const after = out.slice(close + 1);
    const assignMatch = after.match(/^\s*=(?!=)\s*([^;]+);/);
    if (assignMatch) {
      const inner = out.slice(open + 1, close);
      // Find top-level ? and : inside parentheses
      let depthP = 0;
      let depthB = 0;
      let qIdx = -1;
      let cIdx = -1;
      for (let i = 0; i < inner.length; i++) {
        const ch = inner[i];
        if (ch === '(' || ch === '[') depthP++;
        else if (ch === ')' || ch === ']') depthP = Math.max(0, depthP - 1);
        else if (ch === '?' && depthP === 0 && depthB === 0 && qIdx === -1) qIdx = i;
        else if (ch === ':' && depthP === 0 && depthB === 0 && qIdx !== -1) {
          cIdx = i;
          break;
        }
      }
      if (qIdx !== -1 && cIdx !== -1) {
        const cond = inner.slice(0, qIdx).trim();
        const lhs1 = inner.slice(qIdx + 1, cIdx).trim();
        const lhs2 = inner.slice(cIdx + 1).trim();
        const rhs = assignMatch[1].trim();
        const repl = `(${cond} ? (${lhs1} = ${rhs}) : (${lhs2} = ${rhs}));`;
        const endPos = close + 1 + assignMatch[0].length;
        out = out.slice(0, open) + repl + out.slice(endPos);
        idx = open + repl.length;
        continue;
      }
    }
    idx = open + 1;
  }
  return out;
}

function translateCppStatementsToJs(
  body: string,
  structNames: Set<string>,
  options: {
    returnType?: string;
    vectorRefParams?: string[];
    vectorParamTypes?: Array<[string, string]>;
    globalVecElemTypes?: Map<string, string>;
    globalStructVars?: Map<string, string>;
  } = {}
): string {
  let js = body;
  const vecElemTypes = new Map<string, string>(options.globalVecElemTypes || []);
  const structVars = new Map<string, string>(options.globalStructVars || []);

  if (options.vectorParamTypes) {
    for (const [paramName, elemType] of options.vectorParamTypes) {
      if (structNames.has(elemType)) {
        vecElemTypes.set(paramName, elemType);
      }
    }
  }

  // Strip `(void)var;` unused-parameter silencers
  js = js.replace(/\(\s*void\s*\)\s*[A-Za-z_]\w*\s*;/g, '');
  js = js.replace(/\(\s*void\s*\)\s*/g, '');

  // Handle std::cout << ... ; BEFORE converting char literals so '\n' prints cleanly
  js = js.replace(/(?:std::)?cout\s*<<([\s\S]*?);/g, (_m, exprChain: string) => {
    const parts = exprChain
      .split('<<')
      .map((p) => p.trim())
      .map((p) => {
        if (p === 'endl' || p === 'std::endl') return '"\\n"';
        if (/^'(?:\\.|[^\\'])'$/.test(p)) {
          return `"${p.slice(1, -1).replace(/"/g, '\\"')}"`;
        }
        return p;
      });
    return `__glPrint(${parts.join(', ')});`;
  });

  // Convert C character literals `'w'`, `'+'`, `'\x1b'` to integer ASCII codes
  js = replaceCharLiteralsOutsideStrings(js);

  // Strip glutInit(&argc, argv) pointer address syntax
  js = js.replace(/\bglutInit\s*\([^)]*\)/g, 'glutInit()');

  // Remove C pointer/reference dereference casts like (unsigned char*)"text"
  js = js.replace(/\(\s*(?:const\s+)?unsigned\s+char\s*\*\s*\)/g, '');
  js = js.replace(/\(\s*const\s+char\s*\*\s*\)/g, '');
  js = js.replace(/\bglutIdleFunc\s*\(\s*(?:NULL|nullptr|0)\s*\)/g, 'glutIdleFunc(null)');

  // std:: math & utility aliases
  js = js.replace(
    /\bstd::(min|max|abs|fabs|sin|cos|tan|atan|atan2|sqrt|pow|floor|ceil|round|fmod|exp|log|make_pair)\b/g,
    '$1'
  );
  js = js.replace(/\bstd::move\s*\(([^)]+)\)/g, '($1)');
  js = js.replace(
    /\b(?:std::)?swap\s*\(\s*([^,()]+)\s*,\s*([^,()]+)\s*\)/g,
    '([$1, $2] = [$2, $1])'
  );

  // Numeric literals with suffixes (0.5f, .5f, 100LL, 1.5e-2f)
  js = js.replace(/(^|[^A-Za-z0-9_.])(\.\d+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)[fFlLuU]+\b/g, '$1$2');

  // Range-based C++11 for loops: for (const auto& p : poly) / for (Point p : poly)
  const structOrType =
    structNames.size > 0
      ? `(?:auto|const\\s+auto|${Array.from(structNames).join('|')}|int|float|double|char|bool|GL\\w+)`
      : `(?:auto|int|float|double|char|bool|GL\\w+)`;
  js = js.replace(
    new RegExp(
      `\\bfor\\s*\\(\\s*(?:const\\s+)?${structOrType}(?:\\s*[&*]\\s*|\\s+)([A-Za-z_]\\w*)\\s*:\\s*([^)]+)\\)`,
      'g'
    ),
    'for (let $1 of $2)'
  );

  // std::vector<T> / vector<T> declarations (including ref aliases, multi-decls, copy-init, brace-init)
  js = translateVectorDeclarations(js, structNames, vecElemTypes);

  // Convert struct brace-literal construction anywhere in expressions: Point{x, y} -> new Point(x, y)
  if (structNames.size > 0) {
    const structUnion = Array.from(structNames).join('|');
    const structBraceRe = new RegExp(`\\b(${structUnion})\\s*\\{`, 'g');
    let safety = 0;
    while (safety++ < 128) {
      structBraceRe.lastIndex = 0;
      const m = structBraceRe.exec(js);
      if (!m) break;
      const openIdx = js.indexOf('{', m.index + m[0].length - 1);
      if (openIdx === -1) break;
      const closeIdx = findMatchingDelimiter(js, openIdx, '{', '}');
      if (closeIdx === -1) break;
      const inner = js.slice(openIdx + 1, closeIdx).trim();
      js = js.slice(0, m.index) + `new ${m[1]}(${inner})` + js.slice(closeIdx + 1);
    }
  }

  // Convert C++ pointer member access `p->x` to `p.x` outside strings
  js = replaceArrowOutsideStrings(js);

  // Rewrite `.at(i)` and `.back()` into assignable bracket forms BEFORE brace-assign rules
  js = replaceVectorAtAndBack(js);
  js = js.replace(/\.front\s*\(\s*\)/g, '[0]');

  // Convert vec.push_back({a, b}) / vec.emplace_back({a, b}) / vec[...] = {a, b} -> new Struct(a, b)
  for (const [vecName, elemStruct] of vecElemTypes.entries()) {
    const pushBraceRe = new RegExp(
      `\\b${vecName}\\.(?:push_back|emplace_back)\\s*\\(\\s*\\{([^}]*)\\}\\s*\\)`,
      'g'
    );
    js = js.replace(pushBraceRe, `${vecName}.push(new ${elemStruct}($1))`);
    const assignIdxBraceRe = new RegExp(`\\b${vecName}\\s*\\[([^\\]]+)\\]\\s*=\\s*\\{([^}]*)\\}`, 'g');
    js = js.replace(assignIdxBraceRe, `${vecName}[$1] = new ${elemStruct}($2)`);
  }

  // Convert vector reassignment from brace initializer list: `poly = { {1, 2}, {3, 4} };`
  for (const [vecName, elemStruct] of vecElemTypes.entries()) {
    const vecBraceAssignRe = new RegExp(`\\b${vecName}\\s*=\\s*\\{`, 'g');
    let vm: RegExpExecArray | null;
    while ((vm = vecBraceAssignRe.exec(js)) !== null) {
      const openIdx = js.indexOf('{', vm.index + vm[0].length - 1);
      if (openIdx === -1) break;
      const closeIdx = findMatchingDelimiter(js, openIdx, '{', '}');
      if (closeIdx === -1) break;
      const braceText = js.slice(openIdx, closeIdx + 1);
      const converted = convertBraceInitToJsValue(braceText, elemStruct);
      js = js.slice(0, vm.index) + `${vecName} = ${converted}` + js.slice(closeIdx + 1);
      vecBraceAssignRe.lastIndex = vm.index + vecName.length + 3;
    }
  }

  // Vector iterator/size helpers: assign(a.begin(), a.end()), resize(n[, val])
  js = js.replace(
    /\b([A-Za-z_]\w*)\.assign\s*\(\s*([A-Za-z_]\w*)\.begin\s*\(\s*\)\s*,\s*\2\.end\s*\(\s*\)\s*\)/g,
    '$1.splice(0, $1.length, ...__glCloneVec($2))'
  );
  js = js.replace(
    /\b([A-Za-z_]\w*)\.resize\s*\(([^,()]+)\)/g,
    (_m, vname: string, nExpr: string) => {
      const elemStruct = vecElemTypes.get(vname);
      const factory = elemStruct ? `() => new ${elemStruct}()` : '() => 0';
      return `__glResizeVec(${vname}, ${nExpr}, ${factory})`;
    }
  );
  js = js.replace(
    /\b([A-Za-z_]\w*)\.resize\s*\(([^,()]+),\s*([^)]+)\)/g,
    '__glResizeVec($1, $2, () => __glCloneObj($3))'
  );

  // Strip no-op vector reserve / shrink_to_fit calls
  js = js.replace(/\b[A-Za-z_]\w*\.(?:reserve|shrink_to_fit)\s*\([^;]*\)\s*;/g, '');
  js = js.replace(/\.push_back\s*\(/g, '.push(');
  js = js.replace(/\.emplace_back\s*\(/g, '.push(');
  js = js.replace(/\.pop_back\s*\(\s*\)/g, '.pop()');
  js = js.replace(/\.size\s*\(\s*\)/g, '.length');
  js = js.replace(/\.empty\s*\(\s*\)/g, '.length === 0');
  js = js.replace(/\.clear\s*\(\s*\)/g, '.length = 0');

  // If function returns a struct or vector<T>, convert `return {...};`
  const retClean = (options.returnType || '').replace(/\b(?:const|static|inline|constexpr)\b/g, '').trim();
  const retStruct = structNames.has(retClean) ? retClean : undefined;
  const retVecMatch = retClean.match(/^(?:std::)?vector\s*<([\s\S]+?)>$/);
  const retVecElem = retVecMatch
    ? retVecMatch[1].replace(/\b(?:const|struct)\b/g, '').trim()
    : undefined;
  const retVecElemStruct = retVecElem && structNames.has(retVecElem) ? retVecElem : undefined;
  if (retStruct) {
    js = js.replace(/\breturn\s*\{([^}]*)\}\s*;/g, `return new ${retStruct}($1);`);
  } else if (retVecMatch) {
    const retRe = /\breturn\s*\{/g;
    let rm: RegExpExecArray | null;
    while ((rm = retRe.exec(js)) !== null) {
      const openIdx = js.indexOf('{', rm.index + rm[0].length - 1);
      if (openIdx === -1) break;
      const closeIdx = findMatchingDelimiter(js, openIdx, '{', '}');
      if (closeIdx === -1) break;
      const braceText = js.slice(openIdx, closeIdx + 1);
      const converted = convertBraceInitToJsValue(braceText, retVecElemStruct);
      js = js.slice(0, rm.index) + `return ${converted}` + js.slice(closeIdx + 1);
      retRe.lastIndex = rm.index + 7;
    }
  }

  // Pair declarations: std::pair<A, B> p = ...;
  js = js.replace(
    /\b(?:const\s+)?(?:std::)?pair\s*<[^>]+>\s+([A-Za-z_]\w*)\s*=\s*\{([^}]*)\}\s*;/g,
    (_m, vname: string, args: string) => {
      const parts = splitTopLevelArgs(args);
      return `let ${vname} = { first: ${parts[0] ?? 0}, second: ${parts[1] ?? 0} };`;
    }
  );
  js = js.replace(
    /\b(?:const\s+)?(?:std::)?pair\s*<[^>]+>\s+([A-Za-z_]\w*)\s*=\s*([^;]+);/g,
    'let $1 = __glCloneObj($2);'
  );
  js = js.replace(
    /\b(?:const\s+)?(?:std::)?pair\s*<[^>]+>\s+([A-Za-z_]\w*)\s*;/g,
    'let $1 = { first: 0, second: 0 };'
  );

  // Array declarations with brace initializers (1D, 2D, structs, scalars)
  js = convertBraceInitializersToArrays(js, structNames);

  // Uninitialized 1D/2D fixed arrays, supporting comma-separated multi-declarations like `float nx[20], ny[20], z = 0;`
  const scalarArrDeclRe =
    /\b(?:(?:const|static|constexpr)\s+)*(?:unsigned\s+|long\s+long\s+|long\s+|short\s+|signed\s+)?(?:int|float|double|char|bool|GLfloat|GLdouble|GLint|GLuint|GLubyte|size_t)\s+([A-Za-z_]\w*\s*\[[^\]]+\][^;]*);/g;
  js = js.replace(scalarArrDeclRe, (_m, declList: string) => {
    const items = splitTopLevelArgs(declList);
    const outParts: string[] = [];
    for (const item of items) {
      const m2d = item.match(/^([A-Za-z_]\w*)\s*\[\s*([^\]]+)\s*\]\s*\[\s*([^\]]+)\s*\]$/);
      if (m2d) {
        outParts.push(`${m2d[1]} = Array.from({ length: ${m2d[2]} }, () => new Array(${m2d[3]}).fill(0))`);
        continue;
      }
      const m1d = item.match(/^([A-Za-z_]\w*)\s*\[\s*([^\]]+)\s*\]$/);
      if (m1d) {
        outParts.push(`${m1d[1]} = new Array(${m1d[2]}).fill(0)`);
        continue;
      }
      outParts.push(item.trim());
    }
    return `let ${outParts.join(', ')};`;
  });

  // static_cast<T>(expr)
  js = js.replace(
    /\bstatic_cast\s*<\s*(?:float|double|GLfloat|GLdouble)\s*>\s*\(/g,
    'Number('
  );
  js = js.replace(
    /\bstatic_cast\s*<\s*(?:int|long|short|GLint|GLsizei|unsigned(?:\s+int)?)\s*>\s*\(/g,
    'Math.trunc('
  );

  // Balanced C-style casts: (float)x, (int)(a+b), (GLfloat)expr
  js = replaceCStyleCasts(js);

  // Structured binding: auto [x, y] = expr; -> let [x, y] = expr;
  js = js.replace(/\b(?:const\s+)?auto\s*(&?\s*\[[^\]]+\])\s*=/g, (_m, binding: string) => {
    return `let ${binding.replace(/^&\s*/, '')} =`;
  });

  // Struct declarations (references, pointers, brace init, copy init, uninitialized arrays, multi-var)
  if (structNames.size > 0) {
    const structUnion = Array.from(structNames).join('|');
    const structDeclRe = new RegExp(
      `\\b(?:(?:const|static|constexpr)\\s+)*(${structUnion})(\\s*[*&])?\\s+([^;]+);`,
      'g'
    );
    js = js.replace(structDeclRe, (full, sType: string, ptrRef: string | undefined, declList: string) => {
      const trimmedList = declList.trim();
      if (!trimmedList || trimmedList.startsWith('{') || trimmedList.startsWith('(')) return full;
      const isPtrOrRefDecl = Boolean(ptrRef);
      const items = splitTopLevelArgs(trimmedList);
      const outParts: string[] = [];
      let valid = true;
      for (const rawItem of items) {
        const item = rawItem.trim();
        const itemRefMatch = item.match(/^([*&])\s*/);
        const isRef = isPtrOrRefDecl || Boolean(itemRefMatch);
        const cleanItem = item.replace(/^[*&]\s*/, '');

        const arrMatch = cleanItem.match(/^([A-Za-z_]\w*)\s*\[\s*([^\]]+)\s*\]$/);
        if (arrMatch) {
          outParts.push(`${arrMatch[1]} = Array.from({ length: ${arrMatch[2]} }, () => new ${sType}())`);
          continue;
        }
        const eqIdx = cleanItem.indexOf('=');
        if (eqIdx >= 0) {
          const vname = cleanItem.slice(0, eqIdx).trim();
          if (!/^[A-Za-z_]\w*$/.test(vname)) {
            valid = false;
            break;
          }
          structVars.set(vname, sType);
          let rhs = cleanItem.slice(eqIdx + 1).trim();
          if (isRef && rhs.startsWith('&') && !rhs.startsWith('&&')) {
            rhs = rhs.slice(1).trim();
          }
          if (rhs.startsWith('{') && rhs.endsWith('}')) {
            const inner = rhs.slice(1, -1).trim();
            outParts.push(`${vname} = new ${sType}(${inner})`);
          } else if (isRef) {
            // Preserve reference aliasing semantics (e.g. `Point& p = poly[i]; p.x += 1;`)
            outParts.push(`${vname} = ${rhs}`);
          } else {
            outParts.push(`${vname} = __glCloneObj(${rhs})`);
          }
          continue;
        }
        const ctorMatch = cleanItem.match(/^([A-Za-z_]\w*)\s*\(([\s\S]*)\)$/);
        if (ctorMatch) {
          structVars.set(ctorMatch[1], sType);
          outParts.push(`${ctorMatch[1]} = new ${sType}(${ctorMatch[2]})`);
          continue;
        }
        if (/^[A-Za-z_]\w*$/.test(cleanItem)) {
          structVars.set(cleanItem, sType);
          outParts.push(`${cleanItem} = new ${sType}()`);
          continue;
        }
        valid = false;
        break;
      }
      if (!valid || outParts.length === 0) return full;
      return `let ${outParts.join(', ')};`;
    });
  }

  // Convert brace literal reassignment to known struct vars (including globals): `p = {1, 2};` -> `p = new Point(1, 2);`
  if (structNames.size > 0) {
    for (const [vname, sType] of structVars.entries()) {
      const assignBraceRe = new RegExp(`\\b${vname}\\s*=\\s*\\{([^}]*)\\}`, 'g');
      js = js.replace(assignBraceRe, `${vname} = new ${sType}($1)`);
    }
  }

  // Rename local variable declarations that collide with JS strict-mode reserved words (e.g. `bool in = ...;`)
  const localReservedRenames = new Map<string, string>();
  const reservedDeclRe = new RegExp(
    `\\b(?:(?:const|static|constexpr|volatile|mutable)\\s+)*(?:unsigned\\s+|long\\s+long\\s+|long\\s+|short\\s+|signed\\s+)?(?:int|float|double|char|bool|std::string|string|GLfloat|GLdouble|GLclampf|GLint|GLuint|GLsizei|GLenum|GLboolean|GLubyte|auto|size_t)(?:\\s*[*&])?\\s+(${Array.from(JS_RESERVED_IDENTIFIERS).join('|')})\\b(?=\\s*[=;,])`,
    'g'
  );
  let rmLocal: RegExpExecArray | null;
  while ((rmLocal = reservedDeclRe.exec(js)) !== null) {
    localReservedRenames.set(rmLocal[1], safeIdentifier(rmLocal[1]));
  }
  if (localReservedRenames.size > 0) {
    js = renameIdentifiersOutsideStrings(js, localReservedRenames);
  }

  // Standard C/C++/OpenGL variable declarations (allow const/static/constexpr in any order)
  const typePat =
    '(?:(?:const|static|constexpr|volatile|mutable)\\s+)*(?:unsigned\\s+|long\\s+long\\s+|long\\s+|short\\s+|signed\\s+)?(?:int|float|double|char|bool|std::string|string|GLfloat|GLdouble|GLclampf|GLint|GLuint|GLsizei|GLenum|GLboolean|GLubyte|auto|size_t)(?:\\s*[*&])?';
  js = js.replace(new RegExp(`\\b${typePat}\\s+`, 'g'), 'let ');

  // Convert C++ conditional lvalue assignment: `(cond ? a : b) = rhs;` -> `(cond ? (a = rhs) : (b = rhs));`
  js = replaceConditionalAssignments(js);

  // Mutate vector reference parameters in-place when reassigned (e.g. `poly = newPoly;` or `if (c) poly = out;`)
  if (options.vectorRefParams && options.vectorRefParams.length > 0) {
    for (const refParam of options.vectorRefParams) {
      const assignRe = new RegExp(
        `(^|[;{}]\\s*|\\belse\\s+|\\b(?:if|while)\\s*\\([^;{}]*\\)\\s*)\\b${refParam}\\s*=\\s*([^=;][^;]*);`,
        'gm'
      );
      js = js.replace(
        assignRe,
        `$1(${refParam}.splice(0, ${refParam}.length, ...($2)), ${refParam});`
      );
    }
  }

  // Record discovered global/local types back into caller maps when requested
  if (options.globalVecElemTypes && options.returnType === '__GLOBAL__') {
    for (const [k, v] of vecElemTypes.entries()) options.globalVecElemTypes.set(k, v);
  }
  if (options.globalStructVars && options.returnType === '__GLOBAL__') {
    for (const [k, v] of structVars.entries()) options.globalStructVars.set(k, v);
  }

  // Strip unary address-of operator in call arguments like `intersect(a, b, &c)`
  // (safe from bitwise `a & b` and logical `&&`)
  js = js.replace(/([(,]\s*)&(?=[A-Za-z_])/g, '$1');

  // nullptr / NULL
  js = js.replace(/\b(?:nullptr|NULL)\b/g, 'null');

  return js;
}

export function runClientOpenGL(
  code: string,
  canvas: HTMLCanvasElement,
  callbacks: ClientGLCallbacks = {}
): ClientGLSession {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    const msg = 'Unable to acquire 2D canvas rendering context in this browser.';
    callbacks.onStderr?.(`[OpenGL Canvas Error]: ${msg}\n`);
    callbacks.onError?.(msg);
  }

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
  let randSeed = 1;

  let displayFn: (() => void) | null = null;
  let keyboardFn: ((key: number, x: number, y: number) => void) | null = null;
  let specialFn: ((key: number, x: number, y: number) => void) | null = null;
  let mouseFn: ((button: number, state: number, x: number, y: number) => void) | null = null;
  let motionFn: ((x: number, y: number) => void) | null = null;
  let passiveMotionFn: ((x: number, y: number) => void) | null = null;
  let reshapeFn: ((w: number, h: number) => void) | null = null;
  let idleFn: (() => void) | null = null;

  if (ctx) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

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
    const r = Math.max(0, Math.min(255, Math.round((c[0] ?? 0) * 255)));
    const g = Math.max(0, Math.min(255, Math.round((c[1] ?? 0) * 255)));
    const b = Math.max(0, Math.min(255, Math.round((c[2] ?? 0) * 255)));
    const a = Math.max(0, Math.min(1, c[3] ?? 1));
    return `rgba(${r}, ${g}, ${b}, ${a})`;
  };

  const currentMatrixStack = () => (matrixMode === 0x1701 ? projectionStack : modelviewStack);

  const reportRuntimeErr = (label: string, err: unknown) => {
    const msg = err instanceof Error ? err.message : String(err);
    callbacks.onStderr?.(`[${label}]: ${msg}\n`);
    callbacks.onError?.(`${label}: ${msg}`);
  };

  const cloneObj = (v: any): any => {
    if (!v || typeof v !== 'object') return v;
    if (Array.isArray(v)) return v.map(cloneObj);
    return Object.assign(Object.create(Object.getPrototypeOf(v)), v);
  };

  const glApi: Record<string, any> = {
    __glCloneObj: cloneObj,
    __glCloneVec: (v: any) => (Array.isArray(v) ? v.map(cloneObj) : []),
    __glPadArray1D: (arr: any[], len: number, factory: () => any) => {
      const n = Math.max(0, Math.trunc(Number(len) || 0));
      const out = Array.isArray(arr) ? arr.slice() : [];
      while (out.length < n) out.push(factory());
      return out;
    },
    __glPadArray2D: (arr: any[], rows: number, cols: number, factory: () => any) => {
      const r = Math.max(0, Math.trunc(Number(rows) || 0));
      const c = Math.max(0, Math.trunc(Number(cols) || 0));
      const out = Array.isArray(arr)
        ? arr.map((row) => {
            const copy = Array.isArray(row) ? row.slice() : [];
            while (copy.length < c) copy.push(factory());
            return copy;
          })
        : [];
      while (out.length < r) {
        const row: any[] = [];
        for (let j = 0; j < c; j++) row.push(factory());
        out.push(row);
      }
      return out;
    },
    __glResizeVec: (arr: any[], newLen: number, factory: () => any) => {
      if (!Array.isArray(arr)) return;
      const n = Math.max(0, Math.trunc(Number(newLen) || 0));
      if (arr.length > n) arr.length = n;
      while (arr.length < n) arr.push(factory());
    },
    make_pair: (first: any, second: any) => ({ first, second }),

    GL_COLOR_BUFFER_BIT: 0x00004000,
    GL_DEPTH_BUFFER_BIT: 0x00000100,
    GL_STENCIL_BUFFER_BIT: 0x00000400,
    GL_ACCUM_BUFFER_BIT: 0x00000200,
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
    GL_LINE_SMOOTH: 0x0b20,
    GL_POINT_SMOOTH: 0x0b10,
    GL_POLYGON_SMOOTH: 0x0b41,
    GL_LINE_STIPPLE: 0x0b24,
    GL_CULL_FACE: 0x0b44,
    GL_LIGHTING: 0x0b50,
    GL_LIGHT0: 0x4000,
    GL_COLOR_MATERIAL: 0x0b57,
    GL_NORMALIZE: 0x0ba1,
    GL_SRC_ALPHA: 0x0302,
    GL_ONE_MINUS_SRC_ALPHA: 0x0303,
    GL_SMOOTH: 0x1d01,
    GL_FLAT: 0x1d00,
    GL_NICEST: 0x1102,
    GL_LINE_SMOOTH_HINT: 0x0c52,
    GL_PERSPECTIVE_CORRECTION_HINT: 0x0c50,
    GL_LESS: 0x0201,
    GL_LEQUAL: 0x0203,
    GL_FRONT_AND_BACK: 0x0408,
    GL_FRONT: 0x0404,
    GL_BACK: 0x0405,
    GL_FILL: 0x1b02,
    GL_LINE: 0x1b01,
    GL_POINT: 0x1b00,
    GL_CCW: 0x0901,
    GL_CW: 0x0900,
    GL_RGB: 0x1907,
    GL_RGBA: 0x1908,
    GL_FLOAT: 0x1406,
    GL_UNSIGNED_BYTE: 0x1401,
    GL_INT: 0x1404,
    GL_TRUE: 1,
    GL_FALSE: 0,
    GLUT_SINGLE: 0x0000,
    GLUT_RGB: 0x0000,
    GLUT_RGBA: 0x0000,
    GLUT_DOUBLE: 0x0002,
    GLUT_DEPTH: 0x0010,
    GLUT_ALPHA: 0x0008,
    GLUT_MULTISAMPLE: 0x0080,
    GLUT_LEFT_BUTTON: 0,
    GLUT_MIDDLE_BUTTON: 1,
    GLUT_RIGHT_BUTTON: 2,
    GLUT_DOWN: 0,
    GLUT_UP: 1,
    GLUT_KEY_F1: 1,
    GLUT_KEY_F2: 2,
    GLUT_KEY_F3: 3,
    GLUT_KEY_F4: 4,
    GLUT_KEY_F5: 5,
    GLUT_KEY_F6: 6,
    GLUT_KEY_F7: 7,
    GLUT_KEY_F8: 8,
    GLUT_KEY_F9: 9,
    GLUT_KEY_F10: 10,
    GLUT_KEY_F11: 11,
    GLUT_KEY_F12: 12,
    GLUT_KEY_LEFT: 100,
    GLUT_KEY_UP: 101,
    GLUT_KEY_RIGHT: 102,
    GLUT_KEY_DOWN: 103,
    GLUT_KEY_PAGE_UP: 104,
    GLUT_KEY_PAGE_DOWN: 105,
    GLUT_KEY_HOME: 106,
    GLUT_KEY_END: 107,
    GLUT_KEY_INSERT: 108,
    GLUT_WINDOW_WIDTH: 102,
    GLUT_WINDOW_HEIGHT: 103,
    GLUT_BITMAP_9_BY_15: 1,
    GLUT_BITMAP_8_BY_13: 2,
    GLUT_BITMAP_TIMES_ROMAN_10: 3,
    GLUT_BITMAP_TIMES_ROMAN_24: 4,
    GLUT_BITMAP_HELVETICA_10: 5,
    GLUT_BITMAP_HELVETICA_12: 6,
    GLUT_BITMAP_HELVETICA_18: 7,
    M_PI: Math.PI,
    PI: Math.PI,
    RAND_MAX: 32767,

    __glPrint: (...args: any[]) => {
      callbacks.onStdout?.(args.map((a) => String(a ?? '')).join(''));
    },
    printf: (fmt: string, ...args: any[]) => {
      let idx = 0;
      const formatted = String(fmt ?? '').replace(
        /%(?:[-+ 0#]*)?(?:\d+)?(?:\.(\d+))?(?:ll|l|h)?([dfsucx])/g,
        (_m, prec, spec) => {
          const val = args[idx++];
          if (spec === 'd' || spec === 'i') return String(Math.trunc(Number(val ?? 0)));
          if (spec === 'f') {
            const p = prec !== undefined ? Number(prec) : 6;
            return Number(val ?? 0).toFixed(p);
          }
          if (spec === 'c') {
            return typeof val === 'number' ? String.fromCharCode(val) : String(val ?? '');
          }
          if (spec === 'x') return Math.trunc(Number(val ?? 0)).toString(16);
          return String(val ?? '');
        }
      );
      callbacks.onStdout?.(formatted);
    },
    puts: (s: string) => callbacks.onStdout?.(`${String(s ?? '')}\n`),
    abs: Math.abs,
    fabs: Math.abs,
    sin: Math.sin,
    cos: Math.cos,
    tan: Math.tan,
    atan: Math.atan,
    atan2: Math.atan2,
    asin: Math.asin,
    acos: Math.acos,
    sqrt: Math.sqrt,
    pow: Math.pow,
    exp: Math.exp,
    log: Math.log,
    fmod: (a: number, b: number) => a % b,
    floor: Math.floor,
    ceil: Math.ceil,
    round: Math.round,
    min: Math.min,
    max: Math.max,
    strlen: (s: string) => String(s ?? '').length,
    time: () => Math.floor(Date.now() / 1000),
    srand: (s: number) => {
      randSeed = Number(s) || 1;
    },
    rand: () => {
      randSeed = (randSeed * 1103515245 + 12345) & 0x7fffffff;
      return (randSeed >> 16) & 32767;
    },

    glClearColor: (r: number, g: number, b: number, a: number) => {
      clearColor = [r, g, b, a];
    },
    glClearDepth: () => {},
    glDepthFunc: () => {},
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
    glColor3fv: (v: number[]) => {
      if (v) currentColor = [v[0] ?? 1, v[1] ?? 1, v[2] ?? 1, 1];
    },
    glColor3ub: (r: number, g: number, b: number) => {
      currentColor = [r / 255, g / 255, b / 255, 1];
    },
    glColor4ub: (r: number, g: number, b: number, a: number) => {
      currentColor = [r / 255, g / 255, b / 255, a / 255];
    },
    glColor4f: (r: number, g: number, b: number, a: number) => {
      currentColor = [r, g, b, a];
    },
    glColor4d: (r: number, g: number, b: number, a: number) => {
      currentColor = [r, g, b, a];
    },
    glColor4fv: (v: number[]) => {
      if (v) currentColor = [v[0] ?? 1, v[1] ?? 1, v[2] ?? 1, v[3] ?? 1];
    },
    glNormal3f: () => {},
    glNormal3d: () => {},
    glNormal3fv: () => {},
    glPointSize: (s: number) => {
      pointSize = Math.max(1, s);
    },
    glLineWidth: (w: number) => {
      lineWidth = Math.max(1, w);
    },
    glLineStipple: () => {},
    glEnable: () => {},
    glDisable: () => {},
    glBlendFunc: () => {},
    glShadeModel: () => {},
    glHint: () => {},
    glPolygonMode: () => {},
    glCullFace: () => {},
    glFrontFace: () => {},
    glPushAttrib: () => {},
    glPopAttrib: () => {},
    glLightfv: () => {},
    glMaterialfv: () => {},
    glMaterialf: () => {},
    glViewport: (x: number, y: number, w: number, h: number) => {
      viewport = { x, y, w: Math.max(1, w), h: Math.max(1, h) };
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
    glFrustum: (l: number, r: number, b: number, t: number, n: number, f: number) => {
      const rl = r - l || 1;
      const tb = t - b || 1;
      const fn = f - n || 1;
      const frustum: Mat4 = {
        m: [
          (2 * n) / rl, 0, 0, 0,
          0, (2 * n) / tb, 0, 0,
          (r + l) / rl, (t + b) / tb, -(f + n) / fn, -1,
          0, 0, -(2 * f * n) / fn, 0,
        ],
      };
      const stack = currentMatrixStack();
      stack[stack.length - 1] = mat4Multiply(stack[stack.length - 1], frustum);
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
    glVertex2fv: (v: number[]) => v && glApi.glVertex2f(v[0] ?? 0, v[1] ?? 0),
    glVertex2iv: (v: number[]) => v && glApi.glVertex2f(v[0] ?? 0, v[1] ?? 0),
    glVertex3f: (x: number, y: number, z: number) => {
      primVertices.push({ x, y, z, color: [...currentColor] });
    },
    glVertex3i: (x: number, y: number, z: number) => glApi.glVertex3f(x, y, z),
    glVertex3d: (x: number, y: number, z: number) => glApi.glVertex3f(x, y, z),
    glVertex3fv: (v: number[]) => v && glApi.glVertex3f(v[0] ?? 0, v[1] ?? 0, v[2] ?? 0),
    glVertex4f: (x: number, y: number, z: number, w: number) => {
      const div = w && w !== 0 ? w : 1;
      glApi.glVertex3f(x / div, y / div, z / div);
    },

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
        const c0 = polyPts[0].color;
        const hasMixedColors = polyPts.some(
          (p) =>
            Math.abs(p.color[0] - c0[0]) > 0.01 ||
            Math.abs(p.color[1] - c0[1]) > 0.01 ||
            Math.abs(p.color[2] - c0[2]) > 0.01
        );
        if (hasMixedColors && polyPts.length >= 2) {
          const last = polyPts[polyPts.length - 1];
          const grad = ctx.createLinearGradient(
            polyPts[0].screen[0],
            polyPts[0].screen[1],
            last.screen[0],
            last.screen[1]
          );
          grad.addColorStop(0, colorToCss(c0));
          grad.addColorStop(0.5, colorToCss(polyPts[Math.floor(polyPts.length / 2)].color));
          grad.addColorStop(1, colorToCss(last.color));
          ctx.fillStyle = grad;
        } else {
          ctx.fillStyle = colorToCss(c0);
        }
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
            ctx.fillRect(
              p.screen[0] - pointSize / 2,
              p.screen[1] - pointSize / 2,
              pointSize,
              pointSize
            );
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
    glRasterPos3d: (x: number, y: number, z: number) => glApi.glRasterPos3f(x, y, z),

    glutBitmapCharacter: (font: number, ch: number) => {
      if (!ctx) return;
      const [sx, sy] = projectPointToCanvas(rasterX, rasterY, rasterZ);
      const pxHeight = font === 4 ? 22 : font === 7 ? 18 : font === 1 ? 15 : 13;
      ctx.font = `${pxHeight}px monospace`;
      ctx.fillStyle = colorToCss(currentColor);
      const codeNum = typeof ch === 'number' ? ch : String(ch).charCodeAt(0);
      const str = String.fromCharCode(codeNum & 0x7f);
      ctx.fillText(str, sx, sy);
      const pr = projectionStack[projectionStack.length - 1];
      const mv = modelviewStack[modelviewStack.length - 1];
      const scaleX = Math.abs(pr.m[0] * mv.m[0] || pr.m[0] || mv.m[0] || 1);
      const worldWidth = 2 / scaleX;
      const advWorld = (ctx.measureText(str).width / Math.max(1, viewport.w)) * worldWidth;
      rasterX += advWorld;
    },
    glutBitmapString: (font: number, text: string) => {
      for (const ch of String(text ?? '')) {
        glApi.glutBitmapCharacter(font, ch.charCodeAt(0));
      }
    },
    glutBitmapWidth: () => 9,
    glutBitmapLength: (_font: number, text: string) => String(text ?? '').length * 9,

    glReadPixels: (
      x: number,
      y: number,
      w: number,
      h: number,
      format: number,
      type: number,
      outArr: any
    ) => {
      if (!ctx || !outArr) return;
      const pw = Math.max(1, Math.trunc(w));
      const ph = Math.max(1, Math.trunc(h));
      const px = Math.max(0, Math.min(canvas.width - pw, Math.trunc(x)));
      const py = Math.max(0, Math.min(canvas.height - ph, Math.trunc(canvas.height - y - ph)));
      const img = ctx.getImageData(px, py, pw, ph).data;
      const isFloat = type === 0x1406;
      const comps = format === 0x1907 ? 3 : 4;
      for (let i = 0; i < pw * ph; i++) {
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
    glutWireSphere: (radius: number, slices = 14, stacks = 10) => {
      const sl = Math.max(4, Math.min(36, Math.trunc(slices)));
      const st = Math.max(3, Math.min(24, Math.trunc(stacks)));
      for (let i = 1; i < st; i++) {
        const lat = Math.PI * (-0.5 + i / st);
        const z = Math.sin(lat);
        const zr = Math.cos(lat);
        glApi.glBegin(0x0002);
        for (let j = 0; j < sl; j++) {
          const lng = (2 * Math.PI * j) / sl;
          glApi.glVertex3f(radius * Math.cos(lng) * zr, radius * Math.sin(lng) * zr, radius * z);
        }
        glApi.glEnd();
      }
      for (let j = 0; j < sl; j++) {
        const lng = (2 * Math.PI * j) / sl;
        const x = Math.cos(lng);
        const y = Math.sin(lng);
        glApi.glBegin(0x0003);
        for (let i = 0; i <= st; i++) {
          const lat = Math.PI * (-0.5 + i / st);
          glApi.glVertex3f(radius * x * Math.cos(lat), radius * y * Math.cos(lat), radius * Math.sin(lat));
        }
        glApi.glEnd();
      }
    },
    glutSolidSphere: (radius: number, slices = 14, stacks = 10) =>
      glApi.glutWireSphere(radius, slices, stacks),
    glutWireCone: (base: number, height: number, slices = 14) => {
      const sl = Math.max(4, Math.min(36, Math.trunc(slices)));
      glApi.glBegin(0x0002);
      for (let j = 0; j < sl; j++) {
        const lng = (2 * Math.PI * j) / sl;
        glApi.glVertex3f(base * Math.cos(lng), base * Math.sin(lng), 0);
      }
      glApi.glEnd();
      glApi.glBegin(0x0001);
      for (let j = 0; j < sl; j++) {
        const lng = (2 * Math.PI * j) / sl;
        glApi.glVertex3f(0, 0, height);
        glApi.glVertex3f(base * Math.cos(lng), base * Math.sin(lng), 0);
      }
      glApi.glEnd();
    },
    glutSolidCone: (base: number, height: number, slices = 14) =>
      glApi.glutWireCone(base, height, slices),
    glutWireTorus: (innerR: number, outerR: number, sides = 10, rings = 16) => {
      const sd = Math.max(4, Math.min(24, Math.trunc(sides)));
      const rg = Math.max(6, Math.min(32, Math.trunc(rings)));
      for (let i = 0; i < rg; i++) {
        const u = (2 * Math.PI * i) / rg;
        const cu = Math.cos(u);
        const su = Math.sin(u);
        glApi.glBegin(0x0002);
        for (let j = 0; j < sd; j++) {
          const v = (2 * Math.PI * j) / sd;
          const r = outerR + innerR * Math.cos(v);
          glApi.glVertex3f(r * cu, r * su, innerR * Math.sin(v));
        }
        glApi.glEnd();
      }
    },
    glutSolidTorus: (innerR: number, outerR: number, sides = 10, rings = 16) =>
      glApi.glutWireTorus(innerR, outerR, sides, rings),
    glutSolidTeapot: (size: number) => glApi.glutWireSphere(size * 0.75, 16, 12),
    glutWireTeapot: (size: number) => glApi.glutWireSphere(size * 0.75, 14, 10),
    glutSolidTetrahedron: () => glApi.glutWireCone(0.8, 1.2, 3),
    glutWireTetrahedron: () => glApi.glutWireCone(0.8, 1.2, 3),
    glutSolidOctahedron: () => glApi.glutWireSphere(0.8, 4, 2),
    glutWireOctahedron: () => glApi.glutWireSphere(0.8, 4, 2),

    glFlush: () => {},
    glFinish: () => {},
    glutSwapBuffers: () => {},
    glutInit: () => {},
    glutInitDisplayMode: () => {},
    glutInitWindowPosition: () => {},
    glutPositionWindow: () => {},
    glutReshapeWindow: (w: number, h: number) => glApi.glutInitWindowSize(w, h),
    glutFullScreen: () => {},
    glutGet: (state: number) => {
      if (state === 102) return canvas.width;
      if (state === 103) return canvas.height;
      return 0;
    },
    glutInitWindowSize: (w: number, h: number) => {
      const nw = Math.max(100, Math.min(2560, Math.trunc(w) || 600));
      const nh = Math.max(100, Math.min(2560, Math.trunc(h) || 600));
      if (canvas.width !== nw || canvas.height !== nh) {
        canvas.width = nw;
        canvas.height = nh;
        if (ctx) {
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, nw, nh);
        }
      }
      viewport = { x: 0, y: 0, w: nw, h: nh };
      callbacks.onSizeChange?.(nw, nh);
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
    glutIdleFunc: (fn: (() => void) | null) => {
      idleFn = fn || null;
    },
    glutTimerFunc: (ms: number, fn: (val: number) => void, val: number) => {
      if (stopped) return;
      const tid = window.setTimeout(() => {
        activeTimers.delete(tid);
        if (!stopped && fn) {
          try {
            fn(val);
          } catch (err) {
            reportRuntimeErr('GLUT Timer Error', err);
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
            reportRuntimeErr('GLUT Display Error', err);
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
          try {
            idleFn();
          } catch (err) {
            reportRuntimeErr('GLUT Idle Error', err);
            stopped = true;
            return;
          }
          idleRafId = requestAnimationFrame(tick);
        };
        idleRafId = requestAnimationFrame(tick);
      }
    },
  };

  try {
    const pre = preprocessGLSource(code);
    const { globals, functions, structs } = splitTopLevelDecls(pre);
    const structNames = new Set(structs.keys());

    const structsJs = Array.from(structs.values())
      .map((st) => {
        const argsList = st.fields
          .map((f, idx) => `a${idx} = ${translateCppStatementsToJs(f.defaultExpr, structNames)}`)
          .join(', ');
        const assigns = st.fields.map((f, idx) => `this.${f.name} = a${idx};`).join(' ');
        return `function ${st.name}(${argsList}) { ${assigns} }`;
      })
      .join('\n');

    const globalVecElemTypes = new Map<string, string>();
    const globalStructVars = new Map<string, string>();

    const globalsJs = globals
      .map((g) =>
        translateCppStatementsToJs(`${g};`, structNames, {
          returnType: '__GLOBAL__',
          globalVecElemTypes,
          globalStructVars,
        })
      )
      .join('\n');

    const fnDefsJs = Array.from(functions.values())
      .map((fn) => {
        const renames = new Map<string, string>();
        const safeParams = fn.params.map((p) => {
          const sp = safeIdentifier(p);
          if (sp !== p) renames.set(p, sp);
          return sp;
        });
        const safeVecRefParams = fn.vectorRefParams.map((p) => renames.get(p) ?? p);
        const safeVecParamTypes: Array<[string, string]> = fn.vectorParamTypes.map(([p, t]) => [
          renames.get(p) ?? p,
          t,
        ]);
        const safeBodyRaw = renames.size > 0 ? renameIdentifiersOutsideStrings(fn.body, renames) : fn.body;
        const jsBody = translateCppStatementsToJs(safeBodyRaw, structNames, {
          returnType: fn.returnType,
          vectorRefParams: safeVecRefParams,
          vectorParamTypes: safeVecParamTypes,
          globalVecElemTypes,
          globalStructVars,
        });
        return `function ${fn.name}(${safeParams.join(', ')}) {\n${jsBody}\n}`;
      })
      .join('\n\n');

    const runnerScript = `
      "use strict";
      ${structsJs}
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
    reportRuntimeErr('OpenGL Canvas Execution Error', err);
  }

  return {
    stop: () => {
      stopped = true;
      if (idleRafId !== null) cancelAnimationFrame(idleRafId);
      activeTimers.forEach((tid) => clearTimeout(tid));
      activeTimers.clear();
    },
    triggerRedisplay: () => {
      if (!stopped && displayFn) {
        try {
          displayFn();
        } catch (err) {
          reportRuntimeErr('GLUT Display Error', err);
        }
      }
    },
    triggerKeyDown: (key: string, keyCode: number) => {
      if (stopped) return;
      try {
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
      } catch (err) {
        reportRuntimeErr('GLUT Keyboard Error', err);
      }
    },
    triggerMouse: (button: number, state: number, x: number, y: number) => {
      if (!stopped && mouseFn) {
        try {
          mouseFn(button, state, x, y);
        } catch (err) {
          reportRuntimeErr('GLUT Mouse Error', err);
        }
      }
    },
    triggerMotion: (x: number, y: number) => {
      if (stopped) return;
      try {
        if (motionFn) motionFn(x, y);
        if (passiveMotionFn) passiveMotionFn(x, y);
      } catch (err) {
        reportRuntimeErr('GLUT Motion Error', err);
      }
    },
    triggerResize: (w: number, h: number) => {
      if (stopped) return;
      const nw = Math.max(100, Math.min(2560, Math.trunc(w) || 600));
      const nh = Math.max(100, Math.min(2560, Math.trunc(h) || 600));
      if (canvas.width !== nw || canvas.height !== nh) {
        canvas.width = nw;
        canvas.height = nh;
      }
      viewport = { x: 0, y: 0, w: nw, h: nh };
      try {
        reshapeFn?.(nw, nh);
        displayFn?.();
      } catch (err) {
        reportRuntimeErr('GLUT Resize Error', err);
      }
    },
  };
}
