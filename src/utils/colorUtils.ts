/**
 * Utility functions for handling colors across the application,
 * particularly useful for supporting Daltonism (color blindness) modes
 * by avoiding hardcoded RGBA strings.
 */

/**
 * Adds opacity to a hex color string.
 * @param hexColor The hex color string (e.g., '#6D28D9' or '#6D28D9FF')
 * @param opacity The opacity value between 0 and 1
 * @returns An rgba string (e.g., 'rgba(109, 40, 217, 0.4)')
 */
export const addOpacity = (hexColor: string, opacity: number): string => {
  // Remove the hash if it exists
  let hex = hexColor.replace('#', '');
  
  // Handle 3-digit hex by duplicating each character
  if (hex.length === 3) {
    hex = hex.split('').map(char => char + char).join('');
  }
  
  // Parse r, g, b values
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  
  // Handle potential parsing errors
  if (isNaN(r) || isNaN(g) || isNaN(b)) {
    return `rgba(0, 0, 0, ${opacity})`;
  }
  
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
};
