import { Component, useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { sessionReducer, createInitialSessionState } from './state/sessionReducer';
import type { SessionAction } from './state/sessionReducer';
import { createSessionController } from './state/sessionController';
import type { SessionController, UiFocusHint } from './state/sessionController';
import { loadPrefs, markPrefsResetNoticeShown } from './state/prefs';
import type { StorageLike } from './state/prefs';
import { SessionContext } from './state/sessionContext';
import type { SessionContextValue } from './state/sessionContext';
import { httpAdapter } from './api/httpAdapter';
import { PREFS_RESET_NOTICE_TEXT } from './core/constants';
import { WorkbenchPage } from './views/WorkbenchPage';

function safeGetLocalStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  } catch {
    // 隐私模式 localStorage 不可用时返回 null，仅内存会话
  }
  return null;
}

function focusByIdLater(id: string, selectText = false): void {
  if (typeof window === 'undefined') return;
  window.setTimeout(() => {
    const el = document.getElementById(id) as HTMLInputElement | HTMLSelectElement | null;
    if (!el) return;
    el.focus();
    if (selectText && el instanceof HTMLInputElement) {
      try {
        el.select();
      } catch {
        // 非文本输入不支持 select 时忽略
      }
    }
  }, 0);
}

function handleUiHint(hint: UiFocusHint): void {
  switch (hint) {
    case 'focus-url':
      focusByIdLater('url-input', true);
      break;
    case 'focus-charset':
      focusByIdLater('url-charset-select');
      break;
    case 'focus-private-option':
      focusByIdLater('allow-private-checkbox');
      break;
    case 'focus-file':
      focusByIdLater('save-guide-box');
      break;
    case 'focus-custom-css':
      focusByIdLater('custom-css-selectors');
      break;
    case 'open-image-help':
      focusByIdLater('image-help-btn');
      break;
    case 'focus-invalid-field':
      focusByIdLater('url-input', true);
      break;
    default:
      break;
  }
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 32, fontFamily: 'sans-serif' }}>
          <h1>页面渲染出现异常</h1>
          <p>工作台遇到未预期的渲染错误。您可以刷新页面恢复，已载入的输入内容不会被上传到任何外部服务。</p>
          <button type="button" onClick={() => window.location.reload()}>
            刷新页面
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function App() {
  const [state, baseDispatch] = useReducer(sessionReducer, undefined, () => createInitialSessionState());
  const stateRef = useRef(state);
  stateRef.current = state;
  // Bug-006：控制器在 dispatch 后同一同步 tick 内立即 getState() 触发重算，须同步推进镜像 ref 供 getState 读取（sessionReducer 为纯函数）
  const dispatch = useCallback((action: SessionAction) => {
    stateRef.current = sessionReducer(stateRef.current, action);
    baseDispatch(action);
  }, []);

  const [resetNotice, setResetNotice] = useState<string | null>(null);

  // 默认注入真实 httpAdapter（对接后端 /api/v1），实例构造无副作用，timer/请求只在方法调用与 effect 中启动
  const [controller] = useState<SessionController>(() =>
    createSessionController(dispatch, {
      api: httpAdapter,
      getState: () => stateRef.current,
      prefsStorage: safeGetLocalStorage(),
      onUiHint: handleUiHint,
    }),
  );

  useEffect(() => {
    const storage = safeGetLocalStorage();
    const res = loadPrefs(storage);
    dispatch({ type: 'prefsLoaded', prefs: res.prefs });
    if (res.wasReset) {
      setResetNotice(PREFS_RESET_NOTICE_TEXT);
      markPrefsResetNoticeShown();
    }
    controller.startHealthPolling();
    return () => {
      controller.dispose();
    };
  }, [controller, dispatch]);

  useEffect(() => {
    if (!resetNotice) return;
    const timer = window.setTimeout(() => setResetNotice(null), 6000);
    return () => window.clearTimeout(timer);
  }, [resetNotice]);

  const dismissResetNotice = useCallback(() => setResetNotice(null), []);

  const contextValue = useMemo<SessionContextValue>(
    () => ({
      state,
      controller,
      resetNotice,
      dismissResetNotice,
    }),
    [state, controller, resetNotice, dismissResetNotice],
  );

  return (
    <SessionContext.Provider value={contextValue}>
      <ErrorBoundary>
        <WorkbenchPage />
      </ErrorBoundary>
    </SessionContext.Provider>
  );
}

export default App;
