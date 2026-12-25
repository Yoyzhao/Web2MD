export interface HealthBadgeProps {
  online: boolean;
  checking?: boolean;
  onRecheck: () => void;
}

export function HealthBadge(props: HealthBadgeProps) {
  const { online, onRecheck, checking = false } = props;
  return (
    <div className="flex items-center" data-testid="health-badge" data-online={online ? 'true' : 'false'}>
      <button
        type="button"
        data-role="recheck-health"
        className={`health-btn${online ? '' : ' is-offline'}`}
        aria-label={online ? '后端已连接' : '后端离线'}
        title="点击重新检测后端连接状态"
        onClick={onRecheck}
      >
        <span className="dot" data-testid="health-dot" aria-hidden="true" />
        <span id="health-label">{online ? (checking ? '检测中…' : '后端已连接') : '后端离线'}</span>
      </button>
    </div>
  );
}
