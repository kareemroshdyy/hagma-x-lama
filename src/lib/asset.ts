// Resolve a public asset path against the app's base URL (so it works both in
// dev at "/" and on GitHub Pages under "/hagma-x-lama/").
export const asset = (p: string) => import.meta.env.BASE_URL + p.replace(/^\/+/, "");
