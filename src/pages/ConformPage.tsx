/*
  ConformPage.tsx — Conformations: Newman projections, butane's energy curve, the cyclohexane
  chair, the ring flip, and axial vs equatorial substituents.

  Two modes, like the other topics:
    • Lessons: six lessons. The 3D view (ConformScene) turns a C–C bond or flips the ring; beside
      it, a live Newman projection and energy graph follow the model.
    • Explore: turn the bond of any of six alkanes, or build a cyclohexane with one or two groups
      (any position, cis or trans), flip it, and compare the two chairs' strain.
  Energies: verified textbook strain increments (src/conform/energy.ts, chains.ts,
  ringEnergy.ts); tested in tests/conform.test.ts.
*/
import { useEffect, useMemo, useRef, useState } from 'react'
import TopicLayout, { Legend, Toggle, ToolButton } from '../components/TopicLayout'
import LessonPanel from '../lessons/LessonPanel'
import { lessonPeek } from '../lessons/peek'
import { useStoredState } from '../lessons/progress'
import type { Depth } from '../lessons/types'
import { useLessons } from '../lessons/useLessons'
import { ConformScene, type ConformView, type Sub } from '../conform/ConformScene'
import { barrier, CHAINS, conformationName, keyPoints, torsionEnergy, type Chain } from '../conform/chains'
import { DIAXIAL } from '../conform/energy'
import { chairBalance, groupLabel } from '../conform/ringEnergy'
import ModeSwitch from '../components/ModeSwitch'
import EnergyPlot from '../conform/EnergyPlot'
import { CONFORM_LESSONS, type ConformLessonView } from '../conform/lessons'
import NewmanDrawing, { type NewmanGroup } from '../conform/NewmanDrawing'
import { groupName } from '../stereo/fischer'
import { elementKey } from '../three/elementKey'
import './ConformPage.css'

const COVER: ConformLessonView = { scene: { kind: 'ring', subs: [{ at: 0, face: 'up', group: 'CH3' }], flipped: true } }

/**
 * The IUPAC name from the substituents: alphabetical prefixes (tert- and di- ignored), C1 for
 * the first alphabetically; an OH makes it a cyclohexanol (OH at C1).
 */
function ringName(subs: Sub[]) {
  const word: Record<string, string> = { CH3: 'methyl', tBu: 'tert-butyl', Cl: 'chloro', Br: 'bromo', Et: 'ethyl', iPr: 'isopropyl' }
  const alpha = (g: string) => word[g].replace('tert-', '')
  const cap = (x: string) => x[0].toUpperCase() + x.slice(1)
  if (!subs.length) return 'Cyclohexane'
  if (subs.length === 1) return subs[0].group === 'OH' ? 'Cyclohexanol' : cap(`${word[subs[0].group]}cyclohexane`)
  const [a, b] = subs
  const p = Math.abs(b.at - a.at) + 1
  const ct = a.face === b.face ? 'cis' : 'trans'
  if (a.group === 'OH' && b.group === 'OH') return `${ct}-Cyclohexane-1,${p}-diol`
  if (a.group === 'OH' || b.group === 'OH') return `${ct}-${p}-${word[a.group === 'OH' ? b.group : a.group]}cyclohexan-1-ol`
  if (a.group === b.group) return `${ct}-1,${p}-di${word[a.group]}cyclohexane`
  const [first, second] = [a.group, b.group].sort((x, y) => alpha(x).localeCompare(alpha(y)))
  return `${ct}-1-${word[first]}-${p}-${word[second]}cyclohexane`
}

const chainName = (v: ConformView) => (v.kind === 'chain' ? (v.chain === 'ethane' ? 'Ethane' : `${CHAINS[v.chain].name} (looking down ${CHAINS[v.chain].bond})`) : ringName(v.subs))

export default function ConformPage() {
  const [depth, setDepth] = useStoredState<Depth>('ps.depth', 'standard')
  const L = useLessons(CONFORM_LESSONS, 'conform')
  const [mode, setMode] = useStoredState<'lessons' | 'explore'>('ps.conform.mode', 'lessons')
  useEffect(() => {
    if (L.fromLink) setMode('lessons')
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const inLessons = mode === 'lessons'
  const [spin, setSpin] = useState(false)

  /* ---------- Explore choices ---------- */
  const [ex, setEx] = useState<{ kind: 'chain' | 'ring'; chain: Chain; g1: string; g2: string; pos: number; cis: boolean }>({ kind: 'chain', chain: 'butane', g1: 'CH3', g2: 'none', pos: 4, cis: false })
  const exSubs: Sub[] = useMemo(() => {
    const s: Sub[] = [{ at: 0, face: 'up', group: ex.g1 as Sub['group'] }]
    if (ex.g2 !== 'none') s.push({ at: ex.pos - 1, face: ex.cis ? 'up' : 'down', group: ex.g2 as Sub['group'] })
    return s
  }, [ex])
  const exploreView: ConformLessonView = useMemo(
    () =>
      ex.kind === 'chain'
        ? { scene: { kind: 'chain', chain: ex.chain, phi: 180, camera: 'newman' }, newman: true, energy: true, dial: true }
        : { scene: { kind: 'ring', subs: exSubs, flipped: false, diaxial: true }, flipButton: true },
    [ex.kind, ex.chain, exSubs],
  )

  const lv: ConformLessonView = !inLessons ? exploreView : L.step ? (L.revealed && L.step.revealView ? L.step.revealView : L.step.view) : COVER
  const stepKey = !inLessons ? `explore:${ex.kind}:${ex.chain}:${JSON.stringify(exSubs)}` : L.lesson ? `${L.lesson.id}:${L.stepIndex}` : 'cover'

  // What the student changed in this step (the dial angle, or a flip), reset for each step.
  const [own, setOwn] = useState<{ key: string; phi?: number; flipped?: boolean }>({ key: stepKey })
  const mine = own.key === stepKey ? own : { key: stepKey }
  if (mine !== own) setOwn(mine)

  const scene0 = lv.scene
  const view: ConformView = useMemo(() => {
    if (scene0.kind === 'chain') return mine.phi !== undefined ? { ...scene0, phi: mine.phi, sweep: false } : scene0
    return mine.flipped !== undefined ? { ...scene0, flipped: mine.flipped } : scene0
  }, [scene0, mine.phi, mine.flipped])

  /* ---------- 3D ---------- */
  const hostRef = useRef<HTMLDivElement>(null)
  const [scene, setScene] = useState<ConformScene | null>(null)
  useEffect(() => {
    const sc = new ConformScene(hostRef.current!)
    setScene(sc)
    return () => {
      sc.dispose()
      setScene(null)
    }
  }, [])
  useEffect(() => scene?.setView(view), [scene, view])
  useEffect(() => scene?.stage.setAutoRotate(spin), [scene, spin])

  // The Newman card and energy graph follow the model as it turns.
  const [live, setLive] = useState<{ phi: number; front: NewmanGroup[]; back: NewmanGroup[] } | null>(null)
  useEffect(() => {
    if (!scene) return
    let last = ''
    const read = () => {
      const nm = scene.newman(groupName)
      if (!nm) {
        if (last !== 'none') setLive(null)
        last = 'none'
        return
      }
      const phi = scene.dihedral
      const sig = `${phi.toFixed(1)}`
      if (sig === last) return
      last = sig
      setLive({ phi, front: nm.front, back: nm.back })
    }
    read()
    return scene.stage.onAfterRender(read)
  }, [scene])

  /* ---------- the student's controls ---------- */
  const isChain = view.kind === 'chain'
  const chain = view.kind === 'chain' ? view.chain : 'ethane'
  const phiNow = live?.phi ?? (view.kind === 'chain' ? view.phi : 0)
  const turnTo = (phi: number) => {
    setOwn({ key: stepKey, phi })
    if (inLessons && L.step?.task) L.report({ phi })
  }
  const flipped = view.kind === 'ring' ? view.flipped : false
  const flip = () => {
    setOwn({ key: stepKey, flipped: !flipped })
    if (inLessons && L.step?.task) L.report({ flipped: true })
  }
  const name = isChain ? conformationName(chain, phiNow) : null

  // One button per named conformation (first time each name appears around the circle).
  const snaps = keyPoints(chain)
    .filter((k, i, all) => all.findIndex((o) => o.name === k.name) === i)
    .map((k) => [k.name, k.phi] as const)

  const control = lv.dial && isChain ? (
    <div className="conf-dial" role="group" aria-label="Turn the bond">
      <label className="conf-dial-row">
        <span className="conf-dial-label">
          Turn <span className="conf-num">{Math.round(phiNow)}°</span>
          {name && <span className="conf-dial-name"> · {name}</span>}
          <span className="conf-num"> · {torsionEnergy(chain, phiNow).toFixed(1)} kJ/mol</span>
        </span>
        <input type="range" min={0} max={359} step={1} value={Math.round(phiNow)} onChange={(e) => turnTo(Number(e.target.value))} aria-label="Dihedral angle" />
      </label>
      <div className="conf-snaps">
        {snaps.map(([label, phi]) => (
          <button key={label} className="btn btn-sm btn-quiet" onClick={() => turnTo(phi as number)}>
            {label}
          </button>
        ))}
      </div>
    </div>
  ) : lv.flipButton && !isChain ? (
    <div className="conf-flip">
      <button className="btn btn-sm btn-primary" onClick={flip}>
        Flip the ring
      </button>
    </div>
  ) : undefined

  const balance = view.kind === 'ring' ? chairBalance(view.subs) : null
  const GROUPS = ['CH3', 'Et', 'iPr', 'tBu', 'OH', 'Cl', 'Br']
  const explorePanel = (
    <section className="lesson conf-panel" aria-label="Explore conformations">
      <ModeSwitch mode="explore" onChange={() => setMode('lessons')} />
      <div className="segmented conf-kind" role="radiogroup" aria-label="What to explore">
        {(
          [
            ['chain', 'Turn a bond'],
            ['ring', 'Cyclohexane'],
          ] as const
        ).map(([k, label]) => (
          <button key={k} role="radio" aria-checked={ex.kind === k} className={`segmented-btn ${ex.kind === k ? 'is-active' : ''}`} onClick={() => setEx({ ...ex, kind: k })}>
            {label}
          </button>
        ))}
      </div>

      {ex.kind === 'chain' ? (
        <>
          <header>
            <p className="lesson-kicker">Looking down {CHAINS[ex.chain].bond}</p>
            <h1 className="conf-title">{CHAINS[ex.chain].name}</h1>
          </header>
          <p className="conf-intro">Turn the dial to spin the back carbon. Watch the energy: lower means the molecule is more comfortable.</p>
          <dl className="conf-facts">
            <div>
              <dt>Now</dt>
              <dd>
                {Math.round(phiNow)}°{name ? ` · ${name}` : ''} · <span className="conf-num">{torsionEnergy(chain, phiNow).toFixed(1)} kJ/mol</span>
              </dd>
            </div>
            <div>
              <dt>Energy to spin all the way around</dt>
              <dd className="conf-num">{barrier(ex.chain).toFixed(1)} kJ/mol</dd>
            </div>
          </dl>
          <div className="conf-group">
            <p className="conf-group-name">Molecule</p>
            <div className="conf-chips" role="radiogroup" aria-label="Molecule">
              {(Object.keys(CHAINS) as Chain[]).map((c) => (
                <button key={c} role="radio" aria-checked={ex.chain === c} className={`chip ${ex.chain === c ? 'is-active' : ''}`} onClick={() => setEx({ ...ex, chain: c })}>
                  {CHAINS[c].name}
                </button>
              ))}
            </div>
          </div>
          <details className="more-details">
            <summary>How these numbers are made</summary>
            <p>
              Each energy adds up textbook strain values: eclipsed H↔H 4.0, H↔CH₃ 6.0, CH₃↔CH₃ 11, and gauche CH₃↔CH₃ 3.8 kJ/mol (any carbon group counts as CH₃).
              Zero is the most stable conformation. Source: OpenStax Organic Chemistry, §3.6–3.7.
            </p>
          </details>
        </>
      ) : (
        <>
          <header>
            <p className="lesson-kicker">Build a cyclohexane</p>
            <h1 className="conf-title">{ringName(exSubs)}</h1>
          </header>
          <p className="conf-intro">Pick groups to put on the ring, then flip it. Big groups are happiest equatorial (pointing outward), where they don’t bump into anything.</p>
          <div className="conf-group">
            <p className="conf-group-name">Group on C1</p>
            <div className="conf-chips" role="radiogroup" aria-label="Group on C1">
              {GROUPS.map((g) => (
                <button key={g} role="radio" aria-checked={ex.g1 === g} className={`chip ${ex.g1 === g ? 'is-active' : ''}`} onClick={() => setEx({ ...ex, g1: g })}>
                  {groupLabel(g)}
                </button>
              ))}
            </div>
          </div>
          <div className="conf-group">
            <p className="conf-group-name">Second group</p>
            <div className="conf-chips" role="radiogroup" aria-label="Second group">
              {['none', ...GROUPS].map((g) => (
                <button key={g} role="radio" aria-checked={ex.g2 === g} className={`chip ${ex.g2 === g ? 'is-active' : ''}`} onClick={() => setEx({ ...ex, g2: g })}>
                  {g === 'none' ? 'None' : groupLabel(g)}
                </button>
              ))}
            </div>
          </div>
          {ex.g2 !== 'none' && (
            <div className="conf-row">
              <div className="segmented" role="radiogroup" aria-label="Position of the second group">
                {[2, 3, 4].map((p) => (
                  <button key={p} role="radio" aria-checked={ex.pos === p} className={`segmented-btn ${ex.pos === p ? 'is-active' : ''}`} onClick={() => setEx({ ...ex, pos: p })}>
                    1,{p}
                  </button>
                ))}
              </div>
              <div className="segmented" role="radiogroup" aria-label="Same face or opposite faces">
                {(
                  [
                    [true, 'cis'],
                    [false, 'trans'],
                  ] as const
                ).map(([c, label]) => (
                  <button key={label} role="radio" aria-checked={ex.cis === c} className={`segmented-btn ${ex.cis === c ? 'is-active' : ''}`} onClick={() => setEx({ ...ex, cis: c })}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}
          {balance && (
            <div className="conf-chairs">
              {(['a', 'b'] as const).map((k) => {
                const r = balance[k]
                const isNow = (k === 'b') === flipped
                const wins = balance.better === (k === 'a' ? 'A' : 'B')
                return (
                  <div key={k} className={`conf-chair ${isNow ? 'is-now' : ''}`}>
                    <p className="conf-chair-head">
                      Chair {k.toUpperCase()}
                      {isNow && <span className="conf-tag">showing</span>}
                      {wins && <span className="conf-tag is-win">more stable</span>}
                    </p>
                    <p className="conf-chair-pos">{exSubs.map((s, i) => `${groupLabel(s.group)} ${r.positions[i]}`).join(' · ')}</p>
                    <p className="conf-chair-strain">
                      Strain: <span className="conf-num">
                        {r.extra.length ? 'at least ' : ''}
                        {r.strain.toFixed(1)} kJ/mol
                      </span>
                      {r.strain === 0 && !r.extra.length && ' (nothing crowded)'}
                    </p>
                    {r.parts.length > 0 && <p className="conf-chair-parts">Why: {r.parts.join(' + ')}</p>}
                    {r.extra.map((x) => (
                      <p key={x} className="conf-chair-extra">
                        Also: {x}.
                      </p>
                    ))}
                  </div>
                )
              })}
              <p className="conf-note">
                {balance.better === 'equal'
                  ? 'The two chairs are equally strained: a 50:50 mix.'
                  : `At 25 °C ${balance.fraction > 0.999 ? 'over 99.9' : `about ${(balance.fraction * 100).toFixed(balance.fraction > 0.99 ? 1 : 0)}`}% of molecules are in chair ${balance.better}${balance.approximate ? ' (at least; some strain isn’t counted)' : ''}.`}
              </p>
            </div>
          )}
          <details className="more-details">
            <summary>How these numbers are made</summary>
            <p>
              An axial group bumps the two axial H atoms on its side of the ring (two 1,3-diaxial interactions). Cost per H, in kJ/mol:{' '}
              {Object.entries(DIAXIAL)
                .map(([g, d]) => `${groupLabel(g)} ${d.perH}`)
                .join(', ')}
              . Two CH₃ groups on neighboring carbons that sit gauche add 3.8. Source: OpenStax Organic Chemistry, Tables 4.1 and §4.8. Percentages assume 25 °C.
            </p>
          </details>
        </>
      )}
    </section>
  )

  const panel = !inLessons ? (
    explorePanel
  ) : (
    <LessonPanel
      listTitle="Learn conformations"
      listBlurb="Six short lessons: Newman projections, butane, the cyclohexane chair, the ring flip, and axial vs equatorial substituents."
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
      practiceTopic="conform"
    />
  )

  const ringColored = view.kind === 'ring' && view.color
  // Which elements are on screen (for the color key).
  const modelElements = view.kind === 'chain' ? ['C', 'H'] : ['C', 'H', ...view.subs.map((s) => (s.group === 'OH' ? 'O' : s.group === 'Cl' ? 'Cl' : s.group === 'Br' ? 'Br' : 'C'))]
  const diaxial = view.kind === 'ring' && view.diaxial && view.subs.length > 0

  return (
    <TopicLayout
      className={`conform-page ${control ? 'has-conf-control' : ''}`}
      panel={panel}
      label={{ kind: 'illustrative', name: chainName(view), source: 'ideal geometry; energies from textbook strain values' }}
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
              ...(ringColored ? [{ label: 'Carbon', color: '#8a93a3' }] : elementKey(modelElements)),
              ...(ringColored ? [{ label: 'H that started axial', color: '#6fe3ff' }, { label: 'H that started equatorial', color: '#ffd27a' }] : []),
              ...(diaxial ? [{ label: '1,3-diaxial contact', color: '#ff9db1' }] : []),
            ]}
          />
      }
      peek={lessonPeek(inLessons ? L : { lesson: null, step: null, stepIndex: 0 }, 'Conformations', L.goTo)}
    >
      <div ref={hostRef} className={`topic-canvas conf-canvas ${lv.newman || lv.energy ? 'has-cards' : ''}`} role="img" aria-label={`3D model of ${chainName(view)}. Drag to rotate.`} />
      {(lv.newman || lv.energy) && live && (
        <div className="conf-cards">
          {lv.newman && <NewmanDrawing front={live.front} back={live.back} title={`Newman · ${Math.round(live.phi)}°${name ? ` · ${name}` : ''}`} />}
          {lv.energy && <EnergyPlot chain={chain} phi={live.phi} />}
        </div>
      )}
    </TopicLayout>
  )
}
