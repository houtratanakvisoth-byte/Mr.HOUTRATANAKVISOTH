import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { parseBlocks, parseInline } from '../utils/markdown';
import { toSafeUrl } from '../utils/urlUtils';

const Inline: React.FC<{ text: string }> = ({ text }) => (
  <>
    {parseInline(text).map((part, idx) => {
      if (part.type === 'bold') return <strong key={idx} className="font-extrabold">{part.text}</strong>;
      if (part.type === 'code') {
        return <code key={idx} className="rounded bg-amber-100 px-1 py-0.5 dark:bg-slate-800">{part.text}</code>;
      }
      if (part.type === 'link') {
        return (
          <a key={idx} href={toSafeUrl(part.href, 'https')} target="_blank" rel="noreferrer" className="font-bold text-[#A51C30] underline dark:text-rose-400">
            {part.text}
          </a>
        );
      }
      return <React.Fragment key={idx}>{part.text}</React.Fragment>;
    })}
  </>
);

const CodeBlock: React.FC<{ text: string }> = ({ text }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access was refused; leave the label unchanged.
    }
  };
  return (
    <div className="relative my-5 rounded-xl border-2 border-slate-900 bg-slate-950 shadow-[3px_3px_0px_0px_#18181b] overflow-hidden text-slate-100">
      <div className="flex items-center justify-between px-4 py-2 border-b-2 border-slate-800 bg-slate-900 text-[11px] font-mono text-amber-200">
        <span className="font-bold">★ VERIFIED CODE ARTIFACT</span>
        <button
          onClick={copy}
          className="flex items-center gap-1 rounded bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-slate-950 hover:bg-amber-300 transition"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-slate-950" /> : <Copy className="h-3.5 w-3.5 text-slate-950" />}
          <span>{copied ? 'COPIED!' : 'COPY CODE'}</span>
        </button>
      </div>
      <pre className="p-4 text-xs font-mono overflow-x-auto text-amber-50">
        <code>{text}</code>
      </pre>
    </div>
  );
};

const bodyText = 'text-xs sm:text-sm text-slate-800 dark:text-slate-200 font-medium leading-relaxed';

export const Markdown: React.FC<{ content: string }> = ({ content }) => (
  <>
    {parseBlocks(content).map((block, idx) => {
      switch (block.type) {
        case 'code':
          return <CodeBlock key={idx} text={block.text} />;
        case 'h3':
          return (
            <h3 key={idx} className="mt-6 mb-2 font-serif-academic text-xl font-bold text-[#A51C30] dark:text-rose-400">
              <Inline text={block.text} />
            </h3>
          );
        case 'h2':
          return (
            <h2 key={idx} className="mt-8 mb-3 font-comic text-2xl tracking-wide text-slate-950 dark:text-amber-100">
              <Inline text={block.text} />
            </h2>
          );
        case 'ul':
          return (
            <ul key={idx} className={`my-3 ml-5 list-disc space-y-1.5 ${bodyText}`}>
              {block.items.map((item, i) => <li key={i}><Inline text={item} /></li>)}
            </ul>
          );
        case 'ol':
          return (
            <ol key={idx} start={block.start} className={`my-3 ml-5 list-decimal space-y-1.5 ${bodyText}`}>
              {block.items.map((item, i) => <li key={i}><Inline text={item} /></li>)}
            </ol>
          );
        default:
          return <p key={idx} className={`my-3 ${bodyText}`}><Inline text={block.text} /></p>;
      }
    })}
  </>
);
