/*
  AminoPage.tsx — Amino acids: the shared backbone, side-chain families, handedness (L = S,
  except cysteine), charges at different pH, and the isoelectric point.

  Two modes, like the other topics:
    • Lessons: five short lessons (src/amino/lessons.ts).
    • Explore: pick any of the 20, slide the pH, and watch each group gain or lose its proton,
      with the net charge and the charge-vs-pH curve beside it.
  3D shapes: PubChem's computed conformers (Illustrative). pKa values: Dawson et al. 1986 via
  Voet & Voet; every pI is calculated from them. Checked in tests/amino.test.ts.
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
import AminoLabels from '../amino/AminoLabels'
import { AminoScene, FAMILY_COLOR } from '../amino/AminoScene'
import { AMINO, aminoByThree, type AminoAcid, FAMILY_LABEL, FAMILY_ORDER, fmt2, fmtCharge, fmtPH, groups, majorForm, netCharge, pIShortcut, short } from '../amino/data'
import { buildForm, formAt, type AminoForm } from '../amino/forms'
import { AMINO_LESSONS, type AminoInput, type AminoLessonView } from '../amino/lessons'
import TitrationChart from '../amino/TitrationChart'
import './AminoPage.css'

/** Shown while the lesson list is open. */
const COVER: AminoLessonView = { amino: 'ALA', pH: 7, sideGlow: true, charges: true }
const PRESETS = [1, 7.4, 13]

export default function AminoPage() {
  const [mode, setMode] = useStoredState<'lessons' | 'explore'>('ps.amino.mode', 'lessons')
  const [depth, setDepth] = useStoredState<Depth>('ps.depth', 'standard')
  const L = useLessons(AMINO_LESSONS, 'amino')
  useEffect(() => {
    if (L.fromLink) setMode('lessons')
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const inLessons = mode === 'lessons'

  /* ---------- Explore state ---------- */
  const [three, setThree] = useStoredState('ps.amino.pick', 'ALA')
  const [pH, setPH] = useState(7.4)
  const [sideGlow, setSideGlow] = useState(true)
  const [charges, setCharges] = useState(true)
  const [elements, setElements] = useState(false)
  const [rs, setRs] = useState(false)
  const [spin, setSpin] = useState(false)

  /* ---------- what the 3D view shows ---------- */
  const lessonView: AminoLessonView = L.step ? (L.revealed && L.step.revealView ? L.step.revealView : L.step.view) : COVER
  const amino = aminoByThree(inLessons ? lessonView.amino : (AMINO.some((a) => a.three === three) ? three : 'ALA'))
  const shownPH = inLessons ? lessonView.pH : pH
  // Lessons draw the uncharged molecule (–NH₂, –COOH) until a step turns charges on.
  const neutral = inLessons && !lessonView.charges
  const form = useMemo(() => (neutral ? neutralForm(amino) : formAt(amino, shownPH)), [amino, shownPH, neutral])

  const hostRef = useRef<HTMLDivElement>(null)
  const [scene, setScene] = useState<AminoScene | null>(null)
  useEffect(() => {
    const sc = new AminoScene(hostRef.current!)
    setScene(sc)
    return () => {
      sc.dispose()
      setScene(null)
    }
  }, [])
  const view = useMemo(
    () =>
      inLessons
        ? {
            form,
            poseKey: amino.three,
            family: amino.family,
            sideGlow: !!lessonView.sideGlow,
            caGlow: !!lessonView.caGlow,
            charges: !!lessonView.charges,
            elements: !!lessonView.elements,
            rs: !!lessonView.rs,
            parts: !!lessonView.parts,
          }
        : { form, poseKey: amino.three, family: amino.family, sideGlow, charges, elements, rs },
    [inLessons, form, amino, lessonView, sideGlow, charges, elements, rs],
  )
  useEffect(() => scene?.setView(view), [scene, view])
  useEffect(() => scene?.stage.setAutoRotate(spin), [scene, spin])

  /* ---------- clicks on the model (lesson tasks) ---------- */
  const down = useRef<{ x: number; y: number } | null>(null)
  const onPointerDown = (e: React.PointerEvent) => (down.current = { x: e.clientX, y: e.clientY })
  const onPointerUp = (e: React.PointerEvent) => {
    const d = down.current
    down.current = null
    if (!scene || !d || !inLessons || !L.step?.task || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) return
    const r = hostRef.current!.getBoundingClientRect()
    const atom = scene.pick(e.clientX - r.left, e.clientY - r.top)
    if (atom === null) return
    L.report({ part: partOf(form, atom) })
  }

  const q = netCharge(amino, shownPH)
  const pI = pIShortcut(amino)
  const major = majorForm(amino, shownPH)
  const caption = `${amino.name} (${short(amino)}, ${amino.one}) · pH ${fmtPH(shownPH)}`

  const panel = inLessons ? (
    <LessonPanel
      listTitle="Learn amino acids"
      listBlurb="Five short lessons: the shared backbone, side-chain families, handedness, charges and pH, and the isoelectric point."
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
      practiceTopic="amino"
    />
  ) : (
    <section className="lesson aa-panel" aria-label="Explore amino acids">
      <ModeSwitch mode="explore" onChange={() => setMode('lessons')} />
      <header>
        <p className="lesson-kicker">
          {short(amino)} · {amino.one}
        </p>
        <h2 className="aa-title">{amino.name}</h2>
        <p className="aa-family">
          <span className="aa-dot" style={{ background: FAMILY_COLOR[amino.family] }} aria-hidden="true" />
          {FAMILY_LABEL[amino.family]}
        </p>
      </header>

      <dl className="aa-facts">
        <div>
          <dt>Net charge at pH {fmtPH(pH)}</dt>
          <dd className="mono">
            {fmtCharge(q, 2)} <span className="aa-dim">(average)</span>
          </dd>
        </div>
        <div>
          <dt>Isoelectric point (pI)</dt>
          <dd className="mono">
            {fmt2(pI.pI)} <span className="aa-dim">= ({pI.pair[0].toFixed(2)} + {pI.pair[1].toFixed(2)}) ÷ 2</span>
          </dd>
        </div>
      </dl>

      <table className="aa-groups">
        <caption className="sr-only">Ionizable groups at pH {fmtPH(pH)}</caption>
        <thead>
          <tr>
            <th scope="col">Group</th>
            <th scope="col">pKa</th>
            <th scope="col">At pH {fmtPH(pH)}</th>
          </tr>
        </thead>
        <tbody>
          {groups(amino).map((g) => {
            const on = g.where === 'alpha-carboxyl' ? major.carboxylH : g.where === 'alpha-amino' ? major.aminoH : major.sideH
            const charge = g.kind === 'base' ? (on ? '+' : '0') : on ? '0' : '−'
            return (
              <tr key={g.name}>
                <td>{g.name}</td>
                <td className="mono">{g.pKa.toFixed(2)}</td>
                <td>
                  {on ? 'has its H⁺' : 'lost its H⁺'} <span className={`aa-q is-${charge === '+' ? 'plus' : charge === '−' ? 'minus' : 'zero'}`}>{charge}</span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <TitrationChart amino={amino} pH={pH} />

      {FAMILY_ORDER.map((fam) => (
        <div key={fam} className="aa-group">
          <p className="aa-group-name">
            <span className="aa-dot" style={{ background: FAMILY_COLOR[fam] }} aria-hidden="true" />
            {FAMILY_LABEL[fam]}
          </p>
          <div className="aa-chips" role="radiogroup" aria-label={FAMILY_LABEL[fam]}>
            {AMINO.filter((a) => a.family === fam).map((a) => (
              <button key={a.three} role="radio" aria-checked={a.three === amino.three} className={`chip ${a.three === amino.three ? 'is-active' : ''}`} onClick={() => setThree(a.three)} title={a.name}>
                {short(a)}
              </button>
            ))}
          </div>
        </div>
      ))}

      <Link to="/practice?topic=amino" className="btn btn-sm aa-practice">
        Practice this topic <Icon name="arrow" size={16} />
      </Link>

      <p className="lesson-note">
        3D shapes are PubChem’s computed models (CID {amino.model.cid}); the hydrogens that come and go with pH are placed by
        geometry. Charges on –COO⁻, Arg and His are really shared over two or three atoms (resonance); one atom is marked. pKa
        values are for the free amino acid, from one standard table (Dawson et al., 1986, as given in Voet &amp; Voet). Other
        textbooks list values a few tenths different.
      </p>
    </section>
  )

  // In lessons the chart sits under the model (in the control strip), so it never covers it.
  const lessonChart = inLessons && !!lessonView.chart
  const control = lessonChart ? (
    <div className="aa-lesson-chart">
      <TitrationChart amino={amino} pH={shownPH} compact />
    </div>
  ) : !inLessons ? (
    <div className="aa-control is-bare" role="group" aria-label="pH">
      <label className="aa-ph">
        <span className="aa-ph-name">pH</span>
        <input type="range" min={0} max={14} step={0.1} value={pH} onChange={(e) => setPH(Number(e.target.value))} aria-valuetext={`pH ${fmtPH(pH)}`} />
        <span className="aa-ph-value mono">{fmtPH(pH)}</span>
      </label>
      <div className="aa-presets">
        {PRESETS.map((p) => (
          <button key={p} className={`chip ${Math.abs(pH - p) < 0.05 ? 'is-active' : ''}`} onClick={() => setPH(p)}>
            {p === 7.4 ? '7.4 (body)' : p}
          </button>
        ))}
        <button className={`chip ${Math.abs(pH - pI.pI) < 0.05 ? 'is-active' : ''}`} onClick={() => setPH(Math.round(pI.pI * 10) / 10)}>
          pI
        </button>
      </div>
    </div>
  ) : undefined

  return (
    <TopicLayout
      className={`aa-page ${!inLessons ? 'has-aa-control' : lessonChart ? 'has-aa-chart' : ''}`}
      panel={panel}
      label={{ kind: 'illustrative', name: caption, source: 'computed 3D shape from PubChem' }}
      options={
        <>
          {!inLessons && (
            <>
              <Toggle label="Side-chain glow" on={sideGlow} onChange={setSideGlow} />
              <Toggle label="Charges" on={charges} onChange={setCharges} />
              <Toggle label="Element symbols" on={elements} onChange={setElements} />
              <Toggle label="R/S at the α-carbon" on={rs} onChange={setRs} />
            </>
          )}
          <Toggle label="Spin" on={spin} onChange={setSpin} />
          <ToolButton onClick={() => scene?.resetView()}>Reset view</ToolButton>
        </>
      }
      control={control}
      legend={
        <Legend
          items={[
            ...((inLessons ? lessonView.sideGlow : sideGlow) ? [{ label: `Side chain: ${FAMILY_LABEL[amino.family].split(',')[0].split(' (')[0].toLowerCase()}`, color: FAMILY_COLOR[amino.family] }] : []),
            ...((inLessons ? lessonView.charges : charges) && !neutral ? [{ label: '+ charge', color: '#2f6fd6' }, { label: '− charge', color: '#c23b4e' }] : []),
          ]}
        />
      }
      peek={lessonPeek(inLessons ? L : { lesson: null, step: null, stepIndex: 0 }, 'Amino acids', L.goTo)}
    >
      <div
        ref={hostRef}
        className={`topic-canvas ${inLessons && L.step?.task && L.taskStatus !== 'correct' ? 'is-picking' : ''}`}
        role="img"
        aria-label={`3D model of ${amino.name} at pH ${fmtPH(shownPH)}, net charge ${fmtCharge(form.charge)}. Drag to rotate.`}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
      />
      {scene && <AminoLabels scene={scene} version={view} />}
    </TopicLayout>
  )
}

/** The uncharged molecule (–NH₂, –COOH), as PubChem draws it. */
function neutralForm(a: AminoAcid): AminoForm {
  return buildForm(a, { carboxylH: true, aminoH: false, sideH: a.model.site ? a.model.site.kind === 'acid' : null })
}

/** Which part of the amino acid an atom belongs to. */
function partOf(f: AminoForm, atom: number): AminoInput['part'] {
  if (atom === f.ca) return 'ca'
  if (f.side.includes(atom)) return 'side'
  const near = (center: number) => atom === center || f.mol.bonds.some(([a, b]) => (a === center && b === atom) || (b === center && a === atom))
  if (near(f.n)) return 'amino'
  if (near(f.c) || f.mol.bonds.some(([a, b]) => [a, b].includes(atom) && f.mol.bonds.some(([x, y]) => [x, y].includes(f.c) && [x, y].includes(a === atom ? b : a)))) return 'carboxyl'
  return 'other'
}
