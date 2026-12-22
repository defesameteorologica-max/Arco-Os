import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import fs from "node:fs";
import path from "node:path";
import { build, type Rollup } from "vite";

function escapeInlineTagContent(content: string, tagName: "script" | "style"): string {
  const re = new RegExp(`</${tagName}`, "gi");
  return content.replace(re, `<\\/${tagName}`);
}

export async function buildSingleFileHtml(rootDir = process.cwd()): Promise<string> {
  const result = await build({
    root: rootDir,
    configFile: false,
    publicDir: false,
    base: "./",
    logLevel: "warn",
    plugins: [react(), tailwindcss()],
    define: {
      "import.meta.env": JSON.stringify({
        DEV: false,
        PROD: true,
        MODE: "production",
        BASE_URL: "./",
        SSR: false,
      }),
    },
    resolve: {
      dedupe: ["react", "react-dom"],
      alias: {
        "@": path.resolve(rootDir),
      },
    },
    build: {
      outDir: "dist-singlefile",
      emptyOutDir: true,
      write: false,
      cssCodeSplit: false,
      assetsInlineLimit: Number.MAX_SAFE_INTEGER,
      minify: "esbuild",
      rollupOptions: {
        output: {
          format: "iife",
          name: "ArcoOSApp",
          codeSplitting: false,
        },
      },
    },
  });

  const outputs = Array.isArray(result) ? result : [result];
  let jsCode = "";
  const cssParts: string[] = [];

  for (const out of outputs) {
    if (!("output" in out)) continue;
    for (const item of out.output as Array<Rollup.OutputChunk | Rollup.OutputAsset>) {
      if (item.type === "chunk" && item.isEntry) {
        jsCode = item.code;
      } else if (item.type === "asset" && item.fileName.endsWith(".css")) {
        const source =
          typeof item.source === "string"
            ? item.source
            : Buffer.from(item.source).toString("utf8");
        cssParts.push(source);
      }
    }
  }

  if (!jsCode) {
    throw new Error("Nenhum bundle JS principal encontrado ao gerar arco-os.html.");
  }

  const indexHtmlPath = path.resolve(rootDir, "index.html");
  let html = fs.readFileSync(indexHtmlPath, "utf8");

  // Remove Vite dev module script entry
  html = html.replace(
    /<script\s+type="module"\s+src="\/src\/main\.tsx"\s*><\/script>\s*/i,
    ""
  );

  // Inject compiled Tailwind + OS CSS right before </head>
  const combinedCss = escapeInlineTagContent(cssParts.join("\n"), "style");
  const headCloseIdx = html.lastIndexOf("</head>");
  if (headCloseIdx === -1) {
    throw new Error("index.html não contém </head>.");
  }
  html =
    html.slice(0, headCloseIdx) +
    `    <style>\n${combinedCss}\n    </style>\n  ` +
    html.slice(headCloseIdx);

  // Inject IIFE bundle right before </body> (classic <script> works on both file:// and http://)
  const safeJs = escapeInlineTagContent(jsCode, "script");
  const bodyCloseIdx = html.lastIndexOf("</body>");
  if (bodyCloseIdx === -1) {
    throw new Error("index.html não contém </body>.");
  }
  html =
    html.slice(0, bodyCloseIdx) +
    `    <script>\n${safeJs}\n    </script>\n  ` +
    html.slice(bodyCloseIdx);

  const outDir = path.resolve(rootDir, "public");
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, "arco-os.html");
  fs.writeFileSync(outPath, html, "utf8");
  return outPath;
}

const isMain =
  typeof process !== "undefined" &&
  Array.isArray(process.argv) &&
  process.argv[1]?.endsWith("build-singlefile.ts");

if (isMain) {
  buildSingleFileHtml()
    .then((outPath) => {
      const sizeKb = (fs.statSync(outPath).size / 1024).toFixed(1);
      console.log(`Generated single-file HTML: ${outPath} (${sizeKb} KB)`);
    })
    .catch((err) => {
      console.error("Failed to generate single-file HTML:", err);
      process.exit(1);
    });
}
