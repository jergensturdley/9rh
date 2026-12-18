export function isRendererNavigationAllowed(
  url: string,
  rendererUrl: string,
  devServerUrl?: string,
): boolean {
  try {
    if (devServerUrl !== undefined) {
      return new URL(url).origin === new URL(devServerUrl).origin;
    }
    return new URL(url).href === new URL(rendererUrl).href;
  } catch {
    return false;
  }
}
