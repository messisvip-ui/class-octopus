// Converts a Windows file path to a local-file:// URL
// Uses custom protocol registered in electron/main.ts to bypass renderer security
export function toFileUrl(filePath: string): string {
  if (!filePath) return ''
  // Normalize backslashes to forward slashes
  const normalized = filePath.replace(/\\/g, '/')
  // Use custom protocol: local-file://C:/Users/...
  // The path is URL-encoded by the browser when used in src/url()
  return `local-file://${normalized}`
}
