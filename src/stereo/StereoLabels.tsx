/*
  StereoLabels.tsx — HTML labels pinned to the stereochemistry 3D view: element symbols,
  priority numbers, R/S, picked groups and mismatch marks. Used by the Stereochemistry page
  and by Practice.
*/
import { useEffect, useRef, useState } from 'react'
import type { StereoLabel, StereoScene } from './StereoScene'
import '../pages/StereoPage.css'

/** HTML labels pinned to the 3D scene: element symbols, priorities, R/S, mismatch marks. */
export default function StereoLabels({ scene, opts }: { scene: StereoScene; opts: { priorities: boolean; rs: boolean; elements: boolean } }) {
  const [labels, setLabels] = useState<StereoLabel[]>([])
  const refs = useRef(new Map<string, HTMLDivElement>())
  const sig = useRef('')
  useEffect(() => {
    const place = () => {
      const list = scene.labels(opts)
      const s = list.map((l) => `${l.key}:${l.text}`).join('|')
      if (s !== sig.current) {
        sig.current = s
        setLabels(list)
      }
      for (const l of list) {
        const el = refs.current.get(l.key)
        if (!el) continue
        const q = scene.stage.project(l.pos)
        el.style.visibility = q.behind ? 'hidden' : 'visible'
        el.style.transform = `translate(${q.x}px, ${q.y}px) translate(-50%, -50%)`
      }
    }
    place()
    return scene.stage.onAfterRender(place)
  }, [scene, opts])
  // New labels are positioned on the next frame, so ask for one.
  useEffect(() => scene.stage.requestRender(), [scene, labels])
  return (
    <div className="overlay" aria-hidden="true">
      {labels.map((l) => (
        <div
          key={l.key}
          ref={(el) => {
            if (el) refs.current.set(l.key, el)
            else refs.current.delete(l.key)
          }}
          className={`st-label is-${l.kind} ${l.rank ? `is-p${l.rank}` : ''}`}
        >
          {l.text}
        </div>
      ))}
    </div>
  )
}

