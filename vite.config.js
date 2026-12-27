import { defineConfig, loadEnv } from "vite";
import { clientPolicy } from "./scripts/client-config.mjs";

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const headers = command === "build" && mode !== "legacy-test" ? clientPolicy(env) : undefined;
  const previewHeaders = mode !== "legacy-test" && env.VITE_API_URL ? clientPolicy(env) : undefined;
  return {
    base: "/",
    server: { port: 5173, strictPort: true, host: "127.0.0.1" },
    build: { target: "es2022", assetsDir: "bundle" },
    preview: { headers: previewHeaders },
    plugins: headers
      ? [
          {
            name: "pages-headers",
            generateBundle() {
              const all = Object.entries(headers)
                .map(([name, value]) => "  " + name + ": " + value)
                .join("\n");
              this.emitFile({
                type: "asset",
                fileName: "_headers",
                source:
                  "/*\n" +
                  all +
                  "\n/bundle/*\n  Cache-Control: public, max-age=31536000, immutable\n/revision.txt\n  Cache-Control: no-store\n/index.html\n  Cache-Control: no-cache\n/\n  Cache-Control: no-cache\n",
              });
            },
          },
        ]
      : [],
  };
});
