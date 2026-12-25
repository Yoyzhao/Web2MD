import { useEffect, useRef, useState } from 'react';
import type { Compartment, EditorState as EditorStateClass, Extension, Transaction as TransactionClass } from '@codemirror/state';
import type { EditorView as EditorViewClass } from '@codemirror/view';

export interface CodeEditorProps {
  value: string;
  onChange?: (next: string) => void;
  readOnly?: boolean;
  language: 'markdown' | 'html';
  ariaLabel: string;
  className?: string;
  placeholder?: string;
  onEditorReady?: () => void;
}

interface CmCompartments {
  language: Compartment;
  readOnly: Compartment;
  aria: Compartment;
  placeholder: Compartment;
}

interface CmRuntime {
  EditorState: typeof EditorStateClass;
  EditorView: typeof EditorViewClass;
  Transaction: typeof TransactionClass;
  placeholder: (text: string) => Extension;
  markdown: () => Extension;
  html: () => Extension;
}

function loadBundle() {
  return Promise.all([
    import('@codemirror/state'),
    import('@codemirror/view'),
    import('@codemirror/commands'),
    import('@codemirror/lang-markdown'),
    import('@codemirror/lang-html'),
  ]);
}

// 模块级懒加载 Promise 缓存：全应用共享同一份 5 个子包加载 Promise，绝不进首屏静态闭包
let cachedModulesPromise: Promise<Awaited<ReturnType<typeof loadBundle>>> | null = null;

function loadCodeMirrorModules() {
  if (!cachedModulesPromise) cachedModulesPromise = loadBundle();
  return cachedModulesPromise;
}

function buildReadOnlyExtensions(
  EditorState: typeof EditorStateClass,
  EditorView: typeof EditorViewClass,
  Transaction: typeof TransactionClass,
  readOnly: boolean,
): Extension[] {
  if (!readOnly) return [];
  return [
    EditorState.readOnly.of(true),
    EditorView.editable.of(false),
    // 拦截用户粘贴/拖入等非受控修改，但放行带 Transaction.remote 注解的外部受控 value 同步
    EditorState.changeFilter.of((tr) => tr.annotation(Transaction.remote) === true),
  ];
}

/**
 * CodeMirror 6 纯受控懒加载封装（只用已批准的 5 个子包在 useEffect 内动态 import，顶层零运行时 CodeMirror import）。
 * - 外部 value 与内部 doc 比对后仅在不等时 dispatch 全文替换并屏蔽回环 onChange；
 * - readOnly / language / ariaLabel / placeholder 均通过 Compartment 原地重配，不重建 EditorView；
 * - 卸载调用 view.destroy()。
 */
export function CodeEditor(props: CodeEditorProps) {
  const { value, readOnly = false, language, ariaLabel, className, placeholder } = props;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorViewClass | null>(null);
  const compartmentsRef = useRef<CmCompartments | null>(null);
  const runtimeRef = useRef<CmRuntime | null>(null);
  const flagsRef = useRef<{ applyingExternal: boolean }>({ applyingExternal: false });
  const valueRef = useRef<string>(value);
  valueRef.current = value;
  const currentPropsRef = useRef({ readOnly, language, ariaLabel, placeholder });
  currentPropsRef.current = { readOnly, language, ariaLabel, placeholder };

  const callbacksRef = useRef<Pick<CodeEditorProps, 'onChange' | 'onEditorReady'>>({
    onChange: props.onChange,
    onEditorReady: props.onEditorReady,
  });
  callbacksRef.current = { onChange: props.onChange, onEditorReady: props.onEditorReady };

  const [ready, setReady] = useState(false);

  useEffect(() => {
    let disposed = false;

    loadCodeMirrorModules()
      .then(([stateMod, viewMod, commandsMod, mdMod, htmlMod]) => {
        if (disposed || !containerRef.current) return;

        const { EditorState } = stateMod;
        const { EditorView } = viewMod;
        const { keymap, lineNumbers, placeholder: cmPlaceholder, drawSelection, highlightActiveLine } = viewMod;
        const { defaultKeymap, history, historyKeymap, indentWithTab } = commandsMod;

        runtimeRef.current = {
          EditorState,
          EditorView,
          Transaction: stateMod.Transaction,
          placeholder: cmPlaceholder,
          markdown: mdMod.markdown,
          html: htmlMod.html,
        };

        const compartments: CmCompartments = {
          language: new stateMod.Compartment(),
          readOnly: new stateMod.Compartment(),
          aria: new stateMod.Compartment(),
          placeholder: new stateMod.Compartment(),
        };
        compartmentsRef.current = compartments;

        const cur = currentPropsRef.current;
        const initialLang = cur.language === 'markdown' ? mdMod.markdown() : htmlMod.html();
        const initialRo = buildReadOnlyExtensions(EditorState, EditorView, stateMod.Transaction, cur.readOnly);
        const initialPh: Extension[] = cur.placeholder ? [cmPlaceholder(cur.placeholder)] : [];

        const extensions: Extension[] = [
          lineNumbers(),
          drawSelection(),
          highlightActiveLine(),
          history(),
          EditorView.lineWrapping,
          keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
          compartments.language.of(initialLang),
          compartments.readOnly.of(initialRo),
          compartments.placeholder.of(initialPh),
          compartments.aria.of(EditorView.contentAttributes.of({ 'aria-label': cur.ariaLabel })),
          EditorView.updateListener.of((update) => {
            if (update.docChanged && !flagsRef.current.applyingExternal) {
              const cb = callbacksRef.current.onChange;
              if (cb) cb(update.state.doc.toString());
            }
          }),
        ];

        const view = new EditorView({
          state: EditorState.create({ doc: valueRef.current, extensions }),
          parent: containerRef.current,
        });
        viewRef.current = view;
        setReady(true);
        callbacksRef.current.onEditorReady?.();
      })
      .catch((err: unknown) => {
        console.error('[w2m] CodeMirror 懒加载失败', err);
      });

    return () => {
      disposed = true;
      const view = viewRef.current;
      if (view) {
        view.destroy();
        viewRef.current = null;
      }
      compartmentsRef.current = null;
      if (containerRef.current) {
        containerRef.current.replaceChildren();
      }
    };
  }, []);

  useEffect(() => {
    const view = viewRef.current;
    const rt = runtimeRef.current;
    if (!view) return;
    const currentDoc = view.state.doc.toString();
    if (value !== currentDoc) {
      flagsRef.current.applyingExternal = true;
      try {
        view.dispatch({
          changes: { from: 0, to: currentDoc.length, insert: value },
          ...(rt ? { annotations: rt.Transaction.remote.of(true) } : {}),
        });
      } finally {
        flagsRef.current.applyingExternal = false;
      }
    }
  }, [value, ready]);

  useEffect(() => {
    const view = viewRef.current;
    const comps = compartmentsRef.current;
    const rt = runtimeRef.current;
    if (!view || !comps || !rt) return;
    view.dispatch({
      effects: comps.readOnly.reconfigure(buildReadOnlyExtensions(rt.EditorState, rt.EditorView, rt.Transaction, readOnly)),
    });
  }, [readOnly, ready]);

  useEffect(() => {
    const view = viewRef.current;
    const comps = compartmentsRef.current;
    const rt = runtimeRef.current;
    if (!view || !comps || !rt) return;
    const langExt = language === 'markdown' ? rt.markdown() : rt.html();
    view.dispatch({ effects: comps.language.reconfigure(langExt) });
  }, [language, ready]);

  useEffect(() => {
    const view = viewRef.current;
    const comps = compartmentsRef.current;
    const rt = runtimeRef.current;
    if (!view || !comps || !rt) return;
    const phExt: Extension[] = placeholder ? [rt.placeholder(placeholder)] : [];
    view.dispatch({ effects: comps.placeholder.reconfigure(phExt) });
  }, [placeholder, ready]);

  useEffect(() => {
    const view = viewRef.current;
    const comps = compartmentsRef.current;
    const rt = runtimeRef.current;
    if (!view || !comps || !rt) return;
    view.dispatch({
      effects: comps.aria.reconfigure(rt.EditorView.contentAttributes.of({ 'aria-label': ariaLabel })),
    });
  }, [ariaLabel, ready]);

  return (
    <div
      className={`w2m-code-editor relative flex min-h-[240px] flex-col overflow-hidden rounded-md border border-slate-200 bg-white text-sm ${className || ''}`}
      data-testid="code-editor"
      data-language={language}
      data-readonly={readOnly ? 'true' : 'false'}
      data-editor-ready={ready ? 'true' : 'false'}
    >
      {!ready ? (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-slate-50 text-xs text-slate-500" role="status">
          代码编辑器加载中…
        </div>
      ) : null}
      <div ref={containerRef} className="min-h-[240px] flex-1 [&_.cm-editor]:min-h-[240px] [&_.cm-editor]:outline-none [&_.cm-scroller]:font-mono [&_.cm-scroller]:text-[14px] [&_.cm-scroller]:leading-6" />
    </div>
  );
}
