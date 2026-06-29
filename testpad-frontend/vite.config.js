import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            "@app": path.resolve(__dirname, "src/app"),
            "@config": path.resolve(__dirname, "src/config"),
            "@layouts": path.resolve(__dirname, "src/layouts"),
            "@pages": path.resolve(__dirname, "src/pages"),
            "@components": path.resolve(__dirname, "src/components"),
            "@features": path.resolve(__dirname, "src/features"),
            "@services": path.resolve(__dirname, "src/services"),
            "@routes": path.resolve(__dirname, "src/routes"),
            "@types": path.resolve(__dirname, "src/types"),
            "@utils": path.resolve(__dirname, "src/utils")
        }
    },
    server: {
        proxy: {
            "/lms-api": {
                target: "http://localhost:7001",
                changeOrigin: true,
                rewrite: function (path) { return path.replace(/^\/lms-api/, ""); }
            }
        }
    }
});
