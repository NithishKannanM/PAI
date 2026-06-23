import { useRef, useEffect } from 'react'

function barHeight(index, total, time, minH, maxH) {
  const norm = index / (total - 1)
  const arch = Math.sin(norm * Math.PI)
  const phase1 = (index / total) * Math.PI * 2
  const phase2 = (index / total) * Math.PI * 5.3
  const wave =
    0.5 +
    0.25 * Math.sin(time * 1.1 + phase1) +
    0.25 * Math.sin(time * 0.7 + phase2)
  const blended = arch * 0.65 + wave * 0.35
  return minH + blended * (maxH - minH)
}

export function AuroraBars({
  barCount = 24,
  colors = ['#ffd6eb', '#ff9acb', '#ff5aa6', '#ff2d78', '#00000000'],
  maxHeightRatio = 0.92,
  minHeightRatio = 0.18,
  speed = 0.5,
  gap = 3,
  blur = 0,
  background = '#000000',
  className = '',
}) {
  const barsRef = useRef([])
  const rafRef  = useRef(null)
  const t0Ref   = useRef(null)

  const gradientStop = colors
    .map((c, i) => `${c} ${Math.round((i / (colors.length - 1)) * 100)}%`)
    .join(', ')
  const gradient = `linear-gradient(to top, ${gradientStop})`

  useEffect(() => {
    function frame(ts) {
      if (t0Ref.current === null) t0Ref.current = ts
      const t = ((ts - t0Ref.current) / 1000) * speed

      barsRef.current.forEach((bar, i) => {
        if (!bar) return
        const h = barHeight(i, barCount, t, minHeightRatio, maxHeightRatio)
        bar.style.height = `${h * 100}%`
      })

      rafRef.current = requestAnimationFrame(frame)
    }

    rafRef.current = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(rafRef.current)
  }, [barCount, speed, minHeightRatio, maxHeightRatio])

  return (
    <div
      className={`relative w-full h-full overflow-hidden ${className}`}
      style={{ background }}
    >
      <div className="absolute inset-0 flex items-end">
        {Array.from({ length: barCount }).map((_, i) => (
          <div
            key={i}
            style={{
              flex: 1,
              height: '100%',
              display: 'flex',
              alignItems: 'flex-end',
              padding: `0 ${gap / 2}px`,
            }}
          >
            <div
              ref={el => (barsRef.current[i] = el)}
              style={{
                width: '100%',
                height: `${barHeight(i, barCount, 0, minHeightRatio, maxHeightRatio) * 100}%`,
                background: gradient,
                borderRadius: '9999px 9999px 0 0',
                filter: blur > 0 ? `blur(${blur}px)` : undefined,
                opacity: 0.9,
                willChange: 'height',
              }}
            />
          </div>
        ))}
      </div>

      {/* vignette — fades edges to black */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 90% 70% at 50% 100%, transparent 30%, #00000099 80%, #000000ee 100%)',
        }}
      />
    </div>
  )
}
