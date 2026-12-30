/**
 * Offline & Fallback C17 / C++20 Execution Engine
 * Supports competitive-programming C++20 and standard C17 programs when offline,
 * including <bits/stdc++.h>, using/typedef aliases, #define macros, templates,
 * STL containers (vector, map, set, multiset, unordered_map, unordered_set,
 * queue, deque, stack, priority_queue, pair, tuple, bitset, stringstream),
 * lambdas, structured bindings, recursion, and C17 stdio/stdlib/string/math.
 */

export interface CompilerDiagnostic {
  line: number;
  column: number;
  severity: 'error' | 'warning' | 'info';
  message: string;
}

export function parseCompilerDiagnostics(stderr: string): CompilerDiagnostic[] {
  if (!stderr) return [];
  const diagnostics: CompilerDiagnostic[] = [];
  const lines = stderr.split(/\r?\n/);
  const gccPattern = /^(?:.*?(?:main\.(?:c|cpp)|prog\.(?:c|cpp)|source\.(?:c|cpp))):(\d+):(?:(\d+):)?\s*(fatal error|error|warning|note):\s*(.+)$/i;

  for (const line of lines) {
    const m = line.match(gccPattern);
    if (m) {
      const lineNum = parseInt(m[1], 10);
      const colNum = m[2] ? parseInt(m[2], 10) : 1;
      const rawSev = m[3].toLowerCase();
      const severity: CompilerDiagnostic['severity'] =
        rawSev.includes('error') ? 'error' : rawSev === 'warning' ? 'warning' : 'info';
      diagnostics.push({
        line: lineNum,
        column: colNum,
        severity,
        message: m[4].trim(),
      });
    }
  }
  return diagnostics;
}

export interface ClientCppResult {
  success?: boolean;
  phase?: 'compilation' | 'execution';
  stdout: string;
  stderr: string;
  compileStderr?: string;
  runtimeStderr?: string;
  diagnostics?: CompilerDiagnostic[];
  exitCode: number;
  executionTimeMs: number;
  engine: string;
  compiler?: string;
  errorCategory?:
    | 'Compilation Error'
    | 'Runtime Error'
    | 'Time Limit Exceeded'
    | 'Memory Limit Exceeded'
    | 'Input Required'
    | null;
}

/**
 * Lightweight pre-flight syntax check for C17 / C++20 source code
 */
export function validateSyntax(
  code: string,
  language: 'c' | 'cpp' | 'python' = 'cpp'
): CompilerDiagnostic[] {
  if (!code || language === 'python') return [];
  const diagnostics: CompilerDiagnostic[] = [];
  const stripped = stripCommentsPreserveLines(code);
  const lines = stripped.split(/\r?\n/);

  let braceBalance = 0;
  let lastOpenBraceLine = 1;
  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"' || ch === "'") {
        const q = ch;
        i++;
        while (i < line.length && line[i] !== q) {
          if (line[i] === '\\') i++;
          i++;
        }
        continue;
      }
      if (ch === '{') {
        braceBalance++;
        lastOpenBraceLine = idx + 1;
      } else if (ch === '}') {
        braceBalance--;
        if (braceBalance < 0) {
          diagnostics.push({
            line: idx + 1,
            column: i + 1,
            severity: 'error',
            message: "Unmatched closing brace '}'",
          });
          braceBalance = 0;
        }
      }
    }
  }

  if (braceBalance > 0) {
    diagnostics.push({
      line: lastOpenBraceLine,
      column: 1,
      severity: 'error',
      message: "Unclosed brace '{' — expected '}' before end of file",
    });
  }

  if (!/\bmain\s*\(/.test(stripped)) {
    diagnostics.push({
      line: 1,
      column: 1,
      severity: 'error',
      message: "Missing entry point 'int main()' function",
    });
  }

  return diagnostics;
}

interface MacroFunc {
  name: string;
  params: string[];
  body: string;
}

/**
 * Strip C/C++ comments while preserving string/char literals and line counts
 */
function stripCommentsPreserveLines(src: string): string {
  let out = '';
  let i = 0;
  const n = src.length;
  while (i < n) {
    const ch = src[i];
    const next = i + 1 < n ? src[i + 1] : '';

    // String or char literal
    if (ch === '"' || ch === "'") {
      const quote = ch;
      out += ch;
      i++;
      while (i < n) {
        const c = src[i];
        out += c;
        i++;
        if (c === '\\' && i < n) {
          out += src[i];
          i++;
        } else if (c === quote) {
          break;
        }
      }
      continue;
    }

    // Single-line comment
    if (ch === '/' && next === '/') {
      i += 2;
      while (i < n && src[i] !== '\n') i++;
      continue;
    }

    // Multi-line comment (preserve newlines for accurate line numbers)
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) {
        if (src[i] === '\n') out += '\n';
        i++;
      }
      i += 2;
      continue;
    }

    out += ch;
    i++;
  }
  return out;
}

/**
 * Split a comma-separated parameter or argument list at top-level nesting depth
 */
function splitTopLevelCommas(str: string): string[] {
  const parts: string[] = [];
  let current = '';
  let depthAngle = 0;
  let depthParen = 0;
  let depthBrace = 0;
  let depthBracket = 0;
  let inQuote: string | null = null;

  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (inQuote) {
      current += ch;
      if (ch === '\\' && i + 1 < str.length) {
        current += str[++i];
      } else if (ch === inQuote) {
        inQuote = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      inQuote = ch;
      current += ch;
      continue;
    }
    if (ch === '<') depthAngle++;
    else if (ch === '>' && depthAngle > 0) depthAngle--;
    else if (ch === '(') depthParen++;
    else if (ch === ')' && depthParen > 0) depthParen--;
    else if (ch === '{') depthBrace++;
    else if (ch === '}' && depthBrace > 0) depthBrace--;
    else if (ch === '[') depthBracket++;
    else if (ch === ']' && depthBracket > 0) depthBracket--;

    if (
      ch === ',' &&
      depthAngle === 0 &&
      depthParen === 0 &&
      depthBrace === 0 &&
      depthBracket === 0
    ) {
      parts.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim().length > 0) {
    parts.push(current.trim());
  }
  return parts;
}

/**
 * Extract parameter name and whether it's passed by value vs reference
 */
function parseParameterList(paramsRaw: string): {
  names: string[];
  valueClones: string[];
} {
  const trimmed = paramsRaw.trim();
  if (!trimmed || trimmed === 'void') {
    return { names: [], valueClones: [] };
  }

  const parts = splitTopLevelCommas(trimmed);
  const names: string[] = [];
  const valueClones: string[] = [];

  for (const part of parts) {
    if (!part) continue;
    // Handle default parameter value: e.g., `int k = 0`
    let declPart = part;
    let defaultVal: string | null = null;
    const eqIdx = (() => {
      let dA = 0;
      let dP = 0;
      for (let i = 0; i < part.length; i++) {
        if (part[i] === '<') dA++;
        else if (part[i] === '>' && dA > 0) dA--;
        else if (part[i] === '(') dP++;
        else if (part[i] === ')' && dP > 0) dP--;
        else if (part[i] === '=' && dA === 0 && dP === 0) return i;
      }
      return -1;
    })();

    if (eqIdx !== -1) {
      declPart = part.slice(0, eqIdx).trim();
      defaultVal = part.slice(eqIdx + 1).trim();
    }

    const isRef = declPart.includes('&') || declPart.includes('*');
    const isContainerByVal =
      !isRef &&
      /\b(?:vector|deque|string|set|multiset|unordered_set|map|unordered_map|pair|tuple|vi|vll|pii|pll)\b/.test(
        declPart
      );

    // Strip array brackets like `int arr[]` or `int arr[10]`
    const cleaned = declPart.replace(/\[[^\]]*\]/g, '').trim();
    const idMatch = cleaned.match(/([A-Za-z_]\w*)\s*$/);
    if (idMatch) {
      const paramName = idMatch[1];
      names.push(defaultVal !== null ? `${paramName} = ${defaultVal}` : paramName);
      if (isContainerByVal) {
        valueClones.push(`${paramName} = __cloneVal(${paramName});`);
      }
    }
  }

  return { names, valueClones };
}

/**
 * Transpile C17 / C++20 source code into executable JavaScript with STL support
 */
function transpileCppToJs(rawSource: string): {
  jsCode: string;
  syntaxErrors: string[];
} {
  const syntaxErrors: string[] = [];
  let code = stripCommentsPreserveLines(rawSource);

  // Check balanced braces/parentheses before transpilation
  {
    let braceDepth = 0;
    let parenDepth = 0;
    let inStr: string | null = null;
    const lines = code.split('\n');
    for (let ln = 0; ln < lines.length; ln++) {
      const line = lines[ln];
      for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (inStr) {
          if (c === '\\') i++;
          else if (c === inStr) inStr = null;
          continue;
        }
        if (c === '"' || c === "'") {
          inStr = c;
          continue;
        }
        if (c === '{') braceDepth++;
        else if (c === '}') {
          braceDepth--;
          if (braceDepth < 0) {
            syntaxErrors.push(
              `main.cpp:${ln + 1}:${i + 1}: error: extraneous closing brace ('}')`
            );
            braceDepth = 0;
          }
        } else if (c === '(') parenDepth++;
        else if (c === ')') {
          parenDepth--;
          if (parenDepth < 0) {
            syntaxErrors.push(
              `main.cpp:${ln + 1}:${i + 1}: error: extraneous closing parenthesis (')')`
            );
            parenDepth = 0;
          }
        }
      }
    }
    if (braceDepth > 0) {
      syntaxErrors.push(
        `main.cpp:${lines.length}:1: error: expected '}' at end of input`
      );
    }
    if (parenDepth > 0) {
      syntaxErrors.push(
        `main.cpp:${lines.length}:1: error: expected ')' before end of input`
      );
    }
  }

  if (syntaxErrors.length > 0) {
    return { jsCode: '', syntaxErrors };
  }

  // 1. Collect #define macros (both function-like and object-like)
  const funcMacros: MacroFunc[] = [];
  const objMacros: Array<{ name: string; value: string }> = [];

  // Join backslash-continued lines
  code = code.replace(/\\\r?\n/g, ' ');

  // Remove #include, #pragma, #ifdef, #ifndef, #endif, #else, #elif
  code = code.replace(/^\s*#\s*include\b[^\n]*/gm, '');
  code = code.replace(/^\s*#\s*pragma\b[^\n]*/gm, '');
  code = code.replace(/^\s*#\s*(?:ifdef|ifndef|if|else|elif|endif|undef)\b[^\n]*/gm, '');

  // Parse #define statements
  code = code.replace(
    /^\s*#\s*define\s+([A-Za-z_]\w*)(\([A-Za-z0-9_,\s]*\))?\s*(.*)$/gm,
    (_m, name: string, paramsRaw: string | undefined, bodyRaw: string) => {
      const body = (bodyRaw || '').trim();
      if (paramsRaw) {
        const params = paramsRaw
          .slice(1, -1)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        funcMacros.push({ name, params, body });
      } else if (body) {
        objMacros.push({ name, value: body });
      }
      return '';
    }
  );

  // 2. Collect `using Alias = Type;` and `typedef Type Alias;`
  const typeAliases = new Map<string, string>();
  // Pre-seed common competitive programming type aliases
  typeAliases.set('ll', 'long long');
  typeAliases.set('ull', 'unsigned long long');
  typeAliases.set('ld', 'long double');
  typeAliases.set('pii', 'pair<int, int>');
  typeAliases.set('pll', 'pair<long long, long long>');
  typeAliases.set('vi', 'vector<int>');
  typeAliases.set('vll', 'vector<long long>');

  // Strip `using namespace ...;`
  code = code.replace(/\busing\s+namespace\s+[A-Za-z0-9_:]+\s*;/g, '');

  // Handle `using Alias = UnderlyingType;`
  code = code.replace(
    /\busing\s+([A-Za-z_]\w*)\s*=\s*([^;]+);/g,
    (_m, alias: string, targetType: string) => {
      typeAliases.set(alias.trim(), targetType.trim());
      return '';
    }
  );

  // Handle `typedef UnderlyingType Alias;`
  code = code.replace(
    /\btypedef\s+(.+?)\s+([A-Za-z_]\w*)\s*;/g,
    (_m, targetType: string, alias: string) => {
      typeAliases.set(alias.trim(), targetType.trim());
      return '';
    }
  );

  // Expand function-like #define macros
  for (const fm of funcMacros) {
    const regex = new RegExp(`\\b${fm.name}\\s*\\(([^()]*)\\)`, 'g');
    code = code.replace(regex, (_m, argsStr: string) => {
      const args = splitTopLevelCommas(argsStr);
      let expanded = fm.body;
      fm.params.forEach((p, idx) => {
        const argVal = args[idx] ?? '';
        expanded = expanded.replace(new RegExp(`\\b${p}\\b`, 'g'), argVal);
      });
      return `(${expanded})`;
    });
  }

  // Expand object-like #define macros
  for (const om of objMacros) {
    // If macro aliases a type (like `#define ll long long` or `#define int long long`), record if type
    if (
      /^(?:long\s+long|unsigned\s+long\s+long|long\s+double|int|double|float|char|bool|pair<.*>|vector<.*>)$/.test(
        om.value
      )
    ) {
      typeAliases.set(om.name, om.value);
    } else {
      const regex = new RegExp(`\\b${om.name}\\b`, 'g');
      code = code.replace(regex, om.value);
    }
  }

  // 3. Remove `std::` and `std::chrono::` namespace prefixes
  code = code.replace(/\bstd\s*::\s*(?:chrono\s*::\s*)?/g, '');

  // Remove `template <...>` headers so generic functions/structs transpile cleanly to dynamic JS
  code = code.replace(/\btemplate\s*<[^>;{}]+>\s*/g, '');

  // Remove fast-IO idioms that are no-ops in buffered execution
  code = code.replace(/\bios(?:_base)?\s*::\s*sync_with_stdio\s*\([^)]*\)\s*;/g, '');
  code = code.replace(/\b(?:cin|cout)\s*\.\s*tie\s*\([^)]*\)\s*;/g, '');

  // Build dynamic C/C++ type recognizer including user aliases and template types
  const userAliasNames = Array.from(typeAliases.keys());

  // Expand user type aliases that map to STL containers (`vi a(n)` -> `vector<int> a(n)`)
  for (const [alias, target] of typeAliases.entries()) {
    if (/^(?:vector|pair|set|multiset|map|unordered_map|unordered_set|deque|queue|stack|priority_queue|bitset|tuple)\b/.test(target)) {
      const aliasDeclRegex = new RegExp(`\\b${alias}\\b(?=\\s+[A-Za-z_]\\w*)`, 'g');
      code = code.replace(aliasDeclRegex, target);
    }
  }

  // 4. Transpile structs and classes
  const structNames: string[] = [];
  code = code.replace(
    /\b(?:struct|class)\s+([A-Za-z_]\w*)\s*\{([\s\S]*?)\}\s*;/g,
    (_m, structName: string, body: string) => {
      structNames.push(structName);
      const fields: Array<{ name: string; defaultExpr: string }> = [];
      const lines = body
        .replace(/\b(?:public|private|protected)\s*:/g, '')
        .split(';');
      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || line.includes('(')) continue;
        // e.g. `int x, y;` or `long long val = 0;`
        const eqParts = line.split('=');
        const lhs = eqParts[0].trim();
        const rhs = eqParts[1] ? eqParts[1].trim() : null;
        // Remove leading type tokens
        const tokens = lhs.split(/\s+/);
        if (tokens.length >= 2) {
          const varPart = tokens.slice(1).join(' ');
          const varNames = varPart
            .split(',')
            .map((v) => v.replace(/[*&[\]]+/g, '').trim())
            .filter((v) => /^[A-Za-z_]\w*$/.test(v));
          for (const vName of varNames) {
            fields.push({
              name: vName,
              defaultExpr: rhs ?? '0',
            });
          }
        }
      }
      const fieldInits = fields
        .map((f, idx) => `this.${f.name} = arguments[${idx}] !== undefined ? arguments[${idx}] : (${f.defaultExpr});`)
        .join(' ');
      return `function ${structName}() { if (!(this instanceof ${structName})) return new ${structName}(...arguments); ${fieldInits} }`;
    }
  );

  // Combine primitive types, STL types, struct names, and user aliases into type pattern
  const allAliasPattern = [...userAliasNames, ...structNames]
    .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|');

  const basePrimitives =
    'void|bool|char|short|int|long|float|double|signed|unsigned|auto|size_t|ssize_t|int8_t|int16_t|int32_t|int64_t|uint8_t|uint16_t|uint32_t|uint64_t|string|FILE|__int128';
  const stlContainers =
    'vector|deque|list|set|multiset|unordered_set|map|multimap|unordered_map|pair|tuple|stack|queue|priority_queue|bitset|stringstream|istringstream|ostringstream|function';

  const singleTypeToken = `(?:${basePrimitives}|${stlContainers}${allAliasPattern ? '|' + allAliasPattern : ''}|[A-Z]\\w*)`;
  const templateSuffix = `(?:\\s*<(?:[^<>]|<(?:[^<>]|<[^<>]*>)*>)*>)?`;
  const fullTypeExpr = `(?:(?:const|static|inline|constexpr|unsigned|signed|long|short|struct|enum)\\s+)*${singleTypeToken}${templateSuffix}(?:\\s*[*&]+)?`;

  // 5. Replace C++ style casts: `static_cast<T>(x)` -> `__cast("T", x)`
  code = code.replace(
    /\b(?:static_cast|reinterpret_cast|const_cast|dynamic_cast)\s*<\s*([^>]+)\s*>\s*\(([^)]+)\)/g,
    (_m, t: string, expr: string) => {
      if (/\b(?:int|long|short|size_t|ll|ull)\b/.test(t)) {
        return `Math.trunc(Number(${expr}))`;
      }
      if (/\b(?:double|float|ld)\b/.test(t)) {
        return `Number(${expr})`;
      }
      if (/\bchar\b/.test(t)) {
        return `(typeof (${expr}) === 'number' ? String.fromCharCode(${expr}) : (${expr}))`;
      }
      return `(${expr})`;
    }
  );

  // Replace functional numeric casts like `ll(x)` or `int(x)` (when not a function definition)
  code = code.replace(
    /\b(?:int|ll|ull|size_t)\s*\(([^()]+)\)/g,
    'Math.trunc(Number($1))'
  );
  code = code.replace(/\b(?:double|float|ld)\s*\(([^()]+)\)/g, 'Number($1)');

  // Replace C-style numeric casts like `(long long)x`, `(int)x.size()`, `(double)a / b`
  code = code.replace(
    /\(\s*(?:long\s+long|unsigned\s+long\s+long|long|int|short|size_t|ll|ull)\s*\)\s*([A-Za-z0-9_.$()[\]]+)/g,
    'Math.trunc(Number($1))'
  );
  code = code.replace(
    /\(\s*(?:double|float|long\s+double|ld)\s*\)\s*([A-Za-z0-9_.$()[\]]+)/g,
    'Number($1)'
  );

  // Replace `sizeof(...)`
  code = code.replace(/\bsizeof\s*\(\s*([^)]+)\s*\)/g, (_m, inner: string) => {
    const t = inner.trim();
    if (/^(?:char|bool|int8_t|uint8_t)$/.test(t)) return '1';
    if (/^(?:short|int16_t|uint16_t)$/.test(t)) return '2';
    if (/^(?:int|float|int32_t|uint32_t)$/.test(t)) return '4';
    if (/^(?:long|long\s+long|double|size_t|ll|ull|int64_t|uint64_t)$/.test(t)) return '8';
    return `__sizeof(${t})`;
  });

  // 6. Transpile C++ Lambdas: `[&](int a, int b) -> bool { ... }` or `[=](auto x) { ... }`
  code = code.replace(
    /\[[=&A-Za-z0-9_,\s]*\]\s*\(([^)]*)\)\s*(?:mutable\s*)?(?:->\s*[A-Za-z0-9_<>,\s*&]+\s*)?\{/g,
    (_m, paramsRaw: string) => {
      const { names, valueClones } = parseParameterList(paramsRaw);
      return `((${names.join(', ')}) => { ${valueClones.join(' ')}`;
    }
  );
  // Note: closing brace of lambda inside function arguments or assignments needs matching `)` when wrapped in `((...) => {`
  // Wait: if we emit `function(${names.join(', ')}) {` instead of `((...) => {`, we don't need an extra closing `)`!
  // Let's re-Check: `function(a, b) { ... }` has identical closing `}` to `[&](int a, int b) { ... }`!
  // Let's make sure we re-run lambda replacement on raw lambda pattern using `function(...) {`!

  return transpileCppToJsClean(rawSource, typeAliases, funcMacros, objMacros, structNames, fullTypeExpr);
}

/**
 * Clean pass transpiler using `function(...) { ... }` for lambdas so closing `}` matches 1-to-1
 */
function transpileCppToJsClean(
  rawSource: string,
  typeAliases: Map<string, string>,
  funcMacros: MacroFunc[],
  objMacros: Array<{ name: string; value: string }>,
  structNames: string[],
  fullTypeExpr: string
): {
  jsCode: string;
  syntaxErrors: string[];
} {
  let code = stripCommentsPreserveLines(rawSource);
  code = code.replace(/\\\r?\n/g, ' ');
  code = code.replace(/^\s*#\s*(?:include|pragma|ifdef|ifndef|if|else|elif|endif|undef|define)\b[^\n]*/gm, '');
  code = code.replace(/\busing\s+namespace\s+[A-Za-z0-9_:]+\s*;/g, '');
  code = code.replace(/\busing\s+([A-Za-z_]\w*)\s*=\s*([^;]+);/g, '');
  code = code.replace(/\btypedef\s+(.+?)\s+([A-Za-z_]\w*)\s*;/g, '');

  // Expand function-like #define macros
  for (const fm of funcMacros) {
    const regex = new RegExp(`\\b${fm.name}\\s*\\(([^()]*)\\)`, 'g');
    code = code.replace(regex, (_m, argsStr: string) => {
      const args = splitTopLevelCommas(argsStr);
      let expanded = fm.body;
      fm.params.forEach((p, idx) => {
        const argVal = args[idx] ?? '';
        expanded = expanded.replace(new RegExp(`\\b${p}\\b`, 'g'), argVal);
      });
      return expanded.includes(',') ? expanded : `(${expanded})`;
    });
  }

  // Expand non-type object macros
  for (const om of objMacros) {
    if (!typeAliases.has(om.name)) {
      const regex = new RegExp(`\\b${om.name}\\b`, 'g');
      code = code.replace(regex, om.value);
    }
  }

  code = code.replace(/\bstd\s*::\s*(?:chrono\s*::\s*)?/g, '');
  code = code.replace(/\btemplate\s*<[^>;{}]+>\s*/g, '');
  code = code.replace(/\bios(?:_base)?\s*::\s*sync_with_stdio\s*\([^)]*\)\s*;/g, '');
  code = code.replace(/\b(?:cin|cout)\s*\.\s*tie\s*\([^)]*\)\s*;/g, '');

  // Expand user type aliases that map to STL containers (`vi a(n)` -> `vector<int> a(n)`)
  for (const [alias, target] of typeAliases.entries()) {
    if (
      /^(?:vector|pair|set|multiset|map|unordered_map|unordered_set|deque|queue|stack|priority_queue|bitset|tuple)\b/.test(
        target
      )
    ) {
      const aliasDeclRegex = new RegExp(`\\b${alias}\\b`, 'g');
      code = code.replace(aliasDeclRegex, target);
    }
  }

  // Transpile structs and classes
  code = code.replace(
    /\b(?:struct|class)\s+([A-Za-z_]\w*)\s*\{([\s\S]*?)\}\s*;/g,
    (_m, structName: string, body: string) => {
      const fields: Array<{ name: string; defaultExpr: string }> = [];
      const lines = body
        .replace(/\b(?:public|private|protected)\s*:/g, '')
        .split(';');
      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || line.includes('(')) continue;
        const eqParts = line.split('=');
        const lhs = eqParts[0].trim();
        const rhs = eqParts[1] ? eqParts[1].trim() : null;
        const tokens = lhs.split(/\s+/);
        if (tokens.length >= 2) {
          const varPart = tokens.slice(1).join(' ');
          const varNames = varPart
            .split(',')
            .map((v) => v.replace(/[*&[\]]+/g, '').trim())
            .filter((v) => /^[A-Za-z_]\w*$/.test(v));
          for (const vName of varNames) {
            fields.push({
              name: vName,
              defaultExpr: rhs ?? '0',
            });
          }
        }
      }
      const fieldInits = fields
        .map(
          (f, idx) =>
            `this.${f.name} = arguments[${idx}] !== undefined ? arguments[${idx}] : (${f.defaultExpr});`
        )
        .join(' ');
      return `function ${structName}() { if (!(this instanceof ${structName})) return new ${structName}(...arguments); ${fieldInits} }`;
    }
  );

  // Transpile C++ Lambdas: `[&](int a, int b) -> bool { ... }` -> `function(a, b) { ... }`
  code = code.replace(
    /\[[=&A-Za-z0-9_,\s]*\]\s*\(([^)]*)\)\s*(?:mutable\s*)?(?:->\s*[A-Za-z0-9_<>,\s*&]+\s*)?\{/g,
    (_m, paramsRaw: string) => {
      const { names, valueClones } = parseParameterList(paramsRaw);
      return `function(${names.join(', ')}) { ${valueClones.join(' ')}`;
    }
  );

  // Transpile Function Definitions: `<ReturnType> <funcName>(<Params>) {`
  const funcDefRegex = new RegExp(
    `\\b(${fullTypeExpr})\\s+([A-Za-z_]\\w*)\\s*\\(([^;{}]*)\\)\\s*(?:const\\s*)?\\{`,
    'g'
  );
  code = code.replace(
    funcDefRegex,
    (fullMatch, retType: string, funcName: string, paramsRaw: string) => {
      if (
        ['if', 'while', 'for', 'switch', 'catch', 'function', 'return', 'else'].includes(
          funcName
        ) ||
        ['return', 'else', 'new', 'delete', 'case'].includes(retType.trim())
      ) {
        return fullMatch;
      }
      const { names, valueClones } = parseParameterList(paramsRaw);
      return `function ${funcName}(${names.join(', ')}) { ${valueClones.join(' ')}`;
    }
  );

  // Strip forward function prototypes: `<ReturnType> <funcName>(<Params>);`
  const funcProtoRegex = new RegExp(
    `^\\s*(${fullTypeExpr})\\s+([A-Za-z_]\\w*)\\s*\\((?:${fullTypeExpr}\\s*(?:[A-Za-z_]\\w*)?\\s*,?\\s*|void)*\\)\\s*;\\s*$`,
    'gm'
  );
  code = code.replace(funcProtoRegex, '');

  // C++ Casts & sizeof (run sizeof first so `(int)` inside `sizeof(int)` is evaluated first)
  code = code.replace(/\bsizeof\s*\(\s*([^)]+)\s*\)/g, (_m, inner: string) => {
    const t = inner.trim();
    if (/^(?:char|bool|int8_t|uint8_t)$/.test(t)) return '1';
    if (/^(?:short|int16_t|uint16_t)$/.test(t)) return '2';
    if (/^(?:int|float|int32_t|uint32_t)$/.test(t)) return '4';
    if (/^(?:long|long\s+long|double|size_t|ll|ull|int64_t|uint64_t)$/.test(t)) return '8';
    return `__sizeof(${t})`;
  });
  code = code.replace(
    /\b(?:static_cast|reinterpret_cast|const_cast|dynamic_cast)\s*<\s*([^>]+)\s*>\s*\(([^)]+)\)/g,
    (_m, t: string, expr: string) => {
      if (/\b(?:int|long|short|size_t|ll|ull)\b/.test(t)) {
        return `Math.trunc(Number(${expr}))`;
      }
      if (/\b(?:double|float|ld)\b/.test(t)) {
        return `Number(${expr})`;
      }
      return `(${expr})`;
    }
  );
  code = code.replace(
    /\(\s*(?:char\s*\*|int\s*\*|long\s*long\s*\*|double\s*\*|float\s*\*|void\s*\*|[A-Za-z_]\w*\s*\*)\s*\)\s*(?=(?:malloc|calloc|realloc)\b)/g,
    ''
  );
  code = code.replace(
    /\(\s*(?:long\s+long|unsigned\s+long\s+long|long|int|short|size_t|ll|ull)\s*\)\s*([A-Za-z0-9_$][A-Za-z0-9_.$[\]]*(?:\([^()]*\))?)/g,
    'Math.trunc(Number($1))'
  );
  code = code.replace(
    /\(\s*(?:double|float|long\s+double|ld)\s*\)\s*([A-Za-z0-9_$][A-Za-z0-9_.$[\]]*(?:\([^()]*\))?)/g,
    'Number($1)'
  );

  // 7. Range-based for loops & structured bindings
  // `for (auto [u, v] : container)`
  code = code.replace(
    /\bfor\s*\(\s*(?:const\s+)?(?:auto|[A-Za-z0-9_<>,\s]+)\s*(?:&|\*)?\s*\[\s*([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)+)\s*\]\s*:\s*([^)]+)\)/g,
    'for (let [$1] of __iter($2))'
  );
  // `for (auto &x : container)` or `for (int x : a)`
  code = code.replace(
    /\bfor\s*\(\s*(?:const\s+)?(?:auto|[A-Za-z0-9_<>,\s]+?)\s*(?:&|\*)?\s+([A-Za-z_]\w*)\s*:\s*([^)]+)\)/g,
    'for (let $1 of __iter($2))'
  );
  // Structured binding declaration: `auto [a, b] = expr;`
  code = code.replace(
    /\b(?:const\s+)?auto\s*(?:&|\*)?\s*\[\s*([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)+)\s*\]\s*=\s*([^;]+);/g,
    'let [$1] = __destructure($2);'
  );

  // 8. STL Container Declarations
  // Nested vector construction expression: `vector<T>(n, val)` or `vector<T>(n)`
  const vecCtorExprRegex =
    /\bvector\s*<\s*(?:[^<>]|<(?:[^<>]|<[^<>]*>)*>)*>\s*\(([^()]+)\)/g;
  // Run twice to handle 2D/3D nested `vector<vector<int>>(n, vector<int>(m, 0))`
  for (let pass = 0; pass < 3; pass++) {
    code = code.replace(vecCtorExprRegex, (_m, args: string) => `__makeVec(${args})`);
  }

  // `vector<T> name = { ... };` or `vector<T> name{ ... };`
  code = code.replace(
    /\b(?:const\s+)?vector\s*<\s*(?:[^<>]|<(?:[^<>]|<[^<>]*>)*>)*>\s+([A-Za-z_]\w*)\s*(?:=\s*)?\{([^;{}]*)\}\s*;/g,
    'let $1 = __makeVecInit([$2]);'
  );
  // `vector<T> name(size, fill);` or `vector<T> name(size);`
  code = code.replace(
    /\b(?:const\s+)?vector\s*<\s*(?:[^<>]|<(?:[^<>]|<[^<>]*>)*>)*>\s+([A-Za-z_]\w*)\s*\(([^;]+)\)\s*;/g,
    'let $1 = __makeVec($2);'
  );
  // `vector<T> name = expr;`
  code = code.replace(
    /\b(?:const\s+)?vector\s*<\s*(?:[^<>]|<(?:[^<>]|<[^<>]*>)*>)*>\s+([A-Za-z_]\w*)\s*=\s*([^;]+);/g,
    'let $1 = __cloneVal($2);'
  );
  // `vector<T> a, b, c;` or `vector<T> arr[N];`
  code = code.replace(
    /\b(?:const\s+)?vector\s*<\s*(?:[^<>]|<(?:[^<>]|<[^<>]*>)*>)*>\s+([A-Za-z_]\w*(?:\s*\[[^\]]+\])?(?:\s*,\s*[A-Za-z_]\w*(?:\s*\[[^\]]+\])?)*)\s*;/g,
    (_m, varsRaw: string) => {
      const parts = splitTopLevelCommas(varsRaw);
      const decls = parts.map((p) => {
        const arrMatch = p.match(/^([A-Za-z_]\w*)\s*\[([^\]]+)\]$/);
        if (arrMatch) {
          return `${arrMatch[1]} = Array.from({ length: Number(${arrMatch[2]}) }, () => __makeVec())`;
        }
        return `${p.trim()} = __makeVec()`;
      });
      return `let ${decls.join(', ')};`;
    }
  );

  // `deque<T>`
  code = code.replace(
    /\bdeque\s*<\s*[^>]+\s*>\s+([A-Za-z_]\w*)\s*(?:=\s*\{([^}]*)\})?\s*;/g,
    (_m, name: string, init?: string) =>
      `let ${name} = __makeDeque(${init ? `[${init}]` : ''});`
  );
  code = code.replace(
    /\bdeque\s*<\s*[^>]+\s*>\s+([A-Za-z_]\w*)\s*\(([^)]+)\)\s*;/g,
    'let $1 = __makeDeque($2);'
  );

  // `pair<T1, T2> p = {a, b};` or `pair<T1, T2> p(a, b);` or `pair<T1, T2> p;`
  code = code.replace(
    /\bpair\s*<\s*(?:[^<>]|<[^<>]*>)+>\s+([A-Za-z_]\w*)\s*=\s*\{([^}]+)\}\s*;/g,
    'let $1 = make_pair($2);'
  );
  code = code.replace(
    /\bpair\s*<\s*(?:[^<>]|<[^<>]*>)+>\s+([A-Za-z_]\w*)\s*\(([^)]+)\)\s*;/g,
    'let $1 = make_pair($2);'
  );
  code = code.replace(
    /\bpair\s*<\s*(?:[^<>]|<[^<>]*>)+>\s+([A-Za-z_]\w*)\s*=\s*([^;]+);/g,
    'let $1 = $2;'
  );
  code = code.replace(
    /\bpair\s*<\s*(?:[^<>]|<[^<>]*>)+>\s+([A-Za-z_]\w*)\s*;/g,
    'let $1 = make_pair(0, 0);'
  );

  // `tuple<...> t = make_tuple(...);` or `tuple<...> t(a, b, c);`
  code = code.replace(
    /\btuple\s*<\s*(?:[^<>]|<[^<>]*>)+>\s+([A-Za-z_]\w*)\s*\(([^)]+)\)\s*;/g,
    'let $1 = [$2];'
  );
  code = code.replace(
    /\btuple\s*<\s*(?:[^<>]|<[^<>]*>)+>\s+([A-Za-z_]\w*)\s*=\s*([^;]+);/g,
    'let $1 = $2;'
  );

  // `map` / `unordered_map`
  code = code.replace(
    /\b(?:unordered_map|map|multimap)\s*<\s*(?:[^<>]|<[^<>]*>)+>\s+([A-Za-z_]\w*)\s*(?:=\s*\{([^}]*)\})?\s*;/g,
    'let $1 = __makeMap();'
  );

  // `set` / `unordered_set` / `multiset`
  code = code.replace(
    /\bmultiset\s*<\s*(?:[^<>]|<[^<>]*>)+>\s+([A-Za-z_]\w*)\s*(?:=\s*\{([^}]*)\})?\s*;/g,
    (_m, name: string, init?: string) =>
      `let ${name} = __makeMultiset(${init ? `[${init}]` : ''});`
  );
  code = code.replace(
    /\b(?:unordered_set|set)\s*<\s*(?:[^<>]|<[^<>]*>)+>\s+([A-Za-z_]\w*)\s*(?:=\s*\{([^}]*)\})?\s*;/g,
    (_m, name: string, init?: string) =>
      `let ${name} = __makeSet(${init ? `[${init}]` : ''});`
  );

  // `stack`, `queue`, `priority_queue`
  code = code.replace(
    /\bstack\s*<\s*(?:[^<>]|<[^<>]*>)+>\s+([A-Za-z_]\w*)\s*;/g,
    'let $1 = __makeStack();'
  );
  code = code.replace(
    /\bqueue\s*<\s*(?:[^<>]|<[^<>]*>)+>\s+([A-Za-z_]\w*)\s*;/g,
    'let $1 = __makeQueue();'
  );
  code = code.replace(
    /\bpriority_queue\s*<\s*([^;>]+(?:<[^>]+>[^;>]*)?)\s*>\s+([A-Za-z_]\w*)\s*;/g,
    (_m, tArgs: string, name: string) => {
      const isMinHeap = /\bgreater\b/.test(tArgs);
      return `let ${name} = __makePriorityQueue(${isMinHeap ? 'true' : 'false'});`;
    }
  );

  // `bitset<N> b(val);` or `bitset<N> b;`
  code = code.replace(
    /\bbitset\s*<\s*([^>]+)\s*>\s+([A-Za-z_]\w*)\s*(?:\(([^)]*)\))?\s*;/g,
    (_m, sizeExpr: string, name: string, initExpr?: string) =>
      `let ${name} = __makeBitset(${sizeExpr}, ${initExpr || '0'});`
  );

  // `stringstream ss(str);` or `stringstream ss;`
  code = code.replace(
    /\b(?:stringstream|istringstream|ostringstream)\s+([A-Za-z_]\w*)\s*(?:\(([^)]*)\))?\s*;/g,
    (_m, name: string, initExpr?: string) =>
      `let ${name} = __makeStringStream(${initExpr || '""'});`
  );

  // `string s(n, 'a');`
  code = code.replace(
    /\bstring\s+([A-Za-z_]\w*)\s*\(\s*([^,]+)\s*,\s*([^)]+)\s*\)\s*;/g,
    'let $1 = String($3).repeat(Number($2));'
  );

  // 9. C-style & C++ array declarations:
  // 2D Array: `int dp[105][105];` or `ll grid[N][M] = {0};`
  const array2DRegex = new RegExp(
    `\\b(?:const\\s+)?(${fullTypeExpr})\\s+([A-Za-z_]\\w*)\\s*\\[([^\\]]+)\\]\\s*\\[([^\\]]+)\\]\\s*(?:=\\s*\\{[^;{}]*\\})?\\s*;`,
    'g'
  );
  code = code.replace(
    array2DRegex,
    (_m, _type: string, name: string, r: string, c: string) =>
      `let ${name} = Array.from({ length: Number(${r}) }, () => new Array(Number(${c})).fill(0));`
  );

  // 1D Array with initializer: `int arr[] = {1, 2, 3};` or `char str[] = "hello";`
  const array1DInitRegex = new RegExp(
    `\\b(?:const\\s+)?(${fullTypeExpr})\\s+([A-Za-z_]\\w*)\\s*\\[[^\\]]*\\]\\s*=\\s*(\\{[^;{}]*\\}|"[^"]*")\\s*;`,
    'g'
  );
  code = code.replace(
    array1DInitRegex,
    (_m, _type: string, name: string, initRaw: string) => {
      const trimmed = initRaw.trim();
      if (trimmed.startsWith('{')) {
        const inner = trimmed.slice(1, -1).trim();
        return `let ${name} = __makeVecInit([${inner}]);`;
      }
      return `let ${name} = ${trimmed};`;
    }
  );

  // 1D Array without initializer: `int arr[1000];`
  const array1DRegex = new RegExp(
    `\\b(?:const\\s+)?(${fullTypeExpr})\\s+([A-Za-z_]\\w*)\\s*\\[([^\\]]+)\\]\\s*;`,
    'g'
  );
  code = code.replace(
    array1DRegex,
    (_m, typeStr: string, name: string, sizeExpr: string) => {
      if (/\bchar\b/.test(typeStr)) {
        return `let ${name} = "";`;
      }
      return `let ${name} = __makeVec(Number(${sizeExpr}), 0);`;
    }
  );

  // Struct construction `Node cur = {1, 2};` or `Node cur(1, 2);`
  for (const sName of structNames) {
    const sBraceRegex = new RegExp(
      `\\b${sName}\\s+([A-Za-z_]\\w*)\\s*=\\s*\\{([^}]*)\\}\\s*;`,
      'g'
    );
    code = code.replace(sBraceRegex, `let $1 = new ${sName}($2);`);

    const sParenRegex = new RegExp(
      `\\b${sName}\\s+([A-Za-z_]\\w*)\\s*\\(([^)]*)\\)\\s*;`,
      'g'
    );
    code = code.replace(sParenRegex, `let $1 = new ${sName}($2);`);

    const sDefaultRegex = new RegExp(`\\b${sName}\\s+([A-Za-z_]\\w*)\\s*;`, 'g');
    code = code.replace(sDefaultRegex, `let $1 = new ${sName}();`);
  }

  // 10. For-loop header declarations: `for (int i = 0, j = n; i < n; i++)`
  const forDeclRegex = new RegExp(
    `\\bfor\\s*\\(\\s*(${fullTypeExpr})\\s*[*&]*\\s*([A-Za-z_]\\w*\\s*=[^;]+);`,
    'g'
  );
  code = code.replace(forDeclRegex, 'for (let $2;');

  // 11. General variable declarations (supports single, pointer, and multi-variable declarations: `ll a = 0, *b = arr, c;`)
  const varDeclLineRegex = new RegExp(
    `(^|[;{}\\r\\n])(\\s*)(?:const\\s+|static\\s+|constexpr\\s+)*(${fullTypeExpr})\\s*([*&]*\\s*[A-Za-z_]\\w*(?:\\s*=\\s*[^,;]+)?(?:\\s*,\\s*[*&]*\\s*[A-Za-z_]\\w*(?:\\s*=\\s*[^,;]+)?)*)\\s*;`,
    'g'
  );
  code = code.replace(
    varDeclLineRegex,
    (fullMatch, prefix: string, ws: string, typeStr: string, declListRaw: string) => {
      const cleanType = typeStr.replace(/[*&]+$/, '').trim();
      if (
        ['return', 'delete', 'case', 'throw', 'else', 'let', 'var', 'const', 'function'].includes(
          cleanType
        )
      ) {
        return fullMatch;
      }

      const defaultVal = /\bstring\b/.test(cleanType)
        ? '""'
        : /\bbool\b/.test(cleanType)
        ? 'false'
        : '0';

      const items = splitTopLevelCommas(declListRaw);
      const formatted = items.map((item) => {
        const cleanItem = item.replace(/^[*&]+\s*/, '').trim();
        if (cleanItem.includes('=')) {
          // Handle brace initialization `= {a, b}` for pair
          return cleanItem.replace(/=\s*\{([^}]+)\}/, '= make_pair($1)');
        }
        return `${cleanItem} = ${defaultVal}`;
      });

      return `${prefix}${ws}let ${formatted.join(', ')};`;
    }
  );

  // 12. I/O Streams: `cin`, `cout`, `cerr`, `getline`, `stringstream`
  // `while (cin >> x >> y)` or `if (cin >> x)`
  code = code.replace(
    /\b(while|if)\s*\(\s*cin\s*>>\s*([^)]+?)\s*\)/g,
    (_m, kw: string, chain: string) => {
      const vars = chain
        .split('>>')
        .map((s) => s.trim())
        .filter(Boolean);
      const reads = vars.map((v) => `(__cinRead((__tt_val) => { ${v} = __tt_val; }, typeof ${v}))`);
      return `${kw} (${reads.join(' && ')})`;
    }
  );

  // `while (getline(cin, s))`
  code = code.replace(
    /\b(while|if)\s*\(\s*getline\s*\(\s*cin\s*,\s*([A-Za-z_]\w*)\s*\)\s*\)/g,
    '$1 (__getline((__tt_val) => { $2 = __tt_val; }))'
  );

  // Standalone `getline(cin, s);`
  code = code.replace(
    /\bgetline\s*\(\s*cin\s*,\s*([A-Za-z_]\w*)\s*\)\s*;/g,
    '__getline((__tt_val) => { $1 = __tt_val; });'
  );

  // Standalone `cin >> a >> b;`
  code = code.replace(/\bcin\s*>>\s*([^;]+);/g, (_m, chain: string) => {
    const vars = chain
      .split('>>')
      .map((s) => s.trim())
      .filter(Boolean);
    return vars
      .map((v) => `__cinRead((__tt_val) => { ${v} = __tt_val; }, typeof ${v});`)
      .join(' ');
  });

  // `cout << a << b << endl;`
  code = code.replace(/\b(cout|cerr)\s*<<\s*([\s\S]*?);/g, (_m, stream: string, chain: string) => {
    const parts: string[] = [];
    let current = '';
    let dP = 0;
    let dB = 0;
    let inQ: string | null = null;

    for (let i = 0; i < chain.length; i++) {
      const ch = chain[i];
      if (inQ) {
        current += ch;
        if (ch === '\\' && i + 1 < chain.length) current += chain[++i];
        else if (ch === inQ) inQ = null;
        continue;
      }
      if (ch === '"' || ch === "'") {
        inQ = ch;
        current += ch;
        continue;
      }
      if (ch === '(') dP++;
      else if (ch === ')' && dP > 0) dP--;
      else if (ch === '[') dB++;
      else if (ch === ']' && dB > 0) dB--;

      if (
        ch === '<' &&
        chain[i + 1] === '<' &&
        dP === 0 &&
        dB === 0
      ) {
        parts.push(current.trim());
        current = '';
        i++;
      } else {
        current += ch;
      }
    }
    if (current.trim()) parts.push(current.trim());

    const fn = stream === 'cerr' ? '__cerrWrite' : '__coutWrite';
    const calls = parts.map((expr) => {
      if (expr === 'endl' || expr === 'flush') return `${fn}("\\n")`;
      return `${fn}(${expr})`;
    });
    return `${calls.join('; ')};`;
  });

  // 13. C17 `scanf` and `fgets` transformations (pass callback pointers for `&var`)
  // `while (scanf("%d %d", &a, &b) == 2)` or `while (scanf("%d", &x) != EOF)`
  code = code.replace(
    /\bscanf\s*\(\s*("[^"]*")\s*(?:,\s*([^)]+))?\)/g,
    (_m, fmt: string, argsRaw?: string) => {
      if (!argsRaw || !argsRaw.trim()) return `__scanf(${fmt}, [])`;
      const args = splitTopLevelCommas(argsRaw).map((a) => {
        const clean = a.replace(/^\s*&\s*/, '').trim();
        return `(__tt_val) => { ${clean} = __tt_val; }`;
      });
      return `__scanf(${fmt}, [${args.join(', ')}])`;
    }
  );

  // `fgets(buf, size, stdin)`
  code = code.replace(
    /\bfgets\s*\(\s*([A-Za-z_]\w*)\s*,\s*([^,]+)\s*,\s*stdin\s*\)/g,
    '__fgets((__tt_val) => { $1 = __tt_val; }, $2)'
  );

  // 14. Common STL algorithm calls & member methods
  // Convert brace-initializers inside `.push_back({a, b})`, `.insert({a, b})`, `.push({a, b})`, `return {a, b};`
  code = code.replace(
    /\.\s*(push_back|emplace_back|push_front|insert|push)\s*\(\s*\{([^{};]+)\}\s*\)/g,
    (_m, method: string, inner: string) => {
      const parts = splitTopLevelCommas(inner);
      if (parts.length === 2) {
        return `.${method}(make_pair(${parts[0]}, ${parts[1]}))`;
      }
      return `.${method}([${inner}])`;
    }
  );
  code = code.replace(/\breturn\s+\{([^{};]+)\}\s*;/g, (_m, inner: string) => {
    const parts = splitTopLevelCommas(inner);
    if (parts.length === 2) {
      return `return make_pair(${parts[0]}, ${parts[1]});`;
    }
    return `return __makeVecInit([${inner}]);`;
  });

  // Strip explicit template type arguments on function calls: `func<ll>(x, y)` -> `func(x, y)`
  code = code.replace(
    /\b([A-Za-z_]\w*)\s*<\s*(?:long\s+long|unsigned\s+long\s+long|int|long|double|float|char|bool|string|ll|ull|ld|size_t)\s*>\s*\(/g,
    '$1('
  );

  // `sort(v.begin(), v.end(), cmp)` or `sort((v).begin(), (v).end(), cmp)` or `sort(arr, arr + n)`
  code = code.replace(
    /\bsort\s*\(\s*\(?([A-Za-z0-9_.[\]()]+?)\)?\.begin\(\)\s*,\s*\(?\1\)?\.end\(\)\s*(?:,\s*([\s\S]+?))?\s*\)(?=\s*;)/g,
    (_m, container: string, cmp?: string) =>
      `__sort(${container}${cmp ? `, ${cmp}` : ''})`
  );
  code = code.replace(
    /\bsort\s*\(\s*([A-Za-z_]\w*)\s*,\s*\1\s*\+\s*([^,)]+)\s*(?:,\s*([^)]+))?\s*\)/g,
    (_m, container: string, len: string, cmp?: string) =>
      `__sortRange(${container}, 0, ${len}${cmp ? `, ${cmp}` : ''})`
  );

  // `reverse(v.begin(), v.end())`
  code = code.replace(
    /\breverse\s*\(\s*\(?([A-Za-z0-9_.[\]()]+?)\)?\.begin\(\)\s*,\s*\(?\1\)?\.end\(\)\s*\)/g,
    '__reverse($1)'
  );

  // `accumulate(v.begin(), v.end(), init)`
  code = code.replace(
    /\baccumulate\s*\(\s*([A-Za-z0-9_.[\]()]+?)\.begin\(\)\s*,\s*\1\.end\(\)\s*,\s*([^)]+)\)/g,
    '__accumulate($1, $2)'
  );

  // `*max_element(v.begin(), v.end())` and `*min_element(v.begin(), v.end())`
  code = code.replace(
    /\*\s*max_element\s*\(\s*([A-Za-z0-9_.[\]()]+?)\.begin\(\)\s*,\s*\1\.end\(\)\s*\)/g,
    '__maxElement($1)'
  );
  code = code.replace(
    /\*\s*min_element\s*\(\s*([A-Za-z0-9_.[\]()]+?)\.begin\(\)\s*,\s*\1\.end\(\)\s*\)/g,
    '__minElement($1)'
  );

  // `count(v.begin(), v.end(), val)`
  code = code.replace(
    /\bcount\s*\(\s*([A-Za-z0-9_.[\]()]+?)\.begin\(\)\s*,\s*\1\.end\(\)\s*,\s*([^)]+)\)/g,
    '__count($1, $2)'
  );

  // `lower_bound(v.begin(), v.end(), val) - v.begin()`
  code = code.replace(
    /\blower_bound\s*\(\s*([A-Za-z0-9_.[\]()]+?)\.begin\(\)\s*,\s*\1\.end\(\)\s*,\s*([^)]+)\)\s*-\s*\1\.begin\(\)/g,
    '__lowerBoundIdx($1, $2)'
  );
  code = code.replace(
    /\bupper_bound\s*\(\s*([A-Za-z0-9_.[\]()]+?)\.begin\(\)\s*,\s*\1\.end\(\)\s*,\s*([^)]+)\)\s*-\s*\1\.begin\(\)/g,
    '__upperBoundIdx($1, $2)'
  );

  // `unique(v.begin(), v.end())` inside `v.erase(unique(v.begin(), v.end()), v.end())`
  code = code.replace(
    /([A-Za-z0-9_.[\]()]+?)\.erase\s*\(\s*unique\s*\(\s*\1\.begin\(\)\s*,\s*\1\.end\(\)\s*\)\s*,\s*\1\.end\(\)\s*\)/g,
    '__uniqueInPlace($1)'
  );

  // `next_permutation(v.begin(), v.end())`
  code = code.replace(
    /\bnext_permutation\s*\(\s*([A-Za-z0-9_.[\]()]+?)\.begin\(\)\s*,\s*\1\.end\(\)\s*\)/g,
    '__nextPermutation($1)'
  );

  // `swap(a, b)`
  code = code.replace(
    /\bswap\s*\(\s*([^,()]+)\s*,\s*([^,()]+)\s*\)\s*;/g,
    '{ let __tmp = $1; $1 = $2; $2 = __tmp; }'
  );

  // `memset(arr, val, sizeof(arr))`
  code = code.replace(
    /\bmemset\s*\(\s*([^,]+)\s*,\s*([^,]+)\s*,\s*([^)]+)\s*\)/g,
    '__memset($1, $2)'
  );
  code = code.replace(
    /\bmemcpy\s*\(\s*([^,]+)\s*,\s*([^,]+)\s*,\s*([^)]+)\s*\)/g,
    '__memcpy($1, $2, $3)'
  );

  // C++ integer numeric literal suffixes: `1000000007LL`, `1ULL`, `0ll`, `1e18`
  code = code.replace(/\b(\d+)(?:LL|ll|ULL|ull|UL|ul|L|l|U|u)\b/g, '$1');
  code = code.replace(/\b(\d+\.\d+|\d+\.)(?:f|F|L|l)\b/g, '$1');

  // Pointer arrow `->` to `.` (for iterators/struct pointers)
  code = code.replace(/->/g, '.');

  return { jsCode: code, syntaxErrors: [] };
}

/**
 * Execute C17 / C++20 code locally with full STL and C17 runtime polyfills
 */
export async function runClientCpp(
  code: string,
  stdin: string = '',
  language: 'cpp' | 'c' = 'cpp'
): Promise<ClientCppResult> {
  const startTime = performance.now();

  const { jsCode, syntaxErrors } = transpileCppToJs(code);
  const engineName = language === 'c' ? 'ToolTrack Offline C17' : 'ToolTrack Offline C++20';
  if (syntaxErrors.length > 0) {
    const errText = syntaxErrors.join('\n');
    return {
      success: false,
      phase: 'compilation',
      stdout: '',
      stderr: errText,
      compileStderr: errText,
      runtimeStderr: '',
      diagnostics: parseCompilerDiagnostics(errText),
      exitCode: 1,
      executionTimeMs: Math.round(performance.now() - startTime),
      engine: engineName,
      compiler: engineName,
      errorCategory: 'Compilation Error',
    };
  }

  let stdoutBuf = '';
  let stderrBuf = '';

  // Tokenize STDIN for `cin >>` and `scanf`
  const normalizedStdin = stdin.replace(/\r\n/g, '\n');
  const tokens: string[] = [];
  const tokenRegex = /\S+/g;
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(normalizedStdin)) !== null) {
    tokens.push(match[0]);
  }
  let tokenIdx = 0;

  const lines = normalizedStdin.length > 0 ? normalizedStdin.split('\n') : [];
  let lineIdx = 0;
  let charOffset = 0;

  // Helpers attached to arrays/vectors
  function attachVectorMethods(arr: any): any {
    if (!Array.isArray(arr) || (arr as any).__isVec) return arr;
    Object.defineProperty(arr, '__isVec', { value: true, enumerable: false });
    Object.defineProperty(arr, 'size', {
      value: () => arr.length,
      enumerable: false,
      configurable: true,
    });
    Object.defineProperty(arr, 'empty', {
      value: () => arr.length === 0,
      enumerable: false,
      configurable: true,
    });
    Object.defineProperty(arr, 'push_back', {
      value: (v: any) => {
        arr.push(__cloneVal(v));
      },
      enumerable: false,
    });
    Object.defineProperty(arr, 'emplace_back', {
      value: (...args: any[]) => {
        if (args.length === 1) arr.push(__cloneVal(args[0]));
        else if (args.length === 2) arr.push(make_pair(args[0], args[1]));
        else arr.push(args);
      },
      enumerable: false,
    });
    Object.defineProperty(arr, 'pop_back', {
      value: () => {
        arr.pop();
      },
      enumerable: false,
    });
    Object.defineProperty(arr, 'back', {
      value: () => arr[arr.length - 1],
      enumerable: false,
    });
    Object.defineProperty(arr, 'front', {
      value: () => arr[0],
      enumerable: false,
    });
    Object.defineProperty(arr, 'clear', {
      value: () => {
        arr.length = 0;
      },
      enumerable: false,
    });
    Object.defineProperty(arr, 'resize', {
      value: (n: number, fillVal: any = 0) => {
        const target = Number(n);
        while (arr.length < target) arr.push(__cloneVal(fillVal));
        if (arr.length > target) arr.length = target;
      },
      enumerable: false,
    });
    Object.defineProperty(arr, 'assign', {
      value: (n: number, fillVal: any = 0) => {
        arr.length = 0;
        const target = Number(n);
        for (let i = 0; i < target; i++) arr.push(__cloneVal(fillVal));
      },
      enumerable: false,
    });
    Object.defineProperty(arr, 'reserve', {
      value: () => {},
      enumerable: false,
    });
    Object.defineProperty(arr, 'begin', {
      value: () => 0,
      enumerable: false,
    });
    Object.defineProperty(arr, 'end', {
      value: () => arr.length,
      enumerable: false,
    });
    Object.defineProperty(arr, 'at', {
      value: (idx: number) => {
        if (idx < 0 || idx >= arr.length) {
          throw new Error(`std::out_of_range: vector::_M_range_check: __n (which is ${idx}) >= this->size() (which is ${arr.length})`);
        }
        return arr[idx];
      },
      enumerable: false,
    });
    Object.defineProperty(arr, 'insert', {
      value: (pos: number, val: any) => {
        arr.splice(Number(pos), 0, __cloneVal(val));
      },
      enumerable: false,
    });
    Object.defineProperty(arr, 'erase', {
      value: (pos: number, endPos?: number) => {
        if (endPos !== undefined) {
          arr.splice(Number(pos), Number(endPos) - Number(pos));
        } else {
          arr.splice(Number(pos), 1);
        }
      },
      enumerable: false,
    });
    return arr;
  }

  function __cloneVal(val: any): any {
    if (val === null || val === undefined || typeof val !== 'object') return val;
    if (Array.isArray(val)) {
      const copy = val.map((item) => __cloneVal(item));
      return attachVectorMethods(copy);
    }
    if (val.__isPair) {
      return make_pair(__cloneVal(val.first), __cloneVal(val.second));
    }
    return val;
  }

  function __makeVec(size?: number, fillVal: any = 0): any {
    if (size === undefined) return attachVectorMethods([]);
    const n = Math.max(0, Math.trunc(Number(size)));
    const arr = new Array(n);
    for (let i = 0; i < n; i++) {
      arr[i] = __cloneVal(fillVal);
    }
    return attachVectorMethods(arr);
  }

  function __makeVecInit(arr: any[]): any {
    return attachVectorMethods(arr.map((x) => __cloneVal(x)));
  }

  function __makeDeque(init?: any): any {
    const arr = Array.isArray(init)
      ? [...init]
      : typeof init === 'number'
      ? new Array(init).fill(0)
      : [];
    attachVectorMethods(arr);
    Object.defineProperty(arr, 'push_front', {
      value: (v: any) => arr.unshift(__cloneVal(v)),
      enumerable: false,
    });
    Object.defineProperty(arr, 'pop_front', {
      value: () => arr.shift(),
      enumerable: false,
    });
    return arr;
  }

  function make_pair(a: any = 0, b: any = 0) {
    return {
      __isPair: true,
      first: a,
      second: b,
      0: a,
      1: b,
      [Symbol.iterator]: function* () {
        yield this.first;
        yield this.second;
      },
    };
  }

  function __cppCompare(a: any, b: any): number {
    if (a === b) return 0;
    if (typeof a === 'number' && typeof b === 'number') return a - b;
    if (typeof a === 'string' && typeof b === 'string') return a < b ? -1 : 1;
    if (a && b && a.__isPair && b.__isPair) {
      const c1 = __cppCompare(a.first, b.first);
      return c1 !== 0 ? c1 : __cppCompare(a.second, b.second);
    }
    if (Array.isArray(a) && Array.isArray(b)) {
      const len = Math.min(a.length, b.length);
      for (let i = 0; i < len; i++) {
        const c = __cppCompare(a[i], b[i]);
        if (c !== 0) return c;
      }
      return a.length - b.length;
    }
    return a < b ? -1 : 1;
  }

  function __makeSet(init: any[] = []) {
    const items: any[] = [];
    const api: any = {
      insert(val: any) {
        let lo = 0;
        let hi = items.length;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (__cppCompare(items[mid], val) < 0) lo = mid + 1;
          else hi = mid;
        }
        if (lo >= items.length || __cppCompare(items[lo], val) !== 0) {
          items.splice(lo, 0, val);
        }
      },
      erase(val: any) {
        const idx = items.findIndex((x) => __cppCompare(x, val) === 0);
        if (idx !== -1) items.splice(idx, 1);
      },
      count(val: any) {
        return items.some((x) => __cppCompare(x, val) === 0) ? 1 : 0;
      },
      find(val: any) {
        return items.some((x) => __cppCompare(x, val) === 0) ? val : null;
      },
      end() {
        return null;
      },
      size() {
        return items.length;
      },
      empty() {
        return items.length === 0;
      },
      clear() {
        items.length = 0;
      },
      begin() {
        return items[0];
      },
      rbegin() {
        return items[items.length - 1];
      },
      [Symbol.iterator]: function* () {
        for (const x of items) yield x;
      },
    };
    for (const x of init) api.insert(x);
    return api;
  }

  function __makeMultiset(init: any[] = []) {
    const items: any[] = [];
    const api: any = {
      insert(val: any) {
        let lo = 0;
        let hi = items.length;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (__cppCompare(items[mid], val) <= 0) lo = mid + 1;
          else hi = mid;
        }
        items.splice(lo, 0, val);
      },
      erase(val: any) {
        const idx = items.findIndex((x) => __cppCompare(x, val) === 0);
        if (idx !== -1) items.splice(idx, 1);
      },
      count(val: any) {
        return items.filter((x) => __cppCompare(x, val) === 0).length;
      },
      size() {
        return items.length;
      },
      empty() {
        return items.length === 0;
      },
      clear() {
        items.length = 0;
      },
      begin() {
        return items[0];
      },
      rbegin() {
        return items[items.length - 1];
      },
      [Symbol.iterator]: function* () {
        for (const x of items) yield x;
      },
    };
    for (const x of init) api.insert(x);
    return api;
  }

  function __makeMap() {
    const store = new Map<any, any>();
    const proxy: any = new Proxy(
      {},
      {
        get(_target, prop) {
          if (prop === 'size') return () => store.size;
          if (prop === 'empty') return () => store.size === 0;
          if (prop === 'clear') return () => store.clear();
          if (prop === 'count') return (k: any) => (store.has(k) ? 1 : 0);
          if (prop === 'find') return (k: any) => (store.has(k) ? k : null);
          if (prop === 'end') return () => null;
          if (prop === 'erase') return (k: any) => store.delete(k);
          if (prop === Symbol.iterator) {
            return function* () {
              const entries = Array.from(store.entries()).sort((a, b) =>
                __cppCompare(a[0], b[0])
              );
              for (const [k, v] of entries) {
                yield make_pair(k, v);
              }
            };
          }
          const key =
            typeof prop === 'string' && /^-?\d+$/.test(prop) ? Number(prop) : prop;
          if (!store.has(key)) store.set(key, 0);
          return store.get(key);
        },
        set(_target, prop, value) {
          const key =
            typeof prop === 'string' && /^-?\d+$/.test(prop) ? Number(prop) : prop;
          store.set(key, value);
          return true;
        },
      }
    );
    return proxy;
  }

  function __makeStack() {
    const items: any[] = [];
    return {
      push: (v: any) => items.push(v),
      pop: () => items.pop(),
      top: () => items[items.length - 1],
      size: () => items.length,
      empty: () => items.length === 0,
    };
  }

  function __makeQueue() {
    const items: any[] = [];
    return {
      push: (v: any) => items.push(v),
      pop: () => items.shift(),
      front: () => items[0],
      back: () => items[items.length - 1],
      size: () => items.length,
      empty: () => items.length === 0,
    };
  }

  function __makePriorityQueue(isMinHeap = false) {
    const items: any[] = [];
    return {
      push: (v: any) => {
        items.push(v);
        items.sort((a, b) => (isMinHeap ? __cppCompare(b, a) : __cppCompare(a, b)));
      },
      pop: () => items.pop(),
      top: () => items[items.length - 1],
      size: () => items.length,
      empty: () => items.length === 0,
    };
  }

  function __makeBitset(size: number, initVal: any = 0) {
    const n = Math.max(1, Number(size));
    const bits = new Array(n).fill(0);
    if (typeof initVal === 'number') {
      let v = Math.trunc(initVal);
      for (let i = 0; i < n && v > 0; i++) {
        bits[i] = v & 1;
        v = Math.floor(v / 2);
      }
    } else if (typeof initVal === 'string') {
      const s = initVal.trim();
      for (let i = 0; i < Math.min(n, s.length); i++) {
        bits[i] = s[s.length - 1 - i] === '1' ? 1 : 0;
      }
    }
    return new Proxy(bits, {
      get(target, prop) {
        if (prop === 'count') return () => target.reduce((a, b) => a + (b ? 1 : 0), 0);
        if (prop === 'size') return () => n;
        if (prop === 'any') return () => target.some((b) => b === 1);
        if (prop === 'none') return () => target.every((b) => b === 0);
        if (prop === 'all') return () => target.every((b) => b === 1);
        if (prop === 'set')
          return (idx?: number) => {
            if (idx !== undefined) target[idx] = 1;
            else target.fill(1);
          };
        if (prop === 'reset')
          return (idx?: number) => {
            if (idx !== undefined) target[idx] = 0;
            else target.fill(0);
          };
        if (prop === 'flip')
          return (idx?: number) => {
            if (idx !== undefined) target[idx] ^= 1;
            else for (let i = 0; i < n; i++) target[i] ^= 1;
          };
        if (prop === 'to_string') return () => [...target].reverse().join('');
        if (prop === 'to_ullong' || prop === 'to_ulong')
          return () =>
            target.reduce((acc, bit, i) => acc + (bit ? Math.pow(2, i) : 0), 0);
        return (target as any)[prop];
      },
    });
  }

  function __makeStringStream(initial = '') {
    let buf = String(initial);
    let ssTokens = buf.trim() ? buf.trim().split(/\s+/) : [];
    let idx = 0;
    return {
      str: (newStr?: string) => {
        if (newStr !== undefined) {
          buf = String(newStr);
          ssTokens = buf.trim() ? buf.trim().split(/\s+/) : [];
          idx = 0;
        }
        return buf;
      },
      clear: () => {
        idx = 0;
      },
      readNext: () => (idx < ssTokens.length ? ssTokens[idx++] : null),
    };
  }

  // Standard input helpers
  function __cinRead(setter: (val: any) => void, currentType: string): boolean {
    if (tokenIdx >= tokens.length) return false;
    const raw = tokens[tokenIdx++];
    if (currentType === 'string') {
      setter(raw);
    } else if (currentType === 'boolean') {
      setter(raw !== '0' && raw.toLowerCase() !== 'false');
    } else {
      const num = Number(raw);
      setter(Number.isNaN(num) ? raw : num);
    }
    return true;
  }

  function __getline(setter: (val: string) => void): boolean {
    // Sync lineIdx if tokens were consumed
    if (lineIdx >= lines.length) return false;
    let line = lines[lineIdx++];
    // If previous cin>> left an empty trailing newline on the current line, advance
    if (line === '' && tokenIdx > 0 && lineIdx < lines.length) {
      line = lines[lineIdx++];
    }
    setter(line);
    return true;
  }

  function __scanf(fmt: string, setters: Array<(v: any) => void>): number {
    let readCount = 0;
    const specs = fmt.match(/%[*0-9.]*(?:lld|llu|ld|lu|hd|hu|lf|Lf|[diuoxXfeEgGcsp]|\[[^\]]+\])/g) || [];
    for (let i = 0; i < setters.length; i++) {
      const spec = specs[i] || '%d';
      if (spec.endsWith('c')) {
        if (charOffset >= normalizedStdin.length) break;
        if (spec.startsWith(' ')) {
          while (
            charOffset < normalizedStdin.length &&
            /\s/.test(normalizedStdin[charOffset])
          ) {
            charOffset++;
          }
        }
        if (charOffset >= normalizedStdin.length) break;
        setters[i](normalizedStdin[charOffset++]);
        readCount++;
      } else if (spec.includes('[')) {
        if (lineIdx >= lines.length) break;
        setters[i](lines[lineIdx++]);
        readCount++;
      } else {
        if (tokenIdx >= tokens.length) break;
        const tok = tokens[tokenIdx++];
        if (spec.endsWith('s')) {
          setters[i](tok);
        } else {
          const num = Number(tok);
          setters[i](Number.isNaN(num) ? 0 : num);
        }
        readCount++;
      }
    }
    return readCount === 0 && tokenIdx >= tokens.length ? -1 : readCount;
  }

  function __fgets(setter: (val: string) => void, _maxLen: number): string | null {
    if (lineIdx >= lines.length) return null;
    const line = lines[lineIdx++] + '\n';
    setter(line);
    return line;
  }

  function getchar(): number {
    if (charOffset >= normalizedStdin.length) return -1;
    return normalizedStdin.charCodeAt(charOffset++);
  }

  function __formatValue(val: any): string {
    if (val === undefined || val === null) return '';
    if (typeof val === 'boolean') return val ? '1' : '0';
    if (typeof val === 'number') {
      if (Number.isNaN(val)) return 'nan';
      if (!Number.isFinite(val)) return val > 0 ? 'inf' : '-inf';
      return String(val);
    }
    return String(val);
  }

  function __coutWrite(val: any) {
    if (typeof val === 'function') return;
    stdoutBuf += __formatValue(val);
  }

  function __cerrWrite(val: any) {
    if (typeof val === 'function') return;
    stderrBuf += __formatValue(val);
  }

  function __formatPrintf(fmt: string, args: any[]): string {
    let argIdx = 0;
    return fmt.replace(
      /%(?:(-?\d+)?(?:\.(\d+))?)?(lld|llu|ld|lu|zu|hd|hu|lf|Lf|[diuoxXfeEgGcs%])/g,
      (full, widthStr, precStr, spec) => {
        if (spec === '%') return '%';
        const val = args[argIdx++];
        let out = '';
        if (spec === 'c') {
          out =
            typeof val === 'number'
              ? String.fromCharCode(val)
              : String(val ?? '').charAt(0);
        } else if (spec === 's') {
          out = String(val ?? '');
          if (precStr !== undefined) out = out.slice(0, Number(precStr));
        } else if (/[feEgG]|lf|Lf/.test(spec)) {
          const num = Number(val ?? 0);
          const prec = precStr !== undefined ? Number(precStr) : 6;
          out = num.toFixed(prec);
        } else if (spec === 'x' || spec === 'X') {
          const num = Math.trunc(Number(val ?? 0));
          out = (num >>> 0).toString(16);
          if (spec === 'X') out = out.toUpperCase();
        } else {
          const num = Math.trunc(Number(val ?? 0));
          out = String(num);
        }
        if (widthStr !== undefined) {
          const w = Number(widthStr);
          const padChar = widthStr.startsWith('0') ? '0' : ' ';
          if (w > 0 && out.length < w) {
            out = out.padStart(w, padChar);
          } else if (w < 0 && out.length < Math.abs(w)) {
            out = out.padEnd(Math.abs(w), ' ');
          }
        }
        return out;
      }
    );
  }

  function printf(fmt: string, ...args: any[]): number {
    const res = __formatPrintf(String(fmt), args);
    stdoutBuf += res;
    return res.length;
  }

  function fprintf(_stream: any, fmt: string, ...args: any[]): number {
    const res = __formatPrintf(String(fmt), args);
    stderrBuf += res;
    return res.length;
  }

  function sprintf( setterOrBuf: any, fmt: string, ...args: any[]): number {
    const res = __formatPrintf(String(fmt), args);
    if (typeof setterOrBuf === 'function') setterOrBuf(res);
    return res.length;
  }

  function puts(s: any): number {
    stdoutBuf += String(s ?? '') + '\n';
    return 0;
  }

  function putchar(c: any): number {
    stdoutBuf += typeof c === 'number' ? String.fromCharCode(c) : String(c);
    return typeof c === 'number' ? c : String(c).charCodeAt(0);
  }

  // STL Algorithm Implementations
  function __sort(arr: any, cmp?: (a: any, b: any) => boolean | number) {
    if (!Array.isArray(arr)) return;
    if (cmp) {
      arr.sort((a, b) => {
        const res = cmp(a, b);
        if (typeof res === 'boolean') return res ? -1 : 1;
        return Number(res);
      });
    } else {
      arr.sort(__cppCompare);
    }
  }

  function __sortRange(
    arr: any,
    start: number,
    end: number,
    cmp?: (a: any, b: any) => boolean | number
  ) {
    if (!Array.isArray(arr)) return;
    const sub = arr.slice(start, end);
    __sort(sub, cmp);
    for (let i = 0; i < sub.length; i++) arr[start + i] = sub[i];
  }

  function __reverse(arr: any) {
    if (Array.isArray(arr)) arr.reverse();
  }

  function __accumulate(arr: any, init: any = 0) {
    if (!Array.isArray(arr)) return init;
    return arr.reduce((acc, v) => acc + v, init);
  }

  function __maxElement(arr: any) {
    if (!Array.isArray(arr) || arr.length === 0) return 0;
    let best = arr[0];
    for (let i = 1; i < arr.length; i++) {
      if (__cppCompare(arr[i], best) > 0) best = arr[i];
    }
    return best;
  }

  function __minElement(arr: any) {
    if (!Array.isArray(arr) || arr.length === 0) return 0;
    let best = arr[0];
    for (let i = 1; i < arr.length; i++) {
      if (__cppCompare(arr[i], best) < 0) best = arr[i];
    }
    return best;
  }

  function __count(arr: any, target: any) {
    if (!Array.isArray(arr)) return 0;
    return arr.filter((x) => __cppCompare(x, target) === 0).length;
  }

  function __lowerBoundIdx(arr: any, target: any): number {
    if (!Array.isArray(arr)) return 0;
    let lo = 0;
    let hi = arr.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (__cppCompare(arr[mid], target) < 0) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }

  function __upperBoundIdx(arr: any, target: any): number {
    if (!Array.isArray(arr)) return 0;
    let lo = 0;
    let hi = arr.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (__cppCompare(arr[mid], target) <= 0) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }

  function __uniqueInPlace(arr: any) {
    if (!Array.isArray(arr) || arr.length <= 1) return;
    let write = 1;
    for (let i = 1; i < arr.length; i++) {
      if (__cppCompare(arr[i], arr[write - 1]) !== 0) {
        arr[write++] = arr[i];
      }
    }
    arr.length = write;
  }

  function __nextPermutation(arr: any): boolean {
    if (!Array.isArray(arr) || arr.length <= 1) return false;
    let i = arr.length - 2;
    while (i >= 0 && __cppCompare(arr[i], arr[i + 1]) >= 0) i--;
    if (i < 0) {
      arr.reverse();
      return false;
    }
    let j = arr.length - 1;
    while (__cppCompare(arr[j], arr[i]) <= 0) j--;
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
    let l = i + 1;
    let r = arr.length - 1;
    while (l < r) {
      const t = arr[l];
      arr[l] = arr[r];
      arr[r] = t;
      l++;
      r--;
    }
    return true;
  }

  function __iter(container: any): Iterable<any> {
    if (!container) return [];
    if (typeof container === 'string' || Array.isArray(container)) return container;
    if (typeof container[Symbol.iterator] === 'function') return container;
    return Object.entries(container).map(([k, v]) => make_pair(k, v));
  }

  function __destructure(val: any): any[] {
    if (!val) return [0, 0];
    if (Array.isArray(val)) return val;
    if (val.__isPair) return [val.first, val.second];
    return Object.values(val);
  }

  function __memset(arr: any, val: number) {
    if (!Array.isArray(arr)) return;
    const fillVal = val === 0 ? 0 : val === -1 ? -1 : val;
    for (let i = 0; i < arr.length; i++) {
      if (Array.isArray(arr[i])) __memset(arr[i], fillVal);
      else arr[i] = fillVal;
    }
  }

  function __memcpy(dest: any, src: any, count?: number) {
    if (!Array.isArray(dest) || !Array.isArray(src)) return;
    const n = count !== undefined ? Math.min(src.length, Number(count)) : src.length;
    for (let i = 0; i < n; i++) dest[i] = __cloneVal(src[i]);
  }

  function __sizeof(v: any): number {
    if (Array.isArray(v)) return v.length * 4;
    if (typeof v === 'string') return v.length;
    return 4;
  }

  function gcd(a: number, b: number): number {
    let x = Math.abs(Math.trunc(Number(a)));
    let y = Math.abs(Math.trunc(Number(b)));
    while (y !== 0) {
      const t = y;
      y = x % y;
      x = t;
    }
    return x;
  }

  function lcm(a: number, b: number): number {
    if (a === 0 || b === 0) return 0;
    return Math.abs(Math.trunc((a / gcd(a, b)) * b));
  }

  function __builtin_popcount(n: number): number {
    let v = n >>> 0;
    let c = 0;
    while (v) {
      v &= v - 1;
      c++;
    }
    return c;
  }

  function __builtin_popcountll(n: number): number {
    let v = Math.abs(Math.trunc(Number(n)));
    let c = 0;
    while (v > 0) {
      if (v % 2 === 1) c++;
      v = Math.floor(v / 2);
    }
    return c;
  }

  function __lg(n: number): number {
    return n > 0 ? Math.floor(Math.log2(n)) : -1;
  }

  // String & Character prototype polyfills for C++ std::string methods
  const origSubstr = String.prototype.substr;
  const runtimePrelude = `
    const endl = "\\n";
    const INT_MAX = 2147483647;
    const INT_MIN = -2147483648;
    const LLONG_MAX = 9007199254740991;
    const LLONG_MIN = -9007199254740991;
    const ULLONG_MAX = 9007199254740991;
    const EOF = -1;
    const NULL = null;
    const nullptr = null;

    const max = (...args) => args.length === 1 && Array.isArray(args[0]) ? Math.max(...args[0]) : Math.max(...args);
    const min = (...args) => args.length === 1 && Array.isArray(args[0]) ? Math.min(...args[0]) : Math.min(...args);
    const abs = Math.abs;
    const llabs = Math.abs;
    const fabs = Math.abs;
    const sqrt = Math.sqrt;
    const cbrt = Math.cbrt;
    const pow = Math.pow;
    const floor = Math.floor;
    const ceil = Math.ceil;
    const round = Math.round;
    const log = Math.log;
    const log2 = Math.log2;
    const log10 = Math.log10;
    const exp = Math.exp;
    const sin = Math.sin;
    const cos = Math.cos;
    const tan = Math.tan;
    const asin = Math.asin;
    const acos = Math.acos;
    const atan = Math.atan;
    const atan2 = Math.atan2;
    const hypot = Math.hypot;

    const __gcd = gcd;
    const make_tuple = (...args) => args;
    const tie = (...args) => args;
    const to_string = (v) => String(v);
    const stoi = (s) => parseInt(String(s), 10);
    const stol = (s) => parseInt(String(s), 10);
    const stoll = (s) => parseInt(String(s), 10);
    const stod = (s) => parseFloat(String(s));
    const stof = (s) => parseFloat(String(s));
    const atoi = (s) => parseInt(String(s), 10) || 0;
    const atol = (s) => parseInt(String(s), 10) || 0;
    const atoll = (s) => parseInt(String(s), 10) || 0;
    const atof = (s) => parseFloat(String(s)) || 0;

    const isalpha = (c) => /^[A-Za-z]$/.test(typeof c === 'number' ? String.fromCharCode(c) : String(c));
    const isdigit = (c) => /^[0-9]$/.test(typeof c === 'number' ? String.fromCharCode(c) : String(c));
    const isalnum = (c) => /^[A-Za-z0-9]$/.test(typeof c === 'number' ? String.fromCharCode(c) : String(c));
    const isspace = (c) => /^\\s$/.test(typeof c === 'number' ? String.fromCharCode(c) : String(c));
    const isupper = (c) => /^[A-Z]$/.test(typeof c === 'number' ? String.fromCharCode(c) : String(c));
    const islower = (c) => /^[a-z]$/.test(typeof c === 'number' ? String.fromCharCode(c) : String(c));
    const tolower = (c) => typeof c === 'number' ? String.fromCharCode(c).toLowerCase().charCodeAt(0) : String(c).toLowerCase();
    const toupper = (c) => typeof c === 'number' ? String.fromCharCode(c).toUpperCase().charCodeAt(0) : String(c).toUpperCase();

    const strlen = (s) => String(s ?? '').length;
    const strcmp = (a, b) => String(a) === String(b) ? 0 : (String(a) < String(b) ? -1 : 1);
    const strncmp = (a, b, n) => strcmp(String(a).slice(0, n), String(b).slice(0, n));
    const malloc = (bytes) => __makeVec(Math.max(1, Math.ceil(Number(bytes) / 4)), 0);
    const calloc = (count, size) => __makeVec(Math.max(1, Number(count)), 0);
    const realloc = (arr, bytes) => {
      if (!Array.isArray(arr)) return __makeVec(Math.max(1, Math.ceil(Number(bytes) / 4)), 0);
      arr.resize(Math.max(1, Math.ceil(Number(bytes) / 4)), 0);
      return arr;
    };
    const free = () => {};
    const qsort = (arr, count, _size, cmp) => __sortRange(arr, 0, count, cmp);
    const fixed = "";
    const setprecision = () => "";
  `;

  // Temporarily add C++ std::string helper methods to String.prototype during execution
  const strProto = String.prototype as any;
  const savedSize = strProto.size;
  const savedEmpty = strProto.empty;
  const savedFind = strProto.find;
  const savedBack = strProto.back;
  const savedFront = strProto.front;

  strProto.size = function () {
    return this.length;
  };
  strProto.empty = function () {
    return this.length === 0;
  };
  strProto.find = function (sub: string, pos = 0) {
    return this.indexOf(sub, pos);
  };
  strProto.back = function () {
    return this[this.length - 1];
  };
  strProto.front = function () {
    return this[0];
  };

  try {
    const wrappedBody = `
      ${runtimePrelude}
      ${jsCode}
      if (typeof main === 'function') {
        return main();
      }
      return 0;
    `;

    const runnerFn = new Function(
      '__cinRead',
      '__getline',
      '__scanf',
      '__fgets',
      'getchar',
      '__coutWrite',
      '__cerrWrite',
      'printf',
      'fprintf',
      'sprintf',
      'puts',
      'putchar',
      '__makeVec',
      '__makeVecInit',
      '__makeDeque',
      '__makeSet',
      '__makeMultiset',
      '__makeMap',
      '__makeStack',
      '__makeQueue',
      '__makePriorityQueue',
      '__makeBitset',
      '__makeStringStream',
      '__cloneVal',
      'make_pair',
      '__sort',
      '__sortRange',
      '__reverse',
      '__accumulate',
      '__maxElement',
      '__minElement',
      '__count',
      '__lowerBoundIdx',
      '__upperBoundIdx',
      '__uniqueInPlace',
      '__nextPermutation',
      '__iter',
      '__destructure',
      '__memset',
      '__memcpy',
      '__sizeof',
      'gcd',
      'lcm',
      '__builtin_popcount',
      '__builtin_popcountll',
      '__lg',
      wrappedBody
    );

    const ret = runnerFn(
      __cinRead,
      __getline,
      __scanf,
      __fgets,
      getchar,
      __coutWrite,
      __cerrWrite,
      printf,
      fprintf,
      sprintf,
      puts,
      putchar,
      __makeVec,
      __makeVecInit,
      __makeDeque,
      __makeSet,
      __makeMultiset,
      __makeMap,
      __makeStack,
      __makeQueue,
      __makePriorityQueue,
      __makeBitset,
      __makeStringStream,
      __cloneVal,
      make_pair,
      __sort,
      __sortRange,
      __reverse,
      __accumulate,
      __maxElement,
      __minElement,
      __count,
      __lowerBoundIdx,
      __upperBoundIdx,
      __uniqueInPlace,
      __nextPermutation,
      __iter,
      __destructure,
      __memset,
      __memcpy,
      __sizeof,
      gcd,
      lcm,
      __builtin_popcount,
      __builtin_popcountll,
      __lg
    );

    const exitCode = typeof ret === 'number' ? ret : 0;
    return {
      success: exitCode === 0,
      phase: 'execution',
      stdout: stdoutBuf,
      stderr: stderrBuf,
      compileStderr: '',
      runtimeStderr: stderrBuf,
      diagnostics: parseCompilerDiagnostics(stderrBuf),
      exitCode,
      executionTimeMs: Math.round(performance.now() - startTime),
      engine: engineName,
      compiler: engineName,
      errorCategory: exitCode !== 0 ? 'Runtime Error' : null,
    };
  } catch (err: any) {
    const rawMsg = err?.message || String(err);
    const isStackOverflow = /Maximum call stack size exceeded/i.test(rawMsg);
    const isOutOfRange = /std::out_of_range/i.test(rawMsg);

    const fileName = language === 'c' ? 'main.c' : 'main.cpp';
    let formattedErr = '';
    let category: ClientCppResult['errorCategory'] = 'Runtime Error';

    if (isStackOverflow) {
      formattedErr = `${fileName}:1:1: error: runtime stack overflow (infinite or excessive recursion depth detected)`;
      category = 'Runtime Error';
    } else if (isOutOfRange) {
      formattedErr = `${fileName}:1:1: error: ${rawMsg}`;
      category = 'Runtime Error';
    } else if (err instanceof SyntaxError) {
      formattedErr = `${fileName}:1:1: error: ${rawMsg}`;
      category = 'Compilation Error';
    } else {
      formattedErr = `${fileName}:1:1: error: ${rawMsg}`;
    }

    const fullErr = stderrBuf ? `${stderrBuf}\n${formattedErr}` : formattedErr;
    return {
      success: false,
      phase: category === 'Compilation Error' ? 'compilation' : 'execution',
      stdout: stdoutBuf,
      stderr: fullErr,
      compileStderr: category === 'Compilation Error' ? formattedErr : '',
      runtimeStderr: category === 'Runtime Error' ? formattedErr : '',
      diagnostics: parseCompilerDiagnostics(fullErr),
      exitCode: 1,
      executionTimeMs: Math.round(performance.now() - startTime),
      engine: engineName,
      compiler: engineName,
      errorCategory: category,
    };
  } finally {
    strProto.size = savedSize;
    strProto.empty = savedEmpty;
    strProto.find = savedFind;
    strProto.back = savedBack;
    strProto.front = savedFront;
    String.prototype.substr = origSubstr;
  }
}
