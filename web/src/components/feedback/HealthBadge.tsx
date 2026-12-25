export interface HealthBadgeProps {
  online: boolean;
  checking?: boolean;
  onRecheck: () => void;
}

export function HealthBadge(props: HealthBadgeProps) {
  const { online, onRecheck } = props;
  return (
    <div className="inline-flex items-center gap-2" data-testid="health-badge" data-online={online ? 'true' : 'false'}>
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${online ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-700'}`}
        role="status"
        aria-label={online ? '后端已连接' : '后端离线'}
      >
        <span className={`h-2 w-2 rounded-full ${online ? 'bg-emerald-500' : 'bg-red-500'}`} data-testid="health-dot" aria-hidden="true" />
        <span id="health-label">{online ? '后端已连接' : '后端离线'}</span>
      </span>
      <button
        type="button"
        data-role="recheck-health"
        onClick={() => onRecheck()}
        className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
      >
        重新检测
      </button>
    </div>
  );
}
