import type { MDXComponents } from 'mdx/types'
import { ClockLab } from '../interactive/ds/ClockLab'
import { ClockSync } from '../interactive/ds/ClockSync'
import { ConsistencyChecker } from '../interactive/ds/ConsistencyChecker'
import { DriftSim } from '../interactive/ds/DriftSim'
import { DynamoRing } from '../interactive/ds/DynamoRing'
import { ElectionSim } from '../interactive/ds/ElectionSim'
import { LockCrashTimeline } from '../interactive/ds/LockCrashTimeline'
import { LostUpdateSim } from '../interactive/ds/LostUpdateSim'
import { MajorityViz } from '../interactive/ds/MajorityViz'
import { MutexCompare } from '../interactive/ds/MutexCompare'
import { QuorumViz } from '../interactive/ds/QuorumViz'
import { RaftSim } from '../interactive/ds/RaftSim'
import { RicartAgrawala } from '../interactive/ds/RicartAgrawala'
import { VersionClocks } from '../interactive/ds/VersionClocks'
import { ZkLockSim } from '../interactive/ds/ZkLockSim'
import { ZkVersionSim } from '../interactive/ds/ZkVersionSim'
import { QuizOverview, QuizSet } from '../quiz/Quiz'
import { Callout, Def, Example, Tip, Warn } from './Callout'
import { Compare, CompareItem } from './Compare'
import { Figure } from './Figure'
import { Solution } from './Solution'

/**
 * Components every chapter's MDX can use without importing them.
 * Register new shared components (and every new widget) here.
 */
export const mdxComponents: MDXComponents = {
  // content boxes
  Callout,
  Def,
  Example,
  Warn,
  Tip,
  Solution,
  Compare,
  CompareItem,
  Figure,
  // quiz
  QuizOverview,
  QuizSet,
  // widgets – ch.1 time
  ClockSync,
  DriftSim,
  ClockLab,
  // ch.2 coordination
  MutexCompare,
  RicartAgrawala,
  ElectionSim,
  // ch.3 zookeeper (+ ch.7)
  ZkLockSim,
  ZkVersionSim,
  // ch.4 consistency
  ConsistencyChecker,
  // ch.5 leaderless
  QuorumViz,
  DynamoRing,
  VersionClocks,
  // ch.6 consensus
  MajorityViz,
  RaftSim,
  // ch.7 assignment
  LostUpdateSim,
  LockCrashTimeline,
}
