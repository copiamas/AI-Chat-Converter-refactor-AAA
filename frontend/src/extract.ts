import type { Part } from "./reader";

// Template contents are inert. Never attach saved nodes to the app.
export function parse(html: string) {
  const template = document.createElement("template");
  template.innerHTML = html;
  return template.content;
}
const profiles = [
  {
    name: "ChatGPT",
    user: '[data-message-author-role="user"]',
    ai: '[data-message-author-role="assistant"]',
  },
  {
    name: "Claude",
    user: '[data-testid="user-message"],.font-user-message',
    ai: '[data-testid="assistant-message"],.font-claude-response,.font-claude-message',
  },
  {
    name: "Gemini",
    user: "user-query,.query-text",
    ai: "model-response,.model-response-text",
  },
  {
    name: "Google · Modo IA",
    user: '[jsname="y5v2y"]',
    ai: '.mZJni,[data-attrid="wa:/description"]',
  },
];
export function profile(dom: DocumentFragment) {
  return profiles.find((p) => dom.querySelector(p.ai));
}
export function extract(html: string) {
  const dom = parse(html);
  const parts: Part[] = [];
  const site = profile(dom);
  dom
    .querySelectorAll(
      'script,style,template,noscript,svg,nav,footer,textarea,form,iframe,dialog,[hidden],[aria-hidden="true"],[contenteditable="true"],.sr-only,.cdk-visually-hidden,[data-crb-el]',
    )
    .forEach((el) => el.remove());
  dom.querySelectorAll("[style]").forEach((el) => {
    if (
      /(?:display\s*:\s*none|visibility\s*:\s*hidden)/i.test(
        el.getAttribute("style") || "",
      )
    )
      el.remove();
  });
  dom
    .querySelectorAll('button,[role="button"]:not(span)')
    .forEach((el) => el.replaceWith(...el.querySelectorAll("img")));
  if (site?.name.startsWith("Google")) {
    dom
      .querySelectorAll(
        'img.IpiY3d,img.Z9Uohb,.DBd2Wb,[data-skip-highlighting],.v4bSkd,[role="status"]',
      )
      .forEach((el) => el.remove());
  }
  let role = "",
    buffer = "";
  function flush() {
    const text = buffer
      .replace(/\[(?:Início|Fim) do texto destacado\]/gi, "")
      .replace(/[ \t]+/g, " ")
      .replace(/ +([.,;!?])/g, "$1")
      .trim();
    if (text && !/^[-*]$/.test(text)) parts.push({ role, text });
    buffer = "";
  }
  function walk(node: Node) {
    if (node.nodeType === Node.TEXT_NODE) {
      const value = node.textContent || "";
      if (!/^\s*(?:TgQPHd\|+|[\w-]{4,12}\|\[\[)/.test(value))
        buffer += value.replace(/\s+/g, " ");
      return;
    }
    if (!(node instanceof Element)) return;
    const tag = node.localName;
    if (tag === "img") {
      const image =
        node.getAttribute("src") || node.getAttribute("data-src") || "";
      if (
        !image ||
        /^(?:https?:|\/\/|blob:|file:|data:(?!image\/(?:jpeg|jpg|gif|png|webp);base64,))/i.test(
          image,
        ) ||
        /(?:favicon|avatar|\.svg$)/i.test(image)
      )
        return;
      if (
        ["width", "height"].some(
          (k) => node.hasAttribute(k) && Number(node.getAttribute(k)) <= 32,
        )
      )
        return;
      flush();
      parts.push({
        role,
        image,
        text: node.getAttribute("alt") || "Imagem " + (parts.length + 1),
      });
      return;
    }
    if (tag === "pre") {
      flush();
      const code = (node.querySelector("code") || node).textContent || "";
      const fence = String.fromCharCode(96).repeat(
        Math.max(
          3,
          ...Array.from(code.matchAll(/\x60+/g), (m) => m[0].length + 1),
        ),
      );
      parts.push({ role, text: fence + "\n" + code.trimEnd() + "\n" + fence });
      return;
    }
    if (tag === "table") {
      flush();
      const rows = Array.from(node.querySelectorAll("tr"), (row) =>
        Array.from(
          row.cells,
          (c) =>
            c.textContent?.trim().replace(/\|/g, "\\|").replace(/\s+/g, " ") ||
            "",
        ),
      );
      if (rows.length) {
        rows.splice(
          1,
          0,
          rows[0].map(() => "---"),
        );
        parts.push({
          role,
          text: rows.map((r) => "| " + r.join(" | ") + " |").join("\n"),
        });
      }
      node.querySelectorAll("img").forEach(walk);
      return;
    }
    if (tag === "br") {
      buffer += "\n";
      return;
    }
    const block =
      /^(div|p|article|section|ul|ol|li|h[1-6]|blockquote|hr)$/.test(tag) ||
      node.matches(".hDpJub");
    if (block) flush();
    if (tag === "li")
      buffer += node.parentElement?.localName === "ol" ? "1. " : "- ";
    if (tag === "blockquote") buffer += "> ";
    if (/^h\d$/.test(tag)) buffer += "#".repeat(Number(tag[1])) + " ";
    const href = node.getAttribute("href") || "";
    const link =
      tag === "a" &&
      /^https?:\/\//i.test(href) &&
      !/google\.[^/]+\/goto\?/i.test(href) &&
      node.textContent?.trim() &&
      !node.querySelector("img");
    const bold =
      /^(strong|b)$/.test(tag) && !node.parentElement?.closest("strong,b");
    const mark = link
      ? "["
      : tag === "code"
        ? String.fromCharCode(96)
        : bold
          ? "**"
          : /^(em|i)$/.test(tag)
            ? "*"
            : "";
    buffer += mark;
    node.childNodes.forEach(walk);
    buffer += link ? "](<" + href.replace(/[<>\n]/g, "") + ">)" : mark;
    if (block) flush();
  }
  if (site) {
    const selector = site.user + "," + site.ai;
    dom.querySelectorAll(selector).forEach((el) => {
      if (el.parentElement?.closest(selector)) return;
      role = el.matches(site.user) ? "Você" : site.name;
      walk(el);
      flush();
    });
  } else {
    dom
      .querySelectorAll('title,header[role="banner"],aside[role="navigation"]')
      .forEach((el) => el.remove());
    const root = dom.querySelector('main,[role="main"]') || dom;
    root.childNodes.forEach(walk);
    flush();
  }
  return parts;
}
