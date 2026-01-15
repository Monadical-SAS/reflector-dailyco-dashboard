/**
 * Generates a deterministic HSL color from a string ID
 * Same ID always produces the same color
 *
 * @param id - Meeting or recording ID
 * @returns HSL color string (e.g., "hsl(210, 70%, 85%)")
 */
export function generateColorFromId(id: string): string {
  // Simple hash function - sum character codes
  let hash = 0
  for (let i = 0; i < id.length; i++) {
    hash = id.charCodeAt(i) + ((hash << 5) - hash)
    hash = hash & hash // Convert to 32-bit integer
  }

  // Generate hue (0-360) from hash
  const hue = Math.abs(hash) % 360

  // Use consistent saturation and lightness for good visibility
  // 70% saturation for vibrant but not overwhelming colors
  // 85% lightness for pastel background that doesn't interfere with text
  return `hsl(${hue}, 70%, 85%)`
}

/**
 * Grey color for orphan recordings (no meeting_id)
 */
export const ORPHAN_COLOR = 'hsl(0, 0%, 90%)'

/**
 * Dark mode version of grey for orphans
 */
export const ORPHAN_COLOR_DARK = 'hsl(0, 0%, 25%)'
