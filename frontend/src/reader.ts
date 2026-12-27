export type Page = {
  id: string;
  source: string;
  title: string;
  html: string;
  limited: boolean;
};
export type Folder = { root: string; files: string[]; error?: string };
export type Part = { role: string; text: string; image?: string };
export type Reader = {
  choose(): Promise<Page | null>;
  importFile(file: File): Promise<Page>;
  open(path: string): Promise<Page>;
  image(id: string, source: string): Promise<string | null>;
  onOpen(fn: (path: string) => void): () => void;
  library(action?: "add" | "remove", root?: string): Promise<Folder[]>;
  save(id: string, parts: Part[]): Promise<string | null>;
  previewShow(id: string): Promise<unknown>;
  previewHide(): Promise<void>;
  previewBounds(box: Record<string, number>): Promise<void>;
  openExternal(id: string): Promise<boolean>;
};
declare global {
  interface Window {
    readerAPI?: Reader;
  }
}

export function markdown(parts: Part[], imagePath: (index: number) => string) {
  let role = "";
  return (
    parts
      .map(({ role: next, text, image }, i) => {
        const heading = next && next !== role ? "## " + next + "\n\n" : "";
        role = next;
        return (
          heading +
          (image
            ? "![" + text.replace(/[[\]\\\n]/g, " ") + "](" + imagePath(i) + ")"
            : text)
        );
      })
      .join("\n\n") + "\n"
  );
}
