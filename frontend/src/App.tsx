import { useEffect, useRef, useState } from "react";
import { markdown, type Page, type Part, type Folder } from "./reader";
import { extract, parse, profile } from "./extract";
import logo from "../assets/icons/webdown-approved.png";

const api = window.readerAPI;
const base = (path: string) => path.split(/[\\/]/).pop();
const message = (e: unknown) => String(e).split("|").pop() || "Erro de leitura";
const matches = (value: string, q: string) =>
  value.toLocaleLowerCase().includes(q.trim().toLocaleLowerCase());
const icons = {
  folder:
    "M3 6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z",
  file: "M5 3h9l5 5v13H5ZM14 3v6h5M9 13h6M9 17h4",
  refresh: "M20 11a8 8 0 1 0-2 6M20 4v7h-7",
  plus: "M12 5v14M5 12h14",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6",
  save: "M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5",
  globe:
    "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20",
  close: "M6 6l12 12M6 18 18 6",
};
function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={icons[name]} />
    </svg>
  );
}
function Attachment({ id, source }: { id: string; source: string }) {
  const [url, setUrl] = useState<string | null>();
  useEffect(() => {
    let active = true;
    api
      ?.image(id, source)
      .then((data) => {
        if (active) setUrl(data);
      })
      .catch(() => {
        if (active) setUrl(null);
      });
    return () => {
      active = false;
    };
  }, [id, source]);
  return url ? (
    <img src={url} alt="" />
  ) : url === null ? (
    <small>Indisponível · desmarque para exportar</small>
  ) : null;
}
export default function App() {
  const [doc, setDoc] = useState<Page>(),
    [site, setSite] = useState(""),
    [folders, setFolders] = useState<Folder[]>([]);
  const [filter, setFilter] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [writing, setWriting] = useState(false);
  const [parts, setParts] = useState<Part[]>([]),
    [excluded, setExcluded] = useState(new Set<number>()),
    [query, setQuery] = useState(""),
    [notice, setNotice] = useState("");
  const host = useRef<HTMLDivElement>(null),
    sequence = useRef(0);
  async function load(task: Promise<Page | null>) {
    const seq = ++sequence.current;
    setBusy(true);
    setError("");
    try {
      const page = await task;
      if (!page || seq !== sequence.current) return;
      const dom = parse(page.html);
      setSite(profile(dom)?.name || "HTML");
      setDoc({
        ...page,
        title: dom.querySelector("title")?.textContent?.trim() || page.title,
      });
      setWriting(false);
      setParts([]);
      setExcluded(new Set());
      setQuery("");
      setNotice("");
    } catch (e) {
      setError(message(e));
    } finally {
      if (seq === sequence.current) setBusy(false);
    }
  }
  function library(action?: "add" | "remove", root?: string) {
    if (!api)
      return setError("Abra o WebDown pelo aplicativo para acessar pastas.");
    setError("");
    api
      .library(action, root)
      .then(setFolders)
      .catch((e) => setError(message(e)));
  }
  useEffect(() => {
    if (!api) return;
    library();
    return api.onOpen((path) => void load(api.open(path)));
  }, []);
  useEffect(() => {
    const panel = host.current;
    if (!api || !panel || writing || !doc) return;
    function resize() {
      const { x, y, width, height } = panel!.getBoundingClientRect();
      void api!.previewBounds({ x, y, width, height });
    }
    const observer = new ResizeObserver(resize);
    observer.observe(panel);
    resize();
    api.previewShow(doc.id).catch((e) => setError(message(e)));
    return () => {
      observer.disconnect();
      void api.previewHide();
    };
  }, [doc, writing]);
  function choose() {
    if (api) void load(api.choose());
    else setError("Abra o aplicativo WebDown para importar arquivos.");
  }
  function create() {
    if (!doc) return;
    if (!parts.length)
      setParts([{ role: "", text: "# " + doc.title }, ...extract(doc.html)]);
    setWriting(true);
    setError("");
  }
  const selected = parts.filter((_, i) => !excluded.has(i));
  function toggle(indices: number[], include: boolean) {
    const next = new Set(excluded);
    indices.forEach((i) => (include ? next.delete(i) : next.add(i)));
    setExcluded(next);
    setNotice("");
  }
  async function save() {
    if (!api || !doc) return;
    setError("");
    setBusy(true);
    try {
      const file = await api.save(doc.id, selected);
      if (file) setNotice("Markdown salvo em " + file);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <main
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        if (api && e.dataTransfer.files.length)
          void load(api.importFile(e.dataTransfer.files[0]));
      }}
    >
      <aside>
        <div className="brand">
          <img src={logo} alt="" />
          WebDown
        </div>
        <button className="open" onClick={choose} disabled={busy}>
          <Icon name="plus" />
          Importar HTML
        </button>
        <input
          hidden
          type="file"
          id="fileInput"
          accept=".html,.htm"
          onChange={(e) => {
            if (api && e.target.files?.[0])
              void load(api.importFile(e.target.files[0]));
          }}
        />
        <div className="row">
          <small>BIBLIOTECA</small>
          <button
            aria-label="Atualizar pastas"
            title="Atualizar pastas"
            onClick={() => library()}
          >
            <Icon name="refresh" />
          </button>
        </div>
        <label className="search">
          <Icon name="search" />
          <input
            placeholder="Buscar na biblioteca"
            aria-label="Buscar na biblioteca"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </label>
        <section className="tree">
          {folders.map(({ root, files, error }) => (
            <details open key={root}>
              <summary title={root}>
                <Icon name="folder" />
                <strong>{base(root)}</strong>
                <small>{files.length}</small>
                <button
                  title="Remover da biblioteca sem apagar arquivos"
                  aria-label="Remover pasta"
                  onClick={(e) => {
                    e.preventDefault();
                    library("remove", root);
                  }}
                >
                  <Icon name="close" />
                </button>
              </summary>
              {error && <p>{error}</p>}
              {!files.length && !error && <p>Nenhum HTML nesta pasta.</p>}
              {files
                .filter((f) => matches(f, filter))
                .map((f) => {
                  const full =
                    root.replace(/[\\/]$/, "") +
                    (root.includes("\\") ? "\\" : "/") +
                    f;
                  return (
                    <button
                      key={f}
                      title={full}
                      className={doc?.source === full ? "current" : ""}
                      onClick={() => load(api!.open(full))}
                    >
                      <Icon name="file" />
                      <span>{f}</span>
                    </button>
                  );
                })}
            </details>
          ))}
          {!folders.length && (
            <p>
              Adicione uma pasta para encontrar suas páginas e subpastas aqui.
            </p>
          )}
          <button className="add" onClick={() => library("add")}>
            <Icon name="folder" />
            Adicionar pasta
          </button>
        </section>
        {doc && (
          <div className="info">
            <small>EM LEITURA</small>
            <h2 title={doc.source} id="documentTitle">
              {doc.title}
            </h2>
            <span>{site}</span>
          </div>
        )}
        <footer>
          <i />
          Processamento local
        </footer>
      </aside>
      <section className="body">
        {error && (
          <div role="alert" className="error">
            {error}
            <button onClick={() => setError("")}>Fechar</button>
          </div>
        )}
        {busy && <progress />}
        {!doc ? (
          <div className="empty">
            <div className="paper">
              <Icon name="globe" />
            </div>
            <h1>Abra uma página salva</h1>
            <p>
              Arraste um arquivo HTML para cá ou escolha uma página
              <br /> na biblioteca para ler a versão original.
            </p>
            <button className="primary" onClick={choose}>
              <Icon name="file" />
              Escolher arquivo
            </button>
            <small>HTML ou HTM · até 20 MiB</small>
          </div>
        ) : (
          <>
            <header>
              <button
                className={!writing ? "active" : ""}
                id="originalTab"
                onClick={() => setWriting(false)}
              >
                <Icon name="globe" />
                Página original
              </button>
              {writing ? (
                <>
                  <b>Criar Markdown</b>
                  <button
                    className="primary"
                    disabled={busy || !selected.length}
                    onClick={save}
                  >
                    <Icon name="save" />
                    Exportar Markdown
                  </button>
                </>
              ) : (
                <button className="primary" onClick={create}>
                  <Icon name="file" />
                  Criar Markdown
                </button>
              )}
            </header>
            {!writing ? (
              <>
                <div className="caption">
                  <span title={doc.source}>{base(doc.source)}</span>
                  {doc.limited ? "Recursos externos bloqueados" : "Cópia local"}
                  <button
                    onClick={() =>
                      api
                        ?.openExternal(doc.id)
                        .catch((e) => setError(message(e)))
                    }
                  >
                    Abrir externamente ↗
                  </button>
                </div>
                <div
                  ref={host}
                  className="nativePreview"
                  aria-label="Página original incorporada"
                />
              </>
            ) : (
              <>
                <section className="tools">
                  <label className="search">
                    <Icon name="search" />
                    <input
                      placeholder="Buscar no documento"
                      aria-label="Buscar no documento"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </label>
                  {["Tudo", "Perguntas", "Respostas", "Imagens"].map(
                    (label, j) => {
                      const indices = parts.flatMap((p, i) =>
                        j === 0 ||
                        (j === 1
                          ? p.role === "Você"
                          : j === 2
                            ? p.role && p.role !== "Você" && !p.image
                            : p.image)
                          ? [i]
                          : [],
                      );
                      return (
                        indices.length > 0 && (
                          <label key={label}>
                            <input
                              type="checkbox"
                              checked={indices.every((i) => !excluded.has(i))}
                              onChange={(e) =>
                                toggle(indices, e.target.checked)
                              }
                            />
                            {label}
                          </label>
                        )
                      );
                    },
                  )}
                  <small>
                    {selected.length} de {parts.length}
                  </small>
                </section>
                {notice && <div className="toast">{notice}</div>}
                <section className="scroll">
                  <article>
                    {parts.length === 1 && (
                      <p>Nenhum conteúdo legível encontrado no HTML salvo.</p>
                    )}
                    <details className="preview">
                      <summary>Prévia do Markdown</summary>
                      {selected.some((p) => p.image) && (
                        <small>
                          Os caminhos das imagens são ilustrativos. A pasta de
                          anexos será criada ao salvar.
                        </small>
                      )}
                      <pre>
                        {markdown(
                          selected,
                          (i) => "webdown-anexos/imagem-" + (i + 1),
                        )}
                      </pre>
                    </details>
                    <div className="results">
                      {parts.map(
                        (p, i) =>
                          matches(p.text, query) && (
                            <label
                              key={i}
                              className={
                                "part " + (excluded.has(i) ? "off" : "")
                              }
                            >
                              <input
                                type="checkbox"
                                checked={!excluded.has(i)}
                                onChange={(e) => toggle([i], e.target.checked)}
                              />
                              <div>
                                <small
                                  className={p.role === "Você" ? "user" : ""}
                                >
                                  {i === 0
                                    ? "Título"
                                    : p.image
                                      ? "Imagem"
                                      : p.role || "Texto"}
                                </small>
                                {p.image && (
                                  <Attachment id={doc.id} source={p.image} />
                                )}
                                <span>{p.text}</span>
                              </div>
                            </label>
                          ),
                      )}
                    </div>
                  </article>
                </section>
              </>
            )}
          </>
        )}
      </section>
    </main>
  );
}
