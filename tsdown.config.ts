import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: {
    main: './src/index.ts',
  },
  platform: 'browser',
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
  outDir: 'dist',
  outExtensions({ format }) {
    return {
      js: format === 'cjs' ? '.cjs' : '.js',
    }
  },
  target: 'es2020',
  minify: 'dce-only',
})
