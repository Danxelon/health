/**
 * Resolves a public/ static asset path for both root (`/`) and GitHub Pages
 * subpath (`/health/`) deployments.
 */
export function assetUrl(filename: string): string {
  const clean = filename.replace(/^\/+/, "");
  const isHealthSubpath =
    typeof window !== "undefined" && window.location.pathname.startsWith("/health");
  return isHealthSubpath ? `/health/${clean}` : `/${clean}`;
}
