import type { SourceDocument } from '../../types/models';

export interface SampleDefinition {
  id: string;
  title: string;
  description: string;
  baseUrl: string;
  html: string;
}

const longPara =
  '本文系统梳理前端文档转换工具在正文抽取、格式保留与离线归档中的关键设计取舍，' +
  '重点讨论如何在去除广告与导航噪音的同时完整保留代码示例、数据表格与图文说明，避免信息缺失与重复。';

export const SAMPLE_ARTICLE_CODE_TABLE: SampleDefinition = {
  id: 'article-code-table',
  title: '前端转换流水线设计笔记',
  description: '普通技术文章：多级标题、代码块、数据表格与正文配图',
  baseUrl: 'https://blog.example.com/posts/pipeline-notes',
  html: `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><title>前端转换流水线设计笔记 - 示例博客</title>
<meta name="author" content="林工"><meta property="article:published_time" content="2026-12-20T08:00:00+08:00"></head>
<body>
<nav><a href="/">首页</a> · <a href="/archive">归档</a></nav>
<article>
<h1>前端转换流水线设计笔记</h1>
<p>${longPara}</p>
<h2>核心步骤对比</h2>
<p>下面的表格对比了三种常见转换路径的适用场景与限制。</p>
<table>
<thead><tr><th>方案</th><th>优点</th><th>局限</th></tr></thead>
<tbody>
<tr><td>纯前端 Turndown</td><td>零服务端计算、可离线调参</td><td>无法执行页面 JavaScript</td></tr>
<tr><td>后端预渲染</td><td>支持动态渲染</td><td>依赖无头浏览器资源较重</td></tr>
</tbody>
</table>
<h2>Python 示例</h2>
<pre class="language-python"><code>def normalize(text: str) -&gt; str:
    return " ".join(text.split())</code></pre>
<p>更多实现细节可参考 <a href="/posts/pipeline-notes#ref">内部锚点</a> 与 <a href="https://example.com/spec">外部规范</a>。</p>
<figure><img src="/assets/diagram.png" alt="流水线示意图"><figcaption>图 1：流水线阶段示意</figcaption></figure>
</article>
<footer>版权所有 © 示例博客</footer>
</body></html>`,
};

export const SAMPLE_TASKLIST_QUOTE: SampleDefinition = {
  id: 'tasklist-quote',
  title: '本周发布检查清单与团队评审纪要',
  description: '任务列表勾选状态、引用块与待清理的搜索输入框',
  baseUrl: 'https://team.example.com/wiki/release-checklist',
  html: `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><title>本周发布检查清单与团队评审纪要</title></head>
<body>
<aside class="sidebar"><form><input type="text" value="搜索文档" placeholder="搜索"></form><p>相关链接占位文字</p></aside>
<main>
<h1>本周发布检查清单与团队评审纪要</h1>
<p>本次评审围绕版本发布的准入门槛、回滚预案与值班安排展开，与会同学确认以下事项作为上线前必须逐项核对的基线。</p>
<ul>
<li><input type="checkbox" checked disabled> 完成核心链路回归测试并归档报告</li>
<li><input type="checkbox" disabled> 更新用户帮助文档中的截图与快捷键说明</li>
</ul>
<blockquote><p>发布纪律：宁可延后半天修复已知阻断缺陷，也不把不确定性推给线上用户。</p></blockquote>
<p>值班同学需在灰度期间每十五分钟观察一次错误率与响应延迟曲线，发现异常立即按预案回滚。</p>
</main>
</body></html>`,
};

const sharedBodyPara =
  '智能制造产线的数据采集层需要兼顾高频采样与断点续传能力，边缘网关负责协议解析与本地缓存，' +
  '云端平台则承担聚合分析与可视化展示职责，两者通过可靠消息队列解耦。';

export const SAMPLE_DENOISE_ADS_LAZY: SampleDefinition = {
  id: 'denoise-ads-lazy',
  title: '边缘网关数据采集实践（含多广告与懒加载）',
  description: '多广告/浮窗/侧栏、隐藏副本与懒加载图片去噪演示',
  baseUrl: 'https://news.example.com/tech/edge-gateway',
  html: `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><title>边缘网关数据采集实践</title>
<style>.ad-float{position:fixed;right:12px;bottom:12px;width:120px;height:100px;background:#eee;}</style></head>
<body>
<header class="site-header"><div class="logo">科技资讯</div><nav><a href="/">首页</a> <a href="/tech">科技</a> <a href="/video">视频</a></nav></header>
<div class="layout">
<aside class="sidebar"><div class="ad-box"><a href="https://ads.example.com/a">热门推广广告位</a></div><div class="recommend-list"><a href="/r1">推荐一</a><a href="/r2">推荐二</a><a href="/r3">推荐三</a></div></aside>
<main>
<article>
<h1>边缘网关数据采集实践</h1>
<p>${sharedBodyPara}</p>
<div class="mobile-copy" style="display:none"><p>${sharedBodyPara}</p></div>
<img class="lazy" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" data-src="/img/gateway-1.jpg" alt="网关拓扑一" width="800" height="450">
<p>在现场部署中，常见的协议包括 Modbus、OPC UA 与 MQTT，工程团队需要针对网络抖动配置合理的重连退避与本地磁盘队列上限。</p>
<img class="lazy" src="" data-original="/img/gateway-2.jpg" alt="网关拓扑二" width="800" height="450">
<p>缓存容量评估应结合峰值采样频率与最长预期断网时长，预留百分之三十以上的安全余量，并定期演练掉电恢复流程。</p>
<figure><img src="https://cdn.example.com/img/gateway-3.jpg" alt="现场机柜"><figcaption>现场机柜部署实拍</figcaption></figure>
</article>
</main>
<aside class="right-rail ad-banner"><a href="https://ads.example.com/banner">限时优惠推广课程立即抢购</a></aside>
</div>
<div class="ad-float"><a href="https://ads.example.com/float">悬浮咨询窗口</a></div>
<div role="dialog" aria-modal="true"><p>订阅我们的邮件推送获取最新资讯</p><button>立即订阅</button></div>
<footer><p>网站备案信息与页脚导航链接</p></footer>
</body></html>`,
};

export const SAMPLE_MATH_TAB_CODE_FAQ_MEDIA: SampleDefinition = {
  id: 'math-tab-faq-media',
  title: '机器学习环境配置与公式速查',
  description: '公式、多系统 Tab、带行号代码、折叠 FAQ 与白名单媒体 iframe',
  baseUrl: 'https://docs.example.com/ml/setup',
  html: `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><title>机器学习环境配置与公式速查</title></head>
<body>
<article>
<h1>机器学习环境配置与公式速查</h1>
<p>本页整理本地训练环境的依赖安装命令、常用损失函数公式与常见问题解答，适用于从零搭建开发环境的研究人员与工程同学。</p>
<p>均方误差定义为 <span class="katex"><span class="katex-mathml"><math><mtext>MSE</mtext></math></span><span class="katex-html" aria-hidden="true">MSE_visual_dup</span><annotation encoding="application/x-tex">\\mathrm{MSE} = \\frac{1}{n}\\sum_{i=1}^{n}(y_i-\\hat{y}_i)^2</annotation></span>，评估回归模型拟合优度时常用。</p>
<script type="math/tex; mode=display">L = \\frac{1}{N}\\sum_{i=1}^{N} \\ell(y_i, f(x_i))</script>
<h2>分系统安装命令</h2>
<div class="tabs">
<div role="tablist">
<button role="tab" id="t-win" aria-controls="p-win" aria-selected="true">Windows</button>
<button role="tab" id="t-mac" aria-controls="p-mac" aria-selected="false">macOS</button>
<button role="tab" id="t-linux" aria-controls="p-linux" aria-selected="false">Linux</button>
</div>
<div id="p-win" role="tabpanel" aria-labelledby="t-win"><p>在 PowerShell 中执行以下命令创建虚拟环境：</p><pre><code>winget install Python.Python.3.13
py -m venv .venv</code></pre></div>
<div id="p-mac" role="tabpanel" aria-labelledby="t-mac" style="display:none"><p>使用 Homebrew 安装运行环境：</p><pre><code>brew install python@3.13
python3 -m venv .venv</code></pre></div>
<div id="p-linux" role="tabpanel" aria-labelledby="t-linux" style="display:none"><p>使用系统包管理器安装：</p><pre><code>apt install python3.13-venv
python3 -m venv .venv</code></pre></div>
</div>
<h2>带行号代码示例</h2>
<div class="highlight highlight-source-python" data-lang="python"><table class="code-table"><tbody><tr><td class="gutter">1<br>2<br>3<br>4</td><td class="code"><div class="line">def train_model(batch):</div><div class="line">    loss = compute_loss(batch)</div><div class="line">    loss.backward()</div><div class="line">    return loss.item()</div></td></tr></tbody></table><button class="copy-btn">复制</button></div>
<h2>常见问题</h2>
<details><summary>为什么导入 torch 时提示 DLL 找不到？</summary><p>通常是因为未安装对应的运行库或 Python 版本与轮子不匹配，建议核对官方支持矩阵后重新创建干净的虚拟环境。</p></details>
<h2>课程演示</h2>
<iframe src="https://player.bilibili.com/player.html?aid=12345" width="640" height="360"></iframe>
</article>
</body></html>`,
};

export const BUILTIN_SAMPLES: readonly SampleDefinition[] = [
  SAMPLE_ARTICLE_CODE_TABLE,
  SAMPLE_TASKLIST_QUOTE,
  SAMPLE_DENOISE_ADS_LAZY,
  SAMPLE_MATH_TAB_CODE_FAQ_MEDIA,
] as const;

export function createSampleSourceDocument(sample: SampleDefinition, documentId: string): SourceDocument {
  return {
    sourceType: 'sample',
    documentId,
    inputUrl: null,
    fileName: null,
    baseUrl: sample.baseUrl,
    title: sample.title,
    html: sample.html.replace(/\r\n/g, '\n'),
    charset: 'utf-8',
    warnings: [],
    resources: [],
    resourceSetId: null,
  };
}

export const COMPLEX_PAGE_FIXTURE: SampleDefinition = {
  id: 'complex-fixture',
  title: '复杂嵌套多栏参考页',
  description: '测试夹具：多栏嵌套、内联 style 类隐藏、相对链接、懒加载图与外链样式',
  baseUrl: 'https://portal.example.org/section/article',
  html: `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><title>复杂嵌套多栏参考页</title>
<style>
.mobile-copy { display: none; }
.side-float { position: fixed; bottom: 0; left: 0; height: 60px; width: 80px; background: #fff; }
.inner-promo { border: 1px solid #ccc; }
</style>
<link rel="stylesheet" href="/static/site.css">
<script>window.__fixture_script = true;</script>
</head>
<body>
<div class="outer-grid">
<nav class="global-nav"><ul><li><a href="/">首页</a></li><li><a href="/products">产品</a></li></ul></nav>
<div class="columns">
<aside class="left-menu"><ul><li><a href="./chapter-1">第一章</a></li><li><a href="../chapter-2">第二章</a></li></ul></aside>
<section class="center-wrap"><div class="inner-pad"><article>
<h1>复杂嵌套多栏参考页</h1>
<p>第一段：${sharedBodyPara}${sharedBodyPara.slice(0, 40)}</p>
<div class="inner-promo ad-inner-card"><a href="/buy">立即购买推广产品</a></div>
<p>第二段：部署架构需要同时考虑可用性、可维护性与数据一致性，跨机房同步必须显式设计超时和幂等键。</p>
<img data-src="./images/fig-a.png" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="相对懒加载图">
<p>第三段：<a href="./doc">相对文档链接</a> 与 <a href="/img/a.png">相对图片链接</a> 用于检验基准地址解析，另附 <a href="javascript:alert(1)">危险协议链接</a>。</p>
<table><tr><th>指标</th><th>数值</th></tr><tr><td>吞吐</td><td>1200 req/s</td></tr></table>
</article></div></section>
<aside class="right-outline"><p>目录大纲</p><ul><li><a href="#a">小节一</a></li><li><a href="#b">小节二</a></li></ul></aside>
</div>
</div>
<div class="mobile-copy">这是 CSS 类隐藏的移动端副本文字，绝不应重复出现</div>
<div class="side-float"><a href="/kf">在线客服</a></div>
</body></html>`,
};
