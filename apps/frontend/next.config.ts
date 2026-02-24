import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Désactiver l'optimisation d'images pour simplifier le déploiement
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
