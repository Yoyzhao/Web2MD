import js from '@eslint/js';
import tseslint from 'typescript-eslint';

const noDangerouslySetInnerHtml = {
  selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
  message: '禁止使用 dangerouslySetInnerHTML：Markdown 渲染预览与导出均走 DOMPurify 消毒与沙箱 iframe srcdoc。',
};

export default tseslint.config(
  {
    ignores: ['dist/**', 'node_modules/**', '.artifacts/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.{ts,tsx}', 'tests/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': ['error', noDangerouslySetInnerHtml],
    },
  },
  {
    files: ['src/core/**/*.ts'],
    ignores: ['src/**/*.test.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'react', message: 'core 纯 TS 核心禁止依赖 React。' },
            { name: 'react-dom', message: 'core 纯 TS 核心禁止依赖 ReactDOM。' },
            { name: 'jsdom', message: '生产核心代码禁止引入测试环境 jsdom。' },
          ],
          patterns: [
            {
              group: ['@/components/*', '../components/*', '../../components/*', '../../../components/*', '**/components/*'],
              message: 'core 核心模块禁止反向依赖 components UI 层。',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/components/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/core/pipeline/*', '../core/pipeline/*', '../../core/pipeline/*'],
              message: 'components 禁止直接导入流水线内部文件，请使用 core 公开入口（core/engine、core/render、core/images）。',
            },
          ],
        },
      ],
    },
  },
);
