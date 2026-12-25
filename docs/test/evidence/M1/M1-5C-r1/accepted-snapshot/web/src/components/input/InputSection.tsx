import * as RadioGroup from '@radix-ui/react-radio-group';
import { Code2, FileText, Link2 } from 'lucide-react';
import { handleRadioArrowKey } from '../toolbar/ConfigToolbar';
import { FileInputPanel } from './FileInputPanel';
import type { LoadedFileSummary } from './FileInputPanel';
import { PasteInputPanel } from './PasteInputPanel';
import { UrlInputPanel } from './UrlInputPanel';

export type InputTabKey = 'url' | 'file' | 'paste';

export interface InputSectionProps {
  activeTab: InputTabKey;
  onTabChange: (tab: InputTabKey) => void;
  backendOnline?: boolean;
  isLoading?: boolean;
  allowPrivate?: boolean;
  onAllowPrivateChange?: (next: boolean) => void;
  onSubmitUrl: (url: string, forcedCharset: string | null, allowPrivate: boolean) => void;
  onCancelLoad?: () => void;
  onSubmitFile: (file: File, forcedCharset: string | null, allowPrivate?: boolean) => void;
  onSubmitPaste: (html: string, baseUrl?: string) => void;
  saveGuideExpanded?: boolean;
  onSaveGuideExpandedChange?: (expanded: boolean) => void;
  loadedFile?: LoadedFileSummary | null;
  onClearLoadedFile?: () => void;
  initialUrl?: string;
}

const TAB_ITEMS: Array<{ tab: InputTabKey; label: string; hint: string; Icon: typeof Link2 }> = [
  { tab: 'url', label: 'URL 链接', hint: '安全静态抓取 · 默认不访问内网', Icon: Link2 },
  { tab: 'file', label: '网页文件', hint: '本地网页文件解析 · 支持 MHTML / ZIP / HTML', Icon: FileText },
  { tab: 'paste', label: '粘贴 HTML', hint: '纯前端本地转换 · 后端离线也可用', Icon: Code2 },
];

/**
 * 三输入分段容器：Radix RadioGroup 键盘可切（同时带 aria-selected 与原型 .input-tab 样式），整合三输入面板与离线禁用态。
 */
export function InputSection(props: InputSectionProps) {
  const {
    activeTab,
    onTabChange,
    backendOnline = true,
    isLoading = false,
    allowPrivate = false,
    onAllowPrivateChange = () => {},
    onSubmitUrl,
    onCancelLoad = () => {},
    onSubmitFile,
    onSubmitPaste,
    saveGuideExpanded = false,
    onSaveGuideExpandedChange,
    loadedFile = null,
    onClearLoadedFile,
    initialUrl,
  } = props;

  const activeMeta = TAB_ITEMS.find((t) => t.tab === activeTab) || TAB_ITEMS[0];

  return (
    <div data-testid="input-section">
      <RadioGroup.Root
        className="input-tabs"
        role="radiogroup"
        aria-label="输入方式"
        value={activeTab}
        onValueChange={(next) => {
          if (next === 'url' || next === 'file' || next === 'paste') onTabChange(next);
        }}
        onKeyDown={(e) =>
          handleRadioArrowKey(
            e,
            TAB_ITEMS.map((t) => t.tab),
            activeTab,
            onTabChange,
          )
        }
        style={{ flexWrap: 'nowrap', whiteSpace: 'nowrap', alignItems: 'stretch' }}
      >
        {TAB_ITEMS.map(({ tab, label, Icon }) => (
          <RadioGroup.Item
            key={tab}
            value={tab}
            className="input-tab"
            data-value={tab}
            data-input-tab={tab}
            aria-selected={activeTab === tab ? 'true' : 'false'}
          >
            <Icon className="icon" aria-hidden="true" style={{ width: 16, height: 16 }} />
            {label}
          </RadioGroup.Item>
        ))}
        <div className="input-tab-side">{activeMeta.hint}</div>
      </RadioGroup.Root>

      <div className="input-panel-body" role="tabpanel" data-input-panel={activeTab}>
        {activeTab === 'url' ? (
          <UrlInputPanel
            isLoading={isLoading}
            allowPrivate={allowPrivate}
            onAllowPrivateChange={onAllowPrivateChange}
            onSubmit={onSubmitUrl}
            onCancel={onCancelLoad}
            initialUrl={initialUrl}
            backendOnline={backendOnline}
          />
        ) : null}

        {activeTab === 'file' ? (
          <FileInputPanel
            isLoading={isLoading}
            backendOnline={backendOnline}
            saveGuideExpanded={saveGuideExpanded}
            allowPrivate={allowPrivate}
            loadedFile={loadedFile}
            onSubmitFile={onSubmitFile}
            onClearFile={onClearLoadedFile}
            onSaveGuideExpandedChange={onSaveGuideExpandedChange}
          />
        ) : null}

        {activeTab === 'paste' ? <PasteInputPanel isLoading={isLoading} onSubmitPaste={onSubmitPaste} /> : null}
      </div>
    </div>
  );
}
