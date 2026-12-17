/*
  AcidsPage.tsx — Acids and bases: what pH means, strong vs weak acids, conjugate bases, and why
  some acids are stronger than others (size, electronegativity, sharing the charge).

  Two modes, like the other topics:
    • Lessons: five short lessons (src/acids/lessons.ts).
    • Explore: pick an acid, see the H it gives away, flip to its conjugate base, and watch a
      beaker of 100 molecules at three concentrations.
  3D shapes: PubChem's computed conformers (Illustrative). pKa values and sources: src/acids/data.ts.
*/
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon'
import ModeSwitch from '../components/ModeSwitch'
import TopicLayout, { Legend, Toggle, ToolButton } from '../components/TopicLayout'
import LessonPanel from '../lessons/LessonPanel'
import { lessonPeek } from '../lessons/peek'
import { useStoredState } from '../lessons/progress'
import type { Depth } from '../lessons/types'
import { useLessons } from '../lessons/useLessons'
import AcidLabels from '../acids/AcidLabels'
import { AcidScene, type AcidForm, type ShownMolecule } from '../acids/AcidScene'
import Beaker, { CONCENTRATIONS } from '../acids/Beaker'
import { ACIDS, acidById, EXTRAS, shareText, solution, STRENGTH_LABEL, type Strength } from '../acids/data'
import { ACID_LESSONS, type AcidLessonView } from '../acids/lessons'
import '../pages/AminoPage.css'
import './AcidsPage.css'

/** Shown while the lesson list is open. */
const COVER: AcidLessonView = { molecules: [{ id: 'acetic', form: 'acid' }] }
const KIND: Record<Strength, string> = { strong: 'Strong acid', weak: 'Weak acid', 'very-weak': 'Very weak acid' }
const STRENGTHS: Strength[] = ['strong', 'weak', 'very-weak']

export default function AcidsPage() {
  const [mode, setMode] = useStoredState<'lessons' | 'explore'>('ps.acids.mode', 'lessons')
  const [depth, setDepth] = useStoredState<Depth>('ps.depth', 'standard')
  const L = useLessons(ACID_LESSONS, 'acids')
  useEffect(() => {
    if (L.fromLink) setMode('lessons')
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const inLessons = mode === 'lessons'

  /* ---------- Explore state ---------- */
  const [pick, setPick] = useStoredState('ps.acids.pick', 'acetic')
  const [form, setForm] = useState<AcidForm>('acid')
  const [conc, setConc] = useState(0.1)
  const [spin, setSpin] = useState(false)
  const acid = acidById(ACIDS.some((a) => a.id === pick) ? pick : 'acetic')

  /* ---------- what the 3D view shows ---------- */
  const lessonView: AcidLessonView = L.step ? (L.revealed && L.step.revealView ? L.step.revealView : L.step.view) : COVER
  const molecules: ShownMolecule[] = useMemo(() => (inLessons ? lessonView.molecules : [{ id: acid.id, form }]), [inLessons, lessonView, acid, form])
  const beaker = inLessons ? lessonView.beaker : { id: acid.id, conc }

  const hostRef = useRef<HTMLDivElement>(null)
  const [scene, setScene] = useState<AcidScene | null>(null)
  useEffect(() => {
    const sc = new AcidScene(hostRef.current!)
    setScene(sc)
    return () => {
      sc.dispose()
      setScene(null)
    }
  }, [])
  const markH = !(inLessons && lessonView.hideH && L.taskStatus !== 'correct')
  useEffect(() => scene?.setView(molecules, { markH }), [scene, molecules, markH])
  useEffect(() => scene?.stage.setAutoRotate(spin), [scene, spin])

  /* ---------- clicks on the model (lesson tasks) ---------- */
  const down = useRef<{ x: number; y: number } | null>(null)
  const onPointerDown = (e: React.PointerEvent) => (down.current = { x: e.clientX, y: e.clientY })
  const onPointerUp = (e: React.PointerEvent) => {
    const d = down.current
    down.current = null
    if (!scene || !d || !inLessons || !L.step?.task || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) return
    const r = hostRef.current!.getBoundingClientRect()
    const hit = scene.pick(e.clientX - r.left, e.clientY - r.top)
    if (hit) L.report({ leavingH: hit.leavingH, el: hit.el })
  }

  const sol = solution(acid, 0.1)
  const shownName =
    molecules.length > 1
      ? 'Side by side'
      : (() => {
          const m = molecules[0]
          const a = ACIDS.find((x) => x.id === m.id)
          if (a) return m.form === 'acid' ? `${a.name} (${a.formula})` : `${a.base.name[0].toUpperCase()}${a.base.name.slice(1)} (${a.base.formula})`
          const e = EXTRAS[m.id as keyof typeof EXTRAS]
          return e ? `${e.name} (${e.formula})` : m.id
        })()

  const panel = inLessons ? (
    <LessonPanel
      listTitle="Learn acids and bases"
      listBlurb="Five short lessons: what pH means, strong and weak acids, conjugate bases, and why some acids are stronger than others."
      lessons={L.lessons}
      lesson={L.lesson}
      stepIndex={L.stepIndex}
      depth={depth}
      taskStatus={L.taskStatus}
      completed={L.completed}
      onDepth={setDepth}
      onOpen={L.open}
      onStep={L.goTo}
      onExit={L.exit}
      onClose={() => setMode('explore')}
      onQuizDone={L.onQuizDone}
      practiceTopic="acids"
    />
  ) : (
    <section className="lesson aa-panel" aria-label="Explore acids">
      <ModeSwitch mode="explore" onChange={() => setMode('lessons')} />
      <header>
        <p className="lesson-kicker">{KIND[acid.strength]}</p>
        <h2 className="aa-title">{acid.name}</h2>
        <p className="aa-family mono">{acid.formula}</p>
      </header>

      <p className="aa-blurb">{acid.why}</p>

      <dl className="aa-facts">
        <div>
          <dt>pKa</dt>
          <dd>{acid.pKa === undefined ? 'none needed: splits completely' : <span className="mono">{acid.pKaText ?? acid.pKa.toFixed(2)}</span>}</dd>
        </div>
        <div>
          <dt>After giving away H⁺</dt>
          <dd>
            {acid.base.name}, <span className="mono">{acid.base.formula}</span>
          </dd>
        </div>
        <div>
          <dt>In 0.1 M solution</dt>
          <dd>
            pH <span className="mono">{sol.pH.toFixed(1)}</span> · {shareText(sol.split)} split
          </dd>
        </div>
      </dl>

      {/* On phones the beaker sits here instead of under the model (see AcidsPage.css). */}
      <div className="ab-panel-beaker">
        <Beaker acid={acid} conc={conc} compact />
      </div>

      {STRENGTHS.map((st) => (
        <div key={st} className="aa-group">
          <p className="aa-group-name">{STRENGTH_LABEL[st]}</p>
          <div className="aa-chips" role="radiogroup" aria-label={STRENGTH_LABEL[st]}>
            {ACIDS.filter((a) => a.strength === st).map((a) => (
              <button key={a.id} role="radio" aria-checked={a.id === acid.id} className={`chip ${a.id === acid.id ? 'is-active' : ''}`} onClick={() => setPick(a.id)} title={a.name}>
                {a.formula}
              </button>
            ))}
          </div>
        </div>
      ))}

      <Link to="/practice?topic=acids" className="btn btn-sm aa-practice">
        Practice this topic <Icon name="arrow" size={16} />
      </Link>

      <p className="lesson-note">
        Shapes: PubChem’s computed models. pKa values at 25 °C from published tables; pH and “how many split” are calculated
        from them. Strong acids have no reliable pKa: they split completely in water.
      </p>
    </section>
  )

  const beakerCard = beaker ? (
    <div className={`aa-lesson-chart ${inLessons ? '' : 'ab-stage-beaker'}`}>
      <Beaker acid={acidById(beaker.id)} conc={beaker.conc} compact={inLessons} />
    </div>
  ) : null
  const control = inLessons ? (
    (beakerCard ?? undefined)
  ) : (
    <>
      {beakerCard}
      <div className="aa-control is-bare ab-control">
        <div className="aa-presets" role="radiogroup" aria-label="Show">
          {(['acid', 'base'] as const).map((f) => (
            <button key={f} role="radio" aria-checked={form === f} className={`chip ${form === f ? 'is-active' : ''}`} onClick={() => setForm(f)}>
              {f === 'acid' ? 'Acid' : 'After losing H⁺'}
            </button>
          ))}
        </div>
        <span className="ab-sep" aria-hidden="true" />
        <div className="aa-presets" role="radiogroup" aria-label="Concentration">
          {CONCENTRATIONS.map((c) => (
            <button key={c} role="radio" aria-checked={conc === c} className={`chip ${conc === c ? 'is-active' : ''}`} onClick={() => setConc(c)}>
              {c} M
            </button>
          ))}
        </div>
      </div>
    </>
  )

  const showsBase = molecules.some((m) => m.form === 'base' && m.id !== 'ammonium')
  const showsAcid = molecules.some((m) => m.form === 'acid')
  return (
    <TopicLayout
      className={`aa-page ab-page ${!inLessons ? 'has-aa-control' : ''} ${beaker ? 'has-ab-beaker' : ''}`}
      panel={panel}
      label={{ kind: 'illustrative', name: shownName, source: 'computed 3D shape from PubChem' }}
      options={
        <>
          <Toggle label="Spin" on={spin} onChange={setSpin} />
          <ToolButton onClick={() => scene?.resetView()}>Reset view</ToolButton>
        </>
      }
      control={control}
      legend={
        <Legend
          items={[
            ...(showsAcid && markH ? [{ label: 'H that leaves as H⁺', color: '#ffd27a' }] : []),
            ...(showsBase ? [{ label: '− charge', color: '#ff6b7a' }] : []),
          ]}
        />
      }
      peek={lessonPeek(inLessons ? L : { lesson: null, step: null, stepIndex: 0 }, 'Acids and bases', L.goTo)}
    >
      <div
        ref={hostRef}
        className={`topic-canvas ${inLessons && L.step?.task && L.taskStatus !== 'correct' ? 'is-picking' : ''}`}
        role="img"
        aria-label={`3D model: ${shownName}. Drag to rotate.`}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
      />
      {scene && <AcidLabels scene={scene} version={`${molecules.map((m) => m.id + m.form).join()}${markH}`} />}
    </TopicLayout>
  )
}
