// The historical browser specs seed v23 files themselves. This build has no
// network gate or supabase session and is never used by dev, CI release or Pages.
import { build } from "vite";
await build({
  mode: "legacy-test",
  build: { outDir: "test-dist" },
  plugins: [
    {
      name: "legacy-entry",
      enforce: "pre",
      transform(code, id) {
        if (id.endsWith("/src/main.tsx")) return code.replace("./Online/Root", "./Core/Game");
      },
    },
  ],
});
