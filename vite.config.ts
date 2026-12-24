import { defineConfig } from 'vite';

// File mô hình Blender được nhúng thẳng vào mã để game chạy được cả khi chỉ là một file HTML.
export default defineConfig({ assetsInclude: ['**/*.bin'], build: { chunkSizeWarningLimit: 6000 } });
