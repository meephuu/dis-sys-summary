"""Generate src/chapters/quiz/questions.json (10 MCQs per chapter, sample-exam style).

Run from the project root:  python scripts/make_quiz.py src/chapters/quiz/questions.json
Edit questions here (not in the JSON). Answer positions are shuffled deterministically per set;
put [[cN]] in an explanation to refer to ORIGINAL choice N (it becomes the final letter)."""
import json, sys

def q(text, choices, ans, explain, keep=False):
    return {"parts": [text], "img": [], "choices": choices, "answer": [ans], "explain": explain, "_keep": keep}

def tbl(head, rows):
    h = "".join(f"<th>{c}</th>" for c in head)
    b = "".join("<tr>" + "".join(f"<td>{c}</td>" for c in r) + "</tr>" for r in rows)
    return f"<table><thead><tr>{h}</tr></thead><tbody>{b}</tbody></table>"

SETS = []

# ───────────────────────── 1. Time and Ordering ─────────────────────────
s1 = [
 q("<p>เครื่อง A ซิงก์นาฬิกากับ time server B (นาฬิกาอ้างอิง) ได้ T1 = 09:00:00, T2 = 09:00:06, T3 = 09:00:07, T4 = 09:00:03 (T1, T4 อ่านจากนาฬิกา A ส่วน T2, T3 อ่านจากนาฬิกา B) ข้อใดถูกต้อง</p>",
   ["offset = +5 วินาที, delay = 1 วินาที และ A ต้องเลื่อนนาฬิกาไปข้างหน้า 5 วินาที",
    "offset = −5 วินาที, delay = 1 วินาที และ A ต้องค่อยๆ ชะลอนาฬิกา",
    "offset = +5 วินาที, delay = 3 วินาที และ A ต้องเลื่อนนาฬิกาไปข้างหน้า 5 วินาที",
    "offset = +1 วินาที, delay = 5 วินาที และ A ไม่ต้องปรับอะไร"], 0,
   "<p>offset = ((T2−T1) + (T3−T4)) / 2 = ((6 − 0) + (7 − 3)) / 2 = (6 + 4) / 2 = <b>+5</b> · delay = ((T4−T1) − (T3−T2)) / 2 = (3 − 1) / 2 = <b>1</b></p><p>offset เป็นบวก แปลว่า A ช้ากว่า B จึงเลื่อนนาฬิกาไปข้างหน้าได้ ([[c2]] ผิดเพราะลืมหักเวลาประมวลผล T3 − T2 ออก)</p>"),
 q("<p>นาฬิกา B เร็วกว่า A อยู่จริง 10 วินาที ข้อความ request ใช้เวลา 3 วินาที reply ใช้เวลา 1 วินาที และ B ประมวลผล 1 วินาที ถ้า A ใช้สูตร offset ของ NTP จะประมาณ offset ได้เท่าใด</p>",
   ["10 วินาที เพราะสูตรหักล้าง delay ได้เสมอ", "11 วินาที", "9 วินาที", "12 วินาที"], 1,
   "<p>ให้ T1 = 0 → T2 = 0 + 3 + 10 = 13 (เวลาของ B) → T3 = 14 → T4 = 0 + 3 + 1 + 1 = 5 (เวลาของ A)</p><p>offset = ((13 − 0) + (14 − 5)) / 2 = (13 + 9) / 2 = <b>11</b> · สูตรถือว่าขาไปเท่ากับขากลับ ถ้าไม่เท่าจะคลาดไป (δreq − δres)/2 = (3 − 1)/2 = 1 วินาที จึงเป็นเหตุผลที่ NTP วัดหลายรอบแล้วเลือกรอบที่ delay น้อยที่สุด</p>"),
 q("<p>เครื่องหนึ่งมี clock drift 50 µs ต่อวินาที ถ้าต้องการให้ error จาก drift ไม่เกิน 1 ms ตลอดเวลา ต้องซิงก์กับ reference clock อย่างน้อยทุกกี่วินาที</p>",
   ["ทุก 2 วินาที", "ทุก 50 วินาที", "ทุก 200 วินาที", "ทุก 20 วินาที"], 3,
   "<p>error สะสม = drift rate × เวลาที่ไม่ได้ซิงก์ → 50 µs/s × Δ ≤ 1000 µs → Δ ≤ <b>20 วินาที</b> (หลักเดียวกับตัวอย่างในสไลด์: 200 µs/s ซิงก์ทุก 30 s → error ≤ 6 ms)</p>"),
 q("<p>ระบบมี 3 process ดังนี้ · P1: a, b (b ส่ง m1 ไปให้ P2) · P2: c, d (d รับ m1), e (e ส่ง m2 ไปให้ P3) · P3: f (f รับ m2), g · ข้อใดเป็นคู่ event ที่ <u>concurrent</u> กัน</p>",
   ["c กับ b", "a กับ f", "b กับ g", "c กับ g"], 0,
   "<p>เส้นทาง happened-before: a → b → d → e → f → g และ c → d (HB1) · ดังนั้น a → f, b → g, c → g ทั้งหมดเป็น happened-before</p><p>c เกิดบน P2 <b>ก่อน</b>รับ m1 จึงไม่มีเส้นทางจาก b ไป c และไม่มีจาก c ไป b → <b>b ∥ c</b></p>"),
 q("<p>จากระบบในข้อก่อนหน้า (P1: a, b ส่ง m1 · P2: c, d รับ m1, e ส่ง m2 · P3: f รับ m2, g) ถ้าทุก process เริ่มที่ L = 0 และใช้ Lamport clock, Lamport timestamp ของ d และ g คือข้อใด</p>",
   ["d = 2, g = 6", "d = 3, g = 3", "d = 3, g = 6", "d = 4, g = 6"], 2,
   "<p>a = 1, b = 2 (m1 แนบ t = 2) · c = 1, d = max(1, 2) + 1 = <b>3</b>, e = 4 (m2 แนบ t = 4) · f = max(0, 4) + 1 = 5, g = <b>6</b></p>"),
 q("<p>ข้อใดกล่าวถึง Lamport clock ได้ถูกต้อง</p>",
   ["ถ้า L(a) < L(b) แล้ว a → b เสมอ", "ถ้า a ∥ b แล้ว L(a) = L(b) เสมอ",
    "event สองตัวที่อยู่ต่าง process จะมี Lamport timestamp เท่ากันไม่ได้",
    "ถ้า a → b แล้ว L(a) < L(b) แต่ L(a) < L(b) ไม่ได้บอกว่า a → b"], 3,
   "<p>Lamport รับประกันทางเดียว: a → b ⇒ L(a) < L(b) · กลับกันไม่จริง เช่นในสไลด์ L(e) = 1 < L(b) = 2 แต่ b ∥ e</p><p>[[c1]] ผิด: concurrent แต่ timestamp ต่างกันได้ · [[c2]] ผิด: เท่ากันได้ (จึงต้องใช้ process ID ตัดสินเสมอเมื่อต้องการ total order)</p>"),
 q("<p>event x, y, z มี vector timestamp V(x) = (2,1,0), V(y) = (1,2,0), V(z) = (3,2,1) ข้อใดถูกต้อง</p>",
   ["x → y", "z → x", "x ∥ y และ x → z", "y ∥ z"], 2,
   "<p>x กับ y: ช่องแรก x มากกว่า ช่องสอง y มากกว่า → <b>x ∥ y</b> · x กับ z: (2,1,0) ≤ (3,2,1) ทุกช่องและน้อยกว่าแท้ → <b>x → z</b> · y กับ z ก็ y → z เช่นกัน ([[c3]] ผิด)</p>"),
 q("<p>P2 ในระบบ 3 process มี vector clock (1,3,0) แล้วได้รับข้อความที่แนบ t = (4,1,2) หลังทำ event รับข้อความนี้ vector clock ของ P2 เป็นเท่าใด</p>",
   ["(4,3,2)", "(5,4,2)", "(4,4,2)", "(4,4,3)"], 2,
   "<p>กฎรับ: max ทีละช่องก่อน → (max(1,4), max(3,1), max(0,2)) = (4,3,2) แล้วเพิ่มช่องของตัวเอง (ช่องที่ 2 ของ P2) อีก 1 → <b>(4,4,2)</b> · [[c0]] ลืมบวกช่องตัวเอง</p>"),
 q("<p>A เรียง email ตาม Lamport timestamp: m1 (t = 1 จาก X), m2 (t = 3 จาก Y), m3 (t = 5 จาก Z), m4 (t = 3 จาก B) ถ้ากำหนดว่า ID ของ B น้อยกว่า Y ลำดับที่ A แสดงคือข้อใด</p>",
   ["m1, m2, m4, m3", "m1, m4, m2, m3", "m1, m4, m3, m2", "m4, m1, m2, m3"], 1,
   "<p>เรียงตาม timestamp ก่อน: 1 → 3, 3 → 5 · m2 กับ m4 timestamp เท่ากัน (3) → ตัดสินด้วย ID ที่น้อยกว่า: B &lt; Y → m4 มาก่อน m2 → <b>m1, m4, m2, m3</b></p>"),
 q("<p>ข้อใดกล่าวถึง NTP ได้ถูกต้อง</p>",
   ["server stratum 1 ซิงก์เวลาจาก server stratum 2", "NTP เลือกใช้ offset ของรอบที่ delay มากที่สุด เพราะน่าเชื่อถือที่สุด",
    "ถ้า offset เป็นลบ เครื่องลูกต้องตั้งนาฬิกาถอยหลังทันที", "ความแม่นยำของ NTP ถูกจำกัดด้วย network delay"], 3,
   "<p>stratum k ซิงก์จาก stratum k−1 (stratum 1 ต่อกับแหล่งเวลา stratum 0) · เลือกรอบที่ delay <b>น้อย</b>สุด · offset ลบต้อง<b>ค่อยๆ ชะลอ</b> ห้ามถอยหลัง · ความแม่นยำจำกัดด้วย network delay เพราะต้องสมมติว่าขาไปเท่ากับขากลับ</p>"),
]
SETS.append({"id": "8", "title": "Time and Ordering", "topic": "บทที่ 8 · Time and Ordering", "by": "แนวข้อสอบ", "questions": s1})

# ───────────────────────── 2. Coordination ─────────────────────────
s2 = [
 q("<p>ในอัลกอริทึม mutual exclusion หนึ่ง พบว่ามี process ตัวหนึ่งรอเข้า critical section ไปเรื่อยๆ ไม่มีวันได้เข้า เพราะมีตัวอื่นแซงหน้าตลอด สถานการณ์นี้ละเมิดคุณสมบัติข้อใด</p>",
   ["Safety", "Liveness", "Ordering", "Efficiency"], 1,
   "<p>Liveness = ทุกคำขอต้องได้เข้าสักวัน (ไม่มี deadlock และ <b>ไม่มี starvation</b>) · Safety คือห้ามมีเกินหนึ่งตัวใน CS · Ordering คือเข้าตามลำดับ happened-before</p>"),
 q("<p>ระบบมี N = 6 process ถ้าใช้ Lamport's mutual exclusion และ Ricart–Agrawala จะใช้ข้อความต่อการเข้า-ออก critical section หนึ่งครั้งเท่าใด ตามลำดับ</p>",
   ["15 และ 10", "18 และ 12", "10 และ 15", "12 และ 10"], 0,
   "<p>Lamport = 3(N−1) = 3 × 5 = <b>15</b> (REQUEST, REPLY, RELEASE อย่างละ N−1) · Ricart–Agrawala = 2(N−1) = <b>10</b> (REQUEST กับ OK อย่างละ N−1 ไม่มี RELEASE แยก)</p>"),
 q("<p>ระบบใช้ Ricart–Agrawala มี P0–P3 · ขณะที่ P0 อยู่ใน critical section, P1 และ P3 ส่ง REQUEST พร้อมกันด้วย timestamp = 5 ทั้งคู่ และ P2 ไม่ได้อยากเข้า ข้อใดถูกต้อง</p>",
   ["P3 ได้เข้าก่อนเพราะ ID มากกว่า", "P1 และ P3 ได้เข้าพร้อมกันเพราะ timestamp เท่ากัน",
    "P1 ได้เข้าก่อน เพราะ (5, 1) < (5, 3) โดย P1 เก็บคำขอของ P3 ไว้ในคิว และ P3 ตอบ OK ให้ P1", "P2 ต้องเก็บคำขอของทั้งคู่ไว้ในคิวจนกว่า P0 จะออก"], 2,
   "<p>P0 กำลังใช้ → เก็บทั้งคู่ไว้ในคิว · P2 ไม่อยากใช้ → ตอบ OK ทันที · timestamp เท่ากันใช้ ID ตัดสิน: (5,1) &lt; (5,3) → P3 ตอบ OK ให้ P1, P1 เก็บคำขอของ P3 ไว้</p><p>P0 ออก → ส่ง OK ให้ P1 และ P3 → P1 ได้ OK ครบ 3 ตัวเข้าก่อน · P3 ยังขาด OK จาก P1 → รอจน P1 ออก</p>"),
 q("<p>ในอัลกอริทึม centralized: P1 ส่ง REQUEST ก่อน P2 (REQUEST ของ P1 happened-before ของ P2) แต่ข้อความของ P2 ไปถึง coordinator ก่อน ขณะนั้นทรัพยากรว่าง ข้อใดถูกต้อง</p>",
   ["coordinator เรียงตาม Lamport timestamp จึงให้ P1 ก่อน", "P2 ได้ GRANT ก่อน เพราะ coordinator ให้สิทธิ์ตามลำดับที่ข้อความมาถึง (FIFO) ไม่ใช่ happened-before",
    "ทั้ง P1 และ P2 ได้ GRANT พร้อมกัน", "เกิด deadlock เพราะ coordinator ไม่รู้ว่าใครขอก่อน"], 1,
   "<p>คุณสมบัติ Ordering ของ centralized คือ <b>NOT happened-before (FIFO by arrival)</b> · ยังคง safe (ให้ทีละตัว) และ live (คิว FIFO) แต่ลำดับอาจไม่ตรงกับลำดับการขอจริง</p>"),
 q("<p>ระบบใช้ Ricart–Agrawala มี 5 process · P3 crash ขณะที่ไม่ได้อยู่ใน critical section แล้ว P1 ส่ง REQUEST เพื่อขอเข้า จะเกิดอะไรขึ้น</p>",
   ["P1 เข้าได้ตามปกติเพราะได้ OK จาก majority แล้ว", "P1 รอ OK จาก P3 ไปตลอด เพราะแยกไม่ออกว่า P3 crash หรือแค่ยังไม่ตอบ",
    "P3 ถูกข้ามอัตโนมัติเหมือน token ring", "ระบบเปลี่ยนไปใช้ P3 เป็น coordinator แทน"], 1,
   "<p>Ricart–Agrawala ต้องได้ OK จาก<b>ทุกตัว</b> (N−1) ไม่ใช่ majority → ตัวที่ crash ทำให้ทุกคนรอ และ crash <b>ดูเหมือน \"รอ\"</b> (N points of failure) นี่คือเหตุผลที่แบบกระจายอ่อนไหวต่อ crash มากกว่า centralized</p>"),
 q("<p>token ring มี 8 process (P0 → P1 → … → P7 → P0) ตอนนี้ token อยู่ที่ P2 ซึ่งไม่อยากใช้ทรัพยากร มีเพียง P6 ที่อยากเข้า critical section ต้องส่ง token อีกกี่ครั้ง P6 จึงจะได้เข้า</p>",
   ["3 ครั้ง", "4 ครั้ง", "5 ครั้ง", "6 ครั้ง"], 1,
   "<p>token ต้องเดิน P2 → P3 → P4 → P5 → P6 = <b>4 ครั้ง</b> · นี่คือที่มาของ delay 0 … N−1 (ขึ้นกับว่า token อยู่ห่างแค่ไหน) และถ้าไม่มีใครอยากใช้ token ก็วนไปเรื่อยๆ (1 … ∞ ข้อความ)</p>", keep=True),
 q("<p>ระบบมี process ID 0–7 ใช้ Bully algorithm · P7 (coordinator) crash และ P6 ก็ crash อยู่ก่อนแล้ว · P3 เป็นตัวแรกที่สังเกตเห็นและเริ่ม election ผลลัพธ์คือข้อใด</p>",
   ["P5 ชนะ โดยมีข้อความ ELECTION ทั้งหมด 9 ข้อความ", "P5 ชนะ โดยมีข้อความ ELECTION ทั้งหมด 4 ข้อความ",
    "P3 ชนะเพราะเป็นตัวเริ่ม election", "P4 ชนะเพราะเป็นตัวแรกที่ตอบ OK ให้ P3"], 0,
   "<p>P3 ส่ง ELECTION ไป 4, 5, 6, 7 (4 ข้อความ) → 4, 5 ตอบ OK แล้วจัด election เอง · P4 ส่งไป 5, 6, 7 (3) · P5 ส่งไป 6, 7 (2) → ไม่มีใครตอบ P5 → <b>P5 ชนะ</b> แล้วส่ง COORDINATOR · รวม ELECTION 4 + 3 + 2 = <b>9</b></p>"),
 q("<p>ข้อใดกล่าวถึง Bully algorithm ได้ถูกต้อง</p>",
   ["กรณีแย่ที่สุดใช้ข้อความ O(N)", "process ที่ restart ต้องรอจนกว่า coordinator ปัจจุบันจะตายจึงจะจัด election ได้",
    "ถ้า coordinator แค่ทำงานช้าแต่ไม่ได้ตาย อาจเกิด coordinator สองตัวพร้อมกัน (split brain)", "ผู้ชนะคือ process ที่สังเกตเห็นว่า coordinator ตายเป็นคนแรก"], 2,
   "<p>Bully ใช้ timeout ตัดสินว่าตาย → coordinator ที่ช้าถูกเข้าใจผิด → มีสอง coordinator (split brain) · แย่สุด <b>O(N²)</b> · process ที่ restart จัด election ทันที (the comeback) · ผู้ชนะคือ <b>ID สูงสุดที่ยังอยู่</b> ไม่ใช่คนแรกที่เห็น</p>"),
 q("<p>Ring algorithm มี process 0–7 เรียงเป็นวง P7 (coordinator) crash · P2 เริ่ม election คนเดียว ข้อความ ELECTION ที่วนกลับมาถึง P2 มีรายชื่ออะไร และใครชนะ</p>",
   ["[2, 3, 4, 5, 6, 0, 1] และ P6 ชนะ", "[2, 3, 4, 5, 6, 7, 0, 1] และ P7 ชนะ", "[2, 3, 4, 5, 6] และ P6 ชนะ", "[2, 1, 0, 6, 5, 4, 3] และ P6 ชนะ"], 0,
   "<p>ส่งตามวน 2 → 3 → 4 → 5 → 6 → (ข้าม 7 ที่ตาย) → 0 → 1 → กลับถึง 2 แต่ละตัวต่อ ID ตัวเอง → [2,3,4,5,6,0,1] ID สูงสุด = <b>6</b> · จากนั้น P2 ส่ง COORDINATOR(6) วนอีกรอบ (รวม ≈ 2N ข้อความ)</p>"),
 q("<p>ระบบต้องการ mutual exclusion ที่<b>ให้สิทธิ์ตามลำดับ happened-before</b> และใช้<b>ข้อความต่อการเข้า-ออกน้อยที่สุด</b>ในบรรดาตัวเลือกต่อไปนี้ ควรเลือกอัลกอริทึมใด</p>",
   ["Centralized", "Lamport's algorithm", "Token ring", "Ricart–Agrawala"], 3,
   "<p>ที่ให้ลำดับ happened-before มีแค่ Lamport (3(N−1)) กับ Ricart–Agrawala (<b>2(N−1)</b>) → R–A ใช้น้อยกว่า · centralized ใช้แค่ 3 แต่เรียงแบบ FIFO ตามลำดับที่มาถึง · token ring เรียงตามลำดับในวง</p>"),
]
SETS.append({"id": "9", "title": "Coordination", "topic": "บทที่ 9 · Coordination", "by": "แนวข้อสอบ", "questions": s2})

# ───────────────────────── 3. ZooKeeper ─────────────────────────
s3 = [
 q("<p>ข้อใดจับคู่ประเภท znode กับการใช้งานได้ถูกต้องทั้งหมด</p>",
   ["config → ephemeral · lock → persistent sequential", "queue → persistent sequential · leader election → ephemeral sequential",
    "service registry ของ instance → persistent sequential · presence detection → persistent", "lock → ephemeral (ไม่มี sequence) · queue → ephemeral sequential"], 1,
   "<p>ตามสไลด์: persistent ไม่มี sequence = config, service registry · persistent + sequence = <b>queue</b> · ephemeral ไม่มี sequence = presence detection · ephemeral + sequence = <b>lock, leader election</b></p>"),
 q("<p>client สร้าง znode /x แล้วมีการ set /x อีก 3 ครั้ง · client C อ่าน /x ไว้ตั้งแต่ตอนที่ version = 1 แล้วส่ง set(/x, ค่าใหม่, version = 1) ผลคือข้อใด</p>",
   ["สำเร็จ และ version กลายเป็น 2", "ล้มเหลว (BadVersion) เพราะ version ปัจจุบันคือ 3", "สำเร็จ และ version กลายเป็น 4", "ถูก block จนกว่า version จะกลับมาเป็น 1"], 1,
   "<p>version เริ่มที่ 0 ตอน create และ +1 ทุก write → set 3 ครั้งได้ <b>version 3</b> · expected version (1) ไม่ตรง → ล้มเหลว · ZooKeeper ไม่มี blocking operation</p>"),
 q("<p>client ตั้ง watch บน /config แล้ว admin แก้ /config สองครั้งติดกันอย่างรวดเร็ว ก่อนที่ client จะอ่าน /config ใหม่ client จะได้รับ notification จาก watch นี้กี่ครั้ง</p>",
   ["0 ครั้ง", "1 ครั้ง", "2 ครั้ง", "เท่ากับจำนวน server ใน ensemble"], 1,
   "<p>watch เป็น <b>one-shot</b>: การเปลี่ยนแปลงทำให้เกิด notification ครั้งเดียวแล้ว watch หายไป ต้องตั้งใหม่ (ปกติตั้งพร้อมการอ่านครั้งต่อไป) client จึงต้องอ่านค่าปัจจุบันเองหลังได้รับแจ้ง</p>", keep=True),
 q("<p>ใช้ Lock v1 (ทุกตัวพยายาม create ephemeral /lock) มี client 20 ตัวรอ lock อยู่ เมื่อผู้ถือ lock ลบ /lock จะเกิดอะไรขึ้น</p>",
   ["ZooKeeper แจ้งเฉพาะ client ที่รอนานที่สุด", "ทั้ง 20 ตัวได้รับแจ้งและพยายาม create พร้อมกัน แต่สำเร็จเพียงตัวเดียว",
    "ทั้ง 20 ตัวได้ lock พร้อมกันจนกว่าจะมีคน create /lock ใหม่", "ไม่มีใครได้รับแจ้ง เพราะ /lock เป็น ephemeral"], 1,
   "<p>ทุกตัว watch znode เดียวกัน → การลบปลุกทุกตัว → แห่กัน create แต่สำเร็จตัวเดียว ที่เหลือต้องตั้ง watch ใหม่ = <b>herd effect</b> (Lock v2 แก้ด้วยการ watch เฉพาะตัวก่อนหน้า)</p>"),
 q("<p>Lock v1 มี race condition: create /lock ล้มเหลว แต่ /lock ถูกลบก่อนที่ client จะตั้ง watch ทำให้รอตลอดไป วิธีใดป้องกันปัญหานี้ได้</p>",
   ["ตั้ง watch ด้วย get_children บน / ทุกครั้ง", "เรียก exists(/lock, watch) ซึ่งเช็กและตั้ง watch ใน call เดียว ถ้าได้ None ให้ create ใหม่ทันที",
    "เพิ่ม session timeout ให้ยาวขึ้น", "เปลี่ยน /lock เป็น persistent znode"], 1,
   "<p><b>exists(path, watch)</b> ทำงานเป็น request เดียวแบบ atomic ที่ server ไม่มีช่องว่างระหว่าง \"เช็ก\" กับ \"ตั้ง watch\" · ถ้า node หายไปแล้วจะคืน None → ไม่รอ วนไป create ใหม่ (นี่คือโค้ด LockV1 ใน HW1)</p>"),
 q("<p>ใช้ Lock v2 ลูกของ /lock คือ lock-07 (C1 ถือ lock), lock-08 (C2), lock-09 (C3), lock-10 (C4) แต่ละตัว watch ตัวก่อนหน้า ถ้า C3 crash จน session หมดอายุ จะเกิดอะไรขึ้น</p>",
   ["C4 ได้ lock ทันทีเพราะได้รับ notification", "C1 ถูกบังคับปล่อย lock",
    "C4 ได้รับแจ้ง list children ใหม่ เห็นว่ายังไม่ใช่เลขน้อยสุด จึงเปลี่ยนไป watch lock-08", "ไม่มีใครได้รับแจ้ง เพราะ C3 ไม่ได้ถือ lock"], 2,
   "<p>lock-09 ถูกลบ → ตัวที่ watch มันคือ C4 ได้รับแจ้ง · notification แปลว่า <b>\"ไปดูใหม่\"</b> ไม่ใช่ \"ได้ lock\" → C4 list ใหม่ เห็น lock-07, 08 ยังอยู่ → watch lock-08 แทน · C1 ยังถือ lock อยู่ (ถ้า C4 ถือว่าได้ lock จะผิด safety)</p>"),
 q("<p>client ที่ถือ lock (ephemeral znode) ถูก kill -9 ไป lock จะถูกปล่อยเมื่อใด</p>",
   ["ทันทีที่ process ของ client ตาย", "เมื่อ session ของ client หมดอายุ (ไม่มี heartbeat เกิน session timeout) แล้ว ZooKeeper ลบ ephemeral znode",
    "ไม่มีวันถูกปล่อย ต้องลบ znode ด้วยมือ", "เมื่อ leader ของ ensemble restart"], 1,
   "<p>ZooKeeper รู้ว่า client ตายจากการที่ heartbeat ขาดหายนานกว่า session timeout เท่านั้น → session หมดอายุ → ลบ ephemeral znode ให้ (HW1: kill -9 แล้วรอ ~3.5 s เมื่อ timeout = 4 s) · [[c2]] เป็นกรณีของ persistent znode</p>"),
 q("<p>ZooKeeper ensemble มี 5 servers ถ้ามี 2 servers crash ข้อใดถูกต้อง</p>",
   ["ensemble หยุดรับ write ทันทีเพราะไม่มีสำเนาครบ", "ยังรับ write ได้ เพราะ write ต้องการ ACK จาก majority (3 จาก 5) และ read ตอบโดย server ที่ client ต่ออยู่",
    "ยังรับ write ได้ แต่ทุก read ต้องผ่าน leader", "ทนได้แค่ 1 ตัว เพราะ ensemble ต้องมีจำนวนคี่"], 1,
   "<p>5 servers ทนได้ 2 (3 servers ทนได้ 1) เพราะยังเหลือ majority = 3 · write ผ่าน leader ที่ต้องได้ majority ยอมรับ · read ตอบที่ server ตัวเอง (เร็ว แต่อาจ stale)</p>"),
 q("<p>ensemble 3 servers เริ่มเลือก leader ใหม่ โดยมี (id, zxid) ดังนี้ s1 = (1, 0x105), s2 = (2, 0x107), s3 = (3, 0x107) ใครจะเป็น leader</p>",
   ["s1 เพราะ id น้อยสุด", "s2 เพราะ zxid สูงสุดและส่ง ELECTION ก่อน", "s3", "ไม่มีใครได้ เพราะ zxid ไม่เท่ากันทุกตัว"], 2,
   "<p>เกณฑ์: <b>tx (zxid) สูงสุดชนะ</b> ถ้าเท่ากัน <b>id สูงสุดชนะ</b> · s2 กับ s3 มี zxid 0x107 เท่ากัน → id 3 &gt; 2 → <b>s3</b> (ต้องได้ majority ยอมรับ ซึ่ง s1, s2 จะเปลี่ยนโหวตตาม)</p>"),
 q("<p>ระบบใช้ ZooKeeper ทำ service discovery: แต่ละ instance สร้าง EPHEMERAL znode ใต้ /services/api และ load balancer list children พร้อมตั้ง watch ถ้า instance host-b crash จะเกิดอะไรขึ้น</p>",
   ["/services/api/host-b อยู่ต่อไปจนกว่า admin จะลบ load balancer จึงยังส่ง request ไปหา",
    "หลัง session ของ host-b หมดอายุ znode หายไปเอง load balancer ได้ notification แล้ว list children ใหม่และตั้ง watch ใหม่",
    "load balancer ต้อง polling /services/api ทุกวินาทีจึงจะรู้", "ZooKeeper ย้าย znode ของ host-b ไปให้ instance อื่นแทน"], 1,
   "<p>เพราะเป็น <b>ephemeral</b> จึงหายเองเมื่อ session หมดอายุ → watcher ได้รับแจ้ง → list ใหม่ (และตั้ง watch ใหม่เพราะ one-shot) → เลิกส่ง request ไป host-b</p>"),
]
SETS.append({"id": "10", "title": "ZooKeeper", "topic": "บทที่ 10 · ZooKeeper", "by": "แนวข้อสอบ", "questions": s3})

# ───────────────────────── 4. Consistency ─────────────────────────
s4 = [
 q("<p>Alice กับ Bob ดูผลฟุตบอลจากเว็บ Alice refresh แล้วเห็นผลจบเกม จึงบอก Bob · Bob refresh <u>หลังจากนั้น</u> แต่กลับเห็นว่าเกมยังไม่จบ (อ่านจาก replica ที่ยังไม่อัปเดต) ข้อใดถูกต้อง</p>",
   ["ละเมิด eventual consistency", "ละเมิด linearizability แต่ไม่ละเมิด eventual consistency",
    "ไม่ละเมิดโมเดลใดเลย", "ละเมิด sequential consistency เพราะ Bob อ่านหลัง Alice ตามเวลาจริง"], 1,
   "<p>linearizability รับประกัน recency: เมื่อมี read หนึ่งได้ค่าใหม่แล้ว read ที่เริ่มหลังจากนั้นต้องได้ค่าใหม่ → <b>ละเมิด</b> · eventual แค่บอกว่าสุดท้ายจะเห็นตรงกัน → ไม่ละเมิด · sequential ไม่สนเวลาจริง จึงจัดให้ read ของ Bob อยู่ก่อน write ได้</p>"),
 q("<p>งานใดต่อไปนี้<b>ต้องการ</b> linearizability มากที่สุด</p>",
   ["นับยอด like ของโพสต์", "ระบบจองที่นั่งที่ห้ามขายที่เดียวกันให้สองคน", "cache ของหน้าเว็บ", "DNS"], 1,
   "<p>use case ของ linearizability: lock, leader election, unique username, <b>seat booking</b> เพราะ stale read แม้นิดเดียวทำให้ผิด (ขายที่ซ้ำ) · like count, web cache, DNS ใช้ eventual consistency ได้</p>"),
 q("<p>ค่าเริ่มต้น x = 0 · client C ทำ write(x, 1) ช่วงเวลา [2, 8] · client A ทำ read(x) ช่วง [3, 4] ได้ 1 · client B ทำ read(x) ช่วง [5, 6] ได้ 0 ข้อใดถูกต้อง</p>",
   ["linearizable เพราะ read ของ B ทับเวลากับ write จึงได้ 0 หรือ 1 ก็ได้", "ไม่ linearizable เพราะ B เริ่มหลังจาก A ได้ค่าใหม่แล้ว จึงต้องได้ 1",
    "ไม่ linearizable เพราะ A ไม่ควรได้ 1 ก่อนที่ write จะจบ", "linearizable เพราะ C ยังเขียนไม่เสร็จ"], 1,
   "<p>A ทับเวลากับ write จึงได้ 1 ได้ (write มีผลในช่วง [2, 4]) · แต่เมื่อ A คืนค่า 1 แล้ว (จบที่ 4) read ที่<b>เริ่มหลังจากนั้น</b> (B เริ่มที่ 5) ต้องได้ค่าใหม่ด้วย → B ได้ 0 จึง<b>ไม่ linearizable</b> (Kleppmann Fig 9-3)</p>"),
 q("<p>P1: W(x)a · P2: W(x)b (เขียนโดยไม่ได้อ่าน a ก่อน) · P3: R(x)a แล้ว R(x)b · P4: R(x)b แล้ว R(x)a ข้อใดถูกต้อง</p>",
   ["เป็นทั้ง sequential และ causal", "ไม่เป็น sequential แต่เป็น causal", "เป็น sequential แต่ไม่เป็น causal", "ไม่เป็นทั้งสองแบบ"], 1,
   "<p>sequential ต้องให้ทุก process เห็นลำดับเดียวกัน แต่ P3 เห็น a ก่อน b ส่วน P4 เห็น b ก่อน a → ไม่ sequential · W(x)a กับ W(x)b เป็น <b>concurrent writes</b> (ไม่มีการอ่านเชื่อมกัน) causal จึงยอมให้เห็นต่างลำดับได้ → causal ✓ (Steen Fig 7.9b)</p>"),
 q("<p>ค่าเริ่มต้น x = 0 · P1: W(x)1 · P2: R(x)1 แล้ว W(x)2 · P3 อ่าน x สองครั้ง ผลการอ่านของ P3 ข้อใด<b>ละเมิด</b> causal consistency</p>",
   ["R(x)1 แล้ว R(x)2", "R(x)0 แล้ว R(x)2", "R(x)2 แล้ว R(x)1", "R(x)1 แล้ว R(x)1"], 2,
   "<p>P2 อ่านได้ 1 ก่อนเขียน 2 → W(x)1 → W(x)2 (causal) ทุก process ต้องเห็น 1 ก่อน 2 · [[c2]] เห็น 2 แล้วย้อนกลับไปเห็น 1 → <b>ละเมิด</b> · [[c1]] ได้เพราะยังไม่เห็น 1 เลยแล้วข้ามไปเห็น 2 ไม่ได้เห็นผิดลำดับ</p>"),
 q("<p>P1 ทำ W(x)a, W(y)a, R(x) · P2 ทำ W(y)b, W(x)b, R(y) · W1(x)a ทับเวลากับ W2(y)b, W1(y)a ทับเวลากับ W2(x)b และ read ทั้งสองเกิดหลัง write ทั้งหมด (เหมือนในสไลด์) ผลใด<b>เป็นไปได้ใน sequential consistency แต่ไม่เป็นไปได้ใน linearizability</b></p>",
   ["R1(x)b, R2(y)a", "R1(x)a, R2(y)b", "R1(x)b, R2(y)b", "ไม่มีผลลัพธ์ใดเข้าเงื่อนไข"], 2,
   "<p>linearizability ต้องเคารพเวลาจริง: W1(x)a จบก่อน W2(x)b เริ่ม → x = b · W2(y)b จบก่อน W1(y)a เริ่ม → y = a → ได้แค่ (b, a) · sequential ได้ (b,b), (b,a), (a,a) · (a,b) ไม่ได้ทั้งคู่ → ข้อที่เป็น seq แต่ไม่ lin คือ <b>R1(x)b, R2(y)b</b></p>", keep=True),
 q("<p>ผู้ใช้เปลี่ยนรูปโปรไฟล์บนมือถือ แล้ว refresh ทันทีกลับยังเห็นรูปเดิม เพราะ request ถูกส่งไปที่ replica ที่ยังไม่ได้รับ update ระบบนี้ขาดการรับประกันแบบ client-centric ข้อใด</p>",
   ["Monotonic-write", "Writes-follow-reads", "Read-your-writes", "Monotonic-read"], 2,
   "<p><b>Read-your-writes:</b> write ของ process ต้องถูกเห็นโดย read ครั้งต่อๆ ไปของ process เดียวกัน (ตรงกับปัญหา read-after-write ของ replication lag) · วิธีแก้เฉพาะหน้าคืออ่านข้อมูลของตัวเองจาก leader</p>"),
 q("<p>ผู้ใช้เปิดหน้าโพสต์ เห็น 10 comment แล้วกด refresh กลับเห็นแค่ 8 comment (ถูกส่งไปอีก replica ที่ล้าหลัง) ระบบขาดการรับประกันข้อใด</p>",
   ["Monotonic-read", "Monotonic-write", "Read-your-writes", "Causal consistency ระหว่าง user ต่างคนกัน"], 0,
   "<p><b>Monotonic-read:</b> เมื่ออ่าน version หนึ่งแล้ว ครั้งต่อไปต้องได้ version เดิมหรือใหม่กว่า (ไม่ให้ \"เวลาย้อนกลับ\") · วิธีแก้เฉพาะหน้า: ให้ user แต่ละคนอ่านจาก replica เดิมเสมอ</p>"),
 q("<p>ข้อใดกล่าวถึง consistency ของ ZooKeeper ได้ถูกต้อง</p>",
   ["ZooKeeper เป็น linearizable ทั้ง read และ write", "ทุก read ถูกส่งไปที่ leader จึงไม่มี stale read",
    "write เป็น linearizable แต่ read อาจ stale ถ้าต้องการค่าล่าสุดให้เรียก sync() ก่อนอ่าน", "client อาจอ่านได้ค่าที่เก่ากว่าค่าที่ตัวเองเคยอ่านมาแล้ว"], 2,
   "<p>ZooKeeper ให้ <b>sequential consistency</b>: (1) write linearizable ผ่าน leader และ request ของแต่ละ client ทำตามลำดับที่ส่ง (2) read ตอบโดย server ที่ต่ออยู่ อาจ stale → ใช้ sync() (3) <b>monotonic reads</b> → [[c3]] ผิด</p>"),
 q("<p>ข้อใดแยก linearizability กับ serializability ได้ถูกต้อง</p>",
   ["ทั้งสองคือสิ่งเดียวกัน ต่างกันแค่ชื่อเรียก", "serializability เกี่ยวกับ read/write เดี่ยวบน object เดียวและเวลาจริง ส่วน linearizability เกี่ยวกับ transaction",
    "linearizability เกี่ยวกับ read/write เดี่ยวบน object เดียว (เหมือนมีสำเนาเดียว เคารพเวลาจริง) ส่วน serializability เกี่ยวกับผลของทั้ง transaction", "linearizability อ่อนกว่า eventual consistency"], 2,
   "<p>สไลด์เตือนว่าอย่าสับสน: <b>serializability</b> = transaction ทั้งก้อน (isolation) · <b>linearizability</b> = single read/write บน object เดียว และเป็นโมเดลที่แรงที่สุดในกลุ่ม data-centric</p>"),
]
SETS.append({"id": "11", "title": "Consistency", "topic": "บทที่ 11 · Consistency", "by": "แนวข้อสอบ", "questions": s4})

# ───────────────────────── 5. Leaderless ─────────────────────────
s5 = [
 q("<p>leaderless data store มี replica n = 5 และกำหนด w = 2 ค่า r ที่น้อยที่สุดที่ทำให้ read quorum ทุกชุดซ้อนทับกับ write quorum ที่สำเร็จทุกชุดคือเท่าใด</p>",
   ["2", "3", "4", "5"], 2,
   "<p>ต้องการ w + r &gt; n → 2 + r &gt; 5 → r &gt; 3 → <b>r = 4</b> (= n − w + 1) · ถ้า r = 3 อาจไปอ่านโดน 3 ตัวที่ write ไม่ได้แตะ (5 − 2 = 3)</p>", keep=True),
 q("<p>ระบบมี n = 7, w = 5, r = 3 ข้อใดถูกต้อง</p>",
   ["w + r > n จึงซ้อนกันอย่างน้อย 1 ตัว และ write ยังสำเร็จได้ถ้า replica ล่มไม่เกิน 2 ตัว", "w + r > n และ write ยังสำเร็จได้แม้ replica ล่ม 3 ตัว",
    "w + r ≤ n จึงอาจอ่านได้ค่าเก่า", "read ต้องถาม majority (4 ตัว) เสมอ จึงจะซ้อนกับ write"], 0,
   "<p>w + r = 8 &gt; 7 → ซ้อนอย่างน้อย 8 − 7 = 1 ตัว · write ต้องการ 5 ตัว → ทนล่มได้ n − w = <b>2</b> · read ต้องการ 3 → ทนล่มได้ 4 · ไม่จำเป็นต้องใช้ majority ทั้งสองฝั่ง ขอแค่ w + r &gt; n</p>"),
 q("<p>ระบบมี n = 3, w = 3, r = 2 · writer กำลังเขียน x = 1 และ R1 ได้รับแล้วแต่ R2, R3 ยัง · client A อ่าน R1, R2 ได้ x = 1 และจบ · จากนั้น client B เริ่มอ่าน R2, R3 ได้ x = 0 ข้อใดถูกต้อง</p>",
   ["เป็นไปไม่ได้ เพราะ w + r > n รับประกันว่า B ต้องได้ 1", "ผลนี้ linearizable เพราะ write ยังไม่เสร็จ",
    "เป็นไปได้ และไม่ linearizable · quorum overlap ช่วยให้อ่านค่าเก่ายาก แต่ไม่ได้รับประกัน linearizability", "B อ่านผิดพลาดเพราะ r ต้องเท่ากับ w"], 2,
   "<p>นี่คือตัวอย่างในสไลด์ (Kleppmann Fig 9-6): B เริ่มหลัง A จบแต่ได้ค่าเก่ากว่า → ละเมิด recency · <b>quorum overlap อย่างเดียวไม่พอสำหรับ linearizability</b></p>"),
 q("<p>ตาม CAP theorem ถ้าเกิด network partition ระหว่างสอง datacenter แล้วระบบเลือกให้ replica ทั้งสองฝั่ง<b>รับ request ต่อไปเอง</b> ข้อใดถูกต้อง</p>",
   ["ระบบเลือก C (linearizability) และเสีย availability", "ระบบเลือก A (availability) และเสีย linearizability",
    "ระบบได้ทั้ง C และ A เพราะ partition เกิดแค่ชั่วคราว", "ระบบเสียทั้ง C และ A"], 1,
   "<p>รับ request ต่อทั้งสองฝั่ง = ทุก request ได้คำตอบ (A) แต่ข้อมูลสองฝั่งต่างกันได้ → เสีย linearizability (C) · แบบ Dynamo (AP) · ถ้าอยากรักษา C ฝั่งที่ถูกตัดต้องหยุดรับ (รอหรือตอบ error)</p>"),
 q("<p>Dynamo มี N = 3 · key K มี home replica คือ B, C, D บน hash ring (ถัดไปคือ E) ขณะที่ C ติดต่อไม่ได้ มี write เข้ามา ข้อใดถูกต้อง</p>",
   ["write ล้มเหลวจนกว่า C จะกลับมา", "write ไปที่ B, D เท่านั้น และ C จะไม่มีวันได้ค่านี้",
    "E เก็บ write แทน C พร้อม hint · เมื่อ C กลับมา E ส่งคืน (hinted handoff) · ระหว่างนั้นถ้าอ่านจาก C อาจได้ค่าเก่า", "D ถูกเลื่อนขึ้นเป็น leader ของ key K"], 2,
   "<p><b>sloppy quorum:</b> node สำรองที่ติดต่อได้ (E) เก็บแทนชั่วคราว · <b>hinted handoff:</b> ส่งคืนเมื่อ home replica กลับมา · trade-off: ก่อน handoff อาจอ่านได้ <b>stale value</b> · Dynamo ไม่มี leader</p>"),
 q("<p>object หนึ่งใน Dynamo มีสอง version: D3 ([Sx,2], [Sy,1]) และ D5 ([Sx,3], [Sy,1], [Sz,1]) ข้อใดถูกต้อง</p>",
   ["D3 กับ D5 conflict กัน ต้องให้ client รวมค่า", "D3 ใหม่กว่า D5 เพราะมี node น้อยกว่า",
    "D5 สืบทอดมาจาก D3 (D3 ≤ D5 ทุกช่อง) จึงทิ้ง D3 ได้", "เทียบไม่ได้เพราะจำนวน node ใน clock ไม่เท่ากัน"], 2,
   "<p>เทียบทีละช่อง (ช่องที่ไม่มีถือเป็น 0): Sx 2 ≤ 3, Sy 1 ≤ 1, Sz 0 ≤ 1 → D3 ≤ D5 ทุกช่อง → <b>D5 ใหม่กว่า</b> (ตรงกับรูป version evolution ที่ D5 มาจากการรวม D3 กับ D4)</p>"),
 q("<p>ตะกร้าสินค้ามีสอง version ที่ conflict กัน: ([Sx,1], [Sy,2]) = {milk, eggs} และ ([Sx,2], [Sy,1]) = {milk, ham} client อ่านได้ทั้งคู่ รวมเป็น union แล้วเขียนกลับผ่าน Sy · version ใหม่มี vector clock ใด</p>",
   ["([Sx,2], [Sy,2])", "([Sx,3], [Sy,3])", "([Sx,1], [Sy,3])", "([Sx,2], [Sy,3])"], 3,
   "<p>รวม clock ด้วย max ทีละช่อง → ([Sx,2], [Sy,2]) แล้ว server ที่รับ write (Sy) บวก counter ของตัวเอง 1 → <b>([Sx,2], [Sy,3])</b> = {milk, eggs, ham} · version ใหม่นี้ ≥ ทั้งสอง version เดิม จึงแทนที่ได้</p>"),
 q("<p>Cassandra ใช้ last write wins · client A เขียน x = 1 ผ่าน node ที่นาฬิกาเร็วไป 5 ms ได้ timestamp 105 · <u>หลังจากนั้น</u> client B เขียน x = 2 ผ่าน node ที่นาฬิกาตรงได้ timestamp 103 ค่าที่ Cassandra เก็บไว้สุดท้ายคือข้อใด</p>",
   ["x = 2 เพราะ B เขียนทีหลังจริง", "x = 1 เพราะ timestamp 105 > 103 · write ของ B หายไปเงียบๆ",
    "เก็บทั้งสองค่าเป็น sibling ให้ client รวม", "write ของ B ล้มเหลวและแจ้ง error"], 1,
   "<p>LWW ตัดสินด้วย <b>wall-clock timestamp</b> เท่านั้น ไม่ดูลำดับจริงหรือความเป็นเหตุผล · clock skew จึงทำให้ write ที่เกิดทีหลังแพ้ · Cassandra ไม่มี vector clock จึงไม่เก็บ sibling ([[c2]] คือแนวทางของ Dynamo) · สองฝั่งรายงานว่าสำเร็จทั้งคู่</p>"),
 q("<p>เหตุผลหลักที่ Amazon Dynamo เลือก availability (AP) แทน consistency คือข้อใด</p>",
   ["เพราะ consensus ทำงานบน hash ring ไม่ได้", "เพราะใช้กับตะกร้าสินค้า ที่การ add to cart ล้มเหลวทำให้เสียยอดขาย จึงต้องรับ write ได้เสมอแล้วค่อยแก้ conflict ตอนอ่าน",
    "เพราะ vector clock รับประกัน linearizability อยู่แล้ว", "เพราะ Dynamo มี leader คอยเรียงลำดับ write"], 1,
   "<p>design goal: <b>high write availability</b> รับ write แม้ node/network มีปัญหา แล้ว resolve conflict ทีหลังตอนอ่าน · vector clock ใช้ตรวจ conflict ไม่ได้ทำให้ linearizable · Dynamo เป็น leaderless</p>"),
 q("<p>ระบบสมัครสมาชิกต้องการให้ username <b>ไม่ซ้ำกันเด็ดขาด</b> (สร้างได้ก็ต่อเมื่อยังไม่มีใครใช้ = compare-and-set) ควรใช้กลไกใด</p>",
   ["Cassandra ด้วย consistency level QUORUM", "Dynamo ด้วย sloppy quorum", "บริการที่ใช้ consensus เช่น ZooKeeper / etcd (Zab, Raft)", "last write wins"], 2,
   "<p>สไลด์สรุปว่า <b>ทั้ง Dynamo และ Cassandra ทำ compare-and-set ด้วย quorum อย่างเดียวไม่ได้ ต้องใช้ consensus</b> · unique username เป็น use case ของ linearizability</p>"),
]
SETS.append({"id": "12", "title": "Leaderless Data Stores", "topic": "บทที่ 12 · Leaderless Data Stores", "by": "แนวข้อสอบ", "questions": s5})

# ───────────────────────── 6. Consensus ─────────────────────────
raft_q5 = tbl(["server", "index 1", "index 2", "index 3", "สถานะ"], [
  ["S1", "term 1", "term 2", "term 3", "leader term 3, crash"],
  ["S2", "term 1", "term 2", "term 3", ""],
  ["S3", "term 1", "term 2", "–", ""],
  ["S4", "term 1", "term 2", "term 3", ""],
  ["S5", "term 1", "–", "–", ""],
])
s6 = [
 q("<p>cluster ที่ใช้ consensus มี 7 nodes ต้องใช้ majority กี่ node และทน crash ได้กี่ node</p>",
   ["majority 3, ทนได้ 4", "majority 4, ทนได้ 3", "majority 4, ทนได้ 4", "majority 5, ทนได้ 2"], 1,
   "<p>majority = ⌊7/2⌋ + 1 = <b>4</b> · 2f + 1 = 7 → f = <b>3</b></p>", keep=True),
 q("<p>ถ้าเพิ่ม cluster จาก 5 nodes เป็น 6 nodes ข้อใดถูกต้อง</p>",
   ["ทน crash ได้เพิ่มเป็น 3 ตัว", "ยังทน crash ได้ 2 ตัวเท่าเดิม เพราะ majority กลายเป็น 4", "majority ลดลงเหลือ 3", "ไม่มีผลอะไรเพราะ majority ขึ้นกับจำนวน leader"], 1,
   "<p>n = 6 → majority = 4 → เหลือ crash ได้ 6 − 4 = <b>2</b> เท่ากับ n = 5 · จำนวนคู่จึงไม่ช่วยเรื่องทนความผิดพลาด (ZooKeeper/Raft ใช้ 3 หรือ 5)</p>"),
 q("<p>อัลกอริทึมหนึ่ง \"ตัดสินค่า null เสมอ\" ไม่ว่าแต่ละ process จะเสนอค่าอะไร ทุกตัวได้ค่าเดียวกันและตัดสินได้เสมอ อัลกอริทึมนี้ละเมิดข้อกำหนดของ consensus ข้อใด</p>",
   ["Agreement", "Termination", "Validity", "ไม่ละเมิดข้อใด"], 2,
   "<p><b>Validity:</b> ค่าที่ตัดสินต้องเป็นค่าที่มี process เสนอจริง (สไลด์ยกตัวอย่าง \"always decide null\" ไว้ตรงนี้) · Agreement และ Termination ผ่านทั้งคู่</p>", keep=True),
 q("<p>เหตุผลหลักที่ทำให้ consensus ในระบบจริงทำได้ยากคือข้อใด</p>",
   ["process ทุกตัวต้องมีนาฬิกาที่ซิงก์ตรงกันเป๊ะ", "แยกไม่ออกว่า process ที่ไม่ตอบนั้น crash หรือแค่ช้า จึงต้องใช้ timeout ซึ่งบางครั้งสงสัยผิด",
    "ต้องใช้ข้อความ O(N²) เสมอ", "majority สองกลุ่มอาจไม่มี node ร่วมกัน"], 1,
   "<p>สไลด์: <b>a crashed process cannot be told apart from a slow one</b> → ในทางปฏิบัติใช้ timeout (บางครั้งผิด) หรือ randomness · [[c3]] ผิดเพราะสอง majority ต้องซ้อนกันเสมอ</p>"),
 q("<p>Raft cluster มี 5 servers ดังตาราง หลังจาก S1 (leader term 3) crash · server ใด<b>มีโอกาสชนะ election</b>ถ้าเป็นตัวแรกที่ timeout</p>" + raft_q5,
   ["S3 หรือ S5", "S3 เท่านั้น", "S2 หรือ S4", "ทุกตัวชนะได้ถ้า timeout ก่อน"], 2,
   "<p>ต้องได้ 3 เสียงจาก 4 ตัวที่เหลือ (รวมตัวเอง) · <b>S2 หรือ S4</b> มี log [1,2,3] ใหม่สุด → S3, S5 และอีกตัวโหวตให้ได้ → ชนะ · <b>S3</b> (last term 2) ถูก S2, S4 ปฏิเสธ ได้แค่ตัวเอง + S5 = 2 → แพ้ · <b>S5</b> (last term 1) ถูกทุกคนปฏิเสธ · entry index 3 committed (อยู่บน S1, S2, S4) จึงไม่หาย</p>"),
 q("<p>candidate Sa มี log term = [1, 1, 1, 1] และขอเสียงจาก Sb ที่มี log term = [1, 2] (term ปัจจุบันของ Sa สูงกว่า และ Sb ยังไม่ได้โหวตใครใน term นี้) Sb จะทำอย่างไร</p>",
   ["โหวต YES เพราะ log ของ Sa ยาวกว่า", "โหวต NO เพราะ entry สุดท้ายของ Sb มี term 2 สูงกว่าของ Sa (term 1) แม้ log ของ Sa จะยาวกว่า",
    "โหวต YES เพราะ term ของ Sa สูงกว่า", "ไม่ตอบ เพราะ log ต่างกัน"], 1,
   "<p>กฎ up-to-date: เทียบ <b>term ของ entry สุดท้ายก่อน</b> (2 &gt; 1 → Sb ใหม่กว่า) ความยาวใช้ตัดสินเฉพาะเมื่อ term สุดท้ายเท่ากัน → Sb ปฏิเสธ · term ของ candidate ที่สูงกว่าแค่ทำให้ Sb อัปเดต term ไม่ได้ทำให้ต้องโหวตให้</p>"),
 q("<p>Raft cluster 5 servers · leader S1 (term 2) ต่อ entry ใหม่ที่ index 5 แล้วส่ง AppendEntries · S2 และ S5 ตอบ success แล้ว ส่วน S3, S4 ยังไม่ได้รับ ข้อใดถูกต้อง</p>",
   ["ยังไม่ committed เพราะต้องได้ทุก follower", "committed แล้ว เพราะเก็บอยู่บน S1, S2, S5 = 3 จาก 5 (majority นับ leader ด้วย) S1 ตอบ client ได้",
    "committed ได้ก็ต่อเมื่อ S3 และ S4 เขียนลงดิสก์", "ยังไม่ committed เพราะต้องรอ term ถัดไป"], 1,
   "<p>Raft: เมื่อ majority (นับ leader) ตอบแล้ว entry <b>committed</b> → leader apply แล้วตอบ client · committed = stored on a majority แม้บางตัวยังไม่ได้รับ (S3, S4 จะได้ทีหลังผ่าน AppendEntries)</p>"),
 q("<p>Raft cluster 5 servers · leader S1 (term 3) ถูก network แยกอยู่กับ S2 · S3, S4, S5 เลือก S3 เป็น leader term 4 · ระหว่างนั้น client เขียนผ่าน S1 ข้อใดถูกต้อง</p>",
   ["write ผ่าน S1 committed เพราะ S1 ยังเป็น leader", "write ผ่าน S1 เก็บได้แค่ S1, S2 (2 จาก 5) จึงไม่มีวัน commit · เมื่อ network กลับมา S1 เห็น term 4 แล้วลงเป็น follower และ entry นั้นถูกแทนที่",
    "S1 กับ S3 commit ได้ทั้งคู่ เกิด split brain", "S3 ต้องคัดลอก entry จาก S1 ก่อนเพราะ S1 เป็น leader มาก่อน"], 1,
   "<p><b>isolated leader ไปไม่ถึง majority จึง commit ไม่ได้</b> · เมื่อเห็น term ที่สูงกว่า (4 &gt; 3) leader เก่าต้องลงเป็น follower และ log ที่ไม่ commit ถูกเขียนทับให้ตรงกับ leader ใหม่ · ไม่เกิด split brain ที่ข้อมูลเสียหาย</p>"),
 q("<p>leader ใน Raft ที่อยู่ใน term 5 ได้รับข้อความจาก server อื่นที่แนบ term 6 มา leader จะทำอย่างไร</p>",
   ["ปฏิเสธข้อความเพราะตัวเองเป็น leader", "รับ term 6 แล้วเปลี่ยนตัวเองเป็น follower", "เริ่ม election ใหม่ใน term 7 ทันที", "ส่ง AppendEntries เพื่อบังคับให้อีกฝ่ายกลับไป term 5"], 1,
   "<p>กฎ: <b>leader หรือ candidate ที่เห็น term สูงกว่า จะรับ term นั้นและกลายเป็น follower</b> · ส่วนข้อความที่ term <b>เก่ากว่า</b>จะถูกปฏิเสธ (กลับกันกับข้อ [[c0]])</p>"),
 q("<p>ZooKeeper ensemble 3 servers ใช้ Zab · leader Z1 (epoch 1) crash · Z2 มี zxid ล่าสุด (1, 7) และ Z3 มี (1, 5) ข้อใดถูกต้อง</p>",
   ["Z3 เป็น leader เพราะ id สูงกว่า", "Z2 เป็น leader เพราะมี zxid สูงสุด และ write ถัดไปจะมี zxid ที่ epoch = 2",
    "ต้องรอ Z1 กลับมาเพราะเป็นเจ้าของ epoch 1", "Z2 เป็น leader แต่ write (1, 6) และ (1, 7) จะถูกลบ"], 1,
   "<p>Zab: <b>zxid สูงสุดชนะ</b> (มีข้อมูล committed ครบที่สุด) → Z2 · leader ใหม่ซิงก์ Z3 ให้ครบก่อนเริ่มรับงาน แล้วเริ่ม <b>epoch ใหม่ (2)</b> zxid = (epoch, counter) · committed write ต้องไม่หาย</p>"),
]
SETS.append({"id": "13", "title": "Consensus", "topic": "บทที่ 13 · Consensus", "by": "แนวข้อสอบ", "questions": s6})

# ───────────────────────── 7. Assignment ─────────────────────────
s7 = [
 q("<p>ในการบ้าน รัน <code>counter_test.py --lock none</code> ด้วย 5 workers ที่บวก counter คนละ 100 ครั้ง ได้ counter = 114 (expected 500) และรันซ้ำได้ค่าไม่เท่าเดิม สาเหตุคือข้อใด</p>",
   ["storage service ทำ request หายระหว่างทาง", "worker ทำ GET → +1 → PUT ซ้อนกันได้ หลายตัวอ่านค่าเดียวกันแล้วเขียนทับกัน (lost update) และลำดับการสลับเปลี่ยนทุกรอบ",
    "ZooKeeper ปฏิเสธ request บางส่วน", "worker บางตัว crash ระหว่างรัน"], 1,
   "<p>ไม่มี lock → read-modify-write ไม่ได้ถูกกันให้ทำทีละตัว → <b>lost update</b> · ผลไม่แน่นอนเพราะลำดับการทำงานของ process ต่างกันทุกครั้ง (โหมด none ไม่ได้ใช้ ZooKeeper เลย)</p>"),
 q("<p>counter เริ่มที่ 10 ไม่มี lock · ลำดับการทำงานคือ A: GET → B: GET → A: PUT → C: GET → B: PUT → C: PUT (ทุกตัว PUT ค่าที่ตัวเองอ่าน + 1) ค่าสุดท้ายของ counter คือเท่าใด</p>",
   ["11", "12", "13", "10"], 1,
   "<p>A GET 10 · B GET 10 · A PUT 11 · C GET 11 · B PUT 11 (ทับของ A) · C PUT 12 → <b>12</b> · ควรได้ 13 → หายไป 1 update</p>"),
 q("<p>ผล Lock v1 ในรายงาน: wakeups per acquisition = 0.73 (2 workers), 2.90 (5 workers), 6.04 (10 workers) คำอธิบายใดถูกต้อง</p>",
   ["Lock v1 มี bug ทำให้ counter ผิด", "เป็น herd effect: ทุกตัวที่รอ watch znode เดียวกัน การ release หนึ่งครั้งปลุกทุกตัวที่รอ แต่ได้ lock แค่ตัวเดียว",
    "ZooKeeper ส่ง notification ซ้ำเพราะมี 3 servers", "wakeups เพิ่มเพราะ session timeout สั้นเกินไป"], 1,
   "<p>counter ของ v1 ถูกต้องทุกรอบ แต่ทุก waiter watch <code>/locks/counter/lock</code> ตัวเดียวกัน → ปลุกสูงสุด W−1 ตัวต่อการปล่อยหนึ่งครั้ง จึงโตตามจำนวน worker = <b>herd effect</b></p>"),
 q("<p>ใน <code>LockV1.acquire()</code> บรรทัด <code>if self.zk.exists(self.path, watch=on_change): changed.wait()</code> มีไว้เพื่ออะไร</p>",
   ["ลดจำนวน notification ให้เหลือตัวเดียว", "เช็กว่ามี node อยู่และตั้ง watch ใน request เดียว (atomic) ถ้า node หายไปแล้วจะไม่รอ แต่วนกลับไป create ใหม่ กัน race ที่ watch หลุด",
    "ทำให้ lock เป็น ephemeral", "ตรวจว่า session ยังไม่หมดอายุ"], 1,
   "<p>race ในสไลด์: lock ถูกปล่อยระหว่าง create ล้มเหลวกับการตั้ง watch → รอตลอดไป · <code>exists(path, watch)</code> ปิดช่องว่างนั้น: ได้ None = หายไปแล้ว ไม่ต้องรอ · ได้ stat = watch ตั้งแล้วแน่นอน</p>"),
 q("<p>ผล Lock v2 ได้ wakeups per acquisition ≈ 1.00 ไม่ว่าจะมีกี่ workers (เช่น 999 จาก 1000) เพราะเหตุใด</p>",
   ["ZooKeeper ส่ง notification ให้เฉพาะ leader ของ ensemble", "waiter แต่ละตัว watch เฉพาะ znode ตัวก่อนหน้า และแต่ละ znode มีคน watch ตัวเดียว การ release จึงปลุกแค่ตัวถัดไป · ตัวที่ได้ lock ครั้งแรกไม่ต้องรอ",
    "Lock v2 ไม่ใช้ watch เลย", "ใช้ kazoo.recipe.lock ที่ปรับแต่งไว้แล้ว"], 1,
   "<p>คิวของ sequential znode = request queue · release ปลุกแค่ successor → 1 notification ต่อการส่งต่อ lock · 999/1000 เพราะครั้งแรกได้ lock ทันทีโดยไม่ต้องรอ · ใบงานห้ามใช้ kazoo.recipe</p>"),
 q("<p>ในรายงาน v2 เร็วกว่า v1 ราว 25% (เช่น 10 workers: 7.4 s เทียบกับ 9.9 s) เหตุผลที่สมเหตุสมผลที่สุดคือข้อใด</p>",
   ["v2 ข้ามการ GET counter", "v1 ทุกตัวที่ถูกปลุกต้องยิง create (ซึ่งส่วนใหญ่ล้มเหลว) และ exists ใหม่ เป็น round trip ที่เปล่าประโยชน์ ส่วน v2 ใช้ notification 1 ครั้งกับ get_children 1 ครั้งต่อการส่งต่อ",
    "v2 ไม่ต้องเขียนลงดิสก์ของ ZooKeeper", "v2 ใช้ persistent znode ที่เร็วกว่า"], 1,
   "<p>herd effect ทำให้ v1 สร้าง traffic ไปที่ ZooKeeper มาก (create ล้มเหลว W−1 ครั้ง + ตั้ง watch ใหม่) ทุกครั้งที่ lock ถูกส่งต่อ · v2 ไม่มีงานเปล่าเหล่านี้</p>"),
 q("<p>ใน A3 ขั้น (ข): c1 รอ lock ขณะที่ c2 ถืออยู่ แล้ว <code>kill -9</code> c2 (session timeout = 4 s) c1 ได้ lock หลัง kill ประมาณ 3.5 วินาที แต่ใน (ก) ที่ c1 ปล่อยปกติ c2 ได้ lock ภายใน 1 ms เพราะเหตุใด</p>",
   ["kill -9 ทำให้ ZooKeeper restart", "kill -9 ไม่ได้เรียก release() ZooKeeper ต้องรอให้ heartbeat ขาดเกิน session timeout ก่อนลบ ephemeral znode ส่วนการปล่อยปกติ client ลบ znode เองทันที",
    "c1 ต้อง polling ทุก 3.5 วินาที", "เครือข่ายใน Docker ช้าเมื่อมี process ตาย"], 1,
   "<p>ephemeral znode หายเมื่อ <b>session หมดอายุ</b> ซึ่ง ZooKeeper ตรวจจากการที่ heartbeat ขาด → ช่องว่าง ≈ session timeout (3.5 s ไม่ถึง 4 s เต็มเพราะ heartbeat ล่าสุดส่งก่อน kill เล็กน้อย) · ปล่อยปกติ = delete ทันที → notification ไปถึง successor ใน round trip เดียว</p>"),
 q("<p>ใน A3 ขั้นที่ 2 เปลี่ยน LockV2 ให้สร้าง lock znode ด้วย <code>ephemeral=False</code> แล้ว kill -9 ผู้ถือ lock ผลคือข้อใด</p>",
   ["ตัวที่รอได้ lock หลัง session timeout เหมือนเดิม", "ตัวที่รอได้ lock ทันทีเพราะ persistent znode ส่ง notification เร็วกว่า",
    "ตัวที่รอไม่ได้ lock เลย เพราะ persistent znode ไม่ผูกกับ session (ephemeralOwner = 0x0) จึงไม่ถูกลบ = deadlock", "ZooKeeper ปฏิเสธการสร้าง persistent znode ใต้ /locks"], 2,
   "<p>persistent znode อยู่จนกว่าจะถูกลบเอง → ผู้ถือตายแล้วไม่มีใครลบ → ไม่มี notification → รอตลอดไป (ในรายงานรอ ~4 นาทีแล้ว Ctrl-C) → recipe ของ lock <b>ต้องใช้ ephemeral</b></p>"),
 q("<p>ในโค้ด LockV2 ของกลุ่ม ถ้าตอน list children แล้ว<b>ไม่พบชื่อ znode ของตัวเอง</b> (<code>my_name not in children</code>) จะ raise error สถานการณ์นี้หมายถึงอะไร</p>",
   ["ได้ lock แล้วเพราะ znode ถูกย้ายไปหัวคิว", "session ของ client นี้หมดอายุ ZooKeeper จึงลบ ephemeral znode ของมันไป ทำให้เสียตำแหน่งในคิว",
    "มี client อื่นสร้าง znode ชื่อซ้ำ", "ZooKeeper ensemble เปลี่ยน leader"], 1,
   "<p>ephemeral znode ของเราหายได้ทางเดียวคือ session ของเราหมดอายุ (หรือเราลบเอง) → ไม่ได้อยู่ในคิวแล้ว ถ้าทำต่อเหมือนยังรอ อาจคิดผิดว่าได้ lock · การ raise ให้ผู้เรียกรู้ตัวจึงปลอดภัยกว่า</p>"),
 q("<p>ข้อใด<b>ไม่ถูกต้อง</b>เกี่ยวกับ Lock v2 ที่เขียนในการบ้าน</p>",
   ["สร้าง znode ด้วย ephemeral=True และ sequence=True", "znode เลขน้อยสุดคือผู้ถือ lock",
    "เมื่อได้รับ notification ให้ถือว่าตัวเองได้ lock ทันทีโดยไม่ต้อง list children ใหม่", "release ทำโดยลบ znode ของตัวเอง ซึ่งปลุกเฉพาะตัวถัดไป"], 2,
   "<p>notification แปลว่า <b>\"ไปดูใหม่\"</b> ต้อง get_children ใหม่ทุกครั้ง เพราะ predecessor ที่หายไปอาจเป็น waiter ที่ crash ไม่ใช่ผู้ถือ lock (A2 คำถาม 3)</p>"),
]
SETS.append({"id": "A", "title": "Assignment (HW1)", "topic": "Assignment (A) · ZooKeeper locks", "by": "แนวข้อสอบ", "questions": s7})

import re
for st in SETS:
    import random
    rng = random.Random((SETS.index(st) + 1) * 7919)
    pool = [0, 1, 2, 3] * 3
    for qq in st["questions"]:
        if qq["_keep"]:
            pool.remove(qq["answer"][0])
    rng.shuffle(pool)
    prev = -1
    for k, qq in enumerate(st["questions"]):
        a = qq["answer"][0]
        perm = list(range(4))
        if not qq["_keep"]:
            j = next((i for i, t in enumerate(pool) if t != prev), 0)
            tgt = pool.pop(j)
            perm[a], perm[tgt] = perm[tgt], perm[a]
        # perm maps new position -> old index
        newpos = {old: new for new, old in enumerate(perm)}
        qq["choices"] = [qq["choices"][perm[i]] for i in range(4)]
        qq["answer"] = [newpos[a]]
        qq["explain"] = re.sub(r"\[\[c(\d)\]\]", lambda m: "ABCD"[newpos[int(m.group(1))]], qq["explain"])
        prev = qq["answer"][0]
        del qq["_keep"]
for st in SETS:
    for i, qq in enumerate(st["questions"]):
        qq["n"] = i + 1
    st["questions"] = [{"n": qq["n"], **{k: v for k, v in qq.items() if k != "n"}} for qq in st["questions"]]
    assert len(st["questions"]) == 10, st["id"]

dist = {}
for st in SETS:
    d = [qq["answer"][0] for qq in st["questions"]]
    dist[st["id"]] = "".join("ABCD"[x] for x in d)
print(dist)
json.dump(SETS, open(sys.argv[1], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
