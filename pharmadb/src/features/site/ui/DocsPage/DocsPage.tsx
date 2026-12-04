import { DOC_SECTIONS, inlineParts } from "../docs-view.ts";
import type { DocBlock, DocSection } from "../docs-view.ts";

function Inline({ text }: { text: string }) {
  return (
    <>
      {inlineParts(text).map((p, i) =>
        p.code ? (
          <code key={i} className="chipcode">
            {p.text}
          </code>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}

function Block({ block }: { block: DocBlock }) {
  switch (block.kind) {
    case "p":
      return (
        <p>
          <Inline text={block.text} />
        </p>
      );
    case "list":
      return (
        <ul className="stack-sm" style={{ margin: 0, paddingLeft: 20 }}>
          {block.items.map((item) => (
            <li key={item}>
              <Inline text={item} />
            </li>
          ))}
        </ul>
      );
    case "code":
      return (
        <figure className="stack-sm" style={{ margin: 0, minWidth: 0 }}>
          <figcaption className="label">{block.label}</figcaption>
          <pre className="code" tabIndex={0}>
            <code>{block.code}</code>
          </pre>
        </figure>
      );
    case "table":
      return (
        <div className="table-box" tabIndex={0} role="region" aria-label={block.caption}>
          <table className="data">
            <caption className="sr">{block.caption}</caption>
            <thead>
              <tr>
                {block.head.map((h) => (
                  <th key={h} scope="col">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row) => (
                <tr key={row.join("|")}>
                  {row.map((cell, i) =>
                    i === 0 ? (
                      <td key={i} className="mono small" style={{ whiteSpace: "nowrap" }}>
                        {cell}
                      </td>
                    ) : (
                      <td key={i} style={{ minWidth: i === row.length - 1 ? 220 : 96 }}>
                        <Inline text={cell} />
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

function Index({ sections }: { sections: readonly DocSection[] }) {
  return sections.map((s) => (
    <a key={s.id} href={`#${s.id}`}>
      {s.title}
    </a>
  ));
}

/**
 * The API docs. From 900 px a side index stays in view beside the content; on phones the index is a short list at
 * the top. Code and tables scroll inside their own box.
 */
export function DocsPage({ sections = DOC_SECTIONS }: { sections?: readonly DocSection[] }) {
  return (
    <div className="wrap">
      <div className="stack-sm" style={{ padding: "32px 0 8px", maxWidth: 760 }}>
        <p className="label">Docs</p>
        <h1>PharmaDB API</h1>
        <p className="lead">How to get a key, search a register, look up a registration number, and read the answers.</p>
      </div>
      <div className="split aside" style={{ padding: "16px 0 56px", alignItems: "start" }}>
        <nav aria-label="On this page" className="hide-sm" style={{ position: "sticky", top: 16 }}>
          <p className="label" style={{ marginBottom: 8 }}>
            On this page
          </p>
          <div className="side-menu">
            <Index sections={sections} />
          </div>
        </nav>
        <div className="stack" style={{ gap: 40, minWidth: 0, maxWidth: 820 }}>
          <nav aria-label="On this page" className="show-sm panel-sunk stack-sm">
            <p className="label">On this page</p>
            <div className="side-menu">
              <Index sections={sections} />
            </div>
          </nav>
          {sections.map((s) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="stack" style={{ scrollMarginTop: 16, borderTop: "1px solid var(--rule)", paddingTop: 24 }}>
              <h2 id={`${s.id}-title`}>{s.title}</h2>
              {s.blocks.map((b, i) => (
                <Block key={i} block={b} />
              ))}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
