import type { QualityWarningAction, UiRecoveryActionKey, UiWarningView } from '../../types/models';
import { WarningSummary } from './WarningSummary';

export interface AlertStackProps {
  warnings: UiWarningView[];
  backendOnline: boolean;
  onDismiss: (key: string) => void;
  onQualityAction: (action: QualityWarningAction) => void;
  onRecoveryAction: (key: UiRecoveryActionKey) => void;
  onRecheckHealth: () => void;
  imageCancelledMessage?: string | null;
  onRetryIncompleteImages?: () => void;
}

/**
 * 工作台警告栈容器（T-029 起内部统一委托给 WarningSummary 实现按 code 合并、原型 .alert 视觉与动作分发）。
 */
export function AlertStack(props: AlertStackProps) {
  return (
    <div data-testid="alert-stack">
      <WarningSummary
        warnings={props.warnings}
        backendOnline={props.backendOnline}
        onDismiss={props.onDismiss}
        onQualityAction={props.onQualityAction}
        onRecoveryAction={props.onRecoveryAction}
        onRecheckHealth={props.onRecheckHealth}
        imageCancelledMessage={props.imageCancelledMessage}
        onRetryIncompleteImages={props.onRetryIncompleteImages}
      />
    </div>
  );
}
