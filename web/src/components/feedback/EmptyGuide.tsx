import { ArrowRight, Code2, FileText, Link2, ShieldCheck } from 'lucide-react';
import type { SampleDefinition } from '../../core/samples';
import { BUILTIN_SAMPLES } from '../../core/samples';

export interface EmptyGuideProps {
  samples?: readonly SampleDefinition[];
  onSelectSample: (sample: SampleDefinition) => void;
  onSwitchInputTab?: (tab: 'url' | 'file' | 'paste') => void;
}

const SAMPLE_TAGS = ['代码与表格', '任务与引用', '去噪与三色对照', '公式、Tab 与媒体'];

function SampleThumb({ index }: { index: number }) {
  if (index === 1) {
    return (
      <div className="sc-thumb">
        <div className="sc-browser">
          <div className="sc-browser-bar"><i /><i /><i /></div>
          <div className="sc-page">
            <div className="sc-bar dark" style={{ width: '50%' }} />
            <div className="sc-task"><i className="sc-check" /><div className="sc-bar" style={{ width: '75%' }} /></div>
            <div className="sc-task"><i className="sc-check" style={{ background: '#fff', border: '1px solid #94A3B8' }} /><div className="sc-bar" style={{ width: '62%' }} /></div>
            <div className="sc-quote"><div className="sc-bar" style={{ width: '85%' }} /><div className="sc-bar" style={{ width: '60%' }} /></div>
          </div>
        </div>
      </div>
    );
  }
  if (index === 2) {
    return (
      <div className="sc-thumb">
        <div className="sc-browser">
          <div className="sc-browser-bar"><i /><i /><i /></div>
          <div className="sc-page">
            <div className="sc-denoise-layout">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div className="sc-bar dark" style={{ width: '85%' }} />
                <div className="sc-bar" style={{ width: '100%' }} />
                <div className="sc-bar" style={{ width: '92%' }} />
                <div className="sc-ad-block" style={{ position: 'relative' }}><span className="sc-mini-tag">排除</span></div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div className="sc-grey-block" />
                <div className="sc-grey-block" style={{ height: 18 }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
  if (index === 3) {
    return (
      <div className="sc-thumb">
        <div className="sc-browser">
          <div className="sc-browser-bar"><i /><i /><i /></div>
          <div className="sc-page">
            <div className="sc-tabs"><b className="on">Windows</b><b>macOS</b><b>Linux</b></div>
            <div className="sc-math">E = mc² + ∑ xᵢ</div>
            <div className="sc-bar" style={{ width: '88%' }} />
            <div className="sc-bar" style={{ width: '70%' }} />
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="sc-thumb">
      <div className="sc-browser">
        <div className="sc-browser-bar"><i /><i /><i /></div>
        <div className="sc-page">
          <div className="sc-bar dark" />
          <div className="sc-code"><i /><i className="g" /><i className="y" /><i /><i className="g" /></div>
          <div className="sc-table"><span className="h" /><span className="h" /><span /><span /><span /><span /></div>
        </div>
      </div>
    </div>
  );
}

/**
 * 空态引导（对齐原型 welcome-workspace 画廊）：三种输入方式说明 + 4 个零外网内置示例卡片。
 */
export function EmptyGuide(props: EmptyGuideProps) {
  const { samples = BUILTIN_SAMPLES, onSelectSample, onSwitchInputTab } = props;

  return (
    <section className="welcome-workspace" aria-label="开始转换与内置示例" data-testid="empty-sample-guide">
      <div className="welcome-inner">
        <span className="welcome-kicker">
          <ShieldCheck className="icon icon-sm" aria-hidden="true" />
          本地转换 · 内容不出本机
        </span>
        <h2 className="welcome-title">从一个示例场景开始，或直接在上方输入网页</h2>
        <p className="welcome-subtitle">
          支持在线 URL 抓取、浏览器另存的 <code>.mhtml / .zip</code> 文件导入，以及粘贴 HTML 离线转换。载入后即可左右对照、点选纠偏并查看三色去噪标记。
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2" data-testid="empty-input-methods" aria-label="三种输入方式快速入口">
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            title="输入 http(s) 公开地址一键抓取解析，支持编码与单次内网授权"
            onClick={() => onSwitchInputTab?.('url')}
          >
            <Link2 className="icon icon-sm" aria-hidden="true" />
            方式一：输入 URL 链接
          </button>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            title="拖拽浏览器 Ctrl+S 保存的 MHTML / ZIP / HTML 文件，绕过登录墙与动态空壳"
            onClick={() => onSwitchInputTab?.('file')}
          >
            <FileText className="icon icon-sm" aria-hidden="true" />
            方式二：拖入网页文件
          </button>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            title="纯前端本地转换，不请求后端，断网或后端离线时也可立即使用"
            onClick={() => onSwitchInputTab?.('paste')}
          >
            <Code2 className="icon icon-sm" aria-hidden="true" />
            方式三：粘贴 HTML
          </button>
        </div>

        <div className="welcome-rule-row" style={{ margin: '12px 0 14px' }} aria-hidden="true">
          <span className="welcome-rule-line" />
          <span className="welcome-rule-label">SAMPLES · 04</span>
          <span className="welcome-rule-line" />
        </div>

        <div className="sample-showcase">
          {samples.map((sample, idx) => (
            <button
              key={sample.id}
              type="button"
              className="showcase-card"
              data-sample-id={sample.id}
              onClick={() => onSelectSample(sample)}
            >
              <SampleThumb index={idx % 4} />
              <div className="sc-body">
                <span className="sc-tag">{SAMPLE_TAGS[idx % 4]}</span>
                <span className="sc-title">{sample.title}</span>
                <span className="sc-desc">{sample.description}</span>
                <div className="sc-footer">
                  <span className="sc-go">
                    载入并转换 <ArrowRight className="icon icon-sm" aria-hidden="true" />
                  </span>
                  <span className="sc-cost">零网络</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
