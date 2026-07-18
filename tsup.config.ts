import { defineConfig } from 'tsup';
import fs from 'fs';
import path from 'path';

export default defineConfig({
  entry: ['src/index.ts', 'bin/cli.ts'],
  format: ['cjs', 'esm'],
  dts: true,
  splitting: false,
  sourcemap: true,
  clean: true,
  minify: false,
  async onSuccess() {
    const srcDir = path.join(process.cwd(), 'src', 'templates');
    const distSrcDir = path.join(process.cwd(), 'dist', 'src', 'templates');
    const distBinDir = path.join(process.cwd(), 'dist', 'bin', 'templates');

    fs.mkdirSync(distSrcDir, { recursive: true });
    fs.mkdirSync(distBinDir, { recursive: true });

    if (fs.existsSync(srcDir)) {
      const files = fs.readdirSync(srcDir);
      for (const file of files) {
        if (file.endsWith('.html')) {
          fs.copyFileSync(path.join(srcDir, file), path.join(distSrcDir, file));
          fs.copyFileSync(path.join(srcDir, file), path.join(distBinDir, file));
        }
      }
    }
  },
});
