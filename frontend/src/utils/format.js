/**
 * Utilitaires de formatage pour l'affichage des données
 */

/**
 * Formate un nombre avec séparateur de milliers
 * @param {number|string} value - Valeur à formater
 * @param {string} locale - Locale (défaut: 'fr-FR')
 * @returns {string} Nombre formaté
 * 
 * Exemples:
 * formatNumber(1234) → "1 234"
 * formatNumber(1234567) → "1 234 567"
 * formatNumber(1234.56) → "1 234,56"
 */
export function formatNumber(value, locale = 'fr-FR') {
  if (value == null || value === '' || isNaN(value)) return '—'
  return Number(value).toLocaleString(locale)
}

/**
 * Formate un pourcentage avec 1 décimale
 * @param {number} value - Valeur décimale (0-1) ou pourcentage (0-100)
 * @param {number} decimals - Nombre de décimales (défaut: 1)
 * @returns {string} Pourcentage formaté
 * 
 * Exemples:
 * formatPercent(0.4523) → "45,2%"
 * formatPercent(45.23) → "45,2%"
 */
export function formatPercent(value, decimals = 1) {
  if (value == null || isNaN(value)) return '—'
  
  // Si la valeur est entre 0 et 1, multiplier par 100
  const percent = value > 0 && value < 1 ? value * 100 : value
  
  return `${percent.toFixed(decimals).replace('.', ',')}%`
}

/**
 * Formate un montant en FCFA
 * @param {number} value - Montant
 * @returns {string} Montant formaté
 * 
 * Exemples:
 * formatCurrency(450000) → "450 000 FCFA"
 */
export function formatCurrency(value) {
  if (value == null || isNaN(value)) return '—'
  return `${formatNumber(value)} FCFA`
}

/**
 * Formate un nombre compact (K, M, B)
 * @param {number} value - Valeur à formater
 * @returns {string} Nombre formaté en compact
 * 
 * Exemples:
 * formatCompact(1234) → "1,2K"
 * formatCompact(1234567) → "1,2M"
 */
export function formatCompact(value) {
  if (value == null || isNaN(value)) return '—'
  
  const num = Number(value)
  
  if (num >= 1000000000) {
    return `${(num / 1000000000).toFixed(1).replace('.', ',')}B`
  }
  if (num >= 1000000) {
    return `${(num / 1000000).toFixed(1).replace('.', ',')}M`
  }
  if (num >= 1000) {
    return `${(num / 1000).toFixed(1).replace('.', ',')}K`
  }
  
  return formatNumber(num)
}
