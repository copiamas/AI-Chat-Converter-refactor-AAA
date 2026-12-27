import { test, expect, _electron as electron } from "@playwright/test";
import path from "node:path";
import { mkdir, readFile, writeFile } from "node:fs/promises";

test("Biblioteca, abertura direta, seleção e imagens locais", async ({}, info) => {
  const dir = info.outputPath("Páginas");
  const sub = path.join(dir, "Conversas");
  await mkdir(sub, { recursive: true });
  const png =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
  await writeFile(path.join(sub, "foto.png"), Buffer.from(png, "base64"));
  const samples = [
    [
      "Claude",
      '<div data-testid="user-message">Pergunta</div><div class="font-claude-response"><p>Uma resposta</p></div>',
    ],
    [
      "Gemini",
      "<user-query>Pergunta</user-query><model-response><p>Uma resposta</p></model-response>",
    ],
    [
      "ChatGPT",
      '<div data-message-author-role="user">Pergunta</div><div data-message-author-role="assistant"><p>Uma resposta</p></div>',
    ],
    [
      "Google",
      '<span jsname="y5v2y">Pergunta</span><div class="mZJni"><div hidden>kB0Yic|[[null]]</div><!--TgQPHd|||kB0Yic--><div>Uma resposta</div><img src="foto.png" alt="Foto"><img src="data:image/png;base64,' +
        png +
        '" alt="Anexo"></div>',
    ],
  ];
  for (const [name, html] of samples)
    await writeFile(
      path.join(sub, name + ".html"),
      "<title>" + name + "</title>" + html,
    );
  const output = info.outputPath("Nota.md");
  const app = await electron.launch({
    args: [
      path.resolve("dist-electron/main.cjs"),
      "--user-data-dir=" + info.outputPath("perfil"),
      path.join(sub, "Claude.html"),
    ],
    env: { ...process.env, READER_E2E: "1" },
  });
  try {
    const page = await app.firstWindow();
    await expect(page.locator("h2")).toHaveText("Claude");
    await app.evaluate(
      ({ dialog }, [folder, dest]) => {
        dialog.showOpenDialog = async () => ({
          canceled: false,
          filePaths: [folder],
        });
        dialog.showSaveDialog = async () => ({
          canceled: false,
          filePath: dest,
        });
      },
      [dir, output],
    );
    await page.getByText("Adicionar pasta").click();
    await expect(page.locator(".tree details>button")).toHaveCount(4);
    await page.reload();
    for (const [name] of samples) {
      await page
        .getByText(name + ".html", { exact: false })
        .first()
        .click();
      await expect(page.locator("h2")).toHaveText(name);
      await expect(page.locator(".nativePreview")).toBeVisible();
      await page.getByText("Criar Markdown").click();
      await expect(page.locator(".results")).toContainText("Uma resposta");
      await expect(page.locator(".results")).toContainText("Você");
      await expect(page.locator(".results")).not.toContainText("kB0Yic");
    }
    await page.getByText("Perguntas", { exact: true }).click();
    await page.getByText("Exportar Markdown").click();
    await expect(page.locator(".toast")).toBeVisible();
    const md = await readFile(output, "utf8");
    expect(md).not.toContain("Pergunta");
    expect(md).toContain("Uma resposta");
    const files = Array.from(md.matchAll(/!\[.*?\]\((.*?)\)/g));
    expect(files).toHaveLength(2);
    for (const [, file] of files)
      expect(
        await readFile(path.join(path.dirname(output), file), "base64"),
      ).toBe(png);
    await page.getByLabel("Remover pasta").click();
    await expect(page.locator(".tree details")).toHaveCount(0);
  } finally {
    await app.close();
  }
});

test("Google Modo IA salvo no Windows", async ({}, info) => {
  const file = process.env.WEBDOWN_SAMPLE;
  test.skip(!file, "Amostra local opcional");
  const app = await electron.launch({
    args: [path.resolve("dist-electron/main.cjs"), file!],
    env: { ...process.env, READER_E2E: "1" },
  });
  try {
    const page = await app.firstWindow();
    await expect(page.locator(".nativePreview")).toBeVisible();
    await page.getByText("Criar Markdown").click();
    await expect(page.locator(".user")).toHaveCount(6);
    const output = info.outputPath("Kars.md");
    await app.evaluate(({ dialog }, filePath) => {
      dialog.showSaveDialog = async () => ({ canceled: false, filePath });
    }, output);
    await page.getByText("Exportar Markdown").click();
    await expect(page.locator(".toast")).toBeVisible();
    const text = await readFile(output, "utf8");
    expect(text).toContain("No cânone principal");
    expect(text).toContain("Kars não possui um Stand");
    expect(text).not.toMatch(
      /Copiado para a área|Falha ao copiar|google.com\/goto|texto destacado/,
    );
    expect(text).toContain("The World Ultimate");
    expect(text).not.toMatch(/kB0Yic|TgQPHd|&quot;|data:image/);
    expect(text).toContain("![Kars");
    expect(text.match(/!\[/g)).toHaveLength(7);
    console.log(
      "Imagens:",
      text.match(/!\[/g)?.length,
      "Caracteres:",
      text.length,
    );
  } finally {
    await app.close();
  }
});
