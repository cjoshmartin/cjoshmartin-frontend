/** "less than 1 minute", "1 minute", "3 minutes": the cards' read-time wording. */
export function minutesLabel(minutes: number): string {
  return (minutes < 1 ? 'less than 1' : minutes) + ' minute' + (minutes > 1 ? 's' : '')
}
