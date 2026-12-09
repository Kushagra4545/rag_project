import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';

export default function Answer({ result }) {
  return <section aria-label="Answer" className="mt-6 border-t border-slate-200 pt-6">
    <div className="markdown">
      <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}
        disallowedElements={['img', 'a']} unwrapDisallowed skipHtml>
        {result.answer}
      </ReactMarkdown>
    </div>
    {result.sources.length > 0 && <div className="mt-6 space-y-2">
      <h2 className="font-semibold">Sources</h2>
      {result.sources.map(source => <details key={source.label} className="rounded-xl bg-slate-100 p-3">
        <summary className="cursor-pointer break-words">[{source.label}] {source.name} · Page {source.page}</summary>
        <p className="mt-2 text-sm text-slate-700">{source.excerpt}</p>
      </details>)}
    </div>}
  </section>;
}
