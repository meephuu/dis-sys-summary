/**
 * ⚙️  SITE CONFIG – the one file to edit when starting a new subject.
 *
 *  1. `site`          name of the site / course shown in the sidebar and browser tab
 *  2. `theme`         colours (preset or your own) + light/dark mode
 *  3. `CHAPTERS`      the menu: chapters (1, 2, …) and extra pages (C = cheat sheet, …)
 *  4. `floatingPanel` optional button at the bottom right that opens reference tables
 *
 * Chapter content lives in src/chapters/<folder>/content.mdx. See README.md for the full guide.
 */
import { lazy } from 'react'
import type { Chapter } from './chapters/registry'
import type { FloatingPanelConfig } from './components/panel/FloatingPanel'
import { DS_TABS } from './components/panel/dsTabs'
import type { ThemeConfig } from './styles/themes'

/* ───────────────────────── 1. site ───────────────────────── */

export const site = {
  /** big name at the top of the sidebar; also used in the browser tab */
  title: 'สรุป Distributed Systems Essentials',
  /** optional: one short word shown big instead of `title` (e.g. 'NETWORK'); '' = show title */
  brand: 'DIS SYS' as string,
  /** optional: small uppercase line above the brand (e.g. 'Summary · Final'); '' = none */
  brandSub: 'Summary · Final' as string,
  /** small line under the title */
  course: '2110318 Distributed Systems Essentials · ไฟนอล',
  /** footer text after the source of each chapter */
  footer: '2110318 Distributed Systems Essentials',
  /** heading of the chapter list in the menu */
  lessonsHeading: 'บทเรียน',
  /** heading of the second menu group (pages with group: 'extra') */
  extrasHeading: 'ทบทวนก่อนสอบ',
  /** prefix for browser storage keys (reading position, last chapter, …).
   *  Use a different one per subject, so two sites on the same domain don't mix. */
  storagePrefix: 'dis-sys-final',
}

/* ───────────────────────── 2. theme ───────────────────────── */
/*
 * Palette from the owner (one colour per chapter): Navy Electric #390099, (added) Electric Violet,
 * Dark Raspberry #9E0059, Hot Fuchsia #FF0054, Blaze Orange #FF5400, Amber Gold #FFBD00.
 * The two darkest ones are lifted a little so they stay readable on the black background
 * (contrast ≥ 5:1 on the card colour); hue is kept.
 */
export const PALETTE = {
  navy: '#8A70FF', // Navy Electric  (#390099 lifted)
  violet: '#B65CFF', // Electric Violet (added 6th colour)
  raspberry: '#E5479F', // Dark Raspberry (#9E0059 lifted)
  fuchsia: '#FF2D5F', // Hot Fuchsia
  orange: '#FF5400', // Blaze Orange
  amber: '#FFBD00', // Amber Gold
  lilac: '#C3B5FF', // assignment chapter (soft tint of Navy Electric)
} as const

export const theme: ThemeConfig = {
  accent: { light: '#7a3fc4', dark: '#a66bff' }, // main app colour: purple (menu, cheat sheet, quiz, favicon)
  base: 'neutral',
  mode: 'dark',
  overrides: {
    light: { '--tip': '#1f6fd1', '--tip-soft': '#eaf2fc' },
    // <Tip> boxes are blue (owner's choice)
    dark: { '--bg': '#000000', '--surface': '#0f0f12', '--surface-2': '#18181d', '--border': '#26262d', '--tip': '#4da3ff', '--tip-soft': '#0c1726' },
  },
}

/* ───────────────────────── 3. chapters / menu ───────────────────────── */

export const CHAPTERS: Chapter[] = [
  {
    id: 'time',
    no: 8,
    title: 'Time and Ordering',
    subtitle: 'Time & Ordering',
    source: 'Lecture 8: Time and Ordering',
    blurb: 'นาฬิกากายภาพ, clock drift/skew, NTP, happened-before, Lamport clock, vector clock',
    accent: PALETTE.navy,
    Content: lazy(() => import('./chapters/01-time/content.mdx')),
  },
  {
    id: 'coordination',
    no: 9,
    title: 'Coordination',
    subtitle: 'Coordination',
    source: 'Lecture 9: Coordination',
    blurb: 'Mutual exclusion (centralized, Lamport, Ricart–Agrawala, token ring) และ election (Bully, Ring)',
    accent: PALETTE.violet,
    Content: lazy(() => import('./chapters/02-coordination/content.mdx')),
  },
  {
    id: 'zookeeper',
    no: 10,
    title: 'ZooKeeper: Coordination as a Service',
    subtitle: 'ZooKeeper',
    source: 'Lecture 10: ZooKeeper',
    blurb: 'znode, watch, version, lock v1/v2, leader election, config, service discovery, ensemble',
    accent: PALETTE.raspberry,
    Content: lazy(() => import('./chapters/03-zookeeper/content.mdx')),
  },
  {
    id: 'consistency',
    no: 11,
    title: 'Consistency',
    subtitle: 'Consistency',
    source: 'Lecture 11: Consistency',
    blurb: 'Linearizability, sequential, causal, eventual, client-centric และ consistency ของ ZooKeeper',
    accent: PALETTE.fuchsia,
    Content: lazy(() => import('./chapters/04-consistency/content.mdx')),
  },
  {
    id: 'leaderless',
    no: 12,
    title: 'Case Study: Leaderless Data Stores',
    subtitle: 'Leaderless Data Stores',
    source: 'Lecture 12: Leaderless Data Stores',
    blurb: 'Quorum (w + r > n), CAP, Dynamo (sloppy quorum, hinted handoff, vector clock), Cassandra (LWW)',
    accent: PALETTE.orange,
    Content: lazy(() => import('./chapters/05-leaderless/content.mdx')),
  },
  {
    id: 'consensus',
    no: 13,
    title: 'Consensus',
    subtitle: 'Consensus',
    source: 'Lecture 13: Consensus',
    blurb: 'Majority overlap, epoch/term, Raft (election, log replication), Zab',
    accent: PALETTE.amber,
    Content: lazy(() => import('./chapters/06-consensus/content.mdx')),
  },
  {
    id: 'assignment',
    no: 'A',
    title: 'Assignment: Coordination with ZooKeeper',
    subtitle: 'Assignment (HW1)',
    source: 'hw1_coordination (handout + lock.py + report)',
    blurb: 'Lost update, Lock v1 กับ herd effect, Lock v2, session timeout กับ ephemeral znode',
    accent: PALETTE.lilac,
    Content: lazy(() => import('./chapters/07-assignment/content.mdx')),
  },
  {
    id: 'cheat-sheet',
    no: 'C',
    group: 'extra',
    title: 'Cheat Sheet',
    subtitle: 'Cheat Sheet',
    source: 'ทุกบท',
    blurb: 'สูตร ตารางเทียบ และจุดที่ออกสอบบ่อยจากทุกบทในหน้าเดียว',
    Content: lazy(() => import('./chapters/cheat-sheet/content.mdx')),
  },
  {
    id: 'quiz',
    no: 'Q',
    group: 'extra',
    title: 'Practice Quiz',
    subtitle: 'รวมโจทย์ทุกบท',
    source: 'โจทย์ท้ายบททุกบท (แนวข้อสอบตัวอย่าง)',
    blurb: 'โจทย์ multiple choice ท้ายบทครบทุกชุดในหน้าเดียว พร้อมสรุปคะแนนและกรองข้อที่ผิด',
    Content: lazy(() => import('./chapters/quiz/content.mdx')),
  },
]

/* ───────────────────────── 4. floating panel ───────────────────────── */

export const floatingPanel: FloatingPanelConfig | null = {
  title: 'สูตร & ตารางอ้างอิง',
  buttonLabel: 'สูตร / ตาราง',
  tabs: DS_TABS,
}
