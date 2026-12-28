// Finds out whether a newer build than the running one has been published.
export const buildOf = (html) => (html.match(/assets\/app\.(?:js|css)\?v=[a-f0-9]+/g) || []).sort().join();

/** Returns the newer build's id, or "" when up to date or offline. */
export async function newerBuild(running) {
  try {
    const response = await fetch("./", { cache: "no-store" });
    const latest = response.ok ? buildOf(await response.text()) : "";
    return latest && latest !== running ? latest : "";
  } catch {
    return "";
  }
}
