'use client'
import { useState } from 'react'
import {
  Shield, Lock, FileText, Globe, Eye,
  Upload, Scissors, AlertTriangle,
  Languages, Calculator, Code2, Image,
  BookOpen, CheckCircle, Sliders, Translate,
  Map, Strikethrough, Lightbulb,
  Users, BookMarked, PenLine,
  Link2, MessageSquare,
  Camera, RefreshCw, ShieldAlert,
  BarChart2, TrendingUp, ShieldCheck, Bot,
} from 'lucide-react'

/* ─────────────────────────────────────────────
   PHASE DATA
───────────────────────────────────────────── */
const PHASES = [
  {
    id: 'foundation',
    label: '🏗️ Foundation',
    headline: 'Phase 0 — Security Foundation',
    subtext: 'JWT auth, role-based access control, immutable audit trail, and India-only data-residency enforcement — the bedrock everything else runs on.',
    accent: 'from-violet-600 to-purple-700',
    features: [
      {
        icon: Lock,
        color: 'text-violet-400',
        bg: 'bg-violet-900/30',
        border: 'border-violet-700/30',
        title: 'JWT Authentication',
        desc: 'RS-256 signed access + refresh tokens. Role is encoded in every token, so each service can gate access without a database lookup.',
        bullets: ['POST /api/v1/auth/login — returns access_token & refresh_token', 'POST /api/v1/auth/refresh — silent rotation', 'POST /api/v1/auth/logout — server-side invalidation'],
      },
      {
        icon: Shield,
        color: 'text-emerald-400',
        bg: 'bg-emerald-900/20',
        border: 'border-emerald-700/20',
        title: 'Role-Based Access Control',
        desc: 'Four roles — Super Admin, Exam Office, Faculty, Student — each with a fixed permission set enforced at the API layer.',
        bullets: ['super_admin — full platform control', 'exam_office — paper & publication management', 'faculty — script review & marking', 'student — read-only script & result access'],
      },
      {
        icon: FileText,
        color: 'text-blue-400',
        bg: 'bg-blue-900/20',
        border: 'border-blue-700/20',
        title: 'Immutable Audit Log',
        desc: 'Every state-changing action appends a tamper-evident row. Each row hashes itself plus the previous hash — forming a verifiable chain.',
        bullets: ['Chain verify: GET /api/v1/audit/verify → "CHAIN: VALID"', 'Append-only enforced at DB layer (Postgres RULE)', 'Covers login, rubric edits, marks overrides, grievances'],
      },
      {
        icon: Globe,
        color: 'text-amber-400',
        bg: 'bg-amber-900/20',
        border: 'border-amber-700/20',
        title: 'India Data-Residency Guard',
        desc: 'All outbound AI calls are validated against an India-region allowlist. Any request to a non-India endpoint is blocked before it leaves the server.',
        bullets: ['Allowed: in.*, bedrock-runtime.ap-south-1.amazonaws.com', 'Blocked: global., us., eu., apac., au., jp., ca.', 'CI pipeline fails if any Terraform resource targets non-India region'],
      },
      {
        icon: Eye,
        color: 'text-rose-400',
        bg: 'bg-rose-900/20',
        border: 'border-rose-700/20',
        title: 'Identity Masking Guard',
        desc: 'Student identifiers are stripped from answer scripts before any payload reaches the AI — structurally preventing evaluator bias.',
        bullets: ['Roll-number zone auto-detected and blacked out at ingest', 'Faculty see only masked images — identity mapping API returns 403', 'Masking applied before OCR and before Bedrock evaluation'],
      },
    ],
  },
  {
    id: 'ingestion',
    label: '📥 Ingestion',
    headline: 'Phase 1 — Script Ingestion & Masking',
    subtext: 'PDF ingest with page normalisation, spread splitting, blank-page flagging, and roll-number masking before anything reaches the AI pipeline.',
    accent: 'from-blue-600 to-cyan-700',
    features: [
      {
        icon: Upload,
        color: 'text-cyan-400',
        bg: 'bg-cyan-900/20',
        border: 'border-cyan-700/20',
        title: 'PDF Ingest & Page Census',
        desc: 'Uploaded booklet PDFs are split into individual pages. Double-page spreads are detected and separated automatically.',
        bullets: ['Spread detection: 2 spreads → 4 pages', 'Orientation correction applied per page', 'Page count validated against expected booklet size'],
      },
      {
        icon: Eye,
        color: 'text-blue-400',
        bg: 'bg-blue-900/20',
        border: 'border-blue-700/20',
        title: 'Roll-Number Masking',
        desc: 'The identity zone on each page is detected and blacked out before images are stored or sent for OCR. Faculty only ever see masked images.',
        bullets: ['Masked Images tab in script viewer', 'Side-by-side view: original vs masked', 'GET /identity-mapping/{id} → 403 for faculty role'],
      },
      {
        icon: AlertTriangle,
        color: 'text-yellow-400',
        bg: 'bg-yellow-900/20',
        border: 'border-yellow-700/20',
        title: 'Needs-Attention Queue',
        desc: 'Scripts failing quality checks — blank pages, unreadable scans, missing pages — are routed to a separate queue with a human-readable flag reason.',
        bullets: ['Blank pages detected and flagged automatically', 'Examiner sees flag reason in queue view', 'Script stays in queue until manually cleared'],
      },
    ],
  },
  {
    id: 'ocr',
    label: '✍️ OCR',
    headline: 'Phase 2 — Handwriting Recognition',
    subtext: 'AWS Bedrock-powered multilingual OCR covering Devanagari, English, maths (LaTeX), code blocks, and diagram detection — with bounding-box alignment.',
    accent: 'from-purple-600 to-fuchsia-700',
    features: [
      {
        icon: Languages,
        color: 'text-fuchsia-400',
        bg: 'bg-fuchsia-900/20',
        border: 'border-fuchsia-700/20',
        title: 'Devanagari & English OCR',
        desc: 'Mixed Hindi–English scripts handled with per-character bounding boxes linked to the transcript panel. Click a box to highlight the corresponding text.',
        bullets: ['Bounding-box click → text highlighted in right panel', 'CER / WER figures in scripts/gold_set/benchmark_report.json'],
      },
      {
        icon: Calculator,
        color: 'text-purple-400',
        bg: 'bg-purple-900/20',
        border: 'border-purple-700/20',
        title: 'Mathematical Expression Recognition',
        desc: 'Mathematical notation is extracted and rendered as LaTeX in the split-view transcript panel.',
        bullets: ['Inline and display-math both supported', 'LaTeX rendered live in the review panel'],
      },
      {
        icon: Code2,
        color: 'text-blue-400',
        bg: 'bg-blue-900/20',
        border: 'border-blue-700/20',
        title: 'Code Block Detection',
        desc: 'Programming answers are recognised as code blocks with a detected language tag, preserving indentation and syntax.',
        bullets: ['Language auto-tagged (Python, Java, C++, etc.)', 'Indentation and structure preserved in transcript'],
      },
      {
        icon: Image,
        color: 'text-teal-400',
        bg: 'bg-teal-900/20',
        border: 'border-teal-700/20',
        title: 'Diagram Placeholder',
        desc: 'Pages containing diagrams are tagged with a [DIAGRAM] marker and a plain-text description so evaluators know to review visually.',
        bullets: ['[DIAGRAM] token inserted in transcript', 'AI evaluator alerted to review image manually'],
      },
    ],
  },
  {
    id: 'rubric',
    label: '📝 Rubric',
    headline: 'Phase 3 — Rubric Generation & Approval',
    subtext: 'AI-generated marking rubrics with faculty editing, freeze-and-approve workflow, configurable strictness, and multilingual support.',
    accent: 'from-emerald-600 to-teal-700',
    features: [
      {
        icon: BookOpen,
        color: 'text-emerald-400',
        bg: 'bg-emerald-900/20',
        border: 'border-emerald-700/20',
        title: 'AI Rubric Generation',
        desc: 'Upload a question paper and the platform generates a full rubric — model answers and weighted criteria for every question.',
        bullets: ['Mark split validated against allotted marks', 'Export to PDF with all questions and criteria', 'Supports all 6 Sample Pack papers'],
      },
      {
        icon: CheckCircle,
        color: 'text-teal-400',
        bg: 'bg-teal-900/20',
        border: 'border-teal-700/20',
        title: 'Freeze & Approve Workflow',
        desc: 'Faculty edit a draft, then freeze it under a named version. Only a frozen, approved rubric unlocks script evaluation.',
        bullets: ['Approver name + timestamp stamped in audit log', 'Evaluating against unapproved draft → 422 RUBRIC_NOT_APPROVED'],
      },
      {
        icon: Sliders,
        color: 'text-cyan-400',
        bg: 'bg-cyan-900/20',
        border: 'border-cyan-700/20',
        title: 'Configurable Strictness',
        desc: 'Paper-level strictness (1–5) controls partial-credit rules. Re-evaluate any set of scripts at a different level without re-uploading.',
        bullets: ['Comparison view: side-by-side marks at strictness 2 vs 4', 'Per-question diffs highlighted'],
      },
      {
        icon: Translate,
        color: 'text-lime-400',
        bg: 'bg-lime-900/20',
        border: 'border-lime-700/20',
        title: 'Multilingual Rubrics',
        desc: 'Hindi and English rubrics generated, frozen, and approved independently. Scripts evaluated against the rubric matching their language.',
        bullets: ['Hindi + English versions fully independent', 'Language auto-detected at evaluation time'],
      },
    ],
  },
  {
    id: 'evaluation',
    label: '🎯 Evaluation',
    headline: 'Phase 4 — Answer Mapping & AI Evaluation',
    subtext: 'Intelligent answer-to-question mapping, duplicate and struck-through exclusions, and explainable per-question AI marking with annotated PDF export.',
    accent: 'from-orange-600 to-amber-700',
    features: [
      {
        icon: Map,
        color: 'text-amber-400',
        bg: 'bg-amber-900/20',
        border: 'border-amber-700/20',
        title: 'Answer Mapping',
        desc: 'Questions answered out of order are automatically mapped to the correct rubric item. Misnumbered questions trigger an examiner confirmation prompt.',
        bullets: ['Out-of-order booklets handled without manual rearrangement', 'Duplicate attempts: mark_first rule applied by default', 'Excess attempts excluded from marking payload'],
      },
      {
        icon: Strikethrough,
        color: 'text-orange-400',
        bg: 'bg-orange-900/20',
        border: 'border-orange-700/20',
        title: 'Struck-Through Text Exclusion',
        desc: 'Struck-through content is detected, greyed out in the split view, and excluded from the AI evaluation payload.',
        bullets: ['Visual greying in split view', 'Automatically excluded from Bedrock evaluation request'],
      },
      {
        icon: Lightbulb,
        color: 'text-yellow-400',
        bg: 'bg-yellow-900/20',
        border: 'border-yellow-700/20',
        title: 'Explainable Marking',
        desc: 'Every evaluated question carries per-criterion scores, a natural-language justification, and student feedback — visible in split view.',
        bullets: ['criteria_scores, justification, feedback per question', 'Annotations overlaid on page image', 'Export Annotated PDF: annotations + marks summary table'],
      },
    ],
  },
  {
    id: 'review',
    label: '👨‍🏫 Faculty Review',
    headline: 'Phase 5 — Faculty Review Queue',
    subtext: 'Work-balanced review queues, mandatory full-page reading enforcement, marks override with reasons, annotation tools, and low-confidence flagging.',
    accent: 'from-blue-600 to-indigo-700',
    features: [
      {
        icon: Users,
        color: 'text-indigo-400',
        bg: 'bg-indigo-900/20',
        border: 'border-indigo-700/20',
        title: 'Auto-Assignment & Queues',
        desc: 'Evaluated scripts distributed evenly across available faculty. Each reviewer sees only their own queue.',
        bullets: ['10 scripts → 5 to each of 2 faculty members', 'Low-confidence scripts surfaced at queue top with flag reason'],
      },
      {
        icon: BookMarked,
        color: 'text-blue-400',
        bg: 'bg-blue-900/20',
        border: 'border-blue-700/20',
        title: 'Mandatory Page-View Progress',
        desc: 'A progress bar tracks page navigation. The Accept button stays disabled until every page has been viewed.',
        bullets: ['Progress bar fills as pages are navigated', 'Accept button enabled only after last page view'],
      },
      {
        icon: PenLine,
        color: 'text-sky-400',
        bg: 'bg-sky-900/20',
        border: 'border-sky-700/20',
        title: 'Marks Override with Mandatory Reason',
        desc: 'Faculty can change marks per question. Submitting without a reason returns 422 REASON_REQUIRED.',
        bullets: ['Reason stored in audit log alongside old and new marks', 'Tick and underline annotation tools on page image'],
      },
    ],
  },
  {
    id: 'publication',
    label: '📢 Publication',
    headline: 'Phase 6 — Publication & Grievance',
    subtext: 'Timed result publication via student-specific magic links, read-only annotated script view, grievance raising, and faculty resolution workflow.',
    accent: 'from-pink-600 to-rose-700',
    features: [
      {
        icon: Link2,
        color: 'text-rose-400',
        bg: 'bg-rose-900/20',
        border: 'border-rose-700/20',
        title: 'Magic-Link Result Publication',
        desc: 'Exam Office sets a publication window. Students receive an email with a time-bound magic link to their annotated script.',
        bullets: ["Link is student-specific — another student's token → 403", 'Read-only annotated script view with marks'],
      },
      {
        icon: MessageSquare,
        color: 'text-pink-400',
        bg: 'bg-pink-900/20',
        border: 'border-pink-700/20',
        title: 'Grievance Workflow',
        desc: 'Students raise a grievance on any question during the window. The assigned faculty member receives an in-app notification within 1 minute.',
        bullets: ['Faculty opens grievance → revises marks → submits resolution', 'Status tracked in Exam Office dashboard', 'Revised marks reflected immediately in student result'],
      },
    ],
  },
  {
    id: 'face-verify',
    label: '🪪 Face Verify',
    headline: 'Phase 7 — Continuous Face Verification',
    subtext: 'Liveness-checked face verification at session start and at configurable intervals, with automatic security incident logging on failure.',
    accent: 'from-red-600 to-orange-700',
    features: [
      {
        icon: Camera,
        color: 'text-orange-400',
        bg: 'bg-orange-900/20',
        border: 'border-orange-700/20',
        title: 'Onboarding & Embedding Storage',
        desc: 'Faculty consent modal triggers a camera capture; the face embedding is stored securely and used for all future session verifications.',
        bullets: ['Consent modal required before first capture', 'Embedding stored encrypted in AWS'],
      },
      {
        icon: RefreshCw,
        color: 'text-red-400',
        bg: 'bg-red-900/20',
        border: 'border-red-700/20',
        title: 'Continuous Re-Verification',
        desc: 'Re-verification prompts fire at a configured interval (demo: 30 s). Failing the check blocks the session immediately.',
        bullets: ['Liveness check rejects spoofed static-photo frames', '3-D liveness detection per REQ-3D-02', 'Interval configurable per deployment'],
      },
      {
        icon: ShieldAlert,
        color: 'text-rose-400',
        bg: 'bg-rose-900/20',
        border: 'border-rose-700/20',
        title: 'Security Incident Logging',
        desc: 'A failed liveness check creates a security incident in the Exam Office log — time, faculty account, and all scripts open at the time.',
        bullets: ['Incident visible in Exam Office → Security Incidents log', 'Includes: time, faculty account, open scripts'],
      },
    ],
  },
  {
    id: 'operations',
    label: '🚀 Operations',
    headline: 'Phase 8 — Operations, Analytics & AI Co-pilot',
    subtext: 'Live operations dashboard, university-to-script drill-down analytics, full audit-chain verification, and a natural-language AI co-pilot for bulk actions.',
    accent: 'from-violet-600 to-purple-700',
    features: [
      {
        icon: BarChart2,
        color: 'text-violet-400',
        bg: 'bg-violet-900/20',
        border: 'border-violet-700/20',
        title: 'Live Operations Dashboard',
        desc: 'Script counts at every pipeline stage update within 10 seconds of a new upload.',
        bullets: ['Real-time stage counters', 'Upload 10 scripts → counter increments within 10 s'],
      },
      {
        icon: TrendingUp,
        color: 'text-purple-400',
        bg: 'bg-purple-900/20',
        border: 'border-purple-700/20',
        title: 'Drill-Down Analytics',
        desc: 'University → Programme → Subject → Question → Individual script. Marks distribution histogram per paper.',
        bullets: ['Histogram per subject (e.g. CS101 marks distribution)', '2,00,000-script throughput capacity documented'],
      },
      {
        icon: ShieldCheck,
        color: 'text-emerald-400',
        bg: 'bg-emerald-900/20',
        border: 'border-emerald-700/20',
        title: 'Audit Chain Verification',
        desc: 'One-click chain verification in Admin panel confirms no row has been tampered with across the entire audit history.',
        bullets: ['Result: "CHAIN: VALID"', 'Covers rubric approval, evaluation, marks overrides, grievances, identity incidents'],
      },
      {
        icon: Bot,
        color: 'text-fuchsia-400',
        bg: 'bg-fuchsia-900/20',
        border: 'border-fuchsia-700/20',
        title: 'AI Co-pilot',
        desc: 'Natural-language prompts in Rubric Editor and Review Queue. Supports criterion suggestions, filtered searches, and confirmed bulk-mark changes.',
        bullets: [
          'Rubric Editor: "Suggest a criterion for Q3 about efficiency"',
          'Review Queue: "Find scripts where Q2 confidence < 0.7"',
          'Bulk action: "+1 mark to Q2 where justification mentions partial method" → preview → confirm → audit entry created',
        ],
      },
    ],
  },
]

/* ─────────────────────────────────────────────
   PAGE COMPONENT
───────────────────────────────────────────── */
export default function AnswerSheetPlatformPage() {
  const [activeTab, setActiveTab] = useState('foundation')
  const phase = PHASES.find(p => p.id === activeTab)!

  return (
    <div className="min-h-screen bg-[#08051A] text-slate-100 pt-20 pb-24">

      {/* ── Hero ── */}
      <section className="relative py-16 px-4 overflow-hidden">
        {/* Background glow */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="w-[600px] h-[300px] rounded-full bg-purple-700/20 blur-3xl" />
        </div>

        <div className="relative max-w-4xl mx-auto text-center">
          <span className="inline-block mb-4 px-4 py-1.5 rounded-full border border-purple-700/40 bg-purple-900/20 text-purple-300 text-xs font-semibold uppercase tracking-widest">
            Answer Sheet Evaluation Platform
          </span>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-white leading-tight mb-4">
            AI-Assisted{' '}
            <span className="bg-gradient-to-r from-purple-400 to-fuchsia-400 bg-clip-text text-transparent">
              Handwritten Script
            </span>{' '}
            Grading
          </h1>
          <p className="text-slate-400 text-lg max-w-2xl mx-auto">
            Eight delivery phases — from secure infrastructure and identity masking through AI evaluation,
            faculty review, grievance resolution, continuous face verification, and an AI co-pilot.
          </p>

          {/* Stats row */}
          <div className="mt-10 flex flex-wrap justify-center gap-6">
            {[
              { value: '8', label: 'Delivery Phases' },
              { value: '4', label: 'User Roles' },
              { value: '2,00,000', label: 'Scripts / Run' },
              { value: '100%', label: 'India Data Residency' },
            ].map(s => (
              <div key={s.label} className="flex flex-col items-center px-6 py-4 rounded-xl border border-purple-800/40 bg-purple-950/20 min-w-[120px]">
                <span className="text-2xl font-extrabold text-white">{s.value}</span>
                <span className="text-xs text-slate-400 mt-1">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Tab bar ── */}
      <section className="sticky top-16 z-30 bg-[#08051A]/95 backdrop-blur-xl border-b border-purple-900/30 px-4 py-3">
        <div className="max-w-6xl mx-auto overflow-x-auto">
          <div className="flex gap-2 min-w-max">
            {PHASES.map(p => (
              <button
                key={p.id}
                onClick={() => setActiveTab(p.id)}
                className={`whitespace-nowrap px-4 py-2 rounded-lg text-sm font-medium transition-all duration-150 ${
                  activeTab === p.id
                    ? 'bg-purple-700 text-white shadow-glow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-purple-900/30'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ── Phase panel ── */}
      <section className="max-w-6xl mx-auto px-4 pt-12">

        {/* Phase header */}
        <div className="mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white">{phase.headline}</h2>
          <p className="mt-2 text-slate-400 max-w-3xl">{phase.subtext}</p>
        </div>

        {/* Feature cards */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {phase.features.map(({ icon: Icon, color, bg, border, title, desc, bullets }) => (
            <div
              key={title}
              className="glow-border flex flex-col gap-4 rounded-xl bg-[#0F0A1E] border border-purple-900/20 p-6 hover:bg-purple-950/20 hover:-translate-y-1 transition-all duration-300"
            >
              {/* Icon */}
              <div className={`w-11 h-11 rounded-xl ${bg} border ${border} flex items-center justify-center flex-shrink-0`}>
                <Icon className={`w-5 h-5 ${color}`} />
              </div>

              {/* Text */}
              <div>
                <h3 className="font-bold text-white text-sm mb-1.5">{title}</h3>
                <p className="text-slate-400 text-xs leading-relaxed">{desc}</p>
              </div>

              {/* Bullets */}
              {bullets && (
                <ul className="mt-auto space-y-1.5 pt-2 border-t border-purple-900/20">
                  {bullets.map((b, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-slate-500">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-purple-500" />
                      {b}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ── Bottom CTA ── */}
      <section className="max-w-6xl mx-auto px-4 mt-20 text-center">
        <div className="rounded-2xl border border-purple-800/40 bg-purple-950/20 p-10">
          <h3 className="text-2xl font-extrabold text-white mb-3">
            Ready to see it in action?
          </h3>
          <p className="text-slate-400 mb-6 max-w-xl mx-auto">
            All eight phases are deployed on AWS ap-south-1 with 100% India data residency.
            Run the demo seed to load sample data and walk through every scenario.
          </p>
          <a
            href="/contact"
            className="inline-block btn-primary text-white font-bold px-8 py-3 rounded-xl text-sm"
          >
            Book a Demo
          </a>
        </div>
      </section>
    </div>
  )
}
