import { contextBridge, ipcRenderer, webUtils } from "electron";
import type { Reader } from "../reader";
const api: Reader = {
  choose: () => ipcRenderer.invoke("reader:choose"),
  importFile: (file) =>
    ipcRenderer.invoke("reader:import", webUtils.getPathForFile(file)),
  open: (file) => ipcRenderer.invoke("reader:import", file),
  image: (id, source) => ipcRenderer.invoke("reader:image", id, source),
  onOpen(fn) {
    const receive = (_: unknown, file: string) => fn(file);
    ipcRenderer.on("reader:open", receive);
    ipcRenderer.send("reader:ready");
    return () => ipcRenderer.removeListener("reader:open", receive);
  },
  library: (action, root) => ipcRenderer.invoke("reader:library", action, root),
  save: (id, parts) => ipcRenderer.invoke("reader:export", id, parts),
  previewShow: (id) => ipcRenderer.invoke("reader:preview-show", id),
  previewHide: () => ipcRenderer.invoke("reader:preview-hide"),
  previewBounds: (box) => ipcRenderer.invoke("reader:preview-bounds", box),
  openExternal: (id) => ipcRenderer.invoke("reader:open-external", id),
};
contextBridge.exposeInMainWorld("readerAPI", api);
