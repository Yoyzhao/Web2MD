# -*- coding: utf-8 -*-
"""T-003 HTML 片段与工作台扩展 CSS 常量（供 build_t003.py 注入 index.html 与 styles.css）。"""

WORKSPACE_HTML = r"""
      <!-- 三段漏斗统计条 -->
      <div class="panel metrics-strip" id="metrics-strip" aria-label="三段漏斗统计">
        <div class="funnel-item">
          <span class="funnel-label">原始输入</span>
          <span class="funnel-num" id="funnel-raw">图 0 · 表 0 · 题 0 · 0 字</span>
        </div>
        <span class="funnel-arrow" aria-hidden="true">→</span>
        <div class="funnel-item">
          <span class="funnel-label">转换源</span>
          <span class="funnel-num" id="funnel-source">图 0 · 表 0 · 题 0 · 0 字</span>
        </div>
        <button class="funnel-diff" id="diff-scope-btn" type="button" data-popover="funnel-detail" title="点击查看裁减与转换原因明细">
          范围/去噪裁减 0 张图 ▾
        </button>
        <span class="funnel-arrow" aria-hidden="true">→</span>
        <div class="funnel-item">
          <span class="funnel-label">Markdown</span>
          <span class="funnel-num" id="funnel-md">图 0 · 表 0 · 题 0 · 0 字</span>
        </div>
        <button class="funnel-diff funnel-diff-md" id="diff-md-btn" type="button" data-popover="funnel-detail" title="点击查看转换差异说明">
          转换差异说明 ▾
        </button>
        <div class="funnel-right">
          <span class="funnel-cost mono" id="funnel-cost">耗时 0 ms</span>
          <button class="btn btn-ghost btn-sm" id="btn-funnel-info" type="button">为什么变少？</button>
        </div>
      </div>

      <!-- 排除 chips 行与锁定状态（有点选或锁定内容时显示） -->
      <div class="chips-bar" id="chips-bar" hidden>
        <div class="chips-list" id="exclude-chips" aria-label="当前点选排除项"></div>
        <div class="lock-badge-slot" id="lock-badge-slot"></div>
      </div>

      <!-- 左右分栏 -->
      <div class="split-container" id="split-container">
        <!-- 左栏 -->
        <section class="panel pane-left" id="pane-left" aria-label="左栏：原网页预览与转换范围">
          <div class="pane-top">
            <div class="pane-head-row">
              <div class="pane-title-group">
                <span class="pane-title">输入网页</span>
                <div class="seg-group" role="radiogroup" aria-label="左栏视图切换">
                  <button class="seg-item" role="radio" aria-checked="true" data-left-view="preview" type="button">网页预览</button>
                  <button class="seg-item" role="radio" aria-checked="false" data-left-view="source" type="button">HTML 源码</button>
                </div>
              </div>
              <div class="pane-head-actions">
                <button class="btn btn-secondary btn-sm" id="btn-toggle-pick" type="button" aria-pressed="false">点选</button>
                <button class="btn btn-ghost btn-sm" id="btn-split-equal" type="button" title="恢复 50:50 等宽">等宽</button>
              </div>
            </div>
            <div class="pane-toggles-row">
              <label class="checkbox-row" id="only-inscope-label">
                <input type="checkbox" id="chk-only-inscope" checked>仅看转换范围
              </label>
              <label class="checkbox-row" id="mark-removed-label">
                <input type="checkbox" id="chk-mark-removed" checked>标记已去噪区域
              </label>
              <label class="checkbox-row" title="开启后左右滚动按比例同步（默认关闭）">
                <input type="checkbox" id="chk-sync-scroll">同步滚动
              </label>
              <span class="toggle-hint" id="left-toggle-hint">预览区与转换源同源</span>
            </div>
            <div class="raw-full-notice" id="raw-full-notice" hidden>原始全文不做正文范围裁剪（仍清理隐藏重复副本），无需切换转换范围。</div>
          </div>

          <!-- 点选单行操作浮条（点选激活时显示） -->
          <div class="picker-bar" id="picker-bar" hidden role="region" aria-label="点选操作条">
            <div class="seg-group" role="radiogroup" aria-label="点选子模式">
              <button class="seg-item" role="radio" aria-checked="true" data-point-mode="include" type="button">点选正文</button>
              <button class="seg-item" role="radio" aria-checked="false" data-point-mode="exclude" type="button">点选排除</button>
            </div>
            <span class="picker-tip" id="picker-tip">点击区域选正文</span>
            <button class="btn btn-secondary btn-sm" id="btn-pick-up" type="button" title="扩大选择粒度">↑ 扩大</button>
            <button class="btn btn-secondary btn-sm" id="btn-pick-down" type="button" title="缩小选择粒度">↓ 缩小</button>
            <button class="btn btn-ghost btn-sm" id="btn-pick-undo" type="button" disabled>撤销上次</button>
            <button class="btn btn-ghost btn-sm" id="btn-pick-reset" type="button">全部重置</button>
            <button class="btn btn-primary btn-sm" id="btn-pick-done" type="button">完成</button>
          </div>

          <div class="pane-body" id="left-pane-body">
            <!-- 空态引导（默认显示） -->
            <div class="empty-guide" id="empty-guide">
              <div class="empty-box">
                <span class="badge badge-brand">开始转换</span>
                <h2 class="empty-title">选择输入方式，或从内置示例开始体验</h2>
                <p class="empty-desc">① 粘贴 URL 安全抓取 ② 导入浏览器另存的 .mhtml / .zip ③ 直接粘贴 HTML（离线可用）。所有转换都在本机完成。</p>
                <div class="sample-grid" id="sample-grid">
                  <button class="sample-card" type="button" data-sample="code-table">
                    <span class="sample-tag">代码与表格</span>
                    <span class="sample-title">普通代码表格文章</span>
                    <span class="sample-desc">含 Python 代码块、GFM 参数对照表与嵌套标题</span>
                    <span class="sample-go">载入示例 →</span>
                  </button>
                  <button class="sample-card" type="button" data-sample="tasks-quote">
                    <span class="sample-tag">列表与引用</span>
                    <span class="sample-title">任务清单与引用文章</span>
                    <span class="sample-desc">含 checkbox 任务列表、多级引用与加粗强调</span>
                    <span class="sample-go">载入示例 →</span>
                  </button>
                  <button class="sample-card" type="button" data-sample="denoise-demo">
                    <span class="sample-tag">去噪演示</span>
                    <span class="sample-title">广告浮窗与懒加载去噪</span>
                    <span class="sample-desc">含侧栏推广、悬浮弹窗、隐藏重复与懒加载图</span>
                    <span class="sample-go">载入示例 →</span>
                  </button>
                  <button class="sample-card" type="button" data-sample="math-tab">
                    <span class="sample-tag">综合边界</span>
                    <span class="sample-title">公式 + 多 Tab + 折叠 FAQ</span>
                    <span class="sample-desc">含 LaTeX 公式、行号代码、系统 Tab 与媒体占位</span>
                    <span class="sample-go">载入示例 →</span>
                  </button>
                </div>
              </div>
            </div>

            <!-- 预览/源码容器（载入示例后显示） -->
            <div class="preview-host" id="preview-host" hidden>
              <iframe class="preview-iframe" id="left-preview-iframe" sandbox="" title="左栏网页预览（禁脚本沙箱）"></iframe>
              <textarea class="code-editor-area mono" id="left-source-view" readonly hidden aria-label="HTML 源码只读视图"></textarea>
              <!-- 父页面覆盖标记与点选模拟层：不插入 iframe 内部 DOM -->
              <div class="overlay-layer" id="overlay-layer" aria-label="去噪标记覆盖层"></div>
            </div>
          </div>
        </section>

        <!-- 可拖拽分隔条 -->
        <div class="split-divider" id="split-divider" role="separator" aria-orientation="vertical" aria-label="调整左右栏宽度（双击恢复等宽）" title="拖拽调整宽度，双击恢复等宽" tabindex="0">
          <span class="divider-grip"></span>
        </div>

        <!-- 右栏 -->
        <section class="panel pane-right" id="pane-right" aria-label="右栏：Markdown 结果">
          <div class="pane-top">
            <div class="pane-head-row">
              <div class="pane-title-group">
                <span class="pane-title">Markdown</span>
                <span class="badge badge-warning" id="dirty-badge" hidden>已手动修改</span>
                <button class="btn btn-ghost btn-sm" id="btn-reset-markdown" type="button" disabled>重置</button>
              </div>
              <div class="seg-group" role="radiogroup" aria-label="右栏视图切换">
                <button class="seg-item" role="radio" aria-checked="true" data-right-view="markdown" type="button">Markdown 源码</button>
                <button class="seg-item" role="radio" aria-checked="false" data-right-view="render" type="button">渲染预览</button>
              </div>
            </div>
          </div>
          <div class="pane-body right-body">
            <div class="editor-wrap" id="editor-wrap">
              <textarea class="md-editor mono" id="md-editor" spellcheck="false" aria-label="Markdown 可编辑源码" placeholder="载入示例或输入 URL / 文件 / 粘贴 HTML 后，Markdown 将显示在这里。可直接编辑体验‘已手动修改’保护……"></textarea>
            </div>
            <div class="render-wrap" id="render-wrap" hidden>
              <iframe class="preview-iframe" id="right-preview-iframe" sandbox="" title="右栏渲染预览（禁脚本沙箱）"></iframe>
            </div>
          </div>
        </section>
      </div>
"""

# 模拟原始网页 srcdoc（供左栏 iframe 展示，静态排版含可定位的 data-mark-key 元素用于父容器覆盖层坐标读取）
SIMULATED_WEB_PAGE_CSS = """
  body { font-family: -apple-system, 'Segoe UI', 'Microsoft YaHei', sans-serif; margin: 0; background: #fff; color: #1f2937; font-size: 13px; line-height: 1.7; }
  .float-sub { position: sticky; top: 0; background: #1d4ed8; color: #fff; padding: 6px 14px; font-size: 12px; display: flex; justify-content: space-between; }
  .layout { display: grid; grid-template-columns: minmax(0, 1fr) 178px; gap: 14px; padding: 12px 14px; }
  h1 { font-size: 20px; margin: 0 0 8px; color: #111827; }
  h2 { font-size: 15px; margin: 14px 0 6px; color: #111827; }
  p { margin: 0 0 9px; }
  pre { background: #f3f4f6; padding: 8px 10px; border-radius: 6px; font-size: 11.5px; overflow: hidden; margin: 6px 0; }
  table { border-collapse: collapse; width: 100%; font-size: 11.5px; margin: 6px 0; }
  th, td { border: 1px solid #d1d5db; padding: 4px 7px; text-align: left; }
  th { background: #f9fafb; }
  .side-card { border: 1px solid #e5e7eb; border-radius: 6px; padding: 9px; margin-bottom: 10px; background: #fafafa; }
  .side-ad { background: #fef3c7; border-color: #fcd34d; }
  .promo-card { background: #fff7ed; border: 1px dashed #fb923c; border-radius: 6px; padding: 8px 10px; margin: 10px 0; font-size: 12px; }
  .manual-css-box { background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 5px; padding: 6px 9px; margin: 8px 0; font-size: 11.5px; color: #334155; }
  .float-kf { position: fixed; right: 10px; bottom: 12px; background: #fee2e2; border: 1px solid #fca5a5; color: #991b1b; border-radius: 20px; padding: 5px 12px; font-size: 11px; font-weight: 600; }
  .article-main { outline: none; border-radius: 4px; transition: background .1s; }
  .tag-pill { display:inline-block; background:#eef2ff; color:#3730a3; border-radius:4px; padding:1px 6px; font-size:11px; margin-bottom:6px; }
"""

SIMULATED_WEB_PAGE_BODY = """
  <div class="float-sub" data-mark-key="float-bar"><span>订阅我们的每周技术周报，第一时间获取最新干货！</span><span>[关闭]</span></div>
  <div class="layout">
    <article class="article-main" id="sim-article" data-pick-key="article">
      <span class="tag-pill">技术专栏 · 原文排版模拟</span>
      <h1 id="sim-title">深入理解网页正文提取与去噪清洗</h1>
      <p>在将技术网页转换为 Markdown 时，最影响可用性的往往不是转换本身，而是侧栏链接、订阅弹窗与重复副本混入正文，造成内容缺失或冗余重复。</p>
      <p>可靠的做法是先恢复折叠正文与抢救公式媒体，再基于渲染后的真实可见性区分正文与噪音，让后续规则只处理干净的 DOM 子树。</p>
      <div class="promo-card" data-mark-key="promo-card" data-pick-key="promo">
        <strong>推广专区：</strong>限时领取 VIP 会员与精品课程优惠券，点击立即抢购 &gt;&gt;
      </div>
      <h2>示例代码与配置对照</h2>
      <pre><code>def clean_markdown(text: str) -&gt; str:
    lines = [ln.strip() for ln in text.splitlines()]
    return "\\n".join(ln for ln in lines if ln)</code></pre>
      <table>
        <thead><tr><th>参数</th><th>默认值</th><th>说明</th></tr></thead>
        <tbody><tr><td>bulletListMarker</td><td>-</td><td>统一无序列表符号</td></tr><tr><td>codeBlockStyle</td><td>fenced</td><td>保留代码语言标签</td></tr></tbody>
      </table>
      <div class="manual-css-box" data-mark-key="manual-css-box">
        自定义 CSS 忽略区：此处模拟被手输规则 .custom-banner 忽略的模块
      </div>
      <h2>折叠 FAQ 与常见边界</h2>
      <p>对于代码示例中的链接或表格符号，转换器应当跳过代码块原样保留，避免把教程示例误当成正文链接处理。</p>
      <p>此外，多系统选项卡页面需要识别当前激活面板，避免同时输出 Windows、macOS、Linux 三套安装命令造成读者困惑。</p>
    </article>
    <aside class="side-col">
      <div class="side-card side-ad" data-mark-key="side-ad"><strong>广告推荐</strong><br>高效办公神器限时特惠，点击了解详情。</div>
      <div class="side-card" data-mark-key="side-nav"><strong>热门排行</strong><br>1. 十分钟入门指南<br>2. 常见踩坑汇总<br>3. 进阶技巧合集</div>
    </aside>
  </div>
  <div class="float-kf" data-mark-key="float-kf">在线客服咨询</div>
"""

MODALS_HTML = r"""
    <!-- ① dirty 覆盖确认弹窗 -->
    <div class="modal-backdrop" id="modal-dirty" hidden>
      <div class="proto-modal" role="dialog" aria-modal="true" aria-labelledby="dirty-title">
        <div class="dialog-header"><h3 id="dirty-title">检测到已手动修改 Markdown</h3><span class="badge badge-warning">isDirty 保护</span></div>
        <div class="dialog-body">
          <p>重新转换会覆盖右栏当前的手动编辑内容。为避免误丢修改，已阻止直接覆盖。</p>
          <div class="code-preview-box mono" id="dirty-preview-box"># 已手动修改的标题（示例片段）…</div>
          <p class="muted" style="margin-top:8px;">选择“覆盖重转”会将当前手改文本保存为本次会话临时副本（不写 localStorage，关闭页面即失效）。</p>
        </div>
        <div class="dialog-footer">
          <button class="btn btn-ghost" data-close-modal="modal-dirty" type="button">取消（保留编辑）</button>
          <button class="btn btn-secondary" id="btn-dirty-view-backup" type="button">查看当前手改</button>
          <button class="btn btn-primary" id="btn-dirty-confirm" type="button">覆盖重转并保留副本</button>
        </div>
      </div>
    </div>

    <!-- ② 导出确认弹窗 -->
    <div class="modal-backdrop" id="modal-export" hidden>
      <div class="proto-modal" role="dialog" aria-modal="true" aria-labelledby="export-title">
        <div class="dialog-header"><h3 id="export-title">确认导出文件</h3><span class="badge badge-brand" id="export-format-badge">Markdown .md</span></div>
        <div class="dialog-body">
          <label class="label" for="export-filename">文件名（非法字符自动清洗）</label>
          <input class="field-input" id="export-filename" type="text" value="深入理解网页正文提取与去噪清洗">
          <div id="export-html-options" style="margin-top:12px;" hidden>
            <span class="label">单 HTML 图片处理策略</span>
            <label class="checkbox-row" style="display:flex;margin-bottom:4px;"><input type="radio" name="html-img-policy" checked>保留图片链接（默认，文件更小）</label>
            <label class="checkbox-row" style="display:flex;"><input type="radio" name="html-img-policy">内嵌图片（Base64，离线可看，超上限自动回退）</label>
          </div>
          <div class="export-summary-box">
            <div>编码与换行：<strong>UTF-8 无 BOM · LF</strong></div>
            <div>图片模式：<span id="export-img-mode-text">在线链接（原图地址）</span></div>
            <div>出处块：<span id="export-meta-text">frontmatter（单 HTML 自动剥离仅显示正文）</span></div>
          </div>
        </div>
        <div class="dialog-footer">
          <button class="btn btn-ghost" data-close-modal="modal-export" type="button">取消</button>
          <button class="btn btn-primary" id="btn-export-confirm" type="button">确认导出</button>
        </div>
      </div>
    </div>

    <!-- ③ 图片仍在下载中弹窗 -->
    <div class="modal-backdrop" id="modal-downloading" hidden>
      <div class="proto-modal" role="dialog" aria-modal="true" aria-labelledby="dl-title">
        <div class="dialog-header"><h3 id="dl-title">图片仍在下载中</h3><span class="badge badge-warning" id="dl-progress-badge">14 / 20</span></div>
        <div class="dialog-body">
          <div class="progress-track" aria-label="模拟下载进度"><div class="progress-fill" id="dl-progress-fill" style="width:70%;"></div></div>
          <p style="margin-top:10px;">当前正在下载本地图片（已完成 <strong id="dl-done-num">14</strong> 张，剩余 <strong id="dl-left-num">6</strong> 张进行中）。未完成的图片不会写入本地路径。</p>
          <p class="muted" style="margin-top:6px;">选择“等待下载完成”可稍后再导出；选择“按当前已完成部分导出”时，未完成项在导出副本中保留原在线链接。</p>
        </div>
        <div class="dialog-footer">
          <button class="btn btn-secondary" id="btn-dl-wait" type="button">等待下载完成</button>
          <button class="btn btn-primary" id="btn-dl-partial-export" type="button">按当前已完成部分导出</button>
        </div>
      </div>
    </div>

    <!-- ④ 图片失败明细/重试弹窗 -->
    <div class="modal-backdrop" id="modal-failures" hidden>
      <div class="proto-modal proto-modal-wide" role="dialog" aria-modal="true" aria-labelledby="fail-title">
        <div class="dialog-header"><h3 id="fail-title">本地下载图片明细</h3><span class="badge badge-error" id="fail-count-badge">3 项未成功</span></div>
        <div class="dialog-body">
          <table class="fail-table" id="fail-table">
            <thead><tr><th>序号</th><th>图片地址（点击复制）</th><th>失败原因</th><th>当前处理</th></tr></thead>
            <tbody id="fail-tbody"></tbody>
          </table>
          <div id="remove-confirm-inline" class="remove-confirm-box" hidden>
            <span>确认从正文中移除剩余失败图片的引用语法？（其他文字不受影响）</span>
            <button class="btn btn-sm btn-danger" id="btn-remove-confirm-yes" type="button">确认移除</button>
            <button class="btn btn-sm btn-ghost" id="btn-remove-confirm-no" type="button">取消</button>
          </div>
        </div>
        <div class="dialog-footer">
          <button class="btn btn-ghost" data-close-modal="modal-failures" type="button">关闭</button>
          <button class="btn btn-secondary" id="btn-retry-failures" type="button">重试失败项</button>
          <button class="btn btn-danger" id="btn-remove-failures" type="button">移除失败图片引用</button>
        </div>
      </div>
    </div>

    <!-- ⑤ 使用帮助弹层 -->
    <div class="modal-backdrop" id="modal-help" hidden>
      <div class="proto-modal proto-modal-wide" role="dialog" aria-modal="true" aria-labelledby="help-title">
        <div class="dialog-header"><h3 id="help-title">Web2MD 使用帮助（5A 交互草案）</h3><button class="btn btn-ghost btn-sm" data-close-modal="modal-help" type="button" aria-label="关闭帮助">×</button></div>
        <div class="dialog-body help-grid">
          <div><h4>1. 三种输入方式</h4><p>URL 抓取（默认，安全静态获取，内网开关仅单次有效）；网页文件导入（浏览器 Ctrl+S 另存 .mhtml 或 .zip 最完整，可绕过登录墙与 JS 空壳）；粘贴 HTML（纯前端转换，断网/后端离线可用）。</p></div>
          <div><h4>2. 三档内容模式怎么选</h4><p><strong>智能正文</strong>（默认）：自动识别文章主体；<strong>全文去噪</strong>：保留全页并去导航/页脚/推广；<strong>原始全文</strong>：最大保真，仍清除隐藏重复与弹窗。</p></div>
          <div><h4>3. 三色去噪标记</h4><p>原色 = 已进入转换；浅灰 = 自动去噪或手输 CSS 忽略（点击只看原因说明，不直接改内容）；红斜纹 = 点选排除（点击红标或 chip × 可恢复）。</p></div>
          <div><h4>4. 可视化点选技巧</h4><p>点击左栏「点选」后默认「点选正文」单选锁定；切「点选排除」可排除推广卡片。↑/↓ 调整粒度（上限 body），支持撤销、全部重置（保留手输 CSS），按 Esc 或「完成」退出并恢复原视图。</p></div>
          <div><h4>5. 隐私与安全红线</h4><p>网页脚本永不执行（iframe 沙箱无 allow-scripts），预览链接不可跳转；内网地址默认拒绝抓取；偏好仅白名单保存，不写入正文与内网开关。</p></div>
          <div><h4>6. 原型演示说明</h4><p>当前为 5A 静态交互原型：数据为内置模拟样例，不发后端请求、不写 localStorage、导出只演示确认流程不写盘。URL hash 支持 <code>#demo=1</code>、<code>#pick=1</code>、<code>#marks=1</code> 快速查看状态。</p></div>
        </div>
        <div class="dialog-footer"><button class="btn btn-primary" data-close-modal="modal-help" type="button">知道了</button></div>
      </div>
    </div>
"""

POPOVERS_HTML = r"""
    <!-- Popover 浮层 -->
    <div class="proto-popover" id="popover-box" hidden role="region" aria-label="说明浮层">
      <div class="popover-head"><strong id="popover-title">说明</strong><button class="btn btn-ghost btn-sm" id="btn-close-popover" type="button" aria-label="关闭说明">×</button></div>
      <div class="popover-content" id="popover-content"></div>
    </div>

    <!-- 底部轻提示 toast -->
    <div class="proto-toast" id="proto-toast" hidden role="status" aria-live="polite"></div>
"""

T003_CSS = r"""
/* ==================== T-003 对比区、三色标记、点选与弹窗 ==================== */
.metrics-strip {
  display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
  padding: 5px 10px; font-size: var(--fs-xs); flex-shrink: 0; background: var(--bg-panel);
}
.funnel-item { display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; }
.funnel-label { color: var(--text-secondary); font-weight: 600; }
.funnel-num { font-family: var(--font-mono); font-weight: 600; color: var(--text-primary); }
.funnel-arrow { color: var(--text-secondary); }
.funnel-diff {
  border: 1px solid var(--border-default); background: var(--bg-subtle); color: var(--text-body);
  border-radius: var(--radius-pill); padding: 2px 8px; font-size: 11px; cursor: pointer; font-weight: 500; white-space: nowrap;
}
.funnel-diff:hover { background: var(--brand-50); border-color: var(--brand-200); color: var(--brand-800); }
.funnel-diff-md { background: var(--info-bg); border-color: var(--info-border); color: var(--text-info); }
.funnel-right { margin-left: auto; display: flex; align-items: center; gap: 8px; }
.funnel-cost { color: var(--text-secondary); font-size: 11px; }

.chips-bar {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 5px 10px; background: var(--panel); background: var(--bg-panel);
  border: 1px solid var(--border-default); border-radius: var(--radius-control); flex-shrink: 0; flex-wrap: wrap;
}
.chips-list { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.chips-label { font-size: var(--fs-xs); color: var(--text-secondary); font-weight: 600; margin-right: 2px; }

.split-container {
  flex: 1; min-height: 0; display: flex; align-items: stretch; gap: 0; position: relative;
}
.pane-left { width: calc(50% - 4px); display: flex; flex-direction: column; min-width: 0; min-height: 0; overflow: hidden; }
.pane-right { width: calc(50% - 4px); display: flex; flex-direction: column; min-width: 0; min-height: 0; overflow: hidden; }

.pane-top { flex-shrink: 0; border-bottom: 1px solid var(--border-default); background: var(--bg-panel); }
.pane-head-row {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 7px 10px; flex-wrap: wrap;
}
.pane-title-group { display: flex; align-items: center; gap: 8px; flex-wrap: nowrap; }
.pane-title { font-size: var(--fs-sm); font-weight: 600; color: var(--text-primary); }
.pane-head-actions { display: flex; align-items: center; gap: 6px; }
.pane-toggles-row {
  display: flex; align-items: center; gap: 12px; flex-wrap: wrap;
  padding: 5px 10px; background: var(--bg-subtle); border-top: 1px solid var(--border-default);
}
.toggle-hint { font-size: 11px; color: var(--text-secondary); margin-left: auto; }
.raw-full-notice { padding: 4px 10px; background: var(--warning-bg); color: var(--text-warning); font-size: 11px; border-top: 1px solid var(--warning-border); }

.picker-bar {
  display: flex; align-items: center; gap: 5px; flex-wrap: nowrap; overflow-x: auto;
  padding: 5px 8px; background: #FFFBEB; border-bottom: 1px solid var(--warning-border);
  flex-shrink: 0; scrollbar-width: thin;
}
.picker-bar[hidden] { display: none !important; }
.picker-bar .seg-group { padding: 1px; flex-shrink: 0; }
.picker-bar .seg-item { padding: 3px 8px; min-height: 25px; font-size: 12px; }
.picker-tip { font-size: 11px; color: var(--text-warning); font-weight: 500; white-space: nowrap; flex-shrink: 0; max-width: 150px; overflow: hidden; text-overflow: ellipsis; }
.picker-bar .btn { flex-shrink: 0; padding: 2px 7px; min-height: 26px; font-size: 12px; }

.pane-body { flex: 1; min-height: 0; position: relative; display: flex; flex-direction: column; overflow: hidden; background: var(--bg-panel); }
.empty-guide { flex: 1; overflow-y: auto; padding: 14px; display: flex; align-items: flex-start; justify-content: center; }
.empty-guide[hidden] { display: none !important; }
.empty-box { width: 100%; max-width: 520px; }
.empty-title { font-size: var(--fs-base); margin: 8px 0 5px; }
.empty-desc { font-size: var(--fs-xs); color: var(--text-secondary); line-height: 1.6; }
.sample-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-top: 12px; }
@media (max-width: 1400px) { .sample-grid { gap: 8px; } }
.sample-card {
  display: flex; flex-direction: column; align-items: flex-start; text-align: left; gap: 4px;
  padding: 10px 11px; border: 1px solid var(--border-default); border-radius: var(--radius-panel);
  background: var(--bg-panel); cursor: pointer; font-family: var(--font-sans); transition: border-color .12s, background-color .12s;
}
.sample-card:hover { border-color: var(--brand-200); background: var(--brand-50); }
.sample-card:focus-visible { outline: 2px solid var(--brand-600); outline-offset: 2px; }
.sample-tag { font-size: 11px; font-weight: 600; color: var(--brand-700); background: var(--brand-50); padding: 1px 6px; border-radius: 4px; }
.sample-title { font-size: var(--fs-sm); font-weight: 600; color: var(--text-primary); }
.sample-desc { font-size: 11px; color: var(--text-secondary); line-height: 1.45; }
.sample-go { font-size: 11px; font-weight: 600; color: var(--text-link); margin-top: 2px; }

.preview-host { flex: 1; min-height: 0; position: relative; display: flex; flex-direction: column; overflow: hidden; }
.preview-host[hidden] { display: none !important; }
.preview-iframe { width: 100%; height: 100%; border: none; background: #FFFFFF; flex: 1; display: block; }
.code-editor-area {
  width: 100%; height: 100%; flex: 1; border: none; resize: none; padding: 12px 14px;
  background: var(--bg-code); color: var(--text-body); font-size: 12px; line-height: 1.6;
}
.code-editor-area:focus { outline: none; }
.overlay-layer { position: absolute; inset: 0; pointer-events: none; overflow: hidden; z-index: 5; }
.overlay-layer[hidden] { display: none !important; }

.mark-box-abs { position: absolute; pointer-events: none; border-radius: 3px; }
.mark-badge-abs { position: absolute; pointer-events: auto; }

.lock-ribbon {
  position: absolute; z-index: 6; pointer-events: none;
  border: 2px solid var(--brand-600); border-radius: 5px; background: rgba(79, 70, 229, 0.04);
}

.split-divider {
  width: 8px; flex-shrink: 0; cursor: col-resize; display: flex; align-items: center; justify-content: center;
  background: transparent; position: relative; z-index: 10;
}
.split-divider:hover .divider-grip, .split-divider:focus-visible .divider-grip { background: var(--brand-600); }
.divider-grip { width: 3px; height: 34px; border-radius: 2px; background: var(--border-strong); }

.editor-wrap, .render-wrap { flex: 1; min-height: 0; display: flex; flex-direction: column; overflow: hidden; }
.editor-wrap[hidden], .render-wrap[hidden] { display: none !important; }
.md-editor {
  width: 100%; height: 100%; flex: 1; border: none; resize: none; padding: 14px 16px;
  font-family: var(--font-mono); font-size: 12.5px; line-height: 1.65; color: var(--text-primary);
  background: var(--bg-code);
}
.md-editor:focus { outline: none; box-shadow: inset 0 0 0 2px var(--brand-100); }

/* 弹窗与 Popover 与 Toast */
.modal-backdrop {
  position: fixed; inset: 0; z-index: 200; background: rgba(15, 23, 42, 0.36);
  display: flex; align-items: center; justify-content: center; padding: 20px;
}
.modal-backdrop[hidden] { display: none !important; }
.proto-modal {
  width: min(500px, 94vw); max-height: 90vh; display: flex; flex-direction: column;
  background: var(--bg-panel); border: 1px solid var(--border-default); border-radius: var(--radius-panel);
  box-shadow: var(--shadow-overlay); overflow: hidden;
}
.proto-modal-wide { width: min(680px, 95vw); }
.code-preview-box {
  margin-top: 10px; background: var(--bg-code); border: 1px solid var(--border-default);
  border-radius: var(--radius-control); padding: 8px 10px; font-size: 12px; max-height: 110px; overflow: auto;
}
.export-summary-box { margin-top: 12px; padding: 10px 12px; background: var(--bg-subtle); border: 1px solid var(--border-default); border-radius: var(--radius-control); font-size: var(--fs-xs); display: flex; flex-direction: column; gap: 4px; }
.progress-track { height: 8px; background: var(--bg-muted); border-radius: 999px; overflow: hidden; }
.progress-fill { height: 100%; background: var(--brand-600); border-radius: 999px; }
.fail-table { width: 100%; border-collapse: collapse; font-size: var(--fs-xs); }
.fail-table th, .fail-table td { border-bottom: 1px solid var(--border-default); padding: 7px 6px; text-align: left; vertical-align: middle; }
.fail-table th { background: var(--bg-subtle); font-weight: 600; color: var(--text-body); }
.fail-url-btn { background: none; border: none; color: var(--text-link); font-family: var(--font-mono); font-size: 11px; cursor: pointer; padding: 0; text-align: left; max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; display: inline-block; vertical-align: middle; }
.remove-confirm-box { margin-top: 10px; padding: 9px 10px; background: var(--warning-bg); border: 1px solid var(--warning-border); border-radius: var(--radius-control); font-size: var(--fs-xs); display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.remove-confirm-box[hidden] { display: none !important; }
.help-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 18px; overflow-y: auto; }
.help-grid h4 { font-size: var(--fs-sm); margin: 0 0 4px; }
.help-grid p { font-size: var(--fs-xs); color: var(--text-body); line-height: 1.6; }

.proto-popover {
  position: fixed; z-index: 300; width: min(340px, 90vw);
  background: var(--bg-panel); border: 1px solid var(--border-default); border-radius: var(--radius-panel);
  box-shadow: var(--shadow-overlay);
}
.proto-popover[hidden] { display: none !important; }
.popover-head { display: flex; align-items: center; justify-content: space-between; padding: 8px 12px; border-bottom: 1px solid var(--border-default); font-size: var(--fs-xs); }
.popover-content { padding: 10px 12px; font-size: var(--fs-xs); line-height: 1.6; color: var(--text-body); display: flex; flex-direction: column; gap: 8px; }

.proto-toast {
  position: fixed; left: 50%; bottom: 22px; transform: translateX(-50%); z-index: 400;
  background: var(--bg-dark-tag); color: var(--pick-tag-text); padding: 8px 16px; border-radius: var(--radius-pill);
  font-size: var(--fs-xs); font-weight: 500; box-shadow: var(--shadow-overlay); max-width: 90vw; text-align: center;
}
.proto-toast[hidden] { display: none !important; }

/* 窄屏主区上下或快速切换适配 */
@media (max-width: 1023px) {
  .picker-tip { max-width: 90px; }
}
"""
