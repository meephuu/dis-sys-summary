# HANDOFF – 2110318 Distributed Systems Essentials (ไฟนอล)

อ่านไฟล์นี้ก่อนทำงานต่อในเซสชันใหม่ (สำหรับ Claude และเจ้าของโปรเจกต์) · อัปเดตทุกครั้งที่ทำบทเสร็จ

## สถานะบท

| # | id | บท | เอกสาร | widget | สถานะ |
|---|---|---|---|---|---|
| 1 | `time` | Time and Ordering | Week8 | DriftSim, ClockSync, ClockLab | ✅ |
| 2 | `coordination` | Coordination | Week9 | RicartAgrawala, MutexCompare, ElectionSim | ✅ |
| 3 | `zookeeper` | ZooKeeper | Week10 | ZkVersionSim, ZkLockSim | ✅ |
| 4 | `consistency` | Consistency | Week11 | ConsistencyChecker (5 สถานการณ์) | ✅ |
| 5 | `leaderless` | Leaderless Data Stores | Week12 | QuorumViz, DynamoRing, VersionClocks | ✅ |
| 6 | `consensus` | Consensus | Week13 | MajorityViz, RaftSim | ✅ |
| 7 | `assignment` | Assignment (HW1) | hw1 handout, lock.py, report_hw1.pdf | LostUpdateSim, ZkLockSim (v2), LockCrashTimeline | ✅ |
| C | `cheat-sheet` | Cheat Sheet | ทุกบท | – | ✅ |
| Q | `quiz` | Practice Quiz (รวม 7 ชุด × 10 ข้อ) | – | QuizOverview | ✅ |

สัญลักษณ์: ⬜ ยังไม่ทำ · 🟨 กำลังทำ · ✅ เสร็จ

## ตั้งค่าเริ่มต้น

- [x] `site` ใน `src/site.config.ts` และ `<title>` ใน `index.html`
- [x] ธีม: dark, พื้นดำ, สีประจำบท 6 สี (+ lilac บท 7) ใน `PALETTE`
- [x] `site.brand` = DIS SYS (ไล่สีตาม palette ใน `AppShell.module.css`)
- [x] หน้าควิซ + โจทย์ใน `src/chapters/quiz/questions.json` (สร้างจาก `scripts/make_quiz.py`)
- [x] `floatingPanel` = `src/components/panel/dsTabs.tsx` (สูตรหลัก, คำนวณ NTP, คำนวณ quorum, ตาราง consistency)
- [x] ลบบทตัวอย่าง `00-getting-started`, `01-widgets` (widget สถิติของ template ยังอยู่ในโค้ดแต่ไม่ได้ใช้)
- [x] กรอก `CLAUDE.md`
- [ ] GitHub repo + Pages (เจ้าของเลือกเก็บในเครื่องก่อน)

## บันทึกงานล่าสุด (2026-11-27)

- เขียนครบ 7 บท + Cheat Sheet + Practice Quiz ในเซสชันเดียว อ่านสไลด์ทุกหน้าเป็นภาพ (สไลด์ภาษาอังกฤษดึง text ได้ ส่วนข้อสอบตัวอย่างและใบงาน HW1 เป็นภาษาไทยต้องอ่านจากภาพ)
- รูปประกอบ 42 รูปครอปจากสไลด์ที่ 150 dpi อยู่ใน `src/assets/slides/` (ชื่อ `w8-…` ถึง `w13-…`, `hw-setup`)
- ข้อสอบตัวอย่างทั้ง 6 ข้อแทรกเป็น `<Example>` พร้อมเฉลยในบทที่เกี่ยวข้อง (บท 1–6)
- โจทย์ท้ายบท 70 ข้อแต่งใหม่ตามแนวข้อสอบตัวอย่าง (คำนวณตรวจทุกข้อ) แก้ที่ `scripts/make_quiz.py` แล้วรัน `python scripts/make_quiz.py src/chapters/quiz/questions.json` · ตำแหน่งคำตอบสุ่มแบบกำหนด seed ให้กระจาย A–D · ในเฉลยใช้ `[[cN]]` อ้างถึงตัวเลือกเดิมลำดับ N
- ปรับ template: `Quiz.tsx` รองรับ `explain` (เฉลยละเอียด), `QuizSet standalone` (ใช้ในหน้าบท ไม่ถูกตัวกรองของหน้า Q), ตัวเลือกเป็น A–D ตัวใหญ่, ตารางในโจทย์ · `applyChapterAccent` ให้กล่อง `<Def>` ใช้สีบท · `<Figure width>` ไม่ล้นจอมือถือ · `pre` และสูตรยาวเลื่อนแนวนอนได้
- ตัวเลขในบท 7 มาจาก `report_hw1.pdf` ของกลุ่ม (none ≈ 114/500, v1 wakeups 0.73/2.90/6.04, v2 ≈ 1.00, ช่องว่าง 1 ms / 3.5 s / ไม่ได้ lock)
- ConsistencyChecker ใช้ brute force ทุกลำดับ (linearizable = program order + real time, sequential = program order, causal = มุมมองต่อ process ที่เคารพ causal order) · สถานการณ์ Lin-vs-Seq ตั้ง `readsLast` ให้ตรงกับตารางในสไลด์ที่ให้ read อยู่ท้ายสุด
- ตรวจแล้ว: typecheck ผ่าน, build ผ่าน, ทุกหน้า `.katex-error` = 0, ไม่มีรูปหาย, มือถือ 375px ไม่มี scroll แนวนอน, ผล widget ตรงกับสไลด์/ข้อสอบตัวอย่าง (NTP ข้อ 1, causal ข้อ 4, quorum ข้อ 5, Raft ข้อ 6)
- ไอเดียที่ยังไม่ทำ: widget client-centric (replica lag แบบเห็นภาพ) ในบท 4, เวอร์ชันพิมพ์ของ Cheat Sheet
