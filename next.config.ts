import type { NextConfig } from "next";

/**
 * GitHub Pages: con STATIC_EXPORT=1 el sitio se exporta como HTML estático (carpeta `out`) y, si es un sitio de proyecto,
 * BASE_PATH lleva el nombre del repo (por ejemplo /edificio-ie1). En un export estático no hay servidor: no existen las
 * redirecciones, ni `cacheComponents` ni `partialPrefetching`, así que esas opciones quedan solo para el modo normal.
 */
const isExport = process.env.STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_BASE_PATH: isExport ? (process.env.BASE_PATH ?? "") : "" },
  ...(isExport
    ? { output: "export" as const, trailingSlash: true, basePath: process.env.BASE_PATH ?? "" }
    : {
        cacheComponents: true,
        partialPrefetching: true,
        async redirects() {
          return [
            { source: "/monofasico", destination: "/uf-3amb", permanent: true },
            { source: "/trifasico", destination: "/uf-4amb", permanent: true },
          ];
        },
      }),
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
