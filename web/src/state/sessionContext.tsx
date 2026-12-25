import { createContext, useContext } from 'react';
import type { SessionController } from './sessionController';
import type { SessionState } from './sessionReducer';

export interface SessionContextValue {
  state: SessionState;
  controller: SessionController;
  resetNotice: string | null;
  dismissResetNotice: () => void;
}

export const SessionContext = createContext<SessionContextValue | null>(null);

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession 必须在 SessionContext.Provider 内使用');
  return ctx;
}
