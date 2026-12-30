import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import Editor, { OnMount } from '@monaco-editor/react';
import type * as Monaco from 'monaco-editor';
import {
  Play,
  Square,
  RotateCcw,
  Trash2,
  Download,
  Copy,
  Check,
  Terminal,
  Code2,
  FileCode,
  RefreshCw,
  Maximize2,
  Minimize2,
  AlertCircle,
  CheckCircle2,
  Clock,
  ChevronRight,
  ChevronDown,
  Image as ImageIcon,
  Wifi,
  WifiOff,
  HardDriveDownload,
  Package,
  WrapText,
  FolderOpen,
  FilePlus,
  Upload,
  Table as TableIcon,
  BookOpen,
  FileArchive,
  ZoomIn,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  SlidersHorizontal,
  ArrowUpDown,
  Search,
  Database,
  Cpu,
  GraduationCap,
  Share2,
  Monitor,
  MoreHorizontal,
} from 'lucide-react';
import { getRunShortcutLabel, useIsMac } from '../../lib/platform';
import { MagneticButton } from '../common/InteractiveButton';
import { AnimatedActionGlyph } from '../common/AnimatedActionGlyphs';

import {
  CompilerLanguage,
  CompilerProject,
  ProjectFile,
  COMPILER_TEMPLATES,
  MINIMAL_HELLO_WORLD,
  getDefaultFileName,
  loadCompilerProjects,
  saveCompilerProjects,
  getActiveProjectId,
  setActiveProjectId,
  exportProjectAsZip,
  saveDatasetToOpfs,
} from '../../lib/compilerProjectStore';
import {
  PYTHON_PACKAGES,
  CacheCheckStatus,
  SetupPreferenceMode,
  PackageCategory,
  inspectCompilerCache,
  downloadCoreRuntime,
  downloadPythonPackage,
  downloadDataSciencePreset,
  downloadFullDataScienceBundle,
  removeCachedPackage,
  clearCompilerCache,
  getSetupPreferenceMode,
  setSetupPreferenceMode,
} from '../../lib/offlineCompilerCache';
import { runClientCpp, validateSyntax } from '../../lib/clientCppRunner';
import { analyzeContext, fuzzyMatchScore, predictGhostText } from '../../lib/autocompleteEngine';
import {
  detectOpenGLProject,
  extractGlutMetadata,
  computeGlCodeHash,
  getCachedGraphicsBinary,
  saveCachedGraphicsBinary,
} from '../../lib/glRuntimeCache';
import { GraphicsPreviewPanel, GraphicsSessionPayload } from './GraphicsPreviewPanel';

interface CapturedDataFrame {
  name: string;
  rows: number;
  cols: number;
  columns: string[];
  dtypes: Record<string, string>;
  previewRows: Record<string, any>[];
  csvContent: string;
}

interface ExecutionHistoryItem {
  id: string;
  timestamp: string;
  language: CompilerLanguage;
  fileName: string;
  durationMs: number;
  engine: string;
  status: 'completed' | 'failed' | 'cancelled';
}

type JobLifecycleState = 'idle' | 'preparing' | 'running' | 'completed' | 'failed' | 'cancelled';
type ErrorCategory =
  | 'Compilation Error'
  | 'Runtime Error'
  | 'Time Limit Exceeded'
  | 'Memory Limit Exceeded'
  | 'Output Limit Exceeded'
  | 'Wrong Answer'
  | 'Input Required'
  | 'Execution Cancelled'
  | null;

type ExecutionVerdict =
  | 'Successful Execution'
  | 'Accepted (AC)'
  | 'Wrong Answer (WA)'
  | 'Compilation Error (CE)'
  | 'Runtime Error (RE)'
  | 'Time Limit Exceeded (TLE)'
  | 'Memory Limit Exceeded (MLE)'
  | 'Output Limit Exceeded (OLE)'
  | 'Input Required'
  | 'Cancelled'
  | null;

type OutputTab = 'console' | 'graphics' | 'testcases' | 'plots' | 'dataframes' | 'stdin';
type MaximizedPanel = 'none' | 'editor' | 'output';

interface CompilerTestCase {
  id: string;
  name: string;
  input: string;
  expectedOutput: string;
  actualOutput?: string;
  passed?: boolean;
  verdict?: ExecutionVerdict;
  executionTimeMs?: number;
  compileTimeMs?: number;
  error?: string;
}

const STDIN_PRESETS: Array<{ label: string; value: string }> = [
  { label: 'Single Integer (n = 5)', value: '5\n' },
  { label: 'Array (n + elements)', value: '5\n10 20 30 40 50\n' },
  {
    label: 'Multi-Testcase CP (t = 3)',
    value: '3\n5\n1 2 3 4 5\n4\n10 -2 7 0\n6\n1000000000 1000000000 5 5 5 5\n',
  },
  { label: '2D Matrix (3×3)', value: '3 3\n1 2 3\n4 5 6\n7 8 9\n' },
];

function compareProgramOutputs(
  actual: string,
  expected: string,
  ignoreTrailingWhitespace = true,
  floatTolerance = true
): boolean {
  const normalize = (s: string) => {
    const lf = String(s ?? '').replace(/\r\n/g, '\n');
    if (!ignoreTrailingWhitespace) return lf;
    return lf
      .split('\n')
      .map((line) => line.replace(/[ \t]+$/g, ''))
      .join('\n')
      .trim();
  };

  const normActual = normalize(actual);
  const normExpected = normalize(expected);
  if (normActual === normExpected) return true;

  if (floatTolerance) {
    const actualTokens = normActual.split(/\s+/).filter(Boolean);
    const expectedTokens = normExpected.split(/\s+/).filter(Boolean);
    if (actualTokens.length > 0 && actualTokens.length === expectedTokens.length) {
      let allMatch = true;
      for (let i = 0; i < actualTokens.length; i++) {
        const aTok = actualTokens[i];
        const eTok = expectedTokens[i];
        if (aTok === eTok) continue;
        const aNum = Number(aTok);
        const eNum = Number(eTok);
        if (
          !Number.isNaN(aNum) &&
          !Number.isNaN(eNum) &&
          Number.isFinite(aNum) &&
          Number.isFinite(eNum)
        ) {
          const diff = Math.abs(aNum - eNum);
          const scale = Math.max(1, Math.abs(aNum), Math.abs(eNum));
          if (diff <= 1e-5 * scale) continue;
        }
        allMatch = false;
        break;
      }
      if (allMatch) return true;
    }
  }

  return false;
}

interface ActiveClassroomAssignment {
  id: string;
  title: string;
  description: string;
  language: CompilerLanguage;
  starterCode: string;
  sampleInput: string;
  sampleOutput: string;
  durationMinutes?: number;
  totalTestCasesCount: number;
  hiddenTestCasesCount: number;
  sampleTestCases: Array<{ id: string; input: string; expectedOutput: string }>;
}

function getStudentErrorHint(stderrText: string): { line?: number; hint?: string } {
  if (!stderrText) return {};
  let line: number | undefined;
  const pyMatches = [...stderrText.matchAll(/File\s+"(?:<exec>|main\.py|script\.py|[^"]*)",\s+line\s+(\d+)/g)];
  if (pyMatches.length > 0) {
    line = Number(pyMatches[pyMatches.length - 1][1]);
  } else {
    const cppMatch = stderrText.match(/(?:main\.(?:cpp|c)|<source>|[a-zA-Z0-9_.-]+\.(?:cpp|c|h|hpp)):(\d+):(?:\d+:)?\s*(?:fatal\s+)?error:/i);
    if (cppMatch) {
      line = Number(cppMatch[1]);
    }
  }

  let hint: string | undefined;
  if (/EOFError:\s*EOF when reading a line/i.test(stderrText)) {
    hint = 'Your program called input(), but no more input lines were available. Enter input values in the Input (STDIN) box below and click Run.';
  } else if (/Segmentation fault|SIGSEGV/i.test(stderrText)) {
    hint = 'Segmentation fault (SIGSEGV): Your program accessed out-of-bounds array/vector memory, dereferenced a null pointer, or overflowed the call stack via deep recursion.';
  } else if (/Floating point exception|SIGFPE/i.test(stderrText)) {
    hint = 'Arithmetic exception (SIGFPE): Your program divided or took modulo by zero (0). Check all divisors before dividing.';
  } else if (/Output Limit Exceeded/i.test(stderrText)) {
    hint = 'Output Limit Exceeded (OLE): Your program printed more than 2 MB of output. Check for infinite loops containing cout / printf / print().';
  } else if (/Time Limit Exceeded/i.test(stderrText)) {
    hint = 'Time Limit Exceeded (TLE): Check for infinite while/for loops, slow O(N²) nested loops on large N, or blocking cin/input() waiting for missing data.';
  } else if (/Memory Limit Exceeded|bad_alloc|MemoryError/i.test(stderrText)) {
    hint = 'Memory Limit Exceeded (MLE): Your program allocated too much memory (e.g. oversized vector/array or unbounded recursion).';
  } else if (/IndentationError:/i.test(stderrText)) {
    hint = 'Check your indentation (spaces/tabs) at the highlighted line — blocks inside if, for, while, and def must be indented consistently.';
  } else if (/SyntaxError:/i.test(stderrText)) {
    hint = 'Check for missing colons (:), unclosed parentheses/quotes, or typos on or right before the reported line.';
  } else if (/NameError:\s*name\s+'([^']+)'\s+is not defined/i.test(stderrText)) {
    const m = stderrText.match(/NameError:\s*name\s+'([^']+)'\s+is not defined/i);
    hint = `Variable or function '${m ? m[1] : ''}' was used before being assigned or imported. Check spelling and capitalization.`;
  } else if (/ZeroDivisionError:/i.test(stderrText)) {
    hint = 'A division or modulo operation attempted to divide by 0. Check your denominator values.';
  } else if (/expected\s+';'/i.test(stderrText)) {
    hint = 'C/C++ statement is missing a semicolon (;) at the end of the preceding line.';
  }
  return { line, hint };
}

export function CompilerTool() {
  // 1. Projects & Active File State
  const [projects, setProjects] = useState<CompilerProject[]>(() => loadCompilerProjects());
  const [activeProjectId, setActiveProjIdState] = useState<string>(() =>
    getActiveProjectId(loadCompilerProjects())
  );

  const activeProject = useMemo(() => {
    return projects.find((p) => p.id === activeProjectId) || projects[0];
  }, [projects, activeProjectId]);

  const activeFile = useMemo(() => {
    if (!activeProject) return { name: 'main.py', content: MINIMAL_HELLO_WORLD.python, updatedAt: Date.now() };
    return (
      activeProject.files.find((f) => f.name === activeProject.activeFileName) ||
      activeProject.files[0] || {
        name: getDefaultFileName(activeProject.language),
        content: MINIMAL_HELLO_WORLD[activeProject.language],
        updatedAt: Date.now(),
      }
    );
  }, [activeProject]);

  // 2. Spacious Layout State (Sidebar collapsed by default for maximum editor space)
  const [showExplorer, setShowExplorer] = useState<boolean>(() => {
    try {
      return localStorage.getItem('tooltrack_compiler_explorer_open') === 'true';
    } catch {
      return false;
    }
  });
  const [editorWidthPct, setEditorWidthPct] = useState<number>(63);
  const [isDraggingSplit, setIsDraggingSplit] = useState<boolean>(false);
  const [maximizedPanel, setMaximizedPanel] = useState<MaximizedPanel>('none');
  const [wordWrap, setWordWrap] = useState<boolean>(false);
  const [fontSize, setFontSize] = useState<number>(15);
  const [editorThemePref, setEditorThemePref] = useState<'auto' | 'vs-dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem('tooltrack_compiler_editor_theme');
      if (saved === 'auto' || saved === 'vs-dark' || saved === 'light') return saved;
    } catch {}
    return 'vs-dark';
  });
  const [siteIsDark, setSiteIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : true
  );
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const sync = () => setSiteIsDark(document.documentElement.classList.contains('dark'));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);
  const editorTheme: 'vs-dark' | 'light' =
    editorThemePref === 'auto' ? (siteIsDark ? 'vs-dark' : 'light') : editorThemePref;
  const updateEditorThemePref = (next: 'auto' | 'vs-dark' | 'light') => {
    setEditorThemePref(next);
    try {
      localStorage.setItem('tooltrack_compiler_editor_theme', next);
    } catch {}
  };
  const isMac = useIsMac();
  const runShortcut = getRunShortcutLabel(isMac);
  const [showRunDetails, setShowRunDetails] = useState<boolean>(false);
  const [showOutputOverflow, setShowOutputOverflow] = useState<boolean>(false);
  const outputOverflowRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!showOutputOverflow) return;
    const handleOutside = (e: MouseEvent) => {
      if (outputOverflowRef.current && !outputOverflowRef.current.contains(e.target as Node)) {
        setShowOutputOverflow(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [showOutputOverflow]);

  // Menus & Modals
  const [showExamplesMenu, setShowExamplesMenu] = useState<boolean>(false);
  const [showSettingsMenu, setShowSettingsMenu] = useState<boolean>(false);
  const [showOfflineModal, setShowOfflineModal] = useState<boolean>(false);
  const [newFileModalOpen, setNewFileModalOpen] = useState<boolean>(false);
  const [newFileNameInput, setNewFileNameInput] = useState<string>('');
  const [zoomedPlot, setZoomedPlot] = useState<string | null>(null);

  // 3. Execution & Output State
  const [activeTab, setActiveTab] = useState<OutputTab>('console');
  const [jobState, setJobState] = useState<JobLifecycleState>('idle');
  const [errorCategory, setErrorCategory] = useState<ErrorCategory>(null);
  const [verdict, setVerdict] = useState<ExecutionVerdict>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [stdout, setStdout] = useState<string>('');
  const [stderr, setStderr] = useState<string>('');
  const [plots, setPlots] = useState<string[]>([]);
  const [dataframes, setDataframes] = useState<CapturedDataFrame[]>([]);
  const [compileTimeMs, setCompileTimeMs] = useState<number | null>(null);
  const [executionTimeMs, setExecutionTimeMs] = useState<number | null>(null);
  const [totalTimeMs, setTotalTimeMs] = useState<number | null>(null);
  const [exitCode, setExitCode] = useState<number | null>(null);
  const [memoryKb, setMemoryKb] = useState<number | null>(null);
  const [runtimeInitMs, setRuntimeInitMs] = useState<number | null>(null);
  const [activeEngineUsed, setActiveEngineUsed] = useState<string>('Ready');
  const [executionHistory, setExecutionHistory] = useState<ExecutionHistoryItem[]>([]);
  const [copiedOutput, setCopiedOutput] = useState<boolean>(false);
  const [graphicsSession, setGraphicsSession] = useState<GraphicsSessionPayload | null>(null);
  const [isGraphicsCompiling, setIsGraphicsCompiling] = useState<boolean>(false);

  // Convenient STDIN Dock & Quick Expected Output Comparison State (collapsed by default to avoid duplicating STDIN tab)
  const [showInlineStdin, setShowInlineStdin] = useState<boolean>(false);
  const [showQuickExpectedCompare, setShowQuickExpectedCompare] = useState<boolean>(false);
  const [quickExpectedOutput, setQuickExpectedOutput] = useState<string>('');

  // Competitive Programming Multi-Testcase Runner State
  const [testCases, setTestCases] = useState<CompilerTestCase[]>([
    {
      id: 'tc-1',
      name: 'Test Case #1',
      input: '3\n5\n1 2 3 4 5\n4\n10 -2 7 0\n6\n1000000000 1000000000 5 5 5 5\n',
      expectedOutput: '15\n15\n2000000020\n',
    },
  ]);
  const [runningTestCases, setRunningTestCases] = useState<boolean>(false);
  const [ignoreTrailingWhitespace, setIgnoreTrailingWhitespace] = useState<boolean>(true);
  const [floatToleranceEnabled, setFloatToleranceEnabled] = useState<boolean>(true);

  // DataFrame Interactive Viewer State
  const [selectedDfIndex, setSelectedDfIndex] = useState<number>(0);
  const [dfSortColumn, setDfSortColumn] = useState<string | null>(null);
  const [dfSortAsc, setDfSortAsc] = useState<boolean>(true);
  const [dfSearchQuery, setDfSearchQuery] = useState<string>('');

  // 4. Runtime & Offline Cache State
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [pyodideReady, setPyodideReady] = useState<boolean>(false);
  const [pyodideLoading, setPyodideLoading] = useState<boolean>(false);
  const [loadedSessionPackages, setLoadedSessionPackages] = useState<string[]>([]);
  const [cacheStatus, setCacheStatus] = useState<CacheCheckStatus | null>(null);
  const [setupMode, setSetupModeState] = useState<SetupPreferenceMode>(() => getSetupPreferenceMode());
  const [downloadingOffline, setDownloadingOffline] = useState<boolean>(false);
  const [downloadProgress, setDownloadProgress] = useState<{
    percent: number;
    label: string;
  } | null>(null);
  const [pkgCategoryFilter, setPkgCategoryFilter] = useState<PackageCategory | 'All'>('All');
  const [pkgSearchQuery, setPkgSearchQuery] = useState<string>('');
  const [customPipInput, setCustomPipInput] = useState<string>('');
  const [installingPkgId, setInstallingPkgId] = useState<string | null>(null);

  // Refs
  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<Monaco.editor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<typeof Monaco | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const activeJobIdRef = useRef<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const pendingPromisesRef = useRef<
    Map<string, { resolve: (val: any) => void; reject: (err: any) => void }>
  >(new Map());
  const fileUploadInputRef = useRef<HTMLInputElement | null>(null);
  const stdinFileInputRef = useRef<HTMLInputElement | null>(null);
  const autoSetupTriggeredRef = useRef<boolean>(false);

  // Classroom & Exercise Sharing State
  const [showClassroomModal, setShowClassroomModal] = useState<boolean>(false);
  const [classroomTab, setClassroomTab] = useState<'student' | 'teacher'>('student');
  const [activeAssignment, setActiveAssignment] = useState<ActiveClassroomAssignment | null>(null);
  const [assignmentLookupId, setAssignmentLookupId] = useState<string>('');
  const [studentName, setStudentName] = useState<string>('');
  const [studentIdInput, setStudentIdInput] = useState<string>('');
  const [submittingSolution, setSubmittingSolution] = useState<boolean>(false);
  const [submissionReceipt, setSubmissionReceipt] = useState<any | null>(null);
  const [submissionError, setSubmissionError] = useState<string>('');
  const [copiedShareLink, setCopiedShareLink] = useState<boolean>(false);

  // Teacher Assignment Creator & Submissions Viewer State
  const [teacherTitle, setTeacherTitle] = useState<string>('');
  const [teacherDesc, setTeacherDesc] = useState<string>('');
  const [teacherLang, setTeacherLang] = useState<CompilerLanguage>('python');
  const [teacherStarterCode, setTeacherStarterCode] = useState<string>(MINIMAL_HELLO_WORLD.python);
  const [teacherSampleIn, setTeacherSampleIn] = useState<string>('');
  const [teacherSampleOut, setTeacherSampleOut] = useState<string>('');
  const [teacherHiddenIn, setTeacherHiddenIn] = useState<string>('');
  const [teacherHiddenOut, setTeacherHiddenOut] = useState<string>('');
  const [createdAssignmentInfo, setCreatedAssignmentInfo] = useState<{
    assignmentId: string;
    teacherKey: string;
  } | null>(null);
  const [teacherReviewAsgnId, setTeacherReviewAsgnId] = useState<string>('');
  const [teacherReviewKey, setTeacherReviewKey] = useState<string>('');
  const [teacherSubmissionsList, setTeacherSubmissionsList] = useState<any[] | null>(null);
  const [teacherStatusMsg, setTeacherStatusMsg] = useState<string>('');

  const projectsRef = useRef<CompilerProject[]>(projects);
  projectsRef.current = projects;

  const isRunning = jobState === 'preparing' || jobState === 'running';

  // Persist explorer open/closed state
  useEffect(() => {
    try {
      localStorage.setItem('tooltrack_compiler_explorer_open', String(showExplorer));
    } catch {}
  }, [showExplorer]);

  // Debounced autosave (avoids synchronous storage writes on every keystroke or during code execution)
  useEffect(() => {
    if (isRunning) return;
    const timer = setTimeout(() => {
      saveCompilerProjects(projects);
    }, 350);
    return () => clearTimeout(timer);
  }, [projects, isRunning]);

  // Immediate flush on page unload/refresh so students never lose work during exams or labs
  useEffect(() => {
    const handleBeforeUnload = () => {
      saveCompilerProjects(projectsRef.current);
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  // Load shared exercise or classroom assignment from URL query parameters (?assignment=... or ?exercise=...)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const asgnParam = params.get('assignment');
    const exerciseParam = params.get('exercise');

    if (asgnParam) {
      setAssignmentLookupId(asgnParam);
      fetch(`/api/classroom/assignments/${encodeURIComponent(asgnParam)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data && data.id) {
            setActiveAssignment(data);
          }
        })
        .catch(() => {});
    } else if (exerciseParam) {
      try {
        const decoded = JSON.parse(decodeURIComponent(atob(exerciseParam)));
        if (decoded && decoded.code && decoded.language) {
          const lang: CompilerLanguage =
            decoded.language === 'cpp' || decoded.language === 'c' ? decoded.language : 'python';
          const fileName = getDefaultFileName(lang);
          const sharedProjId = `proj-shared-${Date.now()}`;
          const newProj: CompilerProject = {
            id: sharedProjId,
            name: decoded.title || 'Shared Exercise',
            language: lang,
            activeFileName: fileName,
            stdin: String(decoded.stdin || ''),
            files: [{ name: fileName, content: String(decoded.code), updatedAt: Date.now() }],
            createdAt: Date.now(),
            updatedAt: Date.now(),
          };
          setProjects((prev) => [newProj, ...prev]);
          setActiveProjIdState(sharedProjId);
        }
      } catch {}
    }
  }, []);

  // Online / Offline listener
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Inspect offline cache on mount
  const refreshCacheStatus = useCallback(async () => {
    const status = await inspectCompilerCache();
    setCacheStatus(status);
    return status;
  }, []);

  useEffect(() => {
    refreshCacheStatus().then((status) => {
      // Automatic progressive background setup if user selected Data Science or Complete mode
      // and is online on a non-metered connection
      if (
        !autoSetupTriggeredRef.current &&
        navigator.onLine &&
        !status.isMeteredConnection
      ) {
        autoSetupTriggeredRef.current = true;
        if (status.setupMode === 'datascience' && !status.isDataScienceReady) {
          downloadDataSciencePreset().then(() => refreshCacheStatus()).catch(() => {});
        } else if (status.setupMode === 'complete' && !status.allPackagesReady) {
          downloadFullDataScienceBundle().then(() => refreshCacheStatus()).catch(() => {});
        }
      }
    });
  }, [refreshCacheStatus]);

  // Initialize / get Pyodide Web Worker
  const ensurePythonWorker = useCallback((): Worker => {
    if (workerRef.current) {
      return workerRef.current;
    }

    const worker = new Worker(new URL('../../workers/pythonWorker.ts', import.meta.url), {
      type: 'module',
    });

    worker.onmessage = (event: MessageEvent) => {
      const data = event.data || {};
      const { type, id, text, message, state, installed, installedPackages, runtimeInitMs: initMs } = data;

      if (typeof initMs === 'number' && initMs > 0) {
        setRuntimeInitMs(initMs);
      }

      if (Array.isArray(installedPackages)) {
        setLoadedSessionPackages(installedPackages);
      } else if (Array.isArray(installed)) {
        setLoadedSessionPackages(installed);
      }

      if (type === 'STATUS' || type === 'status') {
        setStatusMessage(message || '');
        if (state === 'ready') {
          setPyodideReady(true);
          setPyodideLoading(false);
        }
        return;
      }

      if (type === 'INIT_COMPLETE' || type === 'initialized') {
        setPyodideReady(true);
        setPyodideLoading(false);
        setStatusMessage('');
        refreshCacheStatus();
        if (id && pendingPromisesRef.current.has(id)) {
          pendingPromisesRef.current.get(id)!.resolve(data);
          pendingPromisesRef.current.delete(id);
        }
        return;
      }

      if (type === 'STDOUT' || type === 'stdout') {
        if (typeof text === 'string') {
          setStdout((prev) => (prev.length > 350000 ? prev.slice(-300000) + text : prev + text));
        }
        return;
      }

      if (type === 'STDERR' || type === 'stderr') {
        if (typeof text === 'string') {
          setStderr((prev) => (prev.length > 350000 ? prev.slice(-300000) + text : prev + text));
        }
        return;
      }

      if (type === 'RESULT' || type === 'ERROR') {
        if (id && pendingPromisesRef.current.has(id)) {
          const handler = pendingPromisesRef.current.get(id)!;
          pendingPromisesRef.current.delete(id);
          if (type === 'ERROR') {
            handler.reject(data);
          } else {
            handler.resolve(data);
          }
        }
        return;
      }
    };

    worker.onerror = (err) => {
      setPyodideLoading(false);
      setStatusMessage('');
      pendingPromisesRef.current.forEach(({ reject }) => {
        reject(new Error(err.message || 'Python Web Worker encountered a fatal error.'));
      });
      pendingPromisesRef.current.clear();
    };

    workerRef.current = worker;
    return worker;
  }, [refreshCacheStatus]);

  // Warm up lightweight core Python runtime in background when Python is active
  useEffect(() => {
    if (activeProject?.language === 'python' && !pyodideReady && !pyodideLoading) {
      setPyodideLoading(true);
      const worker = ensurePythonWorker();
      const initId = `init-${Date.now()}`;
      worker.postMessage({ type: 'INIT', id: initId });
    }
  }, [activeProject?.language, pyodideReady, pyodideLoading, ensurePythonWorker]);

  // Clean up worker on unmount
  useEffect(() => {
    return () => {
      if (workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
      }
    };
  }, []);

  // Resizable Split Pane Dragging
  useEffect(() => {
    if (!isDraggingSplit) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!splitContainerRef.current) return;
      const rect = splitContainerRef.current.getBoundingClientRect();
      const relX = e.clientX - rect.left;
      const pct = Math.max(35, Math.min(78, (relX / Math.max(1, rect.width)) * 100));
      setEditorWidthPct(Math.round(pct * 10) / 10);
    };

    const handleMouseUp = () => {
      setIsDraggingSplit(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDraggingSplit]);

  // Update active file content
  const updateActiveFileContent = useCallback(
    (newContent: string) => {
      setProjects((prev) =>
        prev.map((proj) => {
          if (proj.id !== activeProject.id) return proj;
          const exists = proj.files.some((f) => f.name === activeFile.name);
          const updatedFiles = exists
            ? proj.files.map((f) =>
                f.name === activeFile.name
                  ? { ...f, content: newContent, updatedAt: Date.now() }
                  : f
              )
            : [
                ...proj.files,
                { name: activeFile.name, content: newContent, updatedAt: Date.now() },
              ];
          return {
            ...proj,
            files: updatedFiles,
            updatedAt: Date.now(),
          };
        })
      );
    },
    [activeProject?.id, activeFile?.name]
  );

  // Update STDIN
  const updateStdin = useCallback(
    (newStdin: string) => {
      setProjects((prev) =>
        prev.map((proj) =>
          proj.id === activeProject.id ? { ...proj, stdin: newStdin, updatedAt: Date.now() } : proj
        )
      );
    },
    [activeProject?.id]
  );

  // Switch language workspace
  const handleSelectLanguage = useCallback(
    (lang: CompilerLanguage) => {
      const targetProj = projects.find((p) => p.language === lang);
      if (targetProj) {
        setActiveProjIdState(targetProj.id);
        setActiveProjectId(targetProj.id);
      } else {
        const newProj: CompilerProject = {
          id: `proj-${lang}-${Date.now()}`,
          name: `${lang.toUpperCase()} Workspace`,
          language: lang,
          activeFileName: getDefaultFileName(lang),
          stdin: '',
          files: [
            {
              name: getDefaultFileName(lang),
              content: MINIMAL_HELLO_WORLD[lang],
              updatedAt: Date.now(),
            },
          ],
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        setProjects((prev) => [...prev, newProj]);
        setActiveProjIdState(newProj.id);
        setActiveProjectId(newProj.id);
      }
      setStdout('');
      setStderr('');
      setPlots([]);
      setDataframes([]);
      setGraphicsSession(null);
      setIsGraphicsCompiling(false);
      if (lang === 'python') {
        setActiveTab((t) => (t === 'graphics' ? 'console' : t));
      }
    },
    [projects]
  );

  // Stop currently running job and recover Worker / network request cleanly
  const handleStopExecution = useCallback(() => {
    activeJobIdRef.current = null;
    if (abortControllerRef.current) {
      try {
        abortControllerRef.current.abort();
      } catch {}
      abortControllerRef.current = null;
    }
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
    pendingPromisesRef.current.clear();
    setPyodideReady(false);
    setPyodideLoading(false);
    setRunningTestCases(false);
    setIsGraphicsCompiling(false);
    setGraphicsSession((prev) => (prev ? { ...prev, isRunning: false } : null));
    setJobState('cancelled');
    setErrorCategory('Execution Cancelled');
    setVerdict('Cancelled');
    setStatusMessage('');
    setStderr((prev) =>
      prev ? `${prev}\n[Execution stopped by user]` : '[Execution stopped by user]'
    );

    // Immediately warm up a fresh replacement worker if in Python mode
    if (activeProject?.language === 'python') {
      setTimeout(() => {
        setPyodideLoading(true);
        const w = ensurePythonWorker();
        w.postMessage({ type: 'INIT', id: `init-${Date.now()}` });
      }, 80);
    }
  }, [activeProject?.language, ensurePythonWorker]);

  // Restart Python Runtime Session
  const handleRestartRuntime = useCallback(async () => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
    pendingPromisesRef.current.clear();
    setPyodideReady(false);
    setPyodideLoading(true);
    setLoadedSessionPackages([]);
    setJobState('idle');
    setVerdict(null);
    setStatusMessage('Restarting Python 3.12 runtime...');
    const worker = ensurePythonWorker();
    worker.postMessage({ type: 'INIT', id: `restart-${Date.now()}` });
  }, [ensurePythonWorker]);

  // Clear editor decorations
  const clearEditorErrorMarkers = useCallback(() => {
    if (!monacoRef.current || !editorRef.current) return;
    const model = editorRef.current.getModel();
    if (model) {
      monacoRef.current.editor.setModelMarkers(model, 'compiler-diagnostics', []);
    }
  }, []);

  // Highlight error line in Monaco Editor
  const highlightEditorErrorLine = useCallback((line: number, message: string) => {
    if (!monacoRef.current || !editorRef.current || !line || line < 1) return;
    const model = editorRef.current.getModel();
    if (!model) return;
    const maxLine = model.getLineCount();
    const safeLine = Math.min(line, maxLine);
    monacoRef.current.editor.setModelMarkers(model, 'compiler-diagnostics', [
      {
        startLineNumber: safeLine,
        startColumn: 1,
        endLineNumber: safeLine,
        endColumn: model.getLineMaxColumn(safeLine),
        message,
        severity: monacoRef.current.MarkerSeverity.Error,
      },
    ]);
  }, []);

  const classifyFailureCategory = useCallback(
    (stderrText: string, explicitCategory?: string | null): ErrorCategory => {
      if (explicitCategory) return explicitCategory as ErrorCategory;
      if (/Output Limit Exceeded/i.test(stderrText)) return 'Output Limit Exceeded';
      if (/Time Limit Exceeded/i.test(stderrText)) return 'Time Limit Exceeded';
      if (/Memory Limit Exceeded|MemoryError|bad_alloc/i.test(stderrText))
        return 'Memory Limit Exceeded';
      if (/EOFError:\s*EOF when reading a line/i.test(stderrText)) return 'Input Required';
      if (
        /(?:main\.(?:cpp|c)|<source>|[a-zA-Z0-9_.-]+\.(?:cpp|c|h|hpp)):\d+:(?:\d+:)?\s*(?:fatal\s+)?error:|SyntaxError:|IndentationError:/i.test(
          stderrText
        )
      ) {
        return 'Compilation Error';
      }
      if (stderrText.trim().length > 0) return 'Runtime Error';
      return null;
    },
    []
  );

  const mapCategoryToVerdict = useCallback(
    (cat: ErrorCategory, outText: string): ExecutionVerdict => {
      if (cat === 'Compilation Error') return 'Compilation Error (CE)';
      if (cat === 'Time Limit Exceeded') return 'Time Limit Exceeded (TLE)';
      if (cat === 'Memory Limit Exceeded') return 'Memory Limit Exceeded (MLE)';
      if (cat === 'Output Limit Exceeded') return 'Output Limit Exceeded (OLE)';
      if (cat === 'Input Required') return 'Input Required';
      if (cat === 'Execution Cancelled') return 'Cancelled';
      if (cat === 'Wrong Answer') return 'Wrong Answer (WA)';
      if (cat === 'Runtime Error') return 'Runtime Error (RE)';

      if (showQuickExpectedCompare && quickExpectedOutput.trim().length > 0) {
        const matched = compareProgramOutputs(
          outText,
          quickExpectedOutput,
          ignoreTrailingWhitespace,
          floatToleranceEnabled
        );
        return matched ? 'Accepted (AC)' : 'Wrong Answer (WA)';
      }
      return 'Successful Execution';
    },
    [
      showQuickExpectedCompare,
      quickExpectedOutput,
      ignoreTrailingWhitespace,
      floatToleranceEnabled,
    ]
  );

  // Main Run Code Handler
  const handleRunCode = useCallback(async () => {
    if (!activeProject || !activeFile) return;

    const jobId = `job-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    activeJobIdRef.current = jobId;
    if (abortControllerRef.current) {
      try {
        abortControllerRef.current.abort();
      } catch {}
    }
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    setJobState('preparing');
    setErrorCategory(null);
    setVerdict(null);
    setStdout('');
    setStderr('');
    setPlots([]);
    setDataframes([]);
    setCompileTimeMs(null);
    setExecutionTimeMs(null);
    setTotalTimeMs(null);
    setExitCode(null);
    setMemoryKb(null);
    setIsGraphicsCompiling(false);
    setStatusMessage('Preparing execution...');
    clearEditorErrorMarkers();

    if (activeTab === 'plots' || activeTab === 'dataframes' || activeTab === 'stdin') {
      setActiveTab('console');
    }

    const code = activeFile.content;
    const stdin = activeProject.stdin || '';
    const lang = activeProject.language;
    const startWall = performance.now();

    try {
      if (lang === 'python') {
        const needsDataScienceOrPackages =
          /\b(numpy|pandas|matplotlib|pyplot|plt|sklearn|scipy|sympy|PIL|pillow|bs4|beautifulsoup4|statsmodels|seaborn|openpyxl|networkx|yaml|regex|sqlite3|cv2|tabulate)\b/.test(
            code
          );

        const hasMultipleFiles = activeProject.files.length > 1;

        // Fast-path: If Pyodide is still downloading on a cold start, user is online,
        // and the program is a simple standard-library script without extra virtual files,
        // run via the backend fast Python runner so the user gets instant (<40ms) output while Pyodide finishes warming up.
        if (!pyodideReady && isOnline && !needsDataScienceOrPackages && !hasMultipleFiles) {
          try {
            setJobState('running');
            setStatusMessage('Running Python 3...');
            const resp = await fetch('/api/compile-run', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: abortController.signal,
              body: JSON.stringify({
                language: 'python',
                code,
                stdin,
                files: activeProject.files,
              }),
            });
            if (activeJobIdRef.current !== jobId) return;

            if (resp.ok) {
              const resJson = await resp.json();
              if (!resJson.fallbackToWasm) {
                const cMs = typeof resJson.compileTimeMs === 'number' ? resJson.compileTimeMs : 0;
                const eMs =
                  typeof resJson.executionTimeMs === 'number'
                    ? resJson.executionTimeMs
                    : Math.round(performance.now() - startWall);
                const tMs = typeof resJson.totalTimeMs === 'number' ? resJson.totalTimeMs : cMs + eMs;
                const outStr = resJson.stdout || '';
                const errStr = resJson.stderr || '';
                setStdout(outStr);
                setStderr(errStr);
                setPlots(resJson.plots || []);
                setCompileTimeMs(cMs);
                setExecutionTimeMs(eMs);
                setTotalTimeMs(tMs);
                setExitCode(typeof resJson.exitCode === 'number' ? resJson.exitCode : resJson.success ? 0 : 1);
                setMemoryKb(typeof resJson.memoryKb === 'number' ? resJson.memoryKb : null);
                setActiveEngineUsed('Python 3.11 Fast Engine');

                const failCat = !resJson.success
                  ? classifyFailureCategory(errStr, resJson.errorCategory)
                  : null;
                const computedVerdict = mapCategoryToVerdict(failCat, outStr);
                const finalStatus =
                  !resJson.success || computedVerdict === 'Wrong Answer (WA)' ? 'failed' : 'completed';

                setJobState(finalStatus);
                setErrorCategory(
                  computedVerdict === 'Wrong Answer (WA)' ? 'Wrong Answer' : failCat
                );
                setVerdict(computedVerdict);
                setStatusMessage('');
                setExecutionHistory((prev) => [
                  {
                    id: jobId,
                    timestamp: new Date().toLocaleTimeString(),
                    language: 'python',
                    fileName: activeFile.name,
                    durationMs: eMs,
                    engine: 'Python 3.11 Fast Engine',
                    status: finalStatus,
                  },
                  ...prev.slice(0, 19),
                ]);
                return;
              }
            }
          } catch {
            // Fall through to Pyodide WebAssembly Worker
          }
        }

        // Execute in persistent Pyodide 3.12 WebAssembly Worker
        const worker = ensurePythonWorker();
        setJobState('running');
        setStatusMessage(
          pyodideReady ? 'Executing in Python 3.12 Worker...' : 'Initializing Python 3.12 runtime...'
        );

        const workerResult: any = await new Promise((resolve, reject) => {
          pendingPromisesRef.current.set(jobId, { resolve, reject });
          worker.postMessage({
            type: 'RUN',
            id: jobId,
            code,
            stdin,
            files: activeProject.files,
          });
        });

        if (activeJobIdRef.current !== jobId) return;

        const cMs = typeof workerResult.compileTimeMs === 'number' ? workerResult.compileTimeMs : 0;
        const eMs =
          typeof workerResult.executionTimeMs === 'number'
            ? workerResult.executionTimeMs
            : Math.round(performance.now() - startWall);
        const tMs = typeof workerResult.totalTimeMs === 'number' ? workerResult.totalTimeMs : cMs + eMs;
        const outStr = typeof workerResult.stdout === 'string' ? workerResult.stdout : '';
        const errStr = typeof workerResult.stderr === 'string' ? workerResult.stderr : '';

        setCompileTimeMs(cMs);
        setExecutionTimeMs(eMs);
        setTotalTimeMs(tMs);
        setExitCode(typeof workerResult.exitCode === 'number' ? workerResult.exitCode : 0);
        setActiveEngineUsed('Python 3.12 WebAssembly (Local Worker)');

        if (outStr.length > 0) setStdout(outStr);
        if (errStr.length > 0) setStderr(errStr);
        if (Array.isArray(workerResult.plots) && workerResult.plots.length > 0) {
          setPlots(workerResult.plots);
          setActiveTab('plots');
        }
        if (Array.isArray(workerResult.dataframes) && workerResult.dataframes.length > 0) {
          setDataframes(workerResult.dataframes);
          setSelectedDfIndex(0);
        }

        const computedVerdict = mapCategoryToVerdict(null, outStr);
        const finalStatus = computedVerdict === 'Wrong Answer (WA)' ? 'failed' : 'completed';
        setJobState(finalStatus);
        setErrorCategory(computedVerdict === 'Wrong Answer (WA)' ? 'Wrong Answer' : null);
        setVerdict(computedVerdict);
        setStatusMessage('');
        refreshCacheStatus();
        setExecutionHistory((prev) => [
          {
            id: jobId,
            timestamp: new Date().toLocaleTimeString(),
            language: 'python',
            fileName: activeFile.name,
            durationMs: eMs,
            engine: 'Python 3.12 Wasm Worker',
            status: finalStatus,
          },
          ...prev.slice(0, 19),
        ]);
        return;
      }

      // C and C++ Compilation & Execution
      const isOpenGLProject = detectOpenGLProject(code);
      if (isOpenGLProject) {
        setIsGraphicsCompiling(true);
        setActiveTab('graphics');
        setJobState('running');
        setStatusMessage(`Compiling ${lang === 'cpp' ? 'C++' : 'C'} OpenGL / GLUT to WebAssembly + WebGL...`);

        const syntaxDiagnostics = validateSyntax(code, lang);
        const fatalDiag = syntaxDiagnostics.find((d) => d.severity === 'error');
        if (fatalDiag) {
          highlightEditorErrorLine(fatalDiag.line, fatalDiag.message);
        }

        const meta = extractGlutMetadata(code);
        const codeHash = await computeGlCodeHash(lang, code);
        const idbHit = await getCachedGraphicsBinary(codeHash);

        if (idbHit && activeJobIdRef.current === jobId) {
          const eMs = Math.max(1, Math.round(performance.now() - startWall));
          setIsGraphicsCompiling(false);
          setCompileTimeMs(0);
          setExecutionTimeMs(eMs);
          setTotalTimeMs(eMs);
          setExitCode(0);
          setActiveEngineUsed(`${idbHit.engine} (Local Cache)`);
          setJobState('completed');
          setVerdict('Successful Execution');
          setStatusMessage('');
          setGraphicsSession({
            sessionId: jobId,
            mode: 'emscripten',
            jsCode: idbHit.jsCode,
            wasmBase64: idbHit.wasmBase64,
            sourceCode: code,
            windowTitle: idbHit.windowTitle,
            initWidth: idbHit.initWidth,
            initHeight: idbHit.initHeight,
            engine: `${idbHit.engine} (Cached)`,
            isRunning: true,
          });
          setExecutionHistory((prev) => [
            {
              id: jobId,
              timestamp: new Date().toLocaleTimeString(),
              language: lang,
              fileName: activeFile.name,
              durationMs: eMs,
              engine: 'Emscripten WebGL (Cached)',
              status: 'completed',
            },
            ...prev.slice(0, 19),
          ]);
          return;
        }

        if (isOnline) {
          try {
            const resp = await fetch('/api/compile-graphics', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: abortController.signal,
              body: JSON.stringify({
                language: lang,
                code,
                files: activeProject.files,
              }),
            });

            if (activeJobIdRef.current !== jobId) return;

            const respContentType = resp.headers.get('content-type') || '';
            if (resp.ok && respContentType.includes('application/json')) {
              const gData = await resp.json();
              if (gData.success && gData.jsCode && gData.wasmBase64) {
                const cMs = typeof gData.compileTimeMs === 'number' ? gData.compileTimeMs : 0;
                const tMs =
                  typeof gData.totalTimeMs === 'number'
                    ? gData.totalTimeMs
                    : Math.round(performance.now() - startWall);
                const eMs = Math.max(1, tMs - cMs);
                const engineLabel = gData.engine || 'Emscripten WebAssembly + WebGL';

                setIsGraphicsCompiling(false);
                setCompileTimeMs(cMs);
                setExecutionTimeMs(eMs);
                setTotalTimeMs(tMs);
                setExitCode(0);
                setActiveEngineUsed(engineLabel);
                if (gData.compileStderr) setStderr(gData.compileStderr);
                setJobState('completed');
                setVerdict('Successful Execution');
                setStatusMessage('');

                setGraphicsSession({
                  sessionId: jobId,
                  mode: 'emscripten',
                  jsCode: gData.jsCode,
                  wasmBase64: gData.wasmBase64,
                  sourceCode: code,
                  windowTitle: gData.windowTitle || meta.windowTitle,
                  initWidth: gData.initWidth || meta.width,
                  initHeight: gData.initHeight || meta.height,
                  engine: engineLabel,
                  isRunning: true,
                });

                saveCachedGraphicsBinary({
                  codeHash,
                  language: lang,
                  jsCode: gData.jsCode,
                  wasmBase64: gData.wasmBase64,
                  windowTitle: gData.windowTitle || meta.windowTitle,
                  initWidth: gData.initWidth || meta.width,
                  initHeight: gData.initHeight || meta.height,
                  ffpOnly: Boolean(gData.ffpOnly),
                  engine: 'Emscripten WebAssembly + WebGL',
                  cachedAt: Date.now(),
                });

                setExecutionHistory((prev) => [
                  {
                    id: jobId,
                    timestamp: new Date().toLocaleTimeString(),
                    language: lang,
                    fileName: activeFile.name,
                    durationMs: tMs,
                    engine: engineLabel,
                    status: 'completed',
                  },
                  ...prev.slice(0, 19),
                ]);
                return;
              } else if (!gData.fallbackToClientGL) {
                const cMs = typeof gData.compileTimeMs === 'number' ? gData.compileTimeMs : 0;
                const errStr = gData.stderr || gData.compileStderr || 'OpenGL compilation failed.';
                setIsGraphicsCompiling(false);
                setStderr(errStr);
                setCompileTimeMs(cMs);
                setExecutionTimeMs(0);
                setTotalTimeMs(cMs);
                setExitCode(1);
                setActiveEngineUsed(gData.engine || 'Emscripten OpenGL');
                if (Array.isArray(gData.diagnostics) && gData.diagnostics.length > 0 && gData.diagnostics[0]?.line) {
                  highlightEditorErrorLine(gData.diagnostics[0].line, gData.diagnostics[0].message || 'Compiler error');
                }
                setJobState('failed');
                setErrorCategory('Compilation Error');
                setVerdict('Compilation Error (CE)');
                setStatusMessage('');
                setActiveTab('console');
                return;
              }
            }
          } catch (err: any) {
            if (err?.name === 'AbortError' || activeJobIdRef.current !== jobId) {
              setIsGraphicsCompiling(false);
              return;
            }
          }
        }

        // Offline / Static Hosting Fallback OpenGL + GLUT Canvas Engine
        const eMs = Math.max(1, Math.round(performance.now() - startWall));
        setIsGraphicsCompiling(false);
        setCompileTimeMs(0);
        setExecutionTimeMs(eMs);
        setTotalTimeMs(eMs);
        setExitCode(0);
        setActiveEngineUsed('Offline Canvas OpenGL + GLUT Runtime');
        setJobState('completed');
        setVerdict('Successful Execution');
        setStatusMessage('');
        setGraphicsSession({
          sessionId: jobId,
          mode: 'fallback',
          sourceCode: code,
          windowTitle: meta.windowTitle,
          initWidth: meta.width,
          initHeight: meta.height,
          engine: 'Offline Canvas GL Runtime',
          isRunning: true,
        });
        setExecutionHistory((prev) => [
          {
            id: jobId,
            timestamp: new Date().toLocaleTimeString(),
            language: lang,
            fileName: activeFile.name,
            durationMs: eMs,
            engine: 'Offline Canvas GL',
            status: 'completed',
          },
          ...prev.slice(0, 19),
        ]);
        return;
      }

      setJobState('running');
      setStatusMessage(`Compiling ${lang === 'cpp' ? 'C++20' : 'C17'}...`);

      // Check local syntax diagnostics first
      const syntaxDiagnostics = validateSyntax(code, lang);
      const fatalDiag = syntaxDiagnostics.find((d) => d.severity === 'error');
      if (fatalDiag) {
        highlightEditorErrorLine(fatalDiag.line, fatalDiag.message);
      }

      if (isOnline) {
        // 1. Primary Server-Side GCC 12.2 / C++20 & C17 Execution (with Precompiled Header & Binary Cache)
        try {
          const resp = await fetch('/api/compile-run', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: abortController.signal,
            body: JSON.stringify({
              language: lang,
              code,
              stdin,
              files: activeProject.files,
            }),
          });

          if (activeJobIdRef.current !== jobId) return;

          if (resp.ok) {
            const data = await resp.json();
            const cMs = typeof data.compileTimeMs === 'number' ? data.compileTimeMs : 0;
            const eMs =
              typeof data.executionTimeMs === 'number'
                ? data.executionTimeMs
                : Math.round(performance.now() - startWall);
            const tMs = typeof data.totalTimeMs === 'number' ? data.totalTimeMs : cMs + eMs;
            const outStr = data.stdout || '';
            const errStr = data.stderr || '';

            setStdout(outStr);
            setStderr(errStr);
            setCompileTimeMs(cMs);
            setExecutionTimeMs(eMs);
            setTotalTimeMs(tMs);
            setExitCode(typeof data.exitCode === 'number' ? data.exitCode : data.success ? 0 : 1);
            setMemoryKb(typeof data.memoryKb === 'number' ? data.memoryKb : null);
            const engineLabel = data.compiler || (lang === 'cpp' ? 'GCC C++20' : 'GCC C17');
            setActiveEngineUsed(engineLabel);

            if (Array.isArray(data.diagnostics) && data.diagnostics.length > 0) {
              const firstErr = data.diagnostics[0];
              if (firstErr?.line) {
                highlightEditorErrorLine(firstErr.line, firstErr.message || 'Compiler error');
              }
            }

            const failCat = !data.success
              ? classifyFailureCategory(errStr, data.errorCategory)
              : null;
            const computedVerdict = mapCategoryToVerdict(failCat, outStr);
            const finalState =
              !data.success || computedVerdict === 'Wrong Answer (WA)' ? 'failed' : 'completed';

            setJobState(finalState);
            setErrorCategory(
              computedVerdict === 'Wrong Answer (WA)' ? 'Wrong Answer' : failCat
            );
            setVerdict(computedVerdict);
            setStatusMessage('');
            setExecutionHistory((prev) => [
              {
                id: jobId,
                timestamp: new Date().toLocaleTimeString(),
                language: lang,
                fileName: activeFile.name,
                durationMs: eMs,
                engine: engineLabel,
                status: finalState,
              },
              ...prev.slice(0, 19),
            ]);
            return;
          }
        } catch (err: any) {
          if (err?.name === 'AbortError' || activeJobIdRef.current !== jobId) return;
          // Fall through to Cloud GCC 13+ Sandbox or Local C/C++ Engine
        }

        // 2. Direct Cloud GCC 13+ C++20 / C17 Sandbox Fallback (for static Vercel deployments without Express backend)
        try {
          const wandboxResp = await fetch('https://wandbox.org/api/compile.json', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: abortController.signal,
            body: JSON.stringify({
              compiler: lang === 'cpp' ? 'gcc-head' : 'gcc-head-c',
              code,
              stdin: stdin || '',
              options:
                lang === 'cpp'
                  ? 'warning,gnu++20,cpp-no-pedantic'
                  : 'warning,gnu17,c-no-pedantic',
              'compiler-option-raw': '-O2\n-lm',
            }),
          });

          if (activeJobIdRef.current !== jobId) return;

          if (wandboxResp.ok) {
            const wData: any = await wandboxResp.json();
            const statusNum = Number(wData.status ?? 0);
            const compilerError = wData.compiler_error || '';
            const programError = wData.program_error || '';
            const combinedStderr = [compilerError, programError].filter(Boolean).join('\n').trim();
            const isSuccess = statusNum === 0 && !compilerError;
            const elapsed = Math.round(performance.now() - startWall);
            const engineLabel =
              lang === 'cpp'
                ? 'GCC 13+ C++20 Sandbox (-O2)'
                : 'GCC 13+ C17 Sandbox (-O2)';
            const outStr = wData.program_output || '';

            setStdout(outStr);
            setStderr(combinedStderr);
            setCompileTimeMs(null);
            setExecutionTimeMs(elapsed);
            setTotalTimeMs(elapsed);
            setExitCode(statusNum);
            setActiveEngineUsed(engineLabel);

            const failCat = !isSuccess
              ? classifyFailureCategory(
                  combinedStderr,
                  compilerError ? 'Compilation Error' : 'Runtime Error'
                )
              : null;
            const computedVerdict = mapCategoryToVerdict(failCat, outStr);
            const finalState =
              !isSuccess || computedVerdict === 'Wrong Answer (WA)' ? 'failed' : 'completed';

            setJobState(finalState);
            setErrorCategory(
              computedVerdict === 'Wrong Answer (WA)' ? 'Wrong Answer' : failCat
            );
            setVerdict(computedVerdict);
            setStatusMessage('');
            setExecutionHistory((prev) => [
              {
                id: jobId,
                timestamp: new Date().toLocaleTimeString(),
                language: lang,
                fileName: activeFile.name,
                durationMs: elapsed,
                engine: engineLabel,
                status: finalState,
              },
              ...prev.slice(0, 19),
            ]);
            return;
          }
        } catch (err: any) {
          if (err?.name === 'AbortError' || activeJobIdRef.current !== jobId) return;
          // Fall through to offline client-side C/C++ runtime
        }
      }

      // 3. Offline / Local Client C/C++ Engine (Supports C++20 competitive programming & C17 stdlib offline)
      const localRes = await runClientCpp(code, stdin, lang);
      if (activeJobIdRef.current !== jobId) return;

      const elapsed = Math.round(performance.now() - startWall);
      const outStr = localRes.stdout || '';
      const errStr = localRes.stderr || '';
      setStdout(outStr);
      setStderr(errStr);
      setCompileTimeMs(0);
      setExecutionTimeMs(elapsed);
      setTotalTimeMs(elapsed);
      setExitCode(localRes.success ? 0 : 1);
      const localEngine =
        localRes.compiler || (lang === 'cpp' ? 'Local C++20 AST Runtime' : 'Local C17 AST Runtime');
      setActiveEngineUsed(localEngine);

      const failCat = !localRes.success ? classifyFailureCategory(errStr, null) : null;
      const computedVerdict = mapCategoryToVerdict(failCat, outStr);
      const finalState =
        !localRes.success || computedVerdict === 'Wrong Answer (WA)' ? 'failed' : 'completed';

      setJobState(finalState);
      setErrorCategory(computedVerdict === 'Wrong Answer (WA)' ? 'Wrong Answer' : failCat);
      setVerdict(computedVerdict);
      setStatusMessage('');
      setExecutionHistory((prev) => [
        {
          id: jobId,
          timestamp: new Date().toLocaleTimeString(),
          language: lang,
          fileName: activeFile.name,
          durationMs: elapsed,
          engine: localEngine,
          status: finalState,
        },
        ...prev.slice(0, 19),
      ]);
    } catch (err: any) {
      if (activeJobIdRef.current !== jobId) return;
      const elapsed = Math.round(performance.now() - startWall);
      const cMs = typeof err?.compileTimeMs === 'number' ? err.compileTimeMs : 0;
      const eMs = typeof err?.executionTimeMs === 'number' ? err.executionTimeMs : elapsed;
      const tMs = typeof err?.totalTimeMs === 'number' ? err.totalTimeMs : cMs + eMs;
      setCompileTimeMs(cMs);
      setExecutionTimeMs(eMs);
      setTotalTimeMs(tMs);
      setExitCode(typeof err?.exitCode === 'number' ? err.exitCode : 1);

      let capturedStderr = '';
      if (err && typeof err === 'object' && ('stdout' in err || 'stderr' in err)) {
        if (err.stdout) setStdout(err.stdout);
        if (err.stderr) {
          capturedStderr = String(err.stderr);
          setStderr(capturedStderr);
        }
        if (Array.isArray(err.plots) && err.plots.length > 0) {
          setPlots(err.plots);
        }
        if (Array.isArray(err.dataframes) && err.dataframes.length > 0) {
          setDataframes(err.dataframes);
        }
        if (err.errorLine) {
          highlightEditorErrorLine(err.errorLine, 'Python exception on this line');
        }
      } else {
        const msg = err?.message || String(err);
        capturedStderr = msg;
        setStderr((prev) => (prev ? `${prev}\n${msg}` : msg));
      }
      const failCat = classifyFailureCategory(capturedStderr, err?.errorCategory || null);
      setJobState('failed');
      setErrorCategory(failCat);
      setVerdict(mapCategoryToVerdict(failCat, ''));
      setStatusMessage('');
      setExecutionHistory((prev) => [
        {
          id: jobId,
          timestamp: new Date().toLocaleTimeString(),
          language: lang,
          fileName: activeFile.name,
          durationMs: eMs,
          engine: lang === 'python' ? 'Python 3.12 Wasm Worker' : 'C/C++ Engine',
          status: 'failed',
        },
        ...prev.slice(0, 19),
      ]);
    }
  }, [
    activeProject,
    activeFile,
    activeTab,
    pyodideReady,
    isOnline,
    ensurePythonWorker,
    clearEditorErrorMarkers,
    highlightEditorErrorLine,
    refreshCacheStatus,
    classifyFailureCategory,
    mapCategoryToVerdict,
  ]);

  // Run All Test Cases (or a single Test Case by ID)
  const handleRunTestCases = useCallback(
    async (singleCaseId?: string) => {
      if (!activeProject || !activeFile || runningTestCases) return;
      const casesToRun = singleCaseId
        ? testCases.filter((tc) => tc.id === singleCaseId)
        : testCases;
      if (casesToRun.length === 0) return;

      const batchJobId = `tc-job-${Date.now()}`;
      activeJobIdRef.current = batchJobId;
      if (abortControllerRef.current) {
        try {
          abortControllerRef.current.abort();
        } catch {}
      }
      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      setRunningTestCases(true);
      setJobState('running');
      setActiveTab('testcases');
      clearEditorErrorMarkers();

      const code = activeFile.content;
      const lang = activeProject.language;
      let totalCompileMs = 0;
      let totalExecMs = 0;
      let allPassed = true;
      let firstFailureVerdict: ExecutionVerdict = null;

      for (let idx = 0; idx < casesToRun.length; idx++) {
        if (activeJobIdRef.current !== batchJobId) break;
        const tc = casesToRun[idx];
        setStatusMessage(`Running ${tc.name} (${idx + 1}/${casesToRun.length})...`);

        let actualOut = '';
        let errOut = '';
        let caseExecMs = 0;
        let caseCompileMs = 0;
        let caseSuccess = false;
        let explicitErrCat: string | null = null;
        const caseStart = performance.now();

        try {
          if (lang === 'python') {
            if (isOnline && !pyodideReady) {
              const resp = await fetch('/api/compile-run', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                signal: abortController.signal,
                body: JSON.stringify({
                  language: 'python',
                  code,
                  stdin: tc.input,
                  files: activeProject.files,
                }),
              });
              if (resp.ok) {
                const rData = await resp.json();
                if (!rData.fallbackToWasm) {
                  actualOut = rData.stdout || '';
                  errOut = rData.stderr || '';
                  caseCompileMs = rData.compileTimeMs ?? 0;
                  caseExecMs = rData.executionTimeMs ?? Math.round(performance.now() - caseStart);
                  caseSuccess = Boolean(rData.success);
                  explicitErrCat = rData.errorCategory || null;
                }
              }
            }

            if (!caseSuccess && !errOut && (pyodideReady || !isOnline)) {
              const worker = ensurePythonWorker();
              const subId = `${batchJobId}-${tc.id}`;
              const wRes: any = await new Promise((resolve, reject) => {
                pendingPromisesRef.current.set(subId, { resolve, reject });
                worker.postMessage({
                  type: 'RUN',
                  id: subId,
                  code,
                  stdin: tc.input,
                  files: activeProject.files,
                });
              });
              actualOut = wRes.stdout || '';
              errOut = wRes.stderr || '';
              caseCompileMs = wRes.compileTimeMs ?? 0;
              caseExecMs = wRes.executionTimeMs ?? Math.round(performance.now() - caseStart);
              caseSuccess = true;
            }
          } else {
            // C / C++
            let handledByBackend = false;
            if (isOnline) {
              try {
                const resp = await fetch('/api/compile-run', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  signal: abortController.signal,
                  body: JSON.stringify({
                    language: lang,
                    code,
                    stdin: tc.input,
                    files: activeProject.files,
                  }),
                });
                if (resp.ok) {
                  const data = await resp.json();
                  actualOut = data.stdout || '';
                  errOut = data.stderr || '';
                  caseCompileMs = data.compileTimeMs ?? 0;
                  caseExecMs = data.executionTimeMs ?? Math.round(performance.now() - caseStart);
                  caseSuccess = Boolean(data.success);
                  explicitErrCat = data.errorCategory || null;
                  handledByBackend = true;
                  if (data.compiler) setActiveEngineUsed(data.compiler);
                  if (typeof data.memoryKb === 'number') setMemoryKb(data.memoryKb);
                }
              } catch {}
            }
            if (!handledByBackend) {
              const localRes = await runClientCpp(code, tc.input, lang);
              actualOut = localRes.stdout || '';
              errOut = localRes.stderr || '';
              caseCompileMs = 0;
              caseExecMs = Math.round(performance.now() - caseStart);
              caseSuccess = Boolean(localRes.success);
            }
          }
        } catch (err: any) {
          actualOut = err?.stdout || '';
          errOut = err?.stderr || err?.message || String(err);
          caseCompileMs = err?.compileTimeMs ?? 0;
          caseExecMs = err?.executionTimeMs ?? Math.round(performance.now() - caseStart);
          caseSuccess = false;
          explicitErrCat = err?.errorCategory || null;
        }

        totalCompileMs += caseCompileMs;
        totalExecMs += caseExecMs;

        let caseVerdict: ExecutionVerdict = 'Accepted (AC)';
        let casePassed = false;

        if (!caseSuccess) {
          const cat = classifyFailureCategory(errOut, explicitErrCat);
          caseVerdict = mapCategoryToVerdict(cat || 'Runtime Error', actualOut);
          casePassed = false;
        } else {
          casePassed = compareProgramOutputs(
            actualOut,
            tc.expectedOutput,
            ignoreTrailingWhitespace,
            floatToleranceEnabled
          );
          caseVerdict = casePassed ? 'Accepted (AC)' : 'Wrong Answer (WA)';
        }

        if (!casePassed) {
          allPassed = false;
          if (!firstFailureVerdict) firstFailureVerdict = caseVerdict;
        }

        setTestCases((prev) =>
          prev.map((item) =>
            item.id === tc.id
              ? {
                  ...item,
                  actualOutput: actualOut,
                  error: errOut,
                  passed: casePassed,
                  verdict: caseVerdict,
                  executionTimeMs: caseExecMs,
                  compileTimeMs: caseCompileMs,
                }
              : item
          )
        );

        // Stop early on Compilation Error (CE) since all subsequent test cases would fail compilation identically
        if (caseVerdict === 'Compilation Error (CE)') {
          setStderr(errOut);
          break;
        }
      }

      setRunningTestCases(false);
      setCompileTimeMs(totalCompileMs);
      setExecutionTimeMs(totalExecMs);
      setTotalTimeMs(totalCompileMs + totalExecMs);
      setVerdict(allPassed ? 'Accepted (AC)' : firstFailureVerdict || 'Wrong Answer (WA)');
      setErrorCategory(allPassed ? null : 'Wrong Answer');
      setJobState(allPassed ? 'completed' : 'failed');
      setStatusMessage('');
    },
    [
      activeProject,
      activeFile,
      runningTestCases,
      testCases,
      isOnline,
      pyodideReady,
      ensurePythonWorker,
      clearEditorErrorMarkers,
      classifyFailureCategory,
      mapCategoryToVerdict,
      ignoreTrailingWhitespace,
      floatToleranceEnabled,
    ]
  );

  // Configure Monaco Editor on Mount (Autocomplete, Auto-Closing Brackets, Ctrl+Enter shortcut)
  const handleEditorDidMount: OnMount = useCallback(
    (editor, monaco) => {
      editorRef.current = editor;
      monacoRef.current = monaco;

      const pyCompletionsCatalog = [
        { label: 'import pandas as pd', insertText: 'import pandas as pd', detail: 'Pandas DataFrame library', kind: 'module' },
        { label: 'import numpy as np', insertText: 'import numpy as np', detail: 'NumPy numerical library', kind: 'module' },
        { label: 'import matplotlib.pyplot as plt', insertText: 'import matplotlib.pyplot as plt', detail: 'Matplotlib plotting library', kind: 'module' },
        { label: 'from sklearn.model_selection import train_test_split', insertText: 'from sklearn.model_selection import train_test_split', detail: 'Scikit-Learn train/test split', kind: 'module' },
        { label: 'from sklearn.preprocessing import StandardScaler', insertText: 'from sklearn.preprocessing import StandardScaler', detail: 'Scikit-Learn feature scaling', kind: 'module' },
        { label: 'from sklearn.linear_model import LinearRegression', insertText: 'from sklearn.linear_model import LinearRegression', detail: 'Scikit-Learn linear regression', kind: 'module' },
        { label: 'pd.DataFrame', insertText: 'pd.DataFrame(data)', detail: 'Create Pandas DataFrame', kind: 'function' },
        { label: 'pd.read_csv', insertText: 'pd.read_csv("data.csv")', detail: 'Read CSV into DataFrame', kind: 'function' },
        { label: 'pd.read_excel', insertText: 'pd.read_excel("data.xlsx")', detail: 'Read Excel into DataFrame', kind: 'function' },
        { label: 'df.head', insertText: 'df.head(5)', detail: 'Display first n rows', kind: 'method' },
        { label: 'df.describe', insertText: 'df.describe()', detail: 'Summary statistics', kind: 'method' },
        { label: 'df.isnull().sum()', insertText: 'df.isnull().sum()', detail: 'Count missing values per column', kind: 'method' },
        { label: 'df.fillna', insertText: 'df.fillna(df.mean(numeric_only=True))', detail: 'Fill missing values', kind: 'method' },
        { label: 'df.groupby', insertText: 'df.groupby("column").mean(numeric_only=True)', detail: 'Group by column and aggregate', kind: 'method' },
        { label: 'plt.figure', insertText: 'plt.figure(figsize=(8, 4.5))', detail: 'Create Matplotlib figure', kind: 'function' },
        { label: 'plt.bar', insertText: 'plt.bar(df["Product"], df["Sales"])', detail: 'Plot bar chart', kind: 'function' },
        { label: 'plt.plot', insertText: 'plt.plot(x, y)', detail: 'Plot line chart', kind: 'function' },
        { label: 'plt.scatter', insertText: 'plt.scatter(x, y)', detail: 'Plot scatter chart', kind: 'function' },
        { label: 'plt.title', insertText: 'plt.title("Chart Title")', detail: 'Set chart title', kind: 'function' },
        { label: 'plt.xlabel', insertText: 'plt.xlabel("X Axis")', detail: 'Set X axis label', kind: 'function' },
        { label: 'plt.ylabel', insertText: 'plt.ylabel("Y Axis")', detail: 'Set Y axis label', kind: 'function' },
        { label: 'plt.show', insertText: 'plt.show()', detail: 'Render figure to Plots panel', kind: 'function' },
        { label: 'np.array', insertText: 'np.array([1, 2, 3])', detail: 'Create NumPy ndarray', kind: 'function' },
        { label: 'np.linspace', insertText: 'np.linspace(0, 10, 50)', detail: 'Evenly spaced numbers', kind: 'function' },
      ];

      const completionDisposable = monaco.languages.registerCompletionItemProvider('python', {
        triggerCharacters: ['.', '(', '"', "'", '['],
        provideCompletionItems: (
          model: Monaco.editor.ITextModel,
          position: Monaco.Position
        ) => {
          const wordInfo = model.getWordUntilPosition(position);
          const range: Monaco.IRange = {
            startLineNumber: position.lineNumber,
            endLineNumber: position.lineNumber,
            startColumn: wordInfo.startColumn,
            endColumn: wordInfo.endColumn,
          };

          const fullCode = model.getValue();
          const offset = model.getOffsetAt(position);
          const ctx = analyzeContext(fullCode, offset, 'python');
          const linePrefix = model
            .getLineContent(position.lineNumber)
            .slice(0, position.column - 1);
          const dotMatch = linePrefix.match(/([a-zA-Z_]\w*)\.(\w*)$/);
          const query = dotMatch ? `${dotMatch[1]}.${dotMatch[2]}` : wordInfo.word;

          const suggestions: Monaco.languages.CompletionItem[] = [];

          for (const item of pyCompletionsCatalog) {
            if (query.length > 0) {
              const score = Math.max(
                fuzzyMatchScore(query, item.label),
                fuzzyMatchScore(query, item.insertText)
              );
              if (score <= 0) continue;
            }
            suggestions.push({
              label: item.label,
              kind:
                item.kind === 'function' || item.kind === 'method'
                  ? monaco.languages.CompletionItemKind.Function
                  : monaco.languages.CompletionItemKind.Module,
              detail: item.detail,
              insertText:
                dotMatch && item.insertText.startsWith(`${dotMatch[1]}.`)
                  ? item.insertText.slice(dotMatch[1].length + 1)
                  : item.insertText,
              range,
            });
          }

          for (const v of ctx.declaredVariables) {
            if (!query || fuzzyMatchScore(query, v) > 0) {
              suggestions.push({
                label: v,
                kind: monaco.languages.CompletionItemKind.Variable,
                detail: 'Declared variable',
                insertText: v,
                range,
              });
            }
          }

          return { suggestions: suggestions.slice(0, 40) };
        },
      });

      const inlineDisposable = monaco.languages.registerInlineCompletionsProvider('python', {
        provideInlineCompletions: (
          model: Monaco.editor.ITextModel,
          position: Monaco.Position
        ) => {
          const fullCode = model.getValue();
          const offset = model.getOffsetAt(position);
          const ctx = analyzeContext(fullCode, offset, 'python');
          const prediction = predictGhostText(ctx);
          if (!prediction || !prediction.textToInsert) {
            return { items: [] };
          }
          return {
            items: [
              {
                insertText: prediction.textToInsert,
                range: new monaco.Range(
                  position.lineNumber,
                  position.column,
                  position.lineNumber,
                  position.column
                ),
              },
            ],
          };
        },
        freeInlineCompletions: () => {},
      });

      editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
        handleRunCode();
      });

      return () => {
        completionDisposable.dispose();
        inlineDisposable.dispose();
      };
    },
    [handleRunCode]
  );

  // Keyboard shortcut listener for Ctrl+Enter / Cmd+Enter outside Monaco focus
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        if (!isRunning) {
          handleRunCode();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRunCode, isRunning]);

  // Create a new clean file (always minimal Hello World for source files)
  const handleCreateNewFile = useCallback(() => {
    const trimmed = newFileNameInput.trim();
    if (!trimmed || !activeProject) return;

    const isPy = trimmed.endsWith('.py');
    const isCpp = trimmed.endsWith('.cpp') || trimmed.endsWith('.hpp');
    const isC = trimmed.endsWith('.c') || trimmed.endsWith('.h');
    const starterContent = isPy
      ? MINIMAL_HELLO_WORLD.python
      : isCpp
      ? MINIMAL_HELLO_WORLD.cpp
      : isC
      ? MINIMAL_HELLO_WORLD.c
      : '';

    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== activeProject.id) return proj;
        if (proj.files.some((f) => f.name === trimmed)) {
          return { ...proj, activeFileName: trimmed };
        }
        return {
          ...proj,
          activeFileName: trimmed,
          files: [
            ...proj.files,
            {
              name: trimmed,
              content: starterContent,
              updatedAt: Date.now(),
            },
          ],
          updatedAt: Date.now(),
        };
      })
    );
    setNewFileNameInput('');
    setNewFileModalOpen(false);
  }, [newFileNameInput, activeProject]);

  // Delete a project file
  const handleDeleteFile = useCallback(
    (fileName: string) => {
      if (!activeProject || activeProject.files.length <= 1) return;
      setProjects((prev) =>
        prev.map((proj) => {
          if (proj.id !== activeProject.id) return proj;
          const remaining = proj.files.filter((f) => f.name !== fileName);
          return {
            ...proj,
            files: remaining,
            activeFileName:
              proj.activeFileName === fileName ? remaining[0].name : proj.activeFileName,
            updatedAt: Date.now(),
          };
        })
      );
      if (workerRef.current && activeProject.language === 'python') {
        workerRef.current.postMessage({
          type: 'DELETE_FILE',
          payload: { name: fileName },
        });
      }
    },
    [activeProject]
  );

  // Upload local dataset or source file into virtual filesystem
  const handleFileUpload = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files || files.length === 0 || !activeProject) return;

      Array.from(files).forEach((file) => {
        const isBin = /\.(xlsx|xls|parquet|png|jpg|jpeg|webp|pdf|zip|sqlite|db)$/i.test(file.name);
        const reader = new FileReader();

        reader.onload = () => {
          let contentStr = '';
          if (isBin && reader.result instanceof ArrayBuffer) {
            const bytes = new Uint8Array(reader.result);
            let binary = '';
            for (let i = 0; i < bytes.byteLength; i++) {
              binary += String.fromCharCode(bytes[i]);
            }
            contentStr = btoa(binary);
            // Persist larger binary datasets to OPFS when supported
            saveDatasetToOpfs(file.name, reader.result);
          } else {
            contentStr = String(reader.result || '');
            saveDatasetToOpfs(file.name, contentStr);
          }

          const newFile: ProjectFile = {
            name: file.name,
            content: contentStr,
            isBinary: isBin,
            size: file.size,
            updatedAt: Date.now(),
          };

          setProjects((prev) =>
            prev.map((proj) => {
              if (proj.id !== activeProject.id) return proj;
              const filtered = proj.files.filter((f) => f.name !== file.name);
              return {
                ...proj,
                files: [...filtered, newFile],
                activeFileName: isBin ? proj.activeFileName : file.name,
                updatedAt: Date.now(),
              };
            })
          );

          // Sync immediately to active Python worker virtual filesystem
          if (workerRef.current && activeProject.language === 'python') {
            workerRef.current.postMessage({
              type: 'UPLOAD_FILE',
              payload: {
                name: file.name,
                data: contentStr,
                isBinary: isBin,
              },
            });
          }
        };

        if (isBin) {
          reader.readAsArrayBuffer(file);
        } else {
          reader.readAsText(file);
        }
      });

      e.target.value = '';
    },
    [activeProject]
  );

  // Download active file or ZIP project
  const handleDownloadActiveFile = useCallback(() => {
    if (!activeFile) return;
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFile.name;
    a.click();
    URL.revokeObjectURL(url);
  }, [activeFile]);

  const handleExportZip = useCallback(async () => {
    if (!activeProject) return;
    const zipBlob = await exportProjectAsZip(activeProject);
    const url = URL.createObjectURL(zipBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeProject.name.toLowerCase().replace(/\s+/g, '-')}.zip`;
    a.click();
    URL.revokeObjectURL(url);
  }, [activeProject]);

  // Setup Mode & Offline Package Manager Actions
  const handleChangeSetupMode = useCallback((mode: SetupPreferenceMode) => {
    setSetupModeState(mode);
    setSetupPreferenceMode(mode);
  }, []);

  const handleDownloadOfflinePreset = useCallback(
    async (preset: 'core' | 'datascience' | 'complete') => {
      if (downloadingOffline) return;
      setDownloadingOffline(true);
      setDownloadProgress({ percent: 0, label: 'Starting download...' });
      try {
        const progressCb = (p: { currentFile: string; percent: number }) => {
          setDownloadProgress({
            percent: p.percent,
            label: p.currentFile === 'Complete' ? 'Verifying cache...' : `Caching ${p.currentFile}...`,
          });
        };
        if (preset === 'core') {
          await downloadCoreRuntime(progressCb);
        } else if (preset === 'datascience') {
          await downloadDataSciencePreset(progressCb);
        } else {
          await downloadFullDataScienceBundle(progressCb);
        }
        await refreshCacheStatus();
      } catch (err: any) {
        setStderr((prev) =>
          prev
            ? `${prev}\n[Offline Setup Error]: ${err.message || String(err)}`
            : `[Offline Setup Error]: ${err.message || String(err)}`
        );
      } finally {
        setDownloadingOffline(false);
        setDownloadProgress(null);
      }
    },
    [downloadingOffline, refreshCacheStatus]
  );

  const handleDownloadSinglePackage = useCallback(
    async (pkgId: string) => {
      setInstallingPkgId(pkgId);
      try {
        await downloadPythonPackage(pkgId, (p) => {
          setDownloadProgress({
            percent: p.percent,
            label: `Caching ${pkgId}: ${p.currentFile}`,
          });
        });
        await refreshCacheStatus();
      } catch (err: any) {
        setStderr((prev) => `${prev}\n[Package Cache Error]: ${err.message || String(err)}`);
      } finally {
        setInstallingPkgId(null);
        setDownloadProgress(null);
      }
    },
    [refreshCacheStatus]
  );

  const handleLoadPackageIntoSession = useCallback(
    async (pkgName: string) => {
      const trimmed = pkgName.trim();
      if (!trimmed) return;
      setInstallingPkgId(trimmed);
      try {
        const worker = ensurePythonWorker();
        const reqId = `pkg-${Date.now()}`;
        await new Promise((resolve, reject) => {
          pendingPromisesRef.current.set(reqId, { resolve, reject });
          worker.postMessage({
            type: 'INSTALL_PACKAGE',
            id: reqId,
            packageName: trimmed,
          });
        });
        await refreshCacheStatus();
        setCustomPipInput('');
      } catch (err: any) {
        setStderr(
          (prev) => `${prev}\n[Package Load Error]: ${err?.stderr || err?.message || String(err)}`
        );
      } finally {
        setInstallingPkgId(null);
      }
    },
    [ensurePythonWorker, refreshCacheStatus]
  );

  const handleRemoveCachedPkg = useCallback(
    async (pkgId: string) => {
      await removeCachedPackage(pkgId);
      await refreshCacheStatus();
    },
    [refreshCacheStatus]
  );

  // Filtered packages for the Package Manager modal
  const filteredCatalogPackages = useMemo(() => {
    return PYTHON_PACKAGES.filter((pkg) => {
      if (pkgCategoryFilter !== 'All' && pkg.category !== pkgCategoryFilter) return false;
      if (!pkgSearchQuery.trim()) return true;
      const q = pkgSearchQuery.toLowerCase();
      return (
        pkg.name.toLowerCase().includes(q) ||
        pkg.importName.toLowerCase().includes(q) ||
        pkg.description.toLowerCase().includes(q)
      );
    });
  }, [pkgCategoryFilter, pkgSearchQuery]);

  // Active DataFrame sorting & filtering
  const activeDataFrame = dataframes[selectedDfIndex] || dataframes[0] || null;
  const displayedDfRows = useMemo(() => {
    if (!activeDataFrame) return [];
    let rows = [...activeDataFrame.previewRows];
    if (dfSearchQuery.trim()) {
      const q = dfSearchQuery.toLowerCase();
      rows = rows.filter((r) =>
        Object.values(r).some((v) => v !== null && String(v).toLowerCase().includes(q))
      );
    }
    if (dfSortColumn) {
      rows.sort((a, b) => {
        const va = a[dfSortColumn];
        const vb = b[dfSortColumn];
        if (va === null || va === undefined) return 1;
        if (vb === null || vb === undefined) return -1;
        const na = Number(va);
        const nb = Number(vb);
        if (!Number.isNaN(na) && !Number.isNaN(nb)) {
          return dfSortAsc ? na - nb : nb - na;
        }
        return dfSortAsc
          ? String(va).localeCompare(String(vb))
          : String(vb).localeCompare(String(va));
      });
    }
    return rows;
  }, [activeDataFrame, dfSearchQuery, dfSortColumn, dfSortAsc]);

  const monacoLanguage =
    activeProject?.language === 'python'
      ? 'python'
      : activeProject?.language === 'cpp'
      ? 'cpp'
      : 'c';

  // Detect if current code expects standard input while STDIN is empty
  const codeReadsInput = useMemo(() => {
    const src = activeFile?.content || '';
    if (!src) return false;
    if (activeProject?.language === 'python') {
      return /\binput\s*\(|\bsys\.stdin\b/.test(src);
    }
    return /\bcin\s*>>|\bgetline\s*\(|\bscanf\s*\(|\bfgets\s*\(/.test(src);
  }, [activeFile?.content, activeProject?.language]);

  const errorDiagnostic = useMemo(() => getStudentErrorHint(stderr), [stderr]);

  const jumpToEditorLine = useCallback((line: number) => {
    if (!editorRef.current || !line || line < 1) return;
    editorRef.current.revealLineInCenter(line);
    editorRef.current.setPosition({ lineNumber: line, column: 1 });
    editorRef.current.focus();
  }, []);

  // Copy self-contained shareable exercise URL
  const handleCopyExerciseShareLink = useCallback(() => {
    if (!activeProject || !activeFile) return;
    const payload = {
      title: activeProject.name,
      language: activeProject.language,
      code: activeFile.content,
      stdin: activeProject.stdin || '',
    };
    const encoded = btoa(encodeURIComponent(JSON.stringify(payload)));
    const shareUrl = `${window.location.origin}/compiler?exercise=${encoded}`;
    navigator.clipboard.writeText(shareUrl);
    setCopiedShareLink(true);
    setTimeout(() => setCopiedShareLink(false), 2000);
  }, [activeProject, activeFile]);

  // Classroom Mode Handlers
  const handleLoadAssignmentById = useCallback(async (idToLoad: string) => {
    const cleanId = idToLoad.trim();
    if (!cleanId) return;
    setSubmissionError('');
    try {
      const res = await fetch(`/api/classroom/assignments/${encodeURIComponent(cleanId)}`);
      const data = await res.json();
      if (!res.ok) {
        setSubmissionError(data.error || 'Assignment not found.');
        return;
      }
      setActiveAssignment(data);
      setSubmissionReceipt(null);
      if (data.starterCode) {
        handleSelectLanguage(data.language);
        setTimeout(() => {
          updateActiveFileContent(data.starterCode);
          if (data.sampleInput) updateStdin(data.sampleInput);
        }, 50);
      }
    } catch (err: any) {
      setSubmissionError(err.message || 'Could not load assignment.');
    }
  }, [handleSelectLanguage, updateActiveFileContent, updateStdin]);

  const handleStudentSubmitAssignment = useCallback(async () => {
    if (!activeAssignment || !activeFile) return;
    if (!studentName.trim()) {
      setSubmissionError('Please enter your name before submitting.');
      return;
    }
    setSubmittingSolution(true);
    setSubmissionError('');
    setSubmissionReceipt(null);
    try {
      const res = await fetch(
        `/api/classroom/assignments/${encodeURIComponent(activeAssignment.id)}/submit`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            studentName: studentName.trim(),
            studentId: studentIdInput.trim(),
            language: activeProject?.language || activeAssignment.language,
            code: activeFile.content,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok || !data.confirmed) {
        setSubmissionError(data.error || 'Submission could not be confirmed by server.');
        return;
      }
      setSubmissionReceipt(data.submission);
    } catch (err: any) {
      setSubmissionError(
        'Network error: Submission was not confirmed. Your code is safely saved locally — please retry when connected.'
      );
    } finally {
      setSubmittingSolution(false);
    }
  }, [activeAssignment, activeFile, activeProject?.language, studentName, studentIdInput]);

  const handleTeacherCreateAssignment = useCallback(async () => {
    if (!teacherTitle.trim()) {
      setTeacherStatusMsg('Please provide a question title.');
      return;
    }
    setTeacherStatusMsg('Creating assignment...');
    try {
      const testCases: Array<{ input: string; expectedOutput: string; isHidden: boolean }> = [];
      if (teacherSampleOut.trim()) {
        testCases.push({
          input: teacherSampleIn,
          expectedOutput: teacherSampleOut,
          isHidden: false,
        });
      }
      if (teacherHiddenOut.trim()) {
        testCases.push({
          input: teacherHiddenIn,
          expectedOutput: teacherHiddenOut,
          isHidden: true,
        });
      }

      const res = await fetch('/api/classroom/assignments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: teacherTitle.trim(),
          description: teacherDesc.trim(),
          language: teacherLang,
          starterCode: teacherStarterCode,
          sampleInput: teacherSampleIn,
          sampleOutput: teacherSampleOut,
          testCases,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTeacherStatusMsg(data.error || 'Failed to create assignment.');
        return;
      }
      setCreatedAssignmentInfo({
        assignmentId: data.assignmentId,
        teacherKey: data.teacherKey,
      });
      setTeacherReviewAsgnId(data.assignmentId);
      setTeacherReviewKey(data.teacherKey);
      setTeacherStatusMsg('Assignment created and ready to share.');
    } catch (err: any) {
      setTeacherStatusMsg(err.message || 'Network error.');
    }
  }, [
    teacherTitle,
    teacherDesc,
    teacherLang,
    teacherStarterCode,
    teacherSampleIn,
    teacherSampleOut,
    teacherHiddenIn,
    teacherHiddenOut,
  ]);

  const handleTeacherFetchSubmissions = useCallback(async () => {
    if (!teacherReviewAsgnId.trim() || !teacherReviewKey.trim()) {
      setTeacherStatusMsg('Enter both Assignment ID and Teacher Access Key.');
      return;
    }
    setTeacherStatusMsg('Loading submissions...');
    try {
      const res = await fetch(
        `/api/classroom/assignments/${encodeURIComponent(
          teacherReviewAsgnId.trim()
        )}/submissions?teacherKey=${encodeURIComponent(teacherReviewKey.trim())}`
      );
      const data = await res.json();
      if (!res.ok) {
        setTeacherStatusMsg(data.error || 'Could not load submissions.');
        return;
      }
      setTeacherSubmissionsList(data.submissions || []);
      setTeacherStatusMsg(`Loaded ${data.totalSubmissions || 0} student submission(s).`);
    } catch (err: any) {
      setTeacherStatusMsg(err.message || 'Network error.');
    }
  }, [teacherReviewAsgnId, teacherReviewKey]);

  return (
    <div className="w-full h-[calc(100vh-105px)] min-h-[680px] flex flex-col bg-[#080B14] text-slate-100 rounded-2xl border border-slate-200/80 dark:border-[#1F2A3E] shadow-2xl overflow-hidden select-none">
      {/* Hidden file input for dataset & script uploads */}
      <input
        ref={fileUploadInputRef}
        type="file"
        multiple
        accept=".py,.cpp,.c,.h,.hpp,.csv,.xlsx,.json,.txt,.png,.jpg,.jpeg"
        className="hidden"
        onChange={handleFileUpload}
      />
      {/* Hidden file input for STDIN input redirection (.txt / .in) */}
      <input
        ref={stdinFileInputRef}
        type="file"
        accept=".txt,.in,.dat,.csv"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          const reader = new FileReader();
          reader.onload = () => {
            updateStdin(String(reader.result || ''));
            setActiveTab('stdin');
          };
          reader.readAsText(f);
          e.target.value = '';
        }}
      />

      {/* TOP IDE TOOLBAR — Clean, editor-first, uncluttered controls */}
      <div className="h-13 px-3 sm:px-4 bg-[#101522] border-b border-[#1F2A3E] flex items-center justify-between gap-3 shrink-0">
        {/* Left Zone: Explorer toggle + Prominent Language Switcher + Examples */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={() => setShowExplorer((v) => !v)}
            title={showExplorer ? 'Hide Project Files' : 'Show Project Files & Datasets'}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer whitespace-nowrap shrink-0 border ${
              showExplorer
                ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/35'
                : 'bg-[#080B14] hover:bg-white/[0.06] text-slate-300 border-[#1F2A3E]'
            }`}
          >
            {showExplorer ? (
              <PanelLeftClose className="w-3.5 h-3.5" />
            ) : (
              <PanelLeftOpen className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">Files</span>
            <span className="text-[11px] text-slate-400 font-mono tabular-nums">
              {activeProject?.files.length || 1}
            </span>
          </button>

          {/* Language Switcher */}
          <div className="flex items-center bg-[#080B14] p-0.5 rounded-xl border border-[#1F2A3E] shrink-0">
            {(
              [
                { id: 'python', label: 'Python' },
                { id: 'cpp', label: 'C++' },
                { id: 'c', label: 'C' },
              ] as const
            ).map((item) => {
              const active = activeProject?.language === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleSelectLanguage(item.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Examples Dropdown */}
          <div className="relative shrink-0">
            <button
              onClick={() => {
                setShowExamplesMenu((v) => !v);
                setShowSettingsMenu(false);
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#080B14] hover:bg-white/[0.06] text-slate-300 border border-[#1F2A3E] text-xs font-medium transition cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
              <span className="hidden md:inline">Templates</span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {showExamplesMenu && (
              <div className="absolute left-0 mt-2 w-80 max-h-96 overflow-y-auto bg-[#0D1322]/78 backdrop-blur-2xl backdrop-saturate-200 border border-white/[0.16] border-t-white/35 rounded-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.28),inset_0_2px_12px_-3px_rgba(186,230,253,0.14),0_26px_64px_-16px_rgba(0,0,0,0.85)] py-1.5 z-50 animate-popover">
                <div className="px-3.5 py-2 text-[11px] font-semibold text-slate-400 border-b border-[#1F2A3E] sticky top-0 bg-[#101522]">
                  {activeProject?.language === 'python' ? 'Python' : activeProject?.language === 'cpp' ? 'C++ & OpenGL' : 'C'} Templates
                </div>
                {COMPILER_TEMPLATES.filter((t) => t.language === activeProject?.language).map(
                  (tpl) => (
                    <button
                      key={tpl.id}
                      onClick={() => {
                        updateActiveFileContent(tpl.code);
                        if (tpl.defaultStdin !== undefined) {
                          updateStdin(tpl.defaultStdin);
                        }
                        setShowExamplesMenu(false);
                      }}
                      className="w-full text-left px-3.5 py-2.5 hover:bg-white/[0.06] transition flex flex-col gap-0.5 cursor-pointer"
                    >
                      <span className="text-xs font-semibold text-slate-100">{tpl.name}</span>
                      <span className="text-[11px] text-slate-400 line-clamp-1">
                        {tpl.description}
                      </span>
                    </button>
                  )
                )}
              </div>
            )}
          </div>
        </div>

        {/* Center Zone: Bold Primary Run / Stop Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {!isRunning ? (
            <MagneticButton
              onClick={handleRunCode}
              title={`Run Code (${runShortcut})`}
              glyph="run"
              glyphSize={15}
              strength={3.5}
              className="flex items-center px-5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-sm shadow-emerald-950/50 cursor-pointer whitespace-nowrap"
            >
              <span className="inline-flex items-center gap-2">
                <span>Run</span>
                <span className="hidden lg:inline text-[10px] font-mono opacity-80">{runShortcut}</span>
              </span>
            </MagneticButton>
          ) : (
            <MagneticButton
              onClick={handleStopExecution}
              title="Stop Running Execution"
              glyph="stop"
              glyphSize={14}
              strength={3}
              className="flex items-center px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs shadow-sm cursor-pointer whitespace-nowrap"
            >
              Stop
            </MagneticButton>
          )}

          {activeProject?.language === 'python' && (
            <button
              onClick={handleRestartRuntime}
              title="Restart Python Runtime Session"
              className="tt-glyph-host p-1.5 rounded-lg bg-[#080B14] hover:bg-white/[0.06] text-slate-300 border border-[#1F2A3E] transition cursor-pointer active:scale-95"
              aria-label="Restart Kernel"
            >
              <AnimatedActionGlyph name="reset" size={15} className="text-slate-400" />
            </button>
          )}
        </div>

        {/* Right Zone: Simplified Language-Aware Utility Controls & Menu */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Python Packages & Offline Readiness (shown only for Python) */}
          {activeProject?.language === 'python' && (
            <button
              onClick={() => setShowOfflineModal(true)}
              className="tt-glyph-host flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#080B14] hover:bg-white/[0.06] border border-[#1F2A3E] text-xs font-medium text-slate-200 transition cursor-pointer whitespace-nowrap active:scale-95"
              title="Manage Python Packages & Offline Cache"
            >
              <AnimatedActionGlyph name="package" size={15} className="text-indigo-400" />
              <span className="hidden md:inline">
                {cacheStatus?.isDataScienceReady
                  ? 'Packages Ready'
                  : pyodideReady
                  ? 'Packages'
                  : pyodideLoading
                  ? 'Warming…'
                  : 'Packages'}
              </span>
              <span className="hidden lg:inline text-[11px] text-slate-400">
                · {isOnline ? 'Online' : 'Offline'}
              </span>
            </button>
          )}

          {/* Classroom & Sharing */}
          <button
            onClick={() => setShowClassroomModal(true)}
            title="Classroom Assignments & Exercise Sharing"
            className={`tt-glyph-host hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition cursor-pointer whitespace-nowrap active:scale-95 ${
              activeAssignment
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                : 'bg-[#080B14] hover:bg-white/[0.06] text-slate-300 border-[#1F2A3E]'
            }`}
          >
            <AnimatedActionGlyph name="student" size={15} className="text-amber-400" />
            <span className="hidden xl:inline">
              {activeAssignment ? 'Assignment' : 'Classroom'}
            </span>
          </button>

          {/* More Actions / Preferences & Export Menu */}
          <div className="relative">
            <button
              onClick={() => {
                setShowSettingsMenu((v) => !v);
                setShowExamplesMenu(false);
              }}
              title="Editor Preferences, Upload & Export"
              className={`tt-glyph-host p-1.5 rounded-lg border transition cursor-pointer active:scale-95 ${
                showSettingsMenu
                  ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/35'
                  : 'bg-[#080B14] hover:bg-white/[0.06] text-slate-300 border-[#1F2A3E]'
              }`}
              aria-label="Editor Settings and More Actions"
            >
              <AnimatedActionGlyph name="settings" size={16} />
            </button>

            {showSettingsMenu && (
              <div className="absolute right-0 mt-2 w-68 bg-[#0D1322]/78 backdrop-blur-2xl backdrop-saturate-200 border border-white/[0.16] border-t-white/35 rounded-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.28),inset_0_2px_12px_-3px_rgba(186,230,253,0.14),0_26px_64px_-16px_rgba(0,0,0,0.85)] p-3.5 z-50 space-y-3 text-xs animate-popover">
                <div className="font-semibold text-slate-100 border-b border-[#1F2A3E] pb-2">
                  Workspace Settings
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Font Size</span>
                  <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#080B14]">
                    {[13, 14, 15, 16, 18].map((sz) => (
                      <button
                        key={sz}
                        onClick={() => setFontSize(sz)}
                        className={`px-2 py-0.5 rounded-md font-mono cursor-pointer transition ${
                          fontSize === sz
                            ? 'bg-indigo-600 text-white font-semibold'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Word Wrap</span>
                  <button
                    onClick={() => setWordWrap((w) => !w)}
                    className={`px-2.5 py-1 rounded-lg font-medium cursor-pointer transition ${
                      wordWrap ? 'bg-indigo-600 text-white' : 'bg-[#080B14] text-slate-300 border border-[#1F2A3E]'
                    }`}
                  >
                    {wordWrap ? 'On' : 'Off'}
                  </button>
                </div>
                <div className="space-y-1.5">
                  <span className="text-slate-400 block">Editor Theme</span>
                  <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-[#080B14]">
                    {[
                      { id: 'auto' as const, label: 'Auto' },
                      { id: 'light' as const, label: 'Light' },
                      { id: 'vs-dark' as const, label: 'Dark' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateEditorThemePref(opt.id)}
                        className={`py-1 rounded-md text-[11px] font-medium cursor-pointer transition ${
                          editorThemePref === opt.id
                            ? 'bg-indigo-600 text-white font-semibold'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                        title={
                          opt.id === 'auto'
                            ? 'Follow Website Theme'
                            : `${opt.label} editor theme`
                        }
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="pt-2.5 border-t border-[#1F2A3E] flex flex-col gap-1">
                  <button
                    onClick={() => {
                      fileUploadInputRef.current?.click();
                      setShowSettingsMenu(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-white/[0.06] text-slate-200 cursor-pointer text-left"
                  >
                    <Upload className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Upload File / Dataset</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowClassroomModal(true);
                      setShowSettingsMenu(false);
                    }}
                    className="sm:hidden w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-white/[0.06] text-slate-200 cursor-pointer text-left"
                  >
                    <GraduationCap className="w-3.5 h-3.5 text-amber-400" />
                    <span>Classroom &amp; Assignments</span>
                  </button>
                  <button
                    onClick={() => {
                      handleDownloadActiveFile();
                      setShowSettingsMenu(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-white/[0.06] text-slate-200 cursor-pointer text-left"
                  >
                    <Download className="w-3.5 h-3.5 text-sky-400" />
                    <span>Download {activeFile?.name}</span>
                  </button>
                  <button
                    onClick={() => {
                      handleExportZip();
                      setShowSettingsMenu(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-white/[0.06] text-slate-200 cursor-pointer text-left"
                  >
                    <FileArchive className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Export Project (.zip)</span>
                  </button>
                  <button
                    onClick={() => {
                      handleCopyExerciseShareLink();
                      setShowSettingsMenu(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-white/[0.06] text-slate-200 cursor-pointer text-left"
                  >
                    <Share2 className="w-3.5 h-3.5 text-amber-400" />
                    <span>{copiedShareLink ? 'Link Copied!' : 'Copy Share Link'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ACTIVE CLASSROOM ASSIGNMENT BAR (Only shown when a student loads an assignment) */}
      {activeAssignment && (
        <div className="px-3 py-2 bg-amber-950/30 border-b border-amber-800/50 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <GraduationCap className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="font-semibold text-amber-200 truncate">
              Assignment: {activeAssignment.title}
            </span>
            <span className="text-slate-400 hidden md:inline truncate">
              — {activeAssignment.description}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {activeAssignment.sampleInput && (
              <button
                onClick={() => {
                  updateStdin(activeAssignment.sampleInput);
                  setActiveTab('stdin');
                }}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
              >
                Use Sample Input
              </button>
            )}
            <button
              onClick={() => {
                setClassroomTab('student');
                setShowClassroomModal(true);
              }}
              className="px-3 py-1 rounded bg-amber-600 hover:bg-amber-500 text-white font-semibold cursor-pointer"
            >
              View Details & Submit Solution
            </button>
            <button
              onClick={() => setActiveAssignment(null)}
              title="Close Assignment Banner"
              className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* MAIN IDE WORKSPACE — Collapsible Sidebar + Resizable 2-Panel Split (Editor ~63% / Console ~37%) */}
      <div
        ref={splitContainerRef}
        className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden relative"
      >
        {/* 1. COLLAPSIBLE PROJECT & DATASET EXPLORER SIDEBAR */}
        {showExplorer && (
          <aside className="w-full lg:w-60 bg-[#0B0F1A] border-b lg:border-b-0 lg:border-r border-[#1F2A3E] flex flex-col shrink-0 max-h-56 lg:max-h-none">
            <div className="px-3 py-2.5 border-b border-[#1F2A3E] flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300">
                Files
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setNewFileModalOpen(true)}
                  title="New File"
                  className="p-1 rounded-md hover:bg-white/[0.06] text-slate-400 hover:text-white cursor-pointer"
                >
                  <FilePlus className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => fileUploadInputRef.current?.click()}
                  title="Upload File / Dataset"
                  className="p-1 rounded-md hover:bg-white/[0.06] text-slate-400 hover:text-white cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
              {activeProject?.files.map((file) => {
                const isSelected = file.name === activeFile?.name;
                return (
                  <div
                    key={file.name}
                    onClick={() => {
                      if (!file.isBinary) {
                        setProjects((prev) =>
                          prev.map((p) =>
                            p.id === activeProject.id ? { ...p, activeFileName: file.name } : p
                          )
                        );
                      }
                    }}
                    className={`group flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs cursor-pointer transition ${
                      isSelected
                        ? 'bg-indigo-500/15 text-indigo-300 font-semibold'
                        : 'text-slate-300 hover:bg-white/[0.05]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <FileCode className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-indigo-400' : 'text-slate-500'}`} />
                      <span className="truncate font-mono">{file.name}</span>
                    </div>
                    {activeProject.files.length > 1 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteFile(file.name);
                        }}
                        title={`Delete ${file.name}`}
                        className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Active Session Loaded Libraries Summary */}
            {activeProject?.language === 'python' && (
              <div className="p-3 border-t border-[#1F2A3E] bg-[#080B14] text-[11px] space-y-1">
                <div className="flex items-center justify-between text-slate-400">
                  <span>Session Packages</span>
                  <span className="font-mono text-slate-300 tabular-nums">{loadedSessionPackages.length}</span>
                </div>
                {loadedSessionPackages.length > 0 ? (
                  <div className="text-slate-300 font-mono truncate">
                    {loadedSessionPackages.join(' · ')}
                  </div>
                ) : (
                  <div className="text-slate-500">
                    Libraries load on import
                  </div>
                )}
              </div>
            )}
          </aside>
        )}

        {/* 2. PRIMARY MONACO CODE EDITOR PANEL */}
        {maximizedPanel !== 'output' && (
          <div
            style={{
              width:
                maximizedPanel === 'editor'
                  ? '100%'
                  : typeof window !== 'undefined' && window.innerWidth >= 1024
                  ? `${editorWidthPct}%`
                  : '100%',
            }}
            className="flex-1 lg:flex-none flex flex-col min-w-0 min-h-[340px] lg:min-h-0 bg-[#080B14]"
          >
            {/* File Tab Bar */}
            <div className="h-10 px-2 bg-[#0B0F1A] border-b border-[#1F2A3E] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-0.5 overflow-x-auto no-scrollbar h-full pt-1">
                {activeProject?.files
                  .filter((f) => !f.isBinary)
                  .map((file) => {
                    const active = file.name === activeFile?.name;
                    return (
                      <button
                        key={file.name}
                        onClick={() =>
                          setProjects((prev) =>
                            prev.map((p) =>
                              p.id === activeProject.id ? { ...p, activeFileName: file.name } : p
                            )
                          )
                        }
                        className={`flex items-center gap-1.5 px-3 h-full rounded-t-lg text-xs font-mono transition cursor-pointer whitespace-nowrap border-b-2 ${
                          active
                            ? 'bg-[#101522] text-white border-indigo-500 font-semibold'
                            : 'text-slate-400 hover:text-slate-200 border-transparent'
                        }`}
                      >
                        <Code2 className={`w-3.5 h-3.5 ${active ? 'text-indigo-400' : 'text-slate-500'}`} />
                        <span>{file.name}</span>
                      </button>
                    );
                  })}
                <button
                  onClick={() => setNewFileModalOpen(true)}
                  title="Create New File"
                  className="p-1.5 ml-1 rounded-md hover:bg-white/[0.06] text-slate-400 hover:text-slate-200 transition cursor-pointer"
                >
                  <FilePlus className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-2 text-[11px] text-slate-400 shrink-0">
                <button
                  onClick={() =>
                    updateActiveFileContent(
                      MINIMAL_HELLO_WORLD[activeProject?.language || 'python']
                    )
                  }
                  title="Reset File to Minimal Hello World"
                  className="px-2 py-0.5 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition cursor-pointer whitespace-nowrap"
                >
                  Reset to Hello World
                </button>
                <button
                  onClick={() =>
                    setMaximizedPanel((m) => (m === 'editor' ? 'none' : 'editor'))
                  }
                  title={maximizedPanel === 'editor' ? 'Restore Split Layout' : 'Maximize Editor'}
                  className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
                >
                  {maximizedPanel === 'editor' ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Monaco Editor Container */}
            <div className="flex-1 min-h-0 relative">
              <Editor
                height="100%"
                language={monacoLanguage}
                theme={editorTheme}
                value={activeFile?.content || ''}
                onChange={(val) => updateActiveFileContent(val ?? '')}
                onMount={handleEditorDidMount}
                options={{
                  fontSize,
                  lineHeight: Math.round(fontSize * 1.65),
                  fontFamily: "'JetBrains Mono Variable', 'JetBrains Mono', 'Fira Code', monospace",
                  fontLigatures: true,
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  wordWrap: wordWrap ? 'on' : 'off',
                  automaticLayout: true,
                  tabSize: 4,
                  insertSpaces: true,
                  autoClosingBrackets: 'always',
                  autoClosingQuotes: 'always',
                  autoIndent: 'full',
                  formatOnPaste: true,
                  bracketPairColorization: { enabled: true },
                  suggestOnTriggerCharacters: true,
                  quickSuggestions: { other: true, comments: false, strings: true },
                  padding: { top: 14, bottom: 14 },
                  lineNumbersMinChars: 3,
                  renderLineHighlight: 'all',
                }}
              />
            </div>
          </div>
        )}

        {/* DRAGGABLE SPLITTER HANDLE (Desktop) */}
        {maximizedPanel === 'none' && (
          <div
            onMouseDown={() => setIsDraggingSplit(true)}
            title="Drag to resize Editor and Output panels"
            className={`tt-resize-handle hidden lg:flex w-2 cursor-col-resize items-center justify-center bg-[#080B14] border-x border-[#1F2A3E] hover:bg-indigo-500/20 transition shrink-0 ${
              isDraggingSplit ? 'bg-indigo-500/30' : ''
            }`}
          >
            <div className={`w-0.5 h-10 rounded-full transition ${isDraggingSplit ? 'bg-indigo-400' : 'bg-slate-600'}`} />
          </div>
        )}

        {/* 3. CONSOLE, GRAPHICS, TEST CASES, PLOTS, DATAFRAMES & INPUT PANEL */}
        {maximizedPanel !== 'editor' && (
          <div className="flex-1 flex flex-col min-w-0 min-h-[280px] lg:min-h-0 bg-[#080B14] border-t lg:border-t-0 border-[#1F2A3E]">
            {/* Output Panel Header Tabs (Responsive with overflow menu to prevent clipping) */}
            <div className="h-10 px-2 bg-[#0B0F1A] border-b border-[#1F2A3E] flex items-center justify-between gap-1.5 shrink-0">
              <div className="flex items-center gap-0.5 min-w-0 flex-1 flex-nowrap h-full pt-1">
                <button
                  onClick={() => setActiveTab('console')}
                  className={`flex items-center gap-1 px-2 h-full rounded-t-lg text-xs font-medium transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 border-b-2 ${
                    activeTab === 'console'
                      ? 'bg-[#101522] text-white border-indigo-500 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 border-transparent'
                  }`}
                >
                  <Terminal className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Console</span>
                </button>

                {(activeProject?.language !== 'python' || graphicsSession) && (
                  <button
                    onClick={() => setActiveTab('graphics')}
                    className={`flex items-center gap-1 px-2 h-full rounded-t-lg text-xs font-medium transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 border-b-2 ${
                      activeTab === 'graphics'
                        ? 'bg-[#101522] text-white border-indigo-500 font-semibold'
                        : 'text-slate-400 hover:text-slate-200 border-transparent'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span className="hidden sm:inline">Graphics</span>
                  </button>
                )}

                <button
                  onClick={() => setActiveTab('testcases')}
                  className={`flex items-center gap-1 px-2 h-full rounded-t-lg text-xs font-medium transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 border-b-2 ${
                    activeTab === 'testcases'
                      ? 'bg-[#101522] text-white border-indigo-500 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 border-transparent'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span>Tests</span>
                  <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                    {testCases.length}
                  </span>
                </button>

                <button
                  onClick={() => setActiveTab('stdin')}
                  className={`flex items-center gap-1 px-2 h-full rounded-t-lg text-xs font-medium transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 border-b-2 ${
                    activeTab === 'stdin'
                      ? 'bg-[#101522] text-white border-indigo-500 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 border-transparent'
                  }`}
                >
                  <span>STDIN</span>
                </button>

                {(activeProject?.language === 'python' || plots.length > 0) && (
                  <button
                    onClick={() => setActiveTab('plots')}
                    className={`${
                      activeTab === 'plots' ? 'flex' : 'hidden xl:flex'
                    } items-center gap-1 px-2 h-full rounded-t-lg text-xs font-medium transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 border-b-2 ${
                      activeTab === 'plots'
                        ? 'bg-[#101522] text-white border-indigo-500 font-semibold'
                        : 'text-slate-400 hover:text-slate-200 border-transparent'
                    }`}
                  >
                    <ImageIcon className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <span>Plots</span>
                    {plots.length > 0 && (
                      <span className="font-mono text-[11px] text-sky-400 tabular-nums">{plots.length}</span>
                    )}
                  </button>
                )}

                {(activeProject?.language === 'python' || dataframes.length > 0) && (
                  <button
                    onClick={() => setActiveTab('dataframes')}
                    className={`${
                      activeTab === 'dataframes' ? 'flex' : 'hidden xl:flex'
                    } items-center gap-1 px-2 h-full rounded-t-lg text-xs font-medium transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 border-b-2 ${
                      activeTab === 'dataframes'
                        ? 'bg-[#101522] text-white border-indigo-500 font-semibold'
                        : 'text-slate-400 hover:text-slate-200 border-transparent'
                    }`}
                  >
                    <TableIcon className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>Tables</span>
                    {dataframes.length > 0 && (
                      <span className="font-mono text-[11px] text-amber-400 tabular-nums">
                        {dataframes.length}
                      </span>
                    )}
                  </button>
                )}

                {/* Compact Overflow Menu for narrow screens so Plots & Tables never clip */}
                {(activeProject?.language === 'python' || plots.length > 0 || dataframes.length > 0) && (
                  <div ref={outputOverflowRef} className="relative xl:hidden h-full flex items-center shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowOutputOverflow((v) => !v)}
                      className={`flex items-center gap-1 px-1.5 h-7 rounded-md text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                        showOutputOverflow || (plots.length > 0 && activeTab !== 'plots') || (dataframes.length > 0 && activeTab !== 'dataframes')
                          ? 'bg-indigo-500/20 text-indigo-300'
                          : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
                      }`}
                      title="More output tabs (Plots, Tables)"
                      aria-label="More output tabs"
                      aria-expanded={showOutputOverflow}
                    >
                      <MoreHorizontal className="w-4 h-4" />
                      {(plots.length > 0 || dataframes.length > 0) && (
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                      )}
                    </button>
                    {showOutputOverflow && (
                      <div className="absolute left-0 top-full mt-1 w-44 rounded-xl bg-[#101522] border border-white/[0.12] shadow-2xl py-1 z-50 animate-popover">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('console');
                            setShowOutputOverflow(false);
                          }}
                          className={`w-full px-3 py-1.5 text-left text-xs flex items-center justify-between hover:bg-white/[0.06] cursor-pointer ${
                            activeTab === 'console' ? 'text-white font-semibold bg-white/[0.04]' : 'text-slate-300'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                            Console
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('testcases');
                            setShowOutputOverflow(false);
                          }}
                          className={`w-full px-3 py-1.5 text-left text-xs flex items-center justify-between hover:bg-white/[0.06] cursor-pointer ${
                            activeTab === 'testcases' ? 'text-white font-semibold bg-white/[0.04]' : 'text-slate-300'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400" />
                            Tests
                          </span>
                          <span className="font-mono text-[10px] text-slate-400 tabular-nums">{testCases.length}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('stdin');
                            setShowOutputOverflow(false);
                          }}
                          className={`w-full px-3 py-1.5 text-left text-xs flex items-center justify-between hover:bg-white/[0.06] cursor-pointer ${
                            activeTab === 'stdin' ? 'text-white font-semibold bg-white/[0.04]' : 'text-slate-300'
                          }`}
                        >
                          <span>STDIN</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('plots');
                            setShowOutputOverflow(false);
                          }}
                          className={`w-full px-3 py-1.5 text-left text-xs flex items-center justify-between hover:bg-white/[0.06] cursor-pointer ${
                            activeTab === 'plots' ? 'text-white font-semibold bg-white/[0.04]' : 'text-slate-300'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <ImageIcon className="w-3.5 h-3.5 text-sky-400" />
                            Plots
                          </span>
                          {plots.length > 0 && (
                            <span className="font-mono text-[10px] text-sky-400 tabular-nums">{plots.length}</span>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('dataframes');
                            setShowOutputOverflow(false);
                          }}
                          className={`w-full px-3 py-1.5 text-left text-xs flex items-center justify-between hover:bg-white/[0.06] cursor-pointer ${
                            activeTab === 'dataframes' ? 'text-white font-semibold bg-white/[0.04]' : 'text-slate-300'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <TableIcon className="w-3.5 h-3.5 text-amber-400" />
                            Tables
                          </span>
                          {dataframes.length > 0 && (
                            <span className="font-mono text-[10px] text-amber-400 tabular-nums">{dataframes.length}</span>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Console Utility Controls */}
              <div className="relative flex items-center gap-0.5 shrink-0">
                {executionTimeMs !== null && (
                  <button
                    type="button"
                    onClick={() => setShowRunDetails((v) => !v)}
                    className={`px-1.5 py-0.5 rounded text-[11px] font-medium transition cursor-pointer whitespace-nowrap ${
                      showRunDetails
                        ? 'bg-indigo-600/25 text-indigo-300'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                    }`}
                    title="Toggle execution timing & diagnostics"
                  >
                    Details
                  </button>
                )}
                {showRunDetails && executionTimeMs !== null && (
                  <div className="absolute right-0 top-full mt-1.5 w-56 rounded-xl bg-[#101522] border border-[#1F2A3E] shadow-xl p-2.5 z-40 text-[11px] font-mono text-slate-300 space-y-1">
                    {compileTimeMs !== null && compileTimeMs > 0 && (
                      <div className="flex justify-between">
                        <span className="text-slate-400 font-sans">Compile</span>
                        <span className="tabular-nums">{compileTimeMs} ms</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-sans">Execution</span>
                      <span className="tabular-nums">{executionTimeMs} ms</span>
                    </div>
                    {totalTimeMs !== null && (
                      <div className="flex justify-between">
                        <span className="text-slate-400 font-sans">Total</span>
                        <span className="tabular-nums">{totalTimeMs} ms</span>
                      </div>
                    )}
                    {exitCode !== null && (
                      <div className="flex justify-between">
                        <span className="text-slate-400 font-sans">Exit code</span>
                        <span className="tabular-nums">{exitCode}</span>
                      </div>
                    )}
                    {memoryKb !== null && (
                      <div className="flex justify-between">
                        <span className="text-slate-400 font-sans">Memory</span>
                        <span className="tabular-nums">{memoryKb} KB</span>
                      </div>
                    )}
                  </div>
                )}
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(`${stdout}${stderr ? '\n' + stderr : ''}`);
                    setCopiedOutput(true);
                    setTimeout(() => setCopiedOutput(false), 1500);
                  }}
                  title="Copy Console Output"
                  className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
                >
                  {copiedOutput ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  onClick={() => {
                    const combined = `${stdout}${stderr ? '\n' + stderr : ''}`;
                    if (!combined) return;
                    const blob = new Blob([combined], { type: 'text/plain;charset=utf-8' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `${(activeFile?.name || 'output').replace(/\.[^.]+$/, '')}_output.txt`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  disabled={!stdout && !stderr}
                  title="Download Console Output (.txt)"
                  className="p-1 rounded hover:bg-slate-800 disabled:opacity-40 text-slate-400 hover:text-white transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => {
                    setStdout('');
                    setStderr('');
                    setPlots([]);
                    setDataframes([]);
                    setCompileTimeMs(null);
                    setExecutionTimeMs(null);
                    setTotalTimeMs(null);
                    setExitCode(null);
                    setMemoryKb(null);
                    setErrorCategory(null);
                    setVerdict(null);
                    setGraphicsSession(null);
                    setIsGraphicsCompiling(false);
                    setJobState('idle');
                  }}
                  title="Clear Output"
                  className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() =>
                    setMaximizedPanel((m) => (m === 'output' ? 'none' : 'output'))
                  }
                  title={maximizedPanel === 'output' ? 'Restore Split Layout' : 'Maximize Output'}
                  className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
                >
                  {maximizedPanel === 'output' ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Active Output Body */}
            <div className="flex-1 overflow-y-auto p-3 font-mono text-xs select-text">
              {/* TAB 1: CONSOLE (With Convenient STDIN Dock, Verdict Header & Timing Breakdown) */}
              {activeTab === 'console' && (
                <div className="space-y-3 h-full flex flex-col">
                  {/* Quick Input (STDIN) & Expected Output Compare Toolbar */}
                  <div className="rounded-xl bg-[#101522] border border-[#1F2A3E] p-2.5 font-sans space-y-2 shrink-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setShowInlineStdin((v) => !v)}
                          className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition cursor-pointer ${
                            showInlineStdin || activeProject?.stdin.trim()
                              ? 'bg-blue-600/20 text-blue-300 border border-blue-500/30'
                              : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                          }`}
                        >
                          {showInlineStdin ? (
                            <ChevronDown className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5" />
                          )}
                          <span>Input (STDIN)</span>
                          {activeProject?.stdin.trim() && (
                            <span className="px-1.5 py-0.2 rounded bg-blue-500/30 text-[10px] font-mono text-blue-200">
                              {activeProject.stdin.trim().split('\n').length} line(s)
                            </span>
                          )}
                        </button>

                        <button
                          onClick={() => setShowQuickExpectedCompare((v) => !v)}
                          title="Compare program output with expected output for Accepted (AC) / Wrong Answer (WA) verdict"
                          className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition cursor-pointer ${
                            showQuickExpectedCompare
                              ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/30'
                              : 'bg-slate-800 hover:bg-slate-700 text-slate-400 border border-slate-700'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Compare Expected</span>
                        </button>
                      </div>

                      {showInlineStdin && (
                        <div className="flex flex-wrap items-center gap-1">
                          <select
                            value=""
                            onChange={(e) => {
                              const preset = STDIN_PRESETS.find((p) => p.label === e.target.value);
                              if (preset) updateStdin(preset.value);
                            }}
                            className="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-[11px] text-slate-300 focus:outline-none cursor-pointer"
                          >
                            <option value="">Input Presets...</option>
                            {STDIN_PRESETS.map((p) => (
                              <option key={p.label} value={p.label}>
                                {p.label}
                              </option>
                            ))}
                          </select>

                          <button
                            onClick={() => stdinFileInputRef.current?.click()}
                            title="Upload .txt or .in file into STDIN"
                            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-[11px] cursor-pointer"
                          >
                            .txt / .in
                          </button>

                          {activeProject?.stdin && (
                            <button
                              onClick={() => updateStdin('')}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white border border-slate-700 text-[11px] cursor-pointer"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {showInlineStdin && (
                      <div className="grid grid-cols-1 gap-2">
                        <textarea
                          value={activeProject?.stdin || ''}
                          onChange={(e) => updateStdin(e.target.value)}
                          rows={3}
                          placeholder="Paste or type program input (STDIN) here before pressing Run (supports multiline test cases)..."
                          className="w-full bg-slate-950/90 border border-slate-800 rounded-md p-2 font-mono text-xs text-slate-100 focus:outline-none focus:border-blue-500 resize-y"
                        />
                        {showQuickExpectedCompare && (
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[11px] text-slate-400">
                              <span>Expected Output (enables Accepted AC / Wrong Answer WA verdict):</span>
                              {quickExpectedOutput && (
                                <button
                                  onClick={() => setQuickExpectedOutput('')}
                                  className="text-slate-500 hover:text-slate-300 cursor-pointer"
                                >
                                  Clear
                                </button>
                              )}
                            </div>
                            <textarea
                              value={quickExpectedOutput}
                              onChange={(e) => setQuickExpectedOutput(e.target.value)}
                              rows={2}
                              placeholder="Paste expected output here to verify your solution..."
                              className="w-full bg-slate-950/90 border border-emerald-900/60 rounded-md p-2 font-mono text-xs text-emerald-100 focus:outline-none focus:border-emerald-500 resize-y"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {isRunning && (
                    <div className="flex items-center gap-2 text-blue-400 bg-blue-950/40 border border-blue-800/50 rounded-lg px-3 py-2 font-sans">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
                      <span>{statusMessage || 'Executing program...'}</span>
                    </div>
                  )}

                  {/* Codeforces-Style Execution Status & Measured Timing Breakdown Banner */}
                  {!isRunning && verdict && (
                    <div
                      className={`rounded-lg border px-3 py-2 font-sans flex flex-wrap items-center justify-between gap-2 ${
                        verdict === 'Accepted (AC)' || verdict === 'Successful Execution'
                          ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-300'
                          : verdict === 'Wrong Answer (WA)' ||
                            verdict === 'Time Limit Exceeded (TLE)' ||
                            verdict === 'Input Required' ||
                            verdict === 'Cancelled'
                          ? 'bg-amber-950/40 border-amber-800/60 text-amber-300'
                          : 'bg-rose-950/50 border-rose-800/70 text-rose-300'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {verdict === 'Accepted (AC)' || verdict === 'Successful Execution' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <AlertCircle className="w-4 h-4 shrink-0" />
                        )}
                        <span className="font-bold text-xs">{verdict}</span>
                        {exitCode !== null && (
                          <span className="text-[11px] font-mono opacity-80">
                            (Exit code: {exitCode})
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-mono tabular-nums text-slate-300">
                        {compileTimeMs !== null && (
                          <span>Compile: {compileTimeMs} ms</span>
                        )}
                        {executionTimeMs !== null && (
                          <span>
                            {compileTimeMs !== null ? '· ' : ''}Execution: {executionTimeMs} ms
                          </span>
                        )}
                        {totalTimeMs !== null && compileTimeMs !== null && compileTimeMs > 0 && (
                          <span>· Total: {totalTimeMs} ms</span>
                        )}
                        {memoryKb !== null && memoryKb > 0 && (
                          <span>
                            · Memory:{' '}
                            {memoryKb >= 1024
                              ? `${(memoryKb / 1024).toFixed(1)} MB`
                              : `${memoryKb} KB`}
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {!isRunning && !stdout && !stderr && !verdict && (
                    <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-500 py-8">
                      <Terminal className="w-8 h-8 mb-2 opacity-40" />
                      <p className="text-xs text-slate-400 font-sans">
                        Press <strong className="text-slate-200">Run Code</strong> or{' '}
                        <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[11px]">
                          Ctrl+Enter
                        </kbd>{' '}
                        to execute <span className="font-mono text-slate-300">{activeFile?.name}</span>
                      </p>
                    </div>
                  )}

                  {/* Standard Output (STDOUT) */}
                  {stdout && (
                    <div className="space-y-1">
                      <div className="text-[10px] font-sans uppercase tracking-wider text-slate-500 font-semibold">
                        Standard Output (STDOUT)
                      </div>
                      <pre className="whitespace-pre-wrap break-words text-slate-100 bg-slate-900/60 border border-slate-800/80 rounded-lg p-3 leading-relaxed font-mono">
                        {stdout}
                      </pre>
                    </div>
                  )}

                  {/* Quick Expected Output Comparison Diff when Wrong Answer (WA) */}
                  {!isRunning &&
                    verdict === 'Wrong Answer (WA)' &&
                    showQuickExpectedCompare &&
                    quickExpectedOutput.trim().length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-sans">
                        <div className="p-2.5 rounded-lg bg-rose-950/25 border border-rose-900/50">
                          <div className="text-[11px] font-semibold text-rose-300 mb-1">
                            Actual Output
                          </div>
                          <pre className="whitespace-pre-wrap break-words font-mono text-xs text-slate-200">
                            {stdout || '(empty)'}
                          </pre>
                        </div>
                        <div className="p-2.5 rounded-lg bg-emerald-950/25 border border-emerald-900/50">
                          <div className="text-[11px] font-semibold text-emerald-300 mb-1">
                            Expected Output
                          </div>
                          <pre className="whitespace-pre-wrap break-words font-mono text-xs text-emerald-200">
                            {quickExpectedOutput}
                          </pre>
                        </div>
                      </div>
                    )}

                  {/* Standard Error / Compiler Diagnostics (STDERR) */}
                  {stderr && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[10px] font-sans uppercase tracking-wider text-rose-400 font-semibold">
                        <span>Compiler / Runtime Diagnostics (STDERR)</span>
                        {errorDiagnostic.line && (
                          <span className="font-mono">Line {errorDiagnostic.line}</span>
                        )}
                      </div>
                      <pre className="whitespace-pre-wrap break-words text-rose-400 bg-rose-950/30 border border-rose-900/50 rounded-lg p-3 leading-relaxed font-mono">
                        {stderr}
                      </pre>
                      {(errorDiagnostic.line || errorDiagnostic.hint) && (
                        <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-2 font-sans text-xs text-slate-300">
                          <div className="flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                            <span>
                              {errorDiagnostic.hint || 'Diagnostic detected in your program.'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            {errorDiagnostic.line && (
                              <button
                                onClick={() => jumpToEditorLine(errorDiagnostic.line!)}
                                className="px-2.5 py-1 rounded bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 font-mono text-[11px] cursor-pointer whitespace-nowrap"
                              >
                                Jump to Line {errorDiagnostic.line}
                              </button>
                            )}
                            {/EOFError/i.test(stderr) && (
                              <button
                                onClick={() => setShowInlineStdin(true)}
                                className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-500 text-white font-medium text-[11px] cursor-pointer whitespace-nowrap"
                              >
                                Enter Input (STDIN)
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {plots.length > 0 && (
                    <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs font-sans text-blue-400">
                      <span>{plots.length} Matplotlib figure(s) captured.</span>
                      <button
                        onClick={() => setActiveTab('plots')}
                        className="underline hover:text-blue-300 cursor-pointer"
                      >
                        View in Plots tab →
                      </button>
                    </div>
                  )}

                  {dataframes.length > 0 && (
                    <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs font-sans text-amber-400">
                      <span>
                        {dataframes.length} pandas DataFrame(s) captured (
                        {dataframes.map((d) => `${d.name} [${d.rows}×${d.cols}]`).join(', ')}).
                      </span>
                      <button
                        onClick={() => setActiveTab('dataframes')}
                        className="underline hover:text-amber-300 cursor-pointer"
                      >
                        Explore interactive table →
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: CODEFORCES-STYLE MULTI-TESTCASE CHECKER */}
              {activeTab === 'testcases' && (
                <div className="space-y-3 font-sans h-full flex flex-col">
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/90 border border-slate-800 p-2.5 rounded-lg">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => handleRunTestCases()}
                        disabled={runningTestCases || isRunning}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold text-xs cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>
                          {runningTestCases
                            ? 'Running Test Cases...'
                            : `Run All (${testCases.length})`}
                        </span>
                      </button>

                      <button
                        onClick={() =>
                          setTestCases((prev) => [
                            ...prev,
                            {
                              id: `tc-${Date.now()}`,
                              name: `Test Case #${prev.length + 1}`,
                              input: activeProject?.stdin || '',
                              expectedOutput: '',
                            },
                          ])
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium cursor-pointer"
                      >
                        + Add Test Case
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={ignoreTrailingWhitespace}
                          onChange={(e) => setIgnoreTrailingWhitespace(e.target.checked)}
                          className="rounded border-slate-700"
                        />
                        <span>Ignore trailing whitespace</span>
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={floatToleranceEnabled}
                          onChange={(e) => setFloatToleranceEnabled(e.target.checked)}
                          className="rounded border-slate-700"
                        />
                        <span>Float tolerance (1e-5)</span>
                      </label>
                    </div>
                  </div>

                  <div className="space-y-3 overflow-y-auto pr-0.5">
                    {testCases.map((tc, idx) => (
                      <div
                        key={tc.id}
                        className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-xs text-slate-200">
                              Test Case #{idx + 1}
                            </span>
                            {tc.verdict && (
                              <span
                                className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                                  tc.verdict === 'Accepted (AC)'
                                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                    : tc.verdict === 'Wrong Answer (WA)'
                                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                }`}
                              >
                                {tc.verdict}
                              </span>
                            )}
                            {typeof tc.executionTimeMs === 'number' && (
                              <span className="text-[11px] font-mono text-slate-400">
                                {tc.compileTimeMs && tc.compileTimeMs > 0
                                  ? `Compile: ${tc.compileTimeMs}ms · Exec: ${tc.executionTimeMs}ms`
                                  : `Exec: ${tc.executionTimeMs}ms`}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => handleRunTestCases(tc.id)}
                              disabled={runningTestCases || isRunning}
                              className="px-2 py-1 rounded bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 text-[11px] font-medium cursor-pointer"
                            >
                              Run Case
                            </button>
                            {testCases.length > 1 && (
                              <button
                                onClick={() =>
                                  setTestCases((prev) => prev.filter((item) => item.id !== tc.id))
                                }
                                className="p-1 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 cursor-pointer"
                                title="Delete Test Case"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          <div>
                            <div className="text-[11px] text-slate-400 mb-1">Input (STDIN)</div>
                            <textarea
                              value={tc.input}
                              onChange={(e) =>
                                setTestCases((prev) =>
                                  prev.map((item) =>
                                    item.id === tc.id ? { ...item, input: e.target.value } : item
                                  )
                                )
                              }
                              rows={3}
                              placeholder="Enter test case input..."
                              className="w-full bg-slate-950 border border-slate-800 rounded-md p-2 font-mono text-xs text-slate-200 focus:outline-none focus:border-blue-500 resize-y"
                            />
                          </div>
                          <div>
                            <div className="text-[11px] text-slate-400 mb-1">Expected Output</div>
                            <textarea
                              value={tc.expectedOutput}
                              onChange={(e) =>
                                setTestCases((prev) =>
                                  prev.map((item) =>
                                    item.id === tc.id
                                      ? { ...item, expectedOutput: e.target.value }
                                      : item
                                  )
                                )
                              }
                              rows={3}
                              placeholder="Enter expected output..."
                              className="w-full bg-slate-950 border border-slate-800 rounded-md p-2 font-mono text-xs text-slate-200 focus:outline-none focus:border-blue-500 resize-y"
                            />
                          </div>
                        </div>

                        {(tc.actualOutput !== undefined || tc.error) && (
                          <div className="pt-1 border-t border-slate-800/80 space-y-1.5">
                            <div className="text-[11px] text-slate-400">Actual Output:</div>
                            <pre
                              className={`whitespace-pre-wrap break-words rounded-md p-2 font-mono text-xs border ${
                                tc.passed
                                  ? 'bg-emerald-950/20 border-emerald-900/50 text-emerald-200'
                                  : 'bg-rose-950/20 border-rose-900/50 text-rose-200'
                              }`}
                            >
                              {tc.actualOutput || tc.error || '(empty output)'}
                            </pre>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 3: MATPLOTLIB PLOTS */}
              {activeTab === 'plots' && (
                <div className="space-y-4 font-sans">
                  {plots.length === 0 ? (
                    <div className="text-center text-slate-500 py-12">
                      <ImageIcon className="w-8 h-8 mx-auto mb-2 opacity-40" />
                      <p className="text-xs text-slate-400">
                        Figures generated via <code className="text-slate-300">plt.show()</code> or{' '}
                        <code className="text-slate-300">plt.savefig()</code> will render here.
                      </p>
                    </div>
                  ) : (
                    plots.map((b64, idx) => (
                      <div
                        key={idx}
                        className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden"
                      >
                        <div className="px-3 py-1.5 bg-slate-800/70 flex items-center justify-between text-xs text-slate-300">
                          <span className="font-medium">Figure #{idx + 1}</span>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => setZoomedPlot(b64)}
                              className="flex items-center gap-1 px-2 py-0.5 rounded bg-slate-700 hover:bg-slate-600 text-slate-200 cursor-pointer"
                            >
                              <ZoomIn className="w-3 h-3" />
                              <span>Zoom</span>
                            </button>
                            <a
                              href={`data:image/png;base64,${b64}`}
                              download={`figure_${idx + 1}.png`}
                              className="flex items-center gap-1 px-2 py-0.5 rounded bg-blue-600 hover:bg-blue-500 text-white"
                            >
                              <Download className="w-3 h-3" />
                              <span>PNG</span>
                            </a>
                          </div>
                        </div>
                        <div className="p-3 bg-white flex items-center justify-center">
                          <img
                            src={`data:image/png;base64,${b64}`}
                            alt={`Matplotlib Figure ${idx + 1}`}
                            className="max-w-full h-auto rounded"
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* TAB 4: INTERACTIVE PANDAS DATAFRAMES */}
              {activeTab === 'dataframes' && (
                <div className="space-y-3 font-sans h-full flex flex-col">
                  {dataframes.length === 0 ? (
                    <div className="text-center text-slate-500 py-12">
                      <TableIcon className="w-8 h-8 mx-auto mb-2 opacity-40" />
                      <p className="text-xs text-slate-400">
                        Any <code className="text-slate-300">pandas.DataFrame</code> variable in your
                        Python script is automatically captured here for sorting, filtering, and CSV
                        export.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          {dataframes.map((df, idx) => (
                            <button
                              key={df.name}
                              onClick={() => {
                                setSelectedDfIndex(idx);
                                setDfSortColumn(null);
                              }}
                              className={`px-2.5 py-1 rounded-lg text-xs font-mono cursor-pointer ${
                                idx === selectedDfIndex
                                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 font-semibold'
                                  : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              {df.name} ({df.rows}×{df.cols})
                            </button>
                          ))}
                        </div>

                        {activeDataFrame && (
                          <div className="flex items-center gap-2">
                            <div className="relative">
                              <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
                              <input
                                type="text"
                                value={dfSearchQuery}
                                onChange={(e) => setDfSearchQuery(e.target.value)}
                                placeholder="Filter rows..."
                                className="pl-6 pr-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-blue-500 w-36"
                              />
                            </div>
                            <button
                              onClick={() => {
                                const blob = new Blob([activeDataFrame.csvContent], {
                                  type: 'text/csv;charset=utf-8',
                                });
                                const url = URL.createObjectURL(blob);
                                const a = document.createElement('a');
                                a.href = url;
                                a.download = `${activeDataFrame.name}.csv`;
                                a.click();
                                URL.revokeObjectURL(url);
                              }}
                              className="flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium cursor-pointer"
                            >
                              <Download className="w-3 h-3" />
                              <span>CSV</span>
                            </button>
                          </div>
                        )}
                      </div>

                      {activeDataFrame && (
                        <div className="flex-1 overflow-auto border border-slate-800 rounded-lg">
                          <table className="w-full text-left border-collapse text-xs font-mono tabular-nums">
                            <thead className="bg-slate-900 sticky top-0 z-10 border-b border-slate-800">
                              <tr>
                                <th className="py-2 px-2.5 text-slate-500 font-semibold border-r border-slate-800 w-12">
                                  #
                                </th>
                                {activeDataFrame.columns.map((col) => (
                                  <th
                                    key={col}
                                    onClick={() => {
                                      if (dfSortColumn === col) {
                                        setDfSortAsc((a) => !a);
                                      } else {
                                        setDfSortColumn(col);
                                        setDfSortAsc(true);
                                      }
                                    }}
                                    className="py-2 px-3 text-slate-200 font-semibold border-r border-slate-800 cursor-pointer hover:bg-slate-800/70 select-none whitespace-nowrap"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span>{col}</span>
                                      <ArrowUpDown className="w-3 h-3 text-slate-500" />
                                    </div>
                                    <div className="text-[10px] text-slate-500 font-normal">
                                      {activeDataFrame.dtypes?.[col] || ''}
                                    </div>
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/70">
                              {displayedDfRows.map((row, rIdx) => (
                                <tr key={rIdx} className="hover:bg-slate-800/40">
                                  <td className="py-1.5 px-2.5 text-slate-500 border-r border-slate-800">
                                    {row.__index__ ?? rIdx}
                                  </td>
                                  {activeDataFrame.columns.map((col) => {
                                    const val = row[col];
                                    const isNull = val === null || val === undefined;
                                    return (
                                      <td
                                        key={col}
                                        className="py-1.5 px-3 border-r border-slate-800/60 whitespace-nowrap"
                                      >
                                        {isNull ? (
                                          <span className="text-amber-400/80 italic">NaN</span>
                                        ) : (
                                          <span className="text-slate-200">{String(val)}</span>
                                        )}
                                      </td>
                                    );
                                  })}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* TAB 5: DEDICATED FULL-HEIGHT STANDARD INPUT (STDIN) */}
              {activeTab === 'stdin' && (
                <div className="space-y-2 h-full flex flex-col font-sans">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                    <div>
                      Provide line-by-line input values for <code className="text-slate-200">input()</code>,{' '}
                      <code className="text-slate-200">sys.stdin</code>, <code className="text-slate-200">std::cin</code>, or{' '}
                      <code className="text-slate-200">scanf()</code>:
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {STDIN_PRESETS.map((preset) => (
                        <button
                          key={preset.label}
                          onClick={() => updateStdin(preset.value)}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-[11px] cursor-pointer"
                        >
                          {preset.label}
                        </button>
                      ))}
                      <button
                        onClick={() => stdinFileInputRef.current?.click()}
                        title="Load Input File (.txt / .in)"
                        className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] cursor-pointer"
                      >
                        <Upload className="w-3 h-3 text-blue-400" />
                        <span>Load .txt / .in</span>
                      </button>
                      {activeProject?.stdin && (
                        <button
                          onClick={() => updateStdin('')}
                          title="Clear Input"
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white border border-slate-700 text-[11px] cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                  <textarea
                    value={activeProject?.stdin || ''}
                    onChange={(e) => updateStdin(e.target.value)}
                    placeholder="Enter each input value or test case on a new line..."
                    className="flex-1 w-full bg-slate-900 border border-slate-800 rounded-lg p-3 font-mono text-xs text-slate-100 focus:outline-none focus:border-blue-500 resize-none"
                  />
                </div>
              )}

              {/* TAB 6: INTERACTIVE OPENGL / GLUT GRAPHICS PREVIEW */}
              {activeTab === 'graphics' && (
                <div className="h-full min-h-[340px] flex flex-col">
                  <GraphicsPreviewPanel
                    session={graphicsSession}
                    isCompiling={isGraphicsCompiling}
                    onStdout={(txt) =>
                      setStdout((prev) => (prev.length > 350000 ? prev.slice(-300000) + txt : prev + txt))
                    }
                    onStderr={(txt) =>
                      setStderr((prev) => (prev.length > 350000 ? prev.slice(-300000) + txt : prev + txt))
                    }
                    onRestart={() => handleRunCode()}
                    onStop={() =>
                      setGraphicsSession((prev) => (prev ? { ...prev, isRunning: false } : null))
                    }
                    onOpenConsole={() => setActiveTab('console')}
                  />
                </div>
              )}
            </div>

            {/* Bottom Execution Status Bar (Measured Metrics) */}
            <div className="h-7 px-3 bg-[#0B0F1A] border-t border-[#1F2A3E] flex items-center justify-between text-[11px] text-slate-400 shrink-0">
              <div className="flex items-center gap-2 truncate">
                <span>Engine: {activeEngineUsed}</span>
                {runtimeInitMs !== null && activeProject?.language === 'python' && (
                  <span className="font-mono tabular-nums text-slate-500">
                    · Init {runtimeInitMs}ms
                  </span>
                )}
                {compileTimeMs !== null && executionTimeMs !== null && (
                  <span className="hidden sm:inline font-mono tabular-nums text-slate-400">
                    · Compile: {compileTimeMs}ms · Exec: {executionTimeMs}ms · Total:{' '}
                    {totalTimeMs ?? compileTimeMs + executionTimeMs}ms
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums">
                {verdict ? (
                  <span
                    className={
                      verdict === 'Accepted (AC)' || verdict === 'Successful Execution'
                        ? 'text-emerald-400 font-semibold'
                        : verdict === 'Cancelled' || verdict === 'Wrong Answer (WA)'
                        ? 'text-amber-400 font-semibold'
                        : 'text-rose-400 font-semibold'
                    }
                  >
                    {verdict}
                  </span>
                ) : (
                  <>
                    {jobState === 'completed' && (
                      <span className="text-emerald-400">Successful Execution</span>
                    )}
                    {jobState === 'failed' && (
                      <span className="text-rose-400">{errorCategory || 'Error'}</span>
                    )}
                    {jobState === 'cancelled' && (
                      <span className="text-amber-400">Cancelled</span>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* PACKAGE MANAGER & OFFLINE SETUP MODAL */}
      {showOfflineModal && (
        <div className="fixed inset-0 bg-black/65 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#101522] border border-white/[0.12] rounded-3xl max-w-4xl w-full max-h-[88vh] flex flex-col shadow-2xl overflow-hidden animate-modal">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-[#0B0F1A] border-b border-[#1F2A3E] flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">
                  Python Runtime, Package Manager & Offline Setup
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Pinned Pyodide {cacheStatus?.runtimeVersion || 'v0.26.4'} (CPython 3.12 WebAssembly) · Verified CacheStorage & IndexedDB Manifest
                </p>
              </div>
              <button
                onClick={() => setShowOfflineModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-700 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
              {/* 1. Automatic First-Run Setup Preferences */}
              <div className="space-y-2">
                <div className="font-semibold text-slate-200">
                  Automatic Setup Preference (Remembered Across Sessions)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {(
                    [
                      {
                        id: 'standard',
                        title: 'Standard Setup',
                        desc: 'Core Python 3.12 only (~11 MB). Scientific libraries load on demand when imported.',
                      },
                      {
                        id: 'datascience',
                        title: 'Data Science Setup',
                        desc: 'Core Python + NumPy, pandas, Matplotlib, and scikit-learn ready for offline use.',
                      },
                      {
                        id: 'complete',
                        title: 'Complete Offline Setup',
                        desc: 'Caches all 17 verified scientific, ML, Excel, and utility packages (~72 MB).',
                      },
                    ] as const
                  ).map((opt) => {
                    const active = setupMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        onClick={() => handleChangeSetupMode(opt.id)}
                        className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                          active
                            ? 'bg-blue-600/15 border-blue-500 text-white'
                            : 'bg-slate-800/60 border-slate-700/80 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between font-semibold mb-1">
                          <span>{opt.title}</span>
                          {active && <CheckCircle2 className="w-4 h-4 text-blue-400" />}
                        </div>
                        <p className="text-[11px] text-slate-400 leading-relaxed">{opt.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Verified Readiness Summary Strip */}
              <div className="p-3.5 rounded-xl bg-slate-800/70 border border-slate-700 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-slate-200 font-semibold">
                    Verified Local Availability Status
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-300">
                    <span>
                      Python Core:{' '}
                      <strong className={cacheStatus?.hasCore ? 'text-emerald-400' : 'text-amber-400'}>
                        {cacheStatus?.hasCore ? 'Ready' : 'Not Cached'}
                      </strong>
                    </span>
                    <span>·</span>
                    <span>
                      NumPy:{' '}
                      <strong
                        className={
                          cacheStatus?.packages['numpy'] ? 'text-emerald-400' : 'text-slate-400'
                        }
                      >
                        {cacheStatus?.packages['numpy'] ? 'Ready' : 'On Demand'}
                      </strong>
                    </span>
                    <span>·</span>
                    <span>
                      pandas:{' '}
                      <strong
                        className={
                          cacheStatus?.packages['pandas'] ? 'text-emerald-400' : 'text-slate-400'
                        }
                      >
                        {cacheStatus?.packages['pandas'] ? 'Ready' : 'On Demand'}
                      </strong>
                    </span>
                    <span>·</span>
                    <span>
                      Matplotlib:{' '}
                      <strong
                        className={
                          cacheStatus?.packages['matplotlib']
                            ? 'text-emerald-400'
                            : 'text-slate-400'
                        }
                      >
                        {cacheStatus?.packages['matplotlib'] ? 'Ready' : 'On Demand'}
                      </strong>
                    </span>
                    <span>·</span>
                    <span>
                      scikit-learn:{' '}
                      <strong
                        className={
                          cacheStatus?.packages['scikit-learn']
                            ? 'text-emerald-400'
                            : 'text-slate-400'
                        }
                      >
                        {cacheStatus?.packages['scikit-learn'] ? 'Ready' : 'On Demand'}
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    disabled={downloadingOffline || !isOnline}
                    onClick={() => handleDownloadOfflinePreset('core')}
                    className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 disabled:opacity-50 text-white font-medium cursor-pointer"
                  >
                    Cache Core Only
                  </button>
                  <button
                    disabled={downloadingOffline || !isOnline}
                    onClick={() => handleDownloadOfflinePreset('datascience')}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold cursor-pointer"
                  >
                    Cache Data Science Bundle
                  </button>
                  <button
                    disabled={downloadingOffline || !isOnline}
                    onClick={() => handleDownloadOfflinePreset('complete')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold cursor-pointer"
                  >
                    Cache All Offline Packages
                  </button>
                </div>
              </div>

              {/* Progress Bar if downloading */}
              {downloadProgress && (
                <div className="p-3 rounded-xl bg-blue-950/40 border border-blue-800/60 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-blue-300">
                    <span>{downloadProgress.label}</span>
                    <span className="font-mono tabular-nums">{downloadProgress.percent}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-500 transition-all duration-200"
                      style={{ width: `${downloadProgress.percent}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Custom Pure-Python Wheel Installer via micropip */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-800/40 border border-slate-800">
                <div className="space-y-0.5">
                  <div className="font-semibold text-slate-200">
                    Install Pure-Python Package Into Active Session (micropip)
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Standard-library modules (csv, json, math, os, re, datetime, pathlib, zipfile) are already built in.
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={customPipInput}
                    onChange={(e) => setCustomPipInput(e.target.value)}
                    placeholder="e.g. seaborn or tabulate"
                    className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-blue-500 w-48 font-mono"
                  />
                  <button
                    disabled={!customPipInput.trim() || Boolean(installingPkgId)}
                    onClick={() => handleLoadPackageIntoSession(customPipInput)}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold cursor-pointer"
                  >
                    {installingPkgId === customPipInput.trim() ? 'Loading...' : 'Load in Session'}
                  </button>
                </div>
              </div>

              {/* 3. Supported Package Catalog with Category Filter & Search */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1">
                    {(
                      [
                        'All',
                        'Numerical Computing',
                        'Data Analysis',
                        'Data Visualization',
                        'Machine Learning',
                        'Image Processing',
                        'File & Document',
                        'Utilities & Web',
                      ] as const
                    ).map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setPkgCategoryFilter(cat)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer transition ${
                          pkgCategoryFilter === cat
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={pkgSearchQuery}
                      onChange={(e) => setPkgSearchQuery(e.target.value)}
                      placeholder="Search packages..."
                      className="pl-8 pr-3 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white focus:outline-none focus:border-blue-500 w-48"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {filteredCatalogPackages.map((pkg) => {
                    const isCached = Boolean(cacheStatus?.packages[pkg.id]);
                    const isLoaded =
                      loadedSessionPackages.includes(pkg.id) ||
                      loadedSessionPackages.includes(pkg.importName);
                    const isBusy = installingPkgId === pkg.id;

                    return (
                      <div
                        key={pkg.id}
                        className="p-3 rounded-xl bg-slate-800/50 border border-slate-800 flex flex-col justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <div className="font-semibold text-slate-100">
                              {pkg.name}{' '}
                              <span className="font-mono text-[11px] text-slate-400">
                                v{pkg.version}
                              </span>
                            </div>
                            <span className="text-[11px] font-mono text-slate-400">
                              ~{pkg.sizeEstimateMb} MB
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {pkg.category} · <code className="text-slate-300">import {pkg.importName}</code>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                            {pkg.description}
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                          <div className="text-[11px]">
                            {isLoaded ? (
                              <span className="text-emerald-400 font-medium">
                                Loaded in Session
                              </span>
                            ) : isCached ? (
                              <span className="text-blue-400 font-medium">Cached Offline</span>
                            ) : (
                              <span className="text-slate-500">Available Online</span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            {!isLoaded && (
                              <button
                                disabled={isBusy}
                                onClick={() => handleLoadPackageIntoSession(pkg.id)}
                                className="px-2 py-1 rounded bg-slate-700 hover:bg-slate-600 text-slate-200 text-[11px] cursor-pointer"
                              >
                                {isBusy ? 'Loading...' : 'Load Now'}
                              </button>
                            )}
                            {!isCached ? (
                              <button
                                disabled={isBusy || !isOnline}
                                onClick={() => handleDownloadSinglePackage(pkg.id)}
                                className="px-2 py-1 rounded bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 text-[11px] cursor-pointer"
                              >
                                Cache Offline
                              </button>
                            ) : (
                              <button
                                onClick={() => handleRemoveCachedPkg(pkg.id)}
                                className="px-2 py-1 rounded bg-slate-800 hover:bg-rose-950/50 text-slate-400 hover:text-rose-300 text-[11px] cursor-pointer"
                              >
                                Remove Cache
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3 bg-slate-800/80 border-t border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <div>
                Cached Files: <strong className="text-slate-200 font-mono">{cacheStatus?.totalCachedFiles || 0}</strong>
                {cacheStatus?.storageQuota && (
                  <span>
                    {' '}
                    · Browser Storage Used:{' '}
                    <strong className="text-slate-200 font-mono">
                      {(cacheStatus.storageQuota.usageBytes / (1024 * 1024)).toFixed(1)} MB
                    </strong>
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={async () => {
                    await clearCompilerCache();
                    await refreshCacheStatus();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/60 text-slate-300 hover:text-rose-300 border border-slate-700 cursor-pointer"
                >
                  Clear All Cached Binaries
                </button>
                <button
                  onClick={() => setShowOfflineModal(false)}
                  className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* NEW FILE MODAL */}
      {newFileModalOpen && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl p-4 w-full max-w-sm space-y-3">
            <div className="text-sm font-bold text-white">Create New File</div>
            <input
              type="text"
              value={newFileNameInput}
              onChange={(e) => setNewFileNameInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreateNewFile();
              }}
              placeholder={
                activeProject?.language === 'python'
                  ? 'e.g. script.py or data.csv'
                  : 'e.g. solution.cpp'
              }
              autoFocus
              className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white font-mono focus:outline-none focus:border-blue-500"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setNewFileModalOpen(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateNewFile}
                className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PLOT LIGHTBOX ZOOM MODAL */}
      {zoomedPlot && (
        <div
          onClick={() => setZoomedPlot(null)}
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-xl p-4 max-w-4xl max-h-[90vh] overflow-auto relative"
          >
            <button
              onClick={() => setZoomedPlot(null)}
              className="absolute top-2 right-2 p-1.5 rounded-lg bg-slate-900 text-white hover:bg-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={`data:image/png;base64,${zoomedPlot}`}
              alt="Zoomed Matplotlib Plot"
              className="max-w-full h-auto"
            />
          </div>
        </div>
      )}

      {/* CLASSROOM & CODING ASSESSMENT MODAL */}
      {showClassroomModal && (
        <div className="fixed inset-0 bg-black/65 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#101522] border border-white/[0.12] rounded-3xl max-w-3xl w-full max-h-[88vh] flex flex-col shadow-2xl overflow-hidden text-xs animate-modal">
            {/* Header */}
            <div className="px-6 py-4 bg-[#0B0F1A] border-b border-[#1F2A3E] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <GraduationCap className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Classroom Exercises & Coding Assessments
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Share exercises via link or run server-verified coding assignments with auto-grading
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowClassroomModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-700 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Mode Switcher */}
            <div className="px-5 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setClassroomTab('student')}
                  className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer transition ${
                    classroomTab === 'student'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Student Workspace & Submit
                </button>
                <button
                  onClick={() => setClassroomTab('teacher')}
                  className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer transition ${
                    classroomTab === 'teacher'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Teacher: Create & View Submissions
                </button>
              </div>

              <button
                onClick={handleCopyExerciseShareLink}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 font-medium cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{copiedShareLink ? 'Copied Link!' : 'Share Current Code as Exercise Link'}</span>
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {classroomTab === 'student' ? (
                <div className="space-y-4">
                  {/* Lookup Assignment by ID */}
                  <div className="p-3.5 rounded-xl bg-slate-800/50 border border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="font-semibold text-slate-200">Load Classroom Assignment</div>
                      <div className="text-[11px] text-slate-400">
                        Enter the Assignment ID shared by your teacher (e.g. <code className="text-slate-300">asgn-...</code>)
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={assignmentLookupId}
                        onChange={(e) => setAssignmentLookupId(e.target.value)}
                        placeholder="asgn-..."
                        className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono w-48 focus:outline-none focus:border-blue-500"
                      />
                      <button
                        onClick={() => handleLoadAssignmentById(assignmentLookupId)}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold cursor-pointer"
                      >
                        Load Assignment
                      </button>
                    </div>
                  </div>

                  {submissionError && (
                    <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-800/60 text-rose-300">
                      {submissionError}
                    </div>
                  )}

                  {activeAssignment ? (
                    <div className="space-y-4">
                      <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700 space-y-2">
                        <div className="flex items-center justify-between">
                          <h4 className="text-sm font-bold text-white">{activeAssignment.title}</h4>
                          <span className="font-mono text-[11px] text-amber-400">
                            Language: {activeAssignment.language.toUpperCase()} · {activeAssignment.totalTestCasesCount} Test Case(s)
                          </span>
                        </div>
                        {activeAssignment.description && (
                          <p className="text-slate-300 whitespace-pre-wrap leading-relaxed">
                            {activeAssignment.description}
                          </p>
                        )}
                        {(activeAssignment.sampleInput || activeAssignment.sampleOutput) && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                            <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                              <div className="text-[11px] text-slate-400 mb-1">Sample Input</div>
                              <pre className="font-mono text-slate-200 whitespace-pre-wrap">
                                {activeAssignment.sampleInput || '(none)'}
                              </pre>
                            </div>
                            <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                              <div className="text-[11px] text-slate-400 mb-1">Expected Output</div>
                              <pre className="font-mono text-emerald-300 whitespace-pre-wrap">
                                {activeAssignment.sampleOutput || '(none)'}
                              </pre>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Student Submission Form */}
                      <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-800 space-y-3">
                        <div className="font-semibold text-slate-200">
                          Submit Current Editor Code ({activeFile?.name})
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] text-slate-400 mb-1">
                              Student Name *
                            </label>
                            <input
                              type="text"
                              value={studentName}
                              onChange={(e) => setStudentName(e.target.value)}
                              placeholder="Your full name"
                              className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-400 mb-1">
                              Student / Roll ID (Optional)
                            </label>
                            <input
                              type="text"
                              value={studentIdInput}
                              onChange={(e) => setStudentIdInput(e.target.value)}
                              placeholder="e.g. 2026-CS-104"
                              className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
                            />
                          </div>
                        </div>
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[11px] text-slate-400">
                            Submissions are verified and graded on the server before confirmation.
                          </span>
                          <button
                            disabled={submittingSolution}
                            onClick={handleStudentSubmitAssignment}
                            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold cursor-pointer"
                          >
                            {submittingSolution ? 'Grading & Submitting...' : 'Submit Solution'}
                          </button>
                        </div>
                      </div>

                      {/* Verified Server Submission Receipt */}
                      {submissionReceipt && (
                        <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-700/60 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-emerald-300">
                              Submission Confirmed (Receipt #{submissionReceipt.submissionId})
                            </span>
                            <span className="font-mono font-bold text-white">
                              Score: {submissionReceipt.passedCount}/{submissionReceipt.totalCount} (
                              {submissionReceipt.scorePercent}%)
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-300">
                            Status: <strong className="uppercase">{submissionReceipt.status}</strong> · Recorded at{' '}
                            {new Date(submissionReceipt.submittedAt).toLocaleTimeString()}
                          </div>
                          {Array.isArray(submissionReceipt.testResults) && (
                            <div className="space-y-1.5 pt-2">
                              {submissionReceipt.testResults.map((tr: any, idx: number) => (
                                <div
                                  key={tr.testCaseId || idx}
                                  className="px-3 py-1.5 rounded bg-slate-900/90 border border-slate-800 flex items-center justify-between font-mono text-[11px]"
                                >
                                  <span>
                                    Test Case #{idx + 1} {tr.isHidden ? '(Hidden Grading Case)' : '(Sample Case)'}
                                  </span>
                                  <span className={tr.passed ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                                    {tr.passed ? 'PASSED' : 'FAILED'} ({tr.executionTimeMs}ms)
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center text-slate-500 py-8">
                      No classroom assignment loaded. Enter an Assignment ID above, or switch to the Teacher tab to create one.
                    </div>
                  )}
                </div>
              ) : (
                /* TEACHER TAB: Create Assignment & View Submissions */
                <div className="space-y-5">
                  <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-800 space-y-3">
                    <div className="font-semibold text-white">
                      Create New Classroom Coding Assignment
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] text-slate-400 mb-1">Question Title *</label>
                        <input
                          type="text"
                          value={teacherTitle}
                          onChange={(e) => setTeacherTitle(e.target.value)}
                          placeholder="e.g. Lab 1: Sum of Array Elements"
                          className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Language</label>
                        <select
                          value={teacherLang}
                          onChange={(e) => {
                            const l = e.target.value as CompilerLanguage;
                            setTeacherLang(l);
                            setTeacherStarterCode(MINIMAL_HELLO_WORLD[l]);
                          }}
                          className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
                        >
                          <option value="python">Python 3.12</option>
                          <option value="cpp">C++20</option>
                          <option value="c">C17</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        Problem Description & Instructions
                      </label>
                      <textarea
                        rows={2}
                        value={teacherDesc}
                        onChange={(e) => setTeacherDesc(e.target.value)}
                        placeholder="Write clear instructions for students..."
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">
                          Visible Sample Input (STDIN)
                        </label>
                        <textarea
                          rows={2}
                          value={teacherSampleIn}
                          onChange={(e) => setTeacherSampleIn(e.target.value)}
                          placeholder="e.g. 5&#10;10 20 30 40 50"
                          className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">
                          Visible Sample Expected Output
                        </label>
                        <textarea
                          rows={2}
                          value={teacherSampleOut}
                          onChange={(e) => setTeacherSampleOut(e.target.value)}
                          placeholder="e.g. 150"
                          className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">
                          Hidden Grading Test Input (Optional — hidden from students)
                        </label>
                        <textarea
                          rows={2}
                          value={teacherHiddenIn}
                          onChange={(e) => setTeacherHiddenIn(e.target.value)}
                          placeholder="Hidden input..."
                          className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">
                          Hidden Grading Expected Output (Optional)
                        </label>
                        <textarea
                          rows={2}
                          value={teacherHiddenOut}
                          onChange={(e) => setTeacherHiddenOut(e.target.value)}
                          placeholder="Hidden expected output..."
                          className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-slate-400">{teacherStatusMsg}</span>
                      <button
                        onClick={handleTeacherCreateAssignment}
                        className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold cursor-pointer"
                      >
                        Create Assignment Link
                      </button>
                    </div>

                    {createdAssignmentInfo && (
                      <div className="p-3 rounded-xl bg-blue-950/40 border border-blue-800/60 space-y-1.5 font-mono text-[11px]">
                        <div className="flex items-center justify-between text-blue-200">
                          <span>
                            Student Assignment ID: <strong>{createdAssignmentInfo.assignmentId}</strong>
                          </span>
                          <button
                            onClick={() => {
                              const url = `${window.location.origin}/compiler?assignment=${createdAssignmentInfo.assignmentId}`;
                              navigator.clipboard.writeText(url);
                              setTeacherStatusMsg('Student assignment link copied!');
                            }}
                            className="px-2 py-0.5 rounded bg-blue-600 text-white font-sans cursor-pointer"
                          >
                            Copy Student Link
                          </button>
                        </div>
                        <div className="text-amber-300">
                          Teacher Access Key (Save this to view submissions):{' '}
                          <strong>{createdAssignmentInfo.teacherKey}</strong>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Teacher Submissions Viewer */}
                  <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-800 space-y-3">
                    <div className="font-semibold text-white">View Student Submissions & Results</div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={teacherReviewAsgnId}
                        onChange={(e) => setTeacherReviewAsgnId(e.target.value)}
                        placeholder="Assignment ID (asgn-...)"
                        className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono w-48"
                      />
                      <input
                        type="text"
                        value={teacherReviewKey}
                        onChange={(e) => setTeacherReviewKey(e.target.value)}
                        placeholder="Teacher Key (tkey-...)"
                        className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono w-48"
                      />
                      <button
                        onClick={handleTeacherFetchSubmissions}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
                      >
                        Load Submissions
                      </button>
                    </div>

                    {teacherSubmissionsList && (
                      <div className="space-y-2 pt-2">
                        {teacherSubmissionsList.length === 0 ? (
                          <div className="text-slate-400 py-4 text-center">
                            No submissions received yet for this assignment.
                          </div>
                        ) : (
                          teacherSubmissionsList.map((sub: any) => (
                            <div
                              key={sub.submissionId}
                              className="p-3 rounded-lg bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-2"
                            >
                              <div>
                                <div className="font-semibold text-white">
                                  {sub.studentName}{' '}
                                  {sub.studentId && (
                                    <span className="text-slate-400 font-mono">({sub.studentId})</span>
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-400">
                                  {new Date(sub.submittedAt).toLocaleTimeString()} · {sub.language.toUpperCase()} · Status:{' '}
                                  <span className="uppercase text-slate-200">{sub.status}</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="font-mono font-bold text-emerald-400">
                                  {sub.passedCount}/{sub.totalCount} ({sub.scorePercent}%)
                                </span>
                                <button
                                  onClick={() => {
                                    updateActiveFileContent(sub.code);
                                    setShowClassroomModal(false);
                                  }}
                                  className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-blue-300 border border-slate-700 cursor-pointer"
                                >
                                  Inspect Code in Editor
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CompilerTool;
