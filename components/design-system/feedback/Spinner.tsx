/*
 * Loader, from app/components/Loader (replaced by this in REP-242): a ring of 16 mint pixels where an 8-pixel arc chases around
 * once a second. "page" fills 80vh; "small" scales to 40% and fills its parent (image placeholders).
 */
export interface SpinnerProps {
  /** page: 70px ring centered in an 80vh box (page loads). small: the same ring at 40% (28px), centered in its parent (image placeholders). */
  size?: 'page' | 'small'
  /** Override the box height (page size only fills 80vh by default). */
  height?: number | string
}

const DOTS = [[0, -30], [10, -30], [20, -20], [30, -10], [30, 0], [30, 10], [20, 20], [10, 30], [0, 30], [-10, 30], [-20, 20], [-30, 10], [-30, 0], [-30, -10], [-20, -20], [-10, -30]]

function keyframes(): string {
  let out = '@keyframes ds-spin {'
  for (let k = 0; k <= 16; k++) {
    const pct = (k * 6.25).toFixed(2).replace(/\.00$/, '')
    const shadows = DOTS.map(([x, y], i) => {
      const on = ((i - (k % 16) + 16) % 16) < 8
      return x + 'px ' + y + 'px ' + (on ? 'var(--primary)' : 'transparent')
    }).join(',')
    out += pct + '%{box-shadow:' + shadows + '}'
  }
  return out + '}'
}

const KEYFRAMES = keyframes()

export function Spinner({ size = 'page', height }: SpinnerProps) {
  const small = size === 'small'
  return (
    <div role="status" aria-label="Loading" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: height != null ? height : small ? '100%' : '80vh', width: small ? '100%' : 'auto' }}>
      <style>{KEYFRAMES}</style>
      <div style={{ height: 100, width: 100, position: 'relative', transform: small ? 'scale(0.4)' : 'none' }}>
        <div style={{ position: 'absolute', top: '50%', left: '50%', height: 10, width: 10, margin: '-5px 0 0 -5px', animation: 'ds-spin 1s linear infinite' }}></div>
      </div>
    </div>
  )
}
