import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Frontend component tests do not share PostgreSQL, so parallel execution stays enabled.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    fileParallelism: true,
    setupFiles: ['./tests/setup.tsx'],
    include: ['tests/**/*.test.{ts,tsx}'],
  },
});