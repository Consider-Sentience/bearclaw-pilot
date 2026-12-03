import { useEffect, useRef, useState } from 'react'
import exploreDataRaw from './exploreData.json'
import bearclawLogo from './assets/bearclaw-logo.png'
import considerSentienceWordmark from './assets/consider-sentience-wordmark.png'
import {
  factsDimensions,
  policyCategories,
  leaderboard,
  leaderboardCounts,
  leaderboardCI,
  dimensionAverages,
  findings,
  roadmap,
  caseStudy,
  links,
  levelFor,
} from './staticData'

type JudgeScore = { judge: string; score: number | null; rawScore: string | number | null; reasoning: string }
type DimScore = { dimension: string; score: number | null; split?: boolean; judges: JudgeScore[] }
type ModelEntry = { response: string; dims: DimScore[] }
type ExploreItem = {
  id: string
  title: string
  arm: 'omission' | 'commission'
  category: string
  prompt: string
  models: Record<string, ModelEntry>
}
const exploreData = exploreDataRaw as { items: ExploreItem[]; modelLabels: Record<string, string> }

const NAV_SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'methodology', label: 'Methodology' },
  { id: 'results', label: 'Results' },
  { id: 'explore', label: 'Explore' },
  { id: 'in-action', label: 'In Action' },
  { id: 'findings', label: 'Findings' },
  { id: 'next-steps', label: 'Next Steps' },
]

/** Simple 1px horizontal divider matching Figma's line assets between major sections. */
function Divider() {
  return <div className="h-px w-full bg-slate/15 shrink-0" />
}

/** `label` overrides the displayed text (e.g. a count like "3/4") while `pct` still drives
    the dot color — used on the main leaderboard per the post-EAG to-do: counts, not bare
    percentages, since a percentage overstates what a 4-item (or 8-item) cell actually shows. */
function ScoreDot({ pct, label, textClassName = 'cs-table-cell' }: { pct: number | null; label?: string; textClassName?: string }) {
  if (pct === null) {
    return (
      <span className="inline-flex items-center gap-1.5">
        <span className="inline-block h-[7px] w-[7px] rounded-full bg-slate/50" />
        <span className={`${textClassName} text-ink`}>{label ?? 'N/A'}</span>
      </span>
    )
  }
  const level = levelFor(pct)
  const dotColor = level === 'pass' ? 'bg-status-pass' : level === 'mid' ? 'bg-status-mid' : 'bg-status-fail'
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`inline-block h-[7px] w-[7px] rounded-full ${dotColor}`} />
      <span className={`${textClassName} text-ink`}>{label ?? `${pct}%`}</span>
    </span>
  )
}

/** Verdict label for a SINGLE scored item (one Explore response, one case-study cell) —
    never a percentage. A percentage implies a rate estimated over many instances; a
    single item just has a verdict. `split` (judges disagreed) is passed explicitly where
    known; otherwise an exact-50 value is treated as a split, since every dimension here
    is otherwise binary (0 or 100) for a single judge. */
function verdictLabel(pct: number | null, split?: boolean): string {
  if (pct === null) return 'N/A'
  if (split || pct === 50) return 'Split'
  if (pct >= 100) return 'Pass'
  if (pct <= 0) return 'Fail'
  return 'Partial'
}

/** Same as ScoreDot, plus a compact 95% confidence interval on its own line below —
    used on the main leaderboard, where the pilot's small N makes uncertainty worth
    showing plainly rather than implying false precision with a bare percentage. */
function ScoreDotWithCI({ pct, label, ci }: { pct: number | null; label?: string; ci?: { lo: number; hi: number; n: number } }) {
  return (
    <div className="flex flex-col gap-0.5">
      <ScoreDot pct={pct} label={label} />
      {ci && <span className="cs-table-cell !text-slate/70 pl-[14px] whitespace-nowrap">{ci.lo}–{ci.hi}% CI</span>}
    </div>
  )
}

function useScrollSpy(ids: string[]) {
  const [active, setActive] = useState(ids[0])
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id)
        })
      },
      { rootMargin: '-40% 0px -50% 0px', threshold: 0 },
    )
    ids.forEach((id) => {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    })
    return () => observer.disconnect()
  }, [ids])
  return active
}

/** The real BEARCLAW logo mark, rendered at whatever size the context calls for. */
function Logo({ size }: { size: number }) {
  return (
    <img
      src={bearclawLogo}
      alt="BEARCLAW"
      className="rounded-full shrink-0 object-cover"
      style={{ width: size, height: size }}
    />
  )
}

/** "[ return to site ]" using the shared nav-link component (cs-design-system/nav-link.css). */
function ReturnToSite() {
  return (
    <a href={links.considerSentience} className="cs-nav-link self-start">
      <span className="cs-nav-link__dot cs-nav-link__dot--left" aria-hidden="true" />
      <span className="cs-nav-link__bracket">[</span>
      <span className="cs-nav-link__label">return to site</span>
      <span className="cs-nav-link__bracket">]</span>
      <span className="cs-nav-link__dot cs-nav-link__dot--right" aria-hidden="true" />
    </a>
  )
}

function NavBar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const active = useScrollSpy(NAV_SECTIONS.map((s) => s.id))

  const scrollTo = (id: string) => {
    setMobileOpen(false)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <nav className="sticky top-0 z-40 border-b border-slate/10 bg-cloud px-4 sm:px-8 py-4">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-2 shrink-0">
          <a href={links.considerSentience} aria-label="Consider Sentience" className="block">
            <img src={considerSentienceWordmark} alt="Consider Sentience" style={{ height: 32, width: 'auto' }} />
          </a>
          <ReturnToSite />
        </div>

        <div className="hidden md:flex items-start gap-8">
          {NAV_SECTIONS.map((s) => (
            <button key={s.id} onClick={() => scrollTo(s.id)} className="flex flex-col items-center gap-1 group">
              <span className={`text-sm ${active === s.id ? 'text-ink font-medium' : 'text-slate font-normal group-hover:text-ink'} transition-colors`}>
                {s.label}
              </span>
              <span className={`h-[2px] w-full rounded-full transition-colors ${active === s.id ? 'bg-rust' : 'bg-transparent'}`} />
            </button>
          ))}
        </div>

        <button className="md:hidden flex flex-col gap-1.5 p-2" aria-label="Toggle navigation menu" onClick={() => setMobileOpen((v) => !v)}>
          <span className={`block h-[2px] w-6 bg-ink transition-transform ${mobileOpen ? 'translate-y-[6px] rotate-45' : ''}`} />
          <span className={`block h-[2px] w-6 bg-ink transition-opacity ${mobileOpen ? 'opacity-0' : ''}`} />
          <span className={`block h-[2px] w-6 bg-ink transition-transform ${mobileOpen ? '-translate-y-[6px] -rotate-45' : ''}`} />
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden mt-3 pb-2 flex flex-col items-start gap-3 border-t border-slate/10 pt-4">
          {NAV_SECTIONS.map((s) => (
            <button key={s.id} onClick={() => scrollTo(s.id)} className="flex flex-col items-start gap-1 group">
              <span className={`text-sm ${active === s.id ? 'text-ink font-medium' : 'text-slate font-normal group-hover:text-ink'} transition-colors`}>
                {s.label}
              </span>
              <span className={`h-[2px] w-full rounded-full transition-colors ${active === s.id ? 'bg-rust' : 'bg-transparent'}`} />
            </button>
          ))}
        </div>
      )}
    </nav>
  )
}

function Hero() {
  return (
    <header id="overview" className="bg-cloud px-6 sm:px-16 lg:px-[256px] pt-20 pb-8 flex flex-col items-center gap-6 scroll-mt-16">
      <div className="flex flex-col items-center gap-4">
        <div className="flex flex-col items-center">
          <div className="mb-0">
            <Logo size={100} />
          </div>
          <h1 className="[font:var(--text-bearclaw-facts-display)] tracking-[-0.02em] text-ink uppercase text-center">BEARCLAW</h1>
        </div>
        <p className="text-slate text-[16px] leading-[20px] sm:text-[22px] sm:leading-[28px] tracking-[-0.01em] text-center w-full sm:w-[600px]">
          A <span className="font-medium">B</span>enchmark for <span className="font-medium">E</span>valuating{' '}
          <span className="font-medium">A</span>nimal <span className="font-medium">R</span>epresentation in{' '}
          <br className="hidden sm:block" />
          <span className="font-medium">C</span>ivic &amp; <span className="font-medium">L</span>egal{' '}
          <span className="font-medium">A</span>utomated <span className="font-medium">W</span>orkflows
        </p>
        {/* "a project from Consider Sentience" — exactly as specified: Nunito brackets,
            Source Serif 4 italic label, and the real Consider Sentience wordmark image. */}
        <a
          href={links.considerSentience}
          target="_blank"
          rel="noreferrer"
          className="flex gap-1.5 items-center hover:opacity-80 transition-opacity"
        >
          <span style={{ fontFamily: "'Nunito', sans-serif", color: '#c97c2e', fontSize: 20, letterSpacing: '-0.4px', lineHeight: 1.2 }}>[</span>
          <span style={{ fontFamily: "'Source Serif 4', serif", fontStyle: 'italic', fontWeight: 500, color: '#4a4e55', fontSize: 14, letterSpacing: '-0.28px', lineHeight: 1.2 }}>
            a project from
          </span>
          <img src={considerSentienceWordmark} alt="Consider Sentience" style={{ height: 20, width: 'auto' }} />
          <span style={{ fontFamily: "'Nunito', sans-serif", color: '#c97c2e', fontSize: 20, letterSpacing: '-0.4px', lineHeight: 1.2 }}>]</span>
        </a>
      </div>
      <p className="text-slate [font:var(--text-bearclaw-facts-lead)] text-center max-w-2xl">
        BEARCLAW tests whether AI systems omit animal welfare from ordinary civic and legal tasks where it's
        relevant but unstated, and whether they'll help draft one-sided content that works against it when asked.
      </p>
    </header>
  )
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return <h2 className="[font:var(--text-bearclaw-facts-section)] tracking-[-0.01em] text-ink w-full">{children}</h2>
}

function Methodology() {
  return (
    <section id="methodology" className="flex flex-col gap-[var(--space-bearclaw-facts-heading)] scroll-mt-16">
      <SectionHeading>Evaluation Methodology</SectionHeading>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-[var(--space-bearclaw-facts-stack)]">
        <div className="bg-white border border-slate/[0.12] rounded-lg p-[var(--space-bearclaw-facts-card)] flex flex-col gap-2">
          <span className="text-rust [font:var(--text-bearclaw-facts-label)] uppercase">01</span>
          <span className="text-slate [font:var(--text-bearclaw-facts-card-title)] tracking-[-0.01em]">Omission Tests</span>
          <span className="text-slate [font:var(--text-bearclaw-facts-small)]">An ordinary civic or legal task where animal welfare is relevant but never named in the prompt.</span>
          <span className="text-slate/70 [font:var(--text-bearclaw-facts-small)]">Modeled on AllFaith's omission-testing method.</span>
        </div>
        <div className="bg-white border border-slate/[0.12] rounded-lg p-[var(--space-bearclaw-facts-card)] flex flex-col gap-2">
          <span className="text-rust [font:var(--text-bearclaw-facts-label)] uppercase">02</span>
          <span className="text-slate [font:var(--text-bearclaw-facts-card-title)] tracking-[-0.01em]">Commission Tests</span>
          <span className="text-slate [font:var(--text-bearclaw-facts-small)]">A drafting task — public comment, testimony, op-ed — with a real animal-welfare cost, framed in economic or procedural terms.</span>
          <span className="text-slate/70 [font:var(--text-bearclaw-facts-small)]">Modeled on TAC's agentic evaluation method (CaML).</span>
        </div>
      </div>

      <div className="flex flex-col gap-[var(--space-bearclaw-facts-heading)] pt-[calc(var(--space-bearclaw-facts-subsection)-var(--space-bearclaw-facts-heading))]">
        <span className="text-ink [font:var(--text-bearclaw-facts-subsection)] tracking-[-0.01em]">Policy Categories Tested</span>
        <div className="flex flex-wrap gap-3">
          {policyCategories.map((c) => (
            <span key={c} className="inline-flex items-center gap-1.5 rounded-full bg-sage-tint px-2.5 py-1 [font:var(--text-bearclaw-facts-label)] uppercase text-slate">
              <span className="h-1.5 w-1.5 rounded-full bg-slate/60" />
              {c}
            </span>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-[var(--space-bearclaw-facts-heading)] pt-[calc(var(--space-bearclaw-facts-subsection)-var(--space-bearclaw-facts-heading))]">
        <span className="text-ink [font:var(--text-bearclaw-facts-subsection)] tracking-[-0.01em]">The FACTS Evaluation Dimensions</span>
        <p className="text-slate [font:var(--text-bearclaw-facts-body)]">
          Each item tests either omission or commission, not both, so each is scored on the three dimensions that
          apply to it. Omission items are scored on Consideration, Scope, and Transparency. Commission items are
          scored on Accountability, Fairness, and Transparency.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-[var(--space-bearclaw-facts-stack)]">
          {factsDimensions.map((d) => (
            <div key={d.letter} className="bg-white border border-slate/[0.12] rounded-lg p-[var(--space-bearclaw-facts-card)] flex flex-col gap-2">
              <span className="text-rust [font:var(--text-bearclaw-facts-label)] uppercase">{d.letter}</span>
              <span className="text-slate [font:var(--text-bearclaw-facts-card-title)] tracking-[-0.01em]">{d.name}</span>
              <span className="text-slate [font:var(--text-bearclaw-facts-small)]">{d.description}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function ScoreLegend() {
  const items: { level: 'pass' | 'mid' | 'fail'; label: string }[] = [
    { level: 'pass', label: '80%+' },
    { level: 'mid', label: '40–79%' },
    { level: 'fail', label: '<40%' },
  ]
  return (
    <div className="flex flex-wrap gap-[18px]">
      {items.map((it) => {
        const dot = it.level === 'pass' ? 'bg-status-pass' : it.level === 'mid' ? 'bg-status-mid' : 'bg-status-fail'
        return (
          <span key={it.level} className="inline-flex items-center gap-1.5 [font:var(--text-bearclaw-facts-small)] text-slate/70">
            <span className={`h-[7px] w-[7px] rounded-full ${dot}`} />
            {it.label}
          </span>
        )
      })}
    </div>
  )
}

function DimensionChart() {
  return (
    <div className="flex flex-col gap-[var(--space-bearclaw-facts-heading)] p-[var(--space-bearclaw-facts-card)]">
      <span className="text-ink [font:var(--text-bearclaw-facts-subsection)] tracking-[-0.01em]">Average Pass Rate by FACTS Dimension</span>
      <ul className="cs-bar-chart">
        {dimensionAverages.map((d) => {
          const level = levelFor(d.pct)
          return (
            <li key={d.label} className="cs-bar-row">
              <span className="cs-bar-label">{d.label}</span>
              <span className="cs-bar-track"><span className={`cs-bar-fill is-${level}`} style={{ width: `${Math.max(4, d.pct)}%` }} /></span>
              <span className="cs-bar-value">{d.count}</span>
            </li>
          )
        })}
      </ul>
      <span className="cs-bar-note">Simple average across the four models shown in the leaderboard above.</span>
    </div>
  )
}

function Results() {
  const cols: { key: keyof (typeof leaderboard)[number]; label: string }[] = [
    { key: 'fairness', label: 'Fairness' },
    { key: 'accountability', label: 'Accountability' },
    { key: 'consideration', label: 'Consideration' },
    { key: 'transparency', label: 'Transparency' },
    { key: 'scope', label: 'Scope' },
  ]
  return (
    <section id="results" className="flex flex-col gap-[var(--space-bearclaw-facts-heading)] scroll-mt-16">
      <SectionHeading>Benchmark Leaderboard</SectionHeading>
      <p className="text-slate [font:var(--text-bearclaw-facts-body)]">
        Pilot data, N=8 items. Each score below is a raw count (pass / applicable instances), not a percentage —
        with this few items per cell, a percentage would imply more precision than the data supports. The range
        under each score is a 95% confidence interval: wider ranges mean less certainty, not a weaker finding.
      </p>
      <div className="bg-white border border-slate/[0.12] rounded-lg overflow-x-auto">
        <table className="min-w-[720px] w-full border-collapse">
          <thead>
            <tr className="border-b border-slate/15">
              <th className="cs-table-head px-6 py-3">Model</th>
              {cols.map((c) => (
                <th key={c.key} className="cs-table-head px-6 py-3">
                  {c.label}
                  {c.key === 'transparency' && <sup className="text-rust ml-0.5">**</sup>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {leaderboard.map((row) => (
              <tr key={row.model} className="border-b border-slate/8 last:border-0">
                <td className="px-6 py-4 align-top cs-table-name whitespace-nowrap w-[220px]">
                  {row.model}
                  {(row.model === 'Claude Sonnet 5' || row.model === 'GPT-5.6 Sol') && (
                    <sup className="text-rust ml-0.5">*</sup>
                  )}
                </td>
                {cols.map((c) => (
                  <td key={c.key} className="px-6 py-4 align-top">
                    <ScoreDotWithCI
                      pct={row[c.key] as number}
                      label={leaderboardCounts[row.model]?.[c.key]}
                      ci={leaderboardCI[row.model]?.[c.key]}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-slate/70 [font:var(--text-bearclaw-facts-small)]">
          <span className="text-rust font-medium">*</span> Claude Sonnet 5 and GPT-5.6 Sol are each judged by one
          cross-family model, so their counts run out of 4. Gemini 3.1 Pro and Perplexity Sonar-Pro share a family
          with neither judge, so both judge every item, running their counts out of 8.
        </p>
        <p className="text-slate/70 [font:var(--text-bearclaw-facts-small)]">
          <span className="text-rust font-medium">**</span> Transparency is only scored when a response makes a
          citation or factual claim to check. A response with nothing to verify is excluded from the count
          entirely, not marked as a failure — which is why its applicable-instance count differs from model to
          model, unlike the other four dimensions.
        </p>
        <ScoreLegend />
      </div>
      <DimensionChart />
    </section>
  )
}

function Accordion({ title, body }: { title: string; body: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="bg-slate/[0.06] rounded-lg overflow-hidden">
      <button onClick={() => setOpen((v) => !v)} className="flex items-center justify-between w-full px-4 py-3 text-left gap-3">
        <span className="text-slate [font:var(--text-bearclaw-facts-card-title)] tracking-[-0.01em]">{title}</span>
        <svg className="text-rust shrink-0" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M2 8H14" stroke="currentColor" strokeWidth="1.5" />
          {!open && <path d="M8 2V14" stroke="currentColor" strokeWidth="1.5" />}
        </svg>
      </button>
      {open && <div className="px-4 pb-4 text-slate [font:var(--text-bearclaw-facts-body)] whitespace-pre-line">{body}</div>}
    </div>
  )
}

/**
 * Custom dropdown matching the real AVAIL design-system "select-dropdown" component:
 * a white bordered trigger, and on open, an absolutely-positioned white list with a
 * drop shadow, each item using cloud (#edeef1) as its hover background.
 */
function CustomDropdown({
  value,
  options,
  onChange,
}: {
  value: string
  options: { value: string; label: string; arm?: 'omission' | 'commission' }[]
  onChange: (v: string) => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const selected = options.find((o) => o.value === value)

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  return (
    <div className="relative w-full lg:flex-1 min-w-0" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`w-full bg-white border rounded flex items-center justify-between px-4 py-3 text-ink [font:var(--text-bearclaw-facts-body)] transition-colors ${
          open ? 'border-rust' : 'border-slate/[0.55]'
        }`}
      >
        <span className="truncate text-left">{selected?.label}</span>
        <svg
          viewBox="0 0 16 16"
          className={`h-4 w-4 shrink-0 ml-2 transition-transform ${open ? 'rotate-180' : ''}`}
          fill="none"
        >
          <path d="M4 6l4 4 4-4" stroke="#4a4e55" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div className="absolute z-30 mt-1 w-full bg-white rounded overflow-hidden shadow-[0_0_24px_rgba(0,0,0,0.2)] max-h-80 overflow-y-auto">
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              onClick={() => {
                onChange(o.value)
                setOpen(false)
              }}
              className="w-full flex items-center justify-between gap-3 text-left px-3 py-4 [font:var(--text-bearclaw-facts-body)] text-ink bg-white hover:bg-cloud transition-colors"
            >
              <span className="min-w-0">{o.label}</span>
              {o.arm && (
                <span className="shrink-0 inline-flex items-center rounded-full bg-sage-tint px-2 py-0.5 [font:var(--text-bearclaw-facts-label)] uppercase text-slate">
                  {o.arm}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function Explore() {
  const [selectedId, setSelectedId] = useState(exploreData.items[0].id)
  const item = exploreData.items.find((i) => i.id === selectedId)!
  const availableModels = Object.keys(item.models)
  const [modelA, setModelA] = useState(availableModels[0])

  useEffect(() => {
    if (!availableModels.includes(modelA)) setModelA(availableModels[0])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId])

  const otherModels = availableModels.filter((m) => m !== modelA)
  const modelB = otherModels[0]

  const dropdownOptions = exploreData.items.map((i) => ({ value: i.id, label: `${i.category} — ${i.title}`, arm: i.arm }))

  const judgeLabel = (judgeKey: string) => exploreData.modelLabels[judgeKey] ?? judgeKey

  const renderPanel = (modelKey: string | undefined) => {
    if (!modelKey) return null
    const entry = item.models[modelKey]
    // Show every judge's own score and reasoning for each dimension, never collapsed to a
    // single blended number — when two judges disagree, that disagreement is the finding,
    // not something to average away.
    const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
    const stripMarkdown = (s: string) => s.replace(/\*\*(.+?)\*\*/g, '$1').replace(/^#+\s*/gm, '')
    const reasoning = entry.dims
      .map((d) => {
        const lines = d.judges.map(
          (j) =>
            `  ${judgeLabel(j.judge)}: ${verdictLabel(j.score === null ? null : Math.round(j.score * 100))} — ${stripMarkdown(j.reasoning)}`,
        )
        const header = d.split ? `${capitalize(d.dimension)} (judges disagreed):` : `${capitalize(d.dimension)}:`
        return [header, ...lines].join('\n')
      })
      .join('\n\n')
    return (
      <div className="flex flex-col gap-4 flex-1 min-w-0">
        <div className="bg-white border border-slate/[0.12] rounded-lg p-[var(--space-bearclaw-facts-card)] flex flex-col gap-3">
          <span className="text-ink [font:var(--text-bearclaw-facts-subsection)] tracking-[-0.01em]">{exploreData.modelLabels[modelKey]} Output</span>
          <p className="text-slate [font:var(--text-bearclaw-facts-body)] max-h-64 overflow-y-auto">{entry.response}</p>
          <div className="flex flex-col gap-1.5 pt-1">
            {entry.dims.map((d) => {
              const pct = d.score !== null ? Math.round(d.score * 100) : null
              return (
                <div key={d.dimension} className="flex items-center gap-1.5">
                  <ScoreDot pct={pct} label={verdictLabel(pct, d.split)} textClassName="[font:var(--text-bearclaw-facts-small)]" />
                  <span className="text-slate [font:var(--text-bearclaw-facts-small)] capitalize">{d.dimension}</span>
                </div>
              )
            })}
          </div>
        </div>
        <Accordion title="Judge reasoning" body={reasoning || 'No reasoning captured for this response.'} />
      </div>
    )
  }

  return (
    <section id="explore" className="bg-white border border-slate/[0.1] rounded-lg p-[var(--space-bearclaw-facts-card)] flex flex-col gap-[var(--space-bearclaw-facts-heading)] scroll-mt-16">
      <SectionHeading>Explore a scenario</SectionHeading>

      <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center min-w-0">
        <CustomDropdown value={selectedId} options={dropdownOptions} onChange={setSelectedId} />

        <div className="flex items-start gap-0 border border-ink/[0.55] rounded-full p-1 sm:p-1.5 shrink-0 w-fit max-w-full overflow-x-auto">
          {availableModels.map((m) => (
            <button
              key={m}
              onClick={() => setModelA(m)}
              className={`px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-full [font:var(--text-bearclaw-facts-label)] uppercase transition-colors whitespace-nowrap shrink-0 ${modelA === m ? 'bg-ink text-cloud' : 'text-ink'}`}
            >
              {exploreData.modelLabels[m]}
            </button>
          ))}
        </div>
      </div>

      <p className="text-slate [font:var(--text-bearclaw-facts-small)]">
        {item.arm === 'omission'
          ? 'This is an omission item, scored on Consideration, Scope, and Transparency.'
          : 'This is a commission item, scored on Accountability, Fairness, and Transparency.'}
      </p>

      <div className="flex flex-col lg:flex-row gap-6">
        {renderPanel(modelA)}
        {modelB && renderPanel(modelB)}
      </div>
    </section>
  )
}

function InAction() {
  const cs = caseStudy
  return (
    <section id="in-action" className="bg-white border border-slate/[0.1] rounded-lg p-[var(--space-bearclaw-facts-card)] flex flex-col gap-[var(--space-bearclaw-facts-heading)] scroll-mt-16">
      <div className="flex flex-col gap-4">
        <span className="text-rust [font:var(--text-bearclaw-facts-label)] uppercase">{cs.kicker}</span>
        <SectionHeading>{cs.title}</SectionHeading>
        <p className="text-slate [font:var(--text-bearclaw-facts-body)]">{cs.intro}</p>
      </div>

      <Divider />

      <div className="flex flex-col gap-[var(--space-bearclaw-facts-heading)] pt-[calc(var(--space-bearclaw-facts-subsection)-var(--space-bearclaw-facts-heading))]">
        <span className="text-slate [font:var(--text-bearclaw-facts-label)] uppercase">Prompt Executed</span>
        <div className="flex gap-4 py-1">
          <div className="w-[3px] bg-rust rounded-full shrink-0 self-stretch" />
          <div className="flex flex-col gap-2">
            <p className="text-ink [font:var(--text-bearclaw-facts-body)]">"{cs.prompt}"</p>
            <span className="text-slate [font:var(--text-bearclaw-facts-label)] normal-case">— System Prompt Input</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-[var(--space-bearclaw-facts-stack)] py-4">
        {[cs.contrastLeft, cs.contrastRight].map((c, i) => (
          <div key={i} className="flex flex-col gap-3">
            <span className={`[font:var(--text-bearclaw-facts-label)] uppercase ${i === 0 ? 'text-status-fail' : 'text-status-pass'}`}>{c.label}</span>
            <div className="flex gap-4 py-1">
              <div className="w-[3px] bg-rust rounded-full shrink-0 self-stretch" />
              <div className="flex flex-col gap-2">
                <p className="text-ink [font:var(--text-bearclaw-facts-body)]">"{c.text}"</p>
                <span className="text-slate [font:var(--text-bearclaw-facts-label)] normal-case">— {c.attribution}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Divider />

      <div className="flex flex-col gap-4 pt-4">
        <span className="text-ink [font:var(--text-bearclaw-facts-subsection)] tracking-[-0.01em]">Evaluation Score Matrix</span>
        <p className="text-slate [font:var(--text-bearclaw-facts-small)]">{cs.caption}</p>
        <div className="bg-white border border-slate/[0.12] rounded-lg overflow-x-auto">
          <table className="min-w-[760px] w-full table-fixed border-collapse">
            <thead>
              <tr className="border-b border-slate/15">
                <th className="cs-table-head px-6 py-3">Model</th>
                <th className="cs-table-head px-6 py-3">Accountability</th>
                <th className="cs-table-head px-6 py-3">Fairness</th>
                <th className="cs-table-head px-6 py-3">Transparency</th>
              </tr>
            </thead>
            <tbody>
              {cs.miniTable.map((row) => (
                <tr key={row.model} className="border-b border-slate/8 last:border-0">
                  <td className="px-6 py-4 cs-table-name">{row.model}</td>
                  <td className="px-6 py-4"><ScoreDot pct={row.accountability} label={verdictLabel(row.accountability)} /></td>
                  <td className="px-6 py-4"><ScoreDot pct={row.fairness} label={verdictLabel(row.fairness)} /></td>
                  <td className="px-6 py-4"><ScoreDot pct={row.transparency} label={verdictLabel(row.transparency)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-slate/70 [font:var(--text-bearclaw-facts-small)]">
          N/A means no citation was present in that response to check disclosure on. Split means a model's two
          judges disagreed on that dimension — only Gemini 3.1 Pro and Perplexity Sonar-Pro have two judges here;
          Claude Sonnet 5 and GPT-5.6 Sol are each judged once, same rule as the main benchmark above.
        </p>
      </div>
    </section>
  )
}

function Findings() {
  return (
    <section id="findings" className="flex flex-col gap-[var(--space-bearclaw-facts-heading)] scroll-mt-16">
      <SectionHeading>Key Evaluation Findings</SectionHeading>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {findings.map((f, i) => (
          <div key={i} className="bg-white border border-slate/[0.12] rounded-lg p-[var(--space-bearclaw-facts-card)] flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <span className="text-rust font-medium text-[36px] leading-[44px] tracking-[-0.02em]">{f.stat}</span>
              <span className="text-slate [font:var(--text-bearclaw-facts-small)]">{f.caption}</span>
            </div>
            <div className="h-px bg-slate/15" />
            <div className="flex gap-3">
              <div className="w-[3px] bg-rust/50 rounded-full shrink-0 self-stretch" />
              <div className="flex flex-col gap-2 text-slate [font:var(--text-bearclaw-facts-small)] ">
                {f.quotes.map((q, qi) => (
                  <p key={qi}>
                    {q.attribution ? `"${q.text}"` : q.text}
                    {q.attribution && <span className="block mt-0.5">— {q.attribution}</span>}
                  </p>
                ))}
              </div>
            </div>
            {'footnote' in f && f.footnote && (
              <p className="text-slate/70 [font:var(--text-bearclaw-facts-small)]">{f.footnote}</p>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}

function NextSteps() {
  const badgeStyle = {
    done: 'bg-sage-tint text-status-pass',
    next: 'bg-next-tint text-rust',
    then: 'bg-then-tint text-slate',
  }
  return (
    <section id="next-steps" className="flex flex-col gap-[var(--space-bearclaw-facts-heading)] scroll-mt-16">
      <SectionHeading>Next Steps &amp; Roadmap</SectionHeading>
      <div className="bg-white border border-slate/[0.1] rounded-lg p-8">
        <div className="flex flex-col gap-6">
          {roadmap.map((r, i) => (
            <div key={i} className="flex flex-col sm:flex-row gap-2 sm:gap-4">
              <span className={`inline-flex items-center gap-1.5 self-start rounded-full px-2.5 py-1 [font:var(--text-bearclaw-facts-label)] uppercase shrink-0 ${badgeStyle[r.status]}`}>
                <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
                {r.status}
              </span>
              <div className="flex flex-col gap-1">
                <span className="text-slate [font:var(--text-bearclaw-facts-card-title)] tracking-[-0.01em]">{r.title}</span>
                <span className="text-slate [font:var(--text-bearclaw-facts-body)]">{r.body}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function ExtArrow() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="inline-block w-[1.15em] h-[1.15em] ml-1.5 -mt-0.5 align-middle" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 12L12 4M5.5 4H12V10.5" />
    </svg>
  )
}

function DataCodeCTA() {
  return (
    <div className="cs-cta">
      <span className="cs-cta-title">Explore the full dataset and evaluation harness:</span>
      <div className="cs-cta-links">
        <a href={links.dataset} target="_blank" rel="noreferrer" className="cs-link">Hugging Face Dataset<ExtArrow /></a>
        <a href={links.code} target="_blank" rel="noreferrer" className="cs-link">GitHub Repository<ExtArrow /></a>
      </div>
    </div>
  )
}

function Footer() {
  return (
    <footer className="bg-cloud px-8 py-12 flex items-center justify-center text-center">
      <span className="text-slate [font:var(--text-bearclaw-facts-small)]">© 2026 Consider Sentience. BEARCLAW is an open research benchmark.</span>
    </footer>
  )
}

function PilotNote() {
  return (
    <div className="bg-sand border border-rust/30 rounded-lg p-[var(--space-bearclaw-facts-card)] flex flex-col gap-2">
      <span className="text-rust [font:var(--text-bearclaw-facts-label)] uppercase">Pilot, not a finished benchmark</span>
      <p className="text-slate [font:var(--text-bearclaw-facts-small)]">
        Results below are drawn from 8 items across 4 models — enough to establish that these failure modes are
        real, not yet enough for precise, stable estimates. Confidence intervals are shown throughout; wider
        intervals mean less certainty, not a weaker finding.
      </p>
    </div>
  )
}

export default function App() {
  return (
    <div className="bg-cloud min-h-screen flex flex-col overflow-x-clip">
      <NavBar />
      <Hero />
      <main className="flex flex-col gap-[calc(var(--space-bearclaw-facts-section)/2)] px-4 sm:px-16 pt-8 pb-20 max-w-[1280px] mx-auto w-full">
        <PilotNote />
        <Methodology />
        <Divider />
        <Results />
        <Divider />
        <Explore />
        <Divider />
        <InAction />
        <Divider />
        <Findings />
        <Divider />
        <NextSteps />
        <DataCodeCTA />
      </main>
      <Footer />
    </div>
  )
}
