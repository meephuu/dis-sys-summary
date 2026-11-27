# CLAUDE.md – เว็บสรุป 2110318 Distributed Systems Essentials (ไฟนอล)

เว็บสรุปเนื้อหาสำหรับสอบ ไฟนอล วิชา **2110318 Distributed Systems Essentials** ของ Meephu (Phu, วิศวะคอมฯ จุฬาฯ)
สร้างจาก template `exam-summary-template` · คุยกับเจ้าของเป็น**ภาษาไทย**เสมอ · สถานะงานล่าสุดอยู่ใน `HANDOFF.md` (อ่านคู่กัน)

- โฟลเดอร์ในเครื่อง: `D:\Work-Uni\year3\DIS-SYS\summary-web`
- GitHub: https://github.com/meephuu/dis-sys-summary (public) · เว็บ: https://meephuu.github.io/dis-sys-summary/ (ต้องตั้ง Pages → Source: GitHub Actions)
- Deploy: GitHub Actions (`.github/workflows/deploy.yml`) build แล้วขึ้น GitHub Pages ทุกครั้งที่ push `main`
- ดูผลแบบ offline: เปิด `dist/index.html` (สร้างด้วย `npm run build`)

## เอกสารต้นฉบับ

เนื้อหาทุกบท**ต้องอิงจากเอกสารจริง** ห้ามแต่งตัวอย่างหรือตัวเลขในสไลด์ขึ้นเอง ตัวอย่างที่แต่งเพิ่มต้องคำนวณตรวจก่อนใส่

- ในเครื่อง: `D:\Work-Uni\year3\DIS-SYS\slide-final\` (สไลด์) และ `D:\Work-Uni\year3\DIS-SYS\hw\` (การบ้าน) · PDF ภาษาไทยดึง text ไม่ได้ (ฟอนต์เพี้ยน) ให้ render เป็นภาพแล้วอ่าน

| ไฟล์ | เนื้อหา | ใช้ทำบท |
|---|---|---|
| `Week8_Time_and_Ordering-*.pdf` (19 หน้า) | clock, NTP, happened-before, Lamport, vector | 8 `01-time` |
| `Week9_Coordination-*.pdf` (14) | mutual exclusion 4 แบบ, Bully, Ring | 9 `02-coordination` |
| `Week10_ZooKeeper-*.pdf` (15) | znode, watch, version, lock v1/v2, recipes, ensemble | 10 `03-zookeeper` |
| `Week11_Consistency-*.pdf` (14) | linearizable, sequential, causal, eventual, client-centric, ZK | 11 `04-consistency` |
| `Week12_Leaderless_Data_Stores-*.pdf` (10) | quorum, CAP, Dynamo, Cassandra | 12 `05-leaderless` |
| `Week13_Consensus-*.pdf` (12) | majority, epoch, Raft, Zab | 13 `06-consensus` |
| `hw/hw1_coordination/` + `hw/lock.py` + `hw/report_hw1.pdf` | การบ้าน ZooKeeper lock (ตัวเลขผลทดลองจากรายงานกลุ่ม) | A `07-assignment` |
| `2110318_Final_2026_Sample_Questions_*.pdf` | ข้อสอบตัวอย่าง 6 ข้อ (บทละ 1) + เฉลย C A B D B A | แทรกเป็น Example ในแต่ละบท + แบบโจทย์ท้ายบท |

**ขอบเขตสอบ:** Lecture 8–13 และ assignment
**กติกาสอบ:** 30 ข้อ multiple choice ทั้งหมด · 1 ชั่วโมง · 40% ของคะแนนรวม · ใช้ดินสอ/ปากกาสีเข้มฝน
**ข้อสอบเก่าเน้น:** โจทย์สถานการณ์ให้คำนวณ/วิเคราะห์ (NTP offset, ME เปรียบเทียบ, ZK version, causal violation, quorum r ต่ำสุด, Raft election)

## สไตล์เนื้อหา (ใช้เหมือนกันทุกบท – เปิดบทที่เขียนเสร็จแล้วดูเป็นแบบก่อนเขียนบทใหม่)

- ภาษาไทย อ่านง่าย คนไม่เคยเรียนก็เข้าใจ อธิบายสัญชาตญาณก่อนสูตร ศัพท์เทคนิคใส่อังกฤษในวงเล็บ
- ชื่อบท (`title` ใน `src/site.config.ts`) เป็น**ภาษาอังกฤษ** · `subtitle` = ชื่อสั้นในเมนู
- `##` = ส่วนใหญ่ (มีเลขและสารบัญอัตโนมัติ ห้ามใส่เลขเอง) · `###` = หัวข้อย่อย
- กล่อง: `<Def>` นิยาม · `<Example>` ตัวอย่าง (วิธีทำซ่อนใน `<Solution>`) · `<Warn>` จุดที่คนพลาด · `<Tip>` ทิปสอบ · `<Compare>/<CompareItem>` เทียบสองฝั่ง
- ใส่ตัวอย่างจากเอกสารครบพร้อมเฉลย และโยงข้อสอบเก่าเมื่อเกี่ยวข้อง
- รูปจากสไลด์: `<Figure src="…" caption="…" />` (ไฟล์ใน `src/assets/slides/`)
- widget เล่นได้ 2–3 ตัวต่อบท (เฉพาะเรื่องที่เห็นภาพแล้วเข้าใจขึ้นจริง)
- ปิดบทด้วย `## สรุปท้ายบท` (ตาราง + `<Tip title="บทต่อไป">`) แล้ว `## โจทย์ท้ายบท (แนวข้อสอบ)` = `<QuizSet id="8…13 | A" standalone />` (MCQ 10 ข้อ แนวข้อสอบตัวอย่าง มีเฉลยละเอียด)
- โจทย์ทั้งหมดสร้างจากสคริปต์ (ดู HANDOFF.md) → `src/chapters/quiz/questions.json` ฟิลด์ `explain` (HTML) แสดงหลังตอบ
- widget ของวิชานี้อยู่ `src/components/interactive/ds/` (SVG + React, สีจาก CSS var, สไตล์รวมใน `ds.module.css`)
- รายละเอียด component ทั้งหมด: `docs/components.md` · ฟีเจอร์ทั้งหมดของ template: `FEATURES.md`

## โค้ด

React 19 + Vite 8 + TypeScript + MDX (`remark-math` + `rehype-katex` render สูตรตอน build) + `vite-plugin-singlefile`
→ `dist/index.html` ไฟล์เดียว รวมฟอนต์ Google Sans (ไทย/อังกฤษ/กรีก) และ KaTeX เปิดได้ offline

```
src/site.config.ts                  ⚙️ ชื่อเว็บ, ธีมสี, รายชื่อบท (CHAPTERS), แผงตารางลอย
src/chapters/<folder>/content.mdx   เนื้อหาแต่ละบท
src/components/content/             Callout(Def/Example/Warn/Tip), Solution, Compare, Figure, mdxComponents.ts ← ลงทะเบียน component ให้ MDX ที่นี่
src/components/interactive/         Widget/Controls/ButtonRow/Readout/PlotCanvas, Slider, ExampleWidget (แบบสำหรับ widget ใหม่)
src/components/panel/               FloatingPanel + PanelParts, statTables (z/t/χ²), exampleTab
src/components/quiz/                Quiz (โจทย์ใน src/chapters/quiz/questions.json, รูปใน src/assets/quiz/)
src/components/layout/              AppShell, PageSearch, ChapterMenu, TableOfContents, ChapterHeader, ReadingPosition, ReadingProgress
src/lib/                            math, plot (drawFrame/drawMarker/cssVar/withAlpha), hooks (useCanvas, hash routing), random, readingPosition
src/styles/themes.ts                preset สี + สร้าง CSS ธีม (สีทั้งหมดเป็น hex)
```

- เพิ่มบท: สร้าง `src/chapters/NN-xxx/content.mdx` แล้วใส่ `Content: lazy(() => import('./chapters/NN-xxx/content.mdx'))` ใน `CHAPTERS`
- หน้าเสริม (cheat sheet ฯลฯ): `group: 'extra'`, `no: 'C'`
- widget ใหม่: ก๊อป `ExampleWidget.tsx` (useCanvas + drawFrame + `<Widget>`) แล้วลงทะเบียนใน `mdxComponents.ts` · สีในกราฟใช้ `cssVar('--…')` เสมอ
- routing เป็น hash (`#/chapter-id`) เพื่อให้เปิดไฟล์จากดิสก์ได้

### ข้อควรระวัง MDX
- `<` และ `{ }` นอกสูตรต้อง escape (`\<`) หรือใส่ในสูตร `$…$`
- เนื้อหาใน component เว้นบรรทัดว่างก่อน/หลัง ห้ามย่อหน้าด้วย space
- `title="…"` เป็น string ธรรมดา ห้ามมีสูตร
- ตาราง GFM: ห้ามมี `|` ในสูตร (ใช้ `\mid`, `\lvert…\rvert`) · `%` ในสูตรต้องเป็น `\%`
- `katex` ต้องเป็น 0.16.x ให้ตรงกับ rehype-katex ไม่งั้นตัวห้อย/ตัวยกเพี้ยน

## คำสั่ง

```bash
npm run dev        # dev server
npm run build      # สร้าง dist/index.html
npm run typecheck
```
scripts เรียก `node node_modules/vite/bin/vite.js` ตรงๆ เพื่อให้ใช้ได้แม้ node_modules ติดตั้งจาก Linux VM ด้วย `npm install --no-bin-links --os=win32` (ไม่มี `.bin`) อย่าเปลี่ยนเป็น `vite`

## Workflow ของ Claude

1. **แก้ไฟล์ในเครื่องเจ้าของ** ผ่าน device tools (ขอสิทธิ์โฟลเดอร์ และ**สิทธิ์ลบ**ไว้ก่อน เพราะ git ต้องลบ lock file ของตัวเอง)
2. ถ้ายังไม่มี `node_modules`: ใน VM รัน `npm install --no-bin-links --os=win32` (ให้ใช้ได้ทั้ง VM และ Windows)
3. Build ใน VM: ถ้า unlink `dist/index.html` ไม่ได้ ใช้ `npm run build -- --outDir /tmp/out --emptyOutDir` แล้ว `cp` ทับ
4. **ตรวจก่อนส่ง:** stage `dist/index.html` มาเปิดด้วย Playwright (1280px + มือถือ 390px) → `.katex-error` = 0, `scrollWidth` มือถือ = 390, ดูภาพ widget, ตรวจตัวเลขเทียบเอกสาร
5. **Git: commit ในเครื่องก่อน แล้วค่อย push** (เจ้าของไม่อยากต้อง pull)
   - commit ใน VM: `git -c user.name="Phu" -c user.email="phu.anuntaworasakul@gmail.com" commit …` + บรรทัด Co-Authored-By
   - commit เฉพาะไฟล์ที่ตัวเองแก้ ไฟล์ที่เจ้าของแก้ค้างไว้ (เช่น `HANDOFF.md`) อย่า commit ให้
   - `git bundle create .git/x.bundle origin/main..main` → stage → ใน container `add_repo` (access: push) แล้ว `git fetch <bundle> main:refs/bundle/main` + `git push origin refs/bundle/main:refs/heads/main`
   - ลบ bundle, `git fetch origin` ใน VM ให้ `main...origin/main` ตรงกัน, เช็ก `gh run list -R <owner/repo> -L 1`
6. สรุปให้เจ้าของสั้นๆ เป็นภาษาไทย

## สิ่งที่เจ้าของเคยตัดสินใจ
- ไม่เอาไอคอนข้างชื่อเว็บในแถบเมนู (ไอคอนใช้แค่ favicon)
- dark mode พื้นหลังดำ (วิชานี้ตั้ง `mode: 'dark'`, `--bg: #000000`)
- สีประจำบทจาก palette ของเจ้าของ: Navy Electric #390099 → Electric Violet (เพิ่มเป็นสีที่ 6) → Dark Raspberry #9E0059 → Hot Fuchsia #FF0054 → Blaze Orange #FF5400 → Amber Gold #FFBD00 · สีมืดถูกยกให้สว่างขึ้นเพื่ออ่านบนพื้นดำได้ (ค่าจริงใน `PALETTE` ของ `site.config.ts`) · บท Assignment ใช้ lilac อ่อน · ชื่อเว็บ DIS SYS ไล่สีตาม palette
- ท้ายทุกบทเป็น MCQ ไม่เกิน 10 ข้อแนวข้อสอบตัวอย่าง + มี Cheat Sheet + หน้ารวมโจทย์ (Q)
- เลขบท = เลข Lecture (8–13) · Assignment แยกเป็นหน้า A
- กล่อง `<Tip>` สีฟ้า
- สีหลักของแอป (เมนู, Cheat Sheet, Quiz, favicon) เป็นสีม่วง `#a66bff`
- ไอเดียที่พักไว้: ไฮไลท์ข้อความด้วยคลิกขวา (localStorage; sync ข้ามเครื่องต้องมี backend)
