// cases.js — interactive clinical case simulator.
// Educational simulations built on established guidance (each case cites the same references
// the question bank uses). They are simplified teaching scenarios, not clinical guidelines
// and not a substitute for real patient management.
export const CASES = [
  {
    id: "ectopic",
    title: "A one-sided pain in early pregnancy",
    area: "Gynaecology",
    level: "Core emergency",
    refs: "RCOG Green-top 21 (Ectopic pregnancy); NICE NG126.",
    chapter: "Ectopic pregnancy",
    diagnosis: "Ruptured tubal ectopic pregnancy with haemoperitoneum",
    discussion: "Ectopic pregnancy is a leading cause of first-trimester maternal death. A positive pregnancy test with pain and bleeding is an ectopic until proven otherwise. Haemodynamic instability with a positive pregnancy test and peritonism means rupture until excluded: resuscitate and go straight to laparoscopy/surgery rather than waiting for serial hCG or a perfect scan. Stable patients are managed by expectant, medical (methotrexate) or surgical routes depending on hCG, sac size, fetal heartbeat and symptoms. This scenario is simplified for teaching; real decisions follow local early-pregnancy-unit protocols.",
    stages: [
      {
        title: "Patient presentation",
        text: "A 27-year-old attends the emergency department with 6 hours of worsening left iliac fossa pain and light vaginal spotting. Her last period was 7 weeks ago. She feels dizzy when standing.",
        options: [
          { text: "Treat as a urine infection and send her home with antibiotics", fb: "Amenorrhoea with unilateral pain and dizziness is a red-flag triad. Sending her home risks a ruptured ectopic bleeding at home." },
          { text: "Do a urine pregnancy test as part of the immediate assessment", best: true, fb: "Right first step. Every woman of reproductive age with abdominal pain or bleeding gets a pregnancy test; it changes the whole differential." },
          { text: "Book a routine outpatient ultrasound for next week", fb: "Too slow. Dizziness suggests hypovolaemia; this needs same-hour assessment, not a routine appointment." },
        ],
      },
      {
        title: "History taking",
        text: "The pregnancy test is positive. Which part of the history most raises her risk of ectopic pregnancy?",
        options: [
          { text: "She smokes 5 cigarettes a day and had chlamydia treated 3 years ago", best: true, fb: "Correct. Previous pelvic infection (tubal damage) and smoking are established risk factors. Previous ectopic, tubal surgery, IVF and IUD use also raise risk." },
          { text: "She has a family history of twins", fb: "Family history of twins does not raise ectopic risk. Look for tubal damage: PID, previous ectopic, tubal surgery, assisted conception." },
          { text: "She took folic acid before conception", fb: "Folic acid is protective for neural tube defects and irrelevant to ectopic risk." },
        ],
      },
      {
        title: "Clinical examination",
        text: "Pulse 118, BP 88/54, abdomen diffusely tender with rebound, left worse. Speculum: closed os, minimal blood. What does this picture tell you?",
        options: [
          { text: "A threatened miscarriage that can be observed at home", fb: "A closed os with this pain is not a simple miscarriage, and shock with peritonism means intra-abdominal bleeding until proven otherwise." },
          { text: "Haemorrhagic shock from a likely ruptured ectopic: this is a surgical emergency", best: true, fb: "Correct. Tachycardia, hypotension and peritonism with a positive pregnancy test is ruptured ectopic until proven otherwise. Blood can track from a ruptured tube and fill the pelvis." },
          { text: "Ovarian cyst accident; give analgesia and review in the morning", fb: "Cyst accidents hurt, but shock plus a positive pregnancy test must be treated as ectopic first; delay costs blood and lives." },
        ],
      },
      {
        title: "Immediate actions",
        text: "What is the priority sequence now?",
        options: [
          { text: "Wait for a formal ultrasound report before calling anyone", fb: "In an unstable patient, ultrasound should not delay resuscitation and senior/surgical involvement. The scan can happen en route to theatre." },
          { text: "Large-bore IV access, bloods including group and crossmatch, resuscitate, and call the gynaecology team urgently", best: true, fb: "Correct. ABCs first: access, bloods (FBC, group and save/crossmatch, hCG), fluid/blood resuscitation, and urgent senior review for theatre." },
          { text: "Give oral analgesia and repeat the BP in 4 hours", fb: "Four hours of observation in a shocked, peritonitic patient is dangerous. She needs resuscitation and a surgical decision now." },
        ],
      },
      {
        title: "Investigations",
        text: "Bloods are sent. Which investigation finding would confirm the working diagnosis fastest in this unstable patient?",
        options: [
          { text: "Serial serum hCG 48 hours apart", fb: "Serial hCG is for stable patients in the pregnancy-of-unknown-location pathway. She is unstable; waiting 48 hours is unsafe." },
          { text: "Transvaginal ultrasound showing an empty uterus with free fluid / adnexal mass", best: true, fb: "Correct. TVUS showing no intrauterine pregnancy with free fluid (haemoperitoneum) or an adnexal mass in a shocked patient supports ruptured ectopic and the decision for theatre." },
          { text: "MRI pelvis", fb: "MRI has no role in an unstable bleeding patient; it is slow and delays definitive treatment." },
        ],
      },
      {
        title: "Management",
        text: "Theatre is ready. What is the definitive management for a ruptured ectopic with haemodynamic instability?",
        options: [
          { text: "IM methotrexate", fb: "Methotrexate is for stable patients meeting strict criteria (low hCG, small sac, no fetal heartbeat, no rupture). It is contraindicated here." },
          { text: "Emergency surgery (usually laparoscopic salpingectomy) with resuscitation", best: true, fb: "Correct. Ruptured ectopic with instability needs urgent surgery. Salpingectomy is standard when the other tube looks healthy; salpingotomy is considered if the contralateral tube is damaged." },
          { text: "Expectant management with repeat hCG", fb: "Expectant management is only for selected stable patients with low, falling hCG. Never in shock." },
        ],
      },
      {
        title: "Aftercare and counselling",
        text: "She recovers well after a laparoscopic salpingectomy. What do you tell her before discharge?",
        options: [
          { text: "Her chance of another ectopic is about 1 in 10, and she should have an early scan in any future pregnancy", best: true, fb: "Correct. Recurrence risk after one ectopic is roughly 10-20%, so an early-pregnancy scan next time is standard advice, plus anti-D is not required for ectopic managed surgically per current guidance, and folic acid for next conception." },
          { text: "She can never conceive naturally again", fb: "Untrue and harmful. Most women conceive again, including with one tube; the main change is the higher recurrence risk and need for early scanning." },
          { text: "No follow-up is needed at all", fb: "After salpingectomy for ectopic, advise early scan next pregnancy and safety-netting; after salpingotomy or methotrexate, serial hCG follow-up is required." },
        ],
      },
    ],
  },
  {
    id: "preeclampsia",
    title: "A headache at 34 weeks",
    area: "Obstetrics",
    level: "Core emergency",
    refs: "NICE NG133 (Hypertension in pregnancy); RCOG Green-top 10A (Eclampsia); ACOG Practice Bulletin 222.",
    chapter: "Hypertensive disorders",
    diagnosis: "Severe pre-eclampsia progressing to eclampsia",
    discussion: "Pre-eclampsia is new hypertension after 20 weeks with proteinuria or maternal organ dysfunction. Severe features (BP >= 160/110, symptoms, abnormal bloods) need urgent treatment: control severe hypertension (labetalol, nifedipine or hydralazine), give magnesium sulfate for seizure prophylaxis/treatment, and plan delivery, which is the only cure. Eclampsia is usually self-limiting; most seizures stop within minutes, and magnesium sulfate halves recurrence. This scenario is simplified; real care follows unit protocols.",
    stages: [
      {
        title: "Patient presentation",
        text: "A 29-year-old primigravida at 34 weeks reports a frontal headache for 2 days, blurry vision with spots, and epigastric pain. The triage BP is 168/112.",
        options: [
          { text: "Reassure her: headaches are common in pregnancy", fb: "Headache with visual symptoms and epigastric pain at 34 weeks is a classic severe pre-eclampsia picture. Reassurance without assessment is dangerous." },
          { text: "Repeat the BP, check urine for protein and send urgent bloods", best: true, fb: "Correct. Confirm the reading, check proteinuria, and send FBC, U&E, LFTs, urate. Symptoms plus severe-range BP is an emergency assessment." },
          { text: "Send her for a routine growth scan next week", fb: "A growth scan may come later; it does not address possible severe pre-eclampsia in front of you." },
        ],
      },
      {
        title: "Confirming the diagnosis",
        text: "Urine dipstick shows 3+ protein; bloods show rising creatinine, low platelets and elevated ALT. What is the diagnosis?",
        options: [
          { text: "Gestational hypertension, safe to monitor weekly", fb: "Gestational hypertension means high BP without proteinuria or organ features. She has proteinuria and abnormal bloods: this is pre-eclampsia with severe features." },
          { text: "Pre-eclampsia with severe features", best: true, fb: "Correct. New hypertension after 20 weeks plus proteinuria, thrombocytopenia, renal insufficiency, transaminitis or symptoms defines pre-eclampsia with severe features." },
          { text: "Urinary tract infection", fb: "A UTI does not explain hypertension, thrombocytopenia and transaminitis. Do not anchor on a benign label." },
        ],
      },
      {
        title: "First-line treatment",
        text: "BP remains 170/115. What are the two immediate drug priorities?",
        options: [
          { text: "Oral paracetamol and an antiemetic", fb: "Symptom relief does not treat the disease. Severe-range BP needs antihypertensives, and she needs seizure prophylaxis." },
          { text: "An antihypertensive (labetalol/nifedipine/hydralazine) plus magnesium sulfate", best: true, fb: "Correct. Treat severe hypertension to prevent stroke, and give magnesium sulfate to prevent eclampsia. These run alongside planning delivery." },
          { text: "Immediate diazepam infusion", fb: "Benzodiazepines are not first line for seizure prophylaxis in pre-eclampsia; magnesium sulfate is superior." },
        ],
      },
      {
        title: "The seizure",
        text: "While being assessed she has a generalised tonic-clonic seizure lasting about a minute. What do you do first?",
        options: [
          { text: "Protect the airway, nurse left lateral, give magnesium sulfate (loading then maintenance), call for senior help", best: true, fb: "Correct. Most eclamptic seizures self-terminate in 1-2 minutes. ABCD, left lateral, magnesium sulfate 4 g IV load then 1 g/hour, and treat persistent severe hypertension." },
          { text: "Immediate caesarean section during the seizure", fb: "Never operate during a seizure. Stabilise the mother first; delivery is planned once she is stable." },
          { text: "Restrain her limbs firmly to stop the movements", fb: "Restraint causes injury. Protect her from harm, time the seizure, and treat." },
        ],
      },
      {
        title: "Magnesium safety",
        text: "She is on a magnesium infusion. Which finding means you should stop the infusion and consider calcium gluconate?",
        options: [
          { text: "Absent patellar reflexes with respiratory depression", best: true, fb: "Correct. Loss of deep tendon reflexes is the early sign of magnesium toxicity, before respiratory paralysis and cardiac arrest. Stop the infusion; calcium gluconate is the antidote." },
          { text: "Warmth and flushing of the skin", fb: "Flushing is a common, benign magnesium effect and not a reason to stop." },
          { text: "A blood pressure of 140/90", fb: "That is a treatment goal, not toxicity. Watch reflexes, respiration and urine output for toxicity." },
        ],
      },
      {
        title: "Definitive management",
        text: "She is stabilised at 34 weeks with severe pre-eclampsia and one eclamptic seizure. What is the definitive treatment?",
        options: [
          { text: "Delivery, once stabilised; steroids for fetal lung maturity if time allows", best: true, fb: "Correct. Delivery is the only cure for pre-eclampsia/eclampsia. At 34 weeks with severe disease, deliver after stabilisation, with corticosteroids if feasible and magnesium cover peripartum." },
          { text: "Continue the pregnancy to 39 weeks on oral antihypertensives", fb: "With eclampsia and severe features, expectant management to term is not appropriate; the disease resolves only after delivery." },
          { text: "Discharge home after 24 seizure-free hours", fb: "Eclampsia is not a discharge-and-review condition. She needs delivery planning and close monitoring." },
        ],
      },
    ],
  },
  {
    id: "pph",
    title: "The bleeding will not stop",
    area: "Obstetrics",
    level: "Core emergency",
    refs: "RCOG Green-top 52 (Postpartum haemorrhage); WHO PPH recommendations.",
    chapter: "Postpartum haemorrhage",
    diagnosis: "Primary postpartum haemorrhage from uterine atony",
    discussion: "PPH is the leading cause of maternal mortality worldwide. Uterine atony causes most primary PPH. Management is simultaneous: call for help, uterine massage and bimanual compression, uterotonics in sequence (oxytocin, ergometrine/carboprost, misoprostol), tranexamic acid early, IV access and bloods, warming, and escalation to balloon tamponade and surgery if bleeding continues. Think of the four Ts: tone, trauma, tissue, thrombin. This scenario is simplified; real PPH care follows local massive-obstetric-haemorrhage protocols.",
    stages: [
      {
        title: "Presentation",
        text: "A woman delivers vaginally after a long labour with an oxytocin infusion. Ten minutes after the placenta is out, she is bleeding heavily: estimated 800 mL and continuing. Pulse 110, BP 100/60.",
        options: [
          { text: "Document the blood loss and re-estimate in an hour", fb: "An hour of watching a bleeding, tachycardic woman is how PPH becomes catastrophic. Act now." },
          { text: "Call for help, start uterine massage, and give a uterotonic", best: true, fb: "Correct. PPH management starts immediately: shout for help, rub the fundus, empty the bladder, and give uterotonics while gaining IV access." },
          { text: "Send her to theatre immediately before any drugs", fb: "Theatre may come, but first-line uterotonics and massage treat most atony within minutes; delay loses blood." },
        ],
      },
      {
        title: "The likely cause",
        text: "The uterus feels soft and boggy. The placenta looked complete and the perineum has only a small first-degree tear. Which of the four Ts is most likely?",
        options: [
          { text: "Tissue (retained placenta)", fb: "A complete-looking placenta makes retained tissue less likely, though it stays on the list if bleeding persists." },
          { text: "Tone (uterine atony)", best: true, fb: "Correct. A soft boggy uterus after a long augmented labour is atony, which causes around 70-80% of primary PPH." },
          { text: "Thrombin (coagulopathy)", fb: "Coagulopathy is usually secondary to major blood loss at this stage, not the primary cause." },
        ],
      },
      {
        title: "Drug sequence",
        text: "Massage helps briefly but bleeding resumes. Which drug sequence fits standard guidance?",
        options: [
          { text: "Oxytocin first line; if bleeding continues add ergometrine (if no hypertension) and/or carboprost, plus misoprostol", best: true, fb: "Correct. Oxytocin is first line; ergometrine (avoid in hypertension), carboprost (avoid in asthma) and misoprostol follow, alongside tranexamic acid." },
          { text: "Tranexamic acid alone and nothing else", fb: "Tranexamic acid reduces bleeding deaths when given early, but it complements uterotonics; it never replaces them." },
          { text: "Carboprost in a woman with severe asthma", fb: "Carboprost (prostaglandin F2a) can cause bronchospasm and is avoided in asthma. Choose ergometrine/misoprostol instead." },
        ],
      },
      {
        title: "Adjuncts",
        text: "Estimated loss is now 1200 mL. What else belongs in the next few minutes?",
        options: [
          { text: "Second IV cannula, bloods (FBC, coagulation, crossmatch), tranexamic acid 1 g, catheterise, keep warm, continuous monitoring", best: true, fb: "Correct. Tranexamic acid within 3 hours of birth reduces death from bleeding; access, bloods, warming and monitoring happen in parallel with uterotonics." },
          { text: "Oral iron tablets and discharge planning", fb: "Iron is for later recovery from anaemia, not for an active haemorrhage." },
          { text: "Sedation so she does not worry", fb: "Sedation masks deterioration. She needs resuscitation and escalation, not sedation." },
        ],
      },
      {
        title: "Escalation",
        text: "Despite two uterotonics and massage, she is still bleeding. What is the next mechanical step?",
        options: [
          { text: "Bimanual uterine compression while preparing balloon tamponade / theatre", best: true, fb: "Correct. Bimanual compression buys time; intrauterine balloon tamponade is the standard next step, with theatre for surgical haemostasis if it fails." },
          { text: "Immediate hysterectomy as the first procedure", fb: "Hysterectomy is the last resort. Compression, balloon tamponade, compression sutures and vessel ligation/embolisation come first." },
          { text: "Pack the vagina with gauze and wait", fb: "Vaginal packing does not compress the uterine body, where atony bleeds. Use uterine-directed measures." },
        ],
      },
      {
        title: "After the bleeding stops",
        text: "The balloon tamponade works. Total loss 1800 mL. What does aftercare include?",
        options: [
          { text: "Remove the balloon within the hour and stop all monitoring", fb: "Balloons usually stay 12-24 hours, and she needs close observation for re-bleeding." },
          { text: "HDU-level observations, check Hb and clotting, iron/blood as indicated, document and debrief", best: true, fb: "Correct. Major PPH needs close monitoring, blood count and coagulation checks, replacement of iron or blood, and clear documentation plus debrief for the woman." },
          { text: "Routine 6-week postnatal review only", fb: "After a 1.8 L PPH she needs inpatient monitoring and early review, not just a routine 6-week check." },
        ],
      },
    ],
  },
  {
    id: "aph",
    title: "Painless bleeding at 35 weeks",
    area: "Obstetrics",
    level: "Core emergency",
    refs: "RCOG Green-top 63 (Antepartum haemorrhage); RCOG Green-top 27a (Placenta praevia and accreta).",
    chapter: "Antepartum haemorrhage",
    diagnosis: "Antepartum haemorrhage from placenta praevia",
    discussion: "APH after 24 weeks is placenta praevia or abruption until proven otherwise. Painless bright bleeding suggests praevia; painful bleeding with a tender uterus suggests abruption. Never do a digital vaginal examination before placenta is located by ultrasound, because you can provoke torrential bleeding from a praevia. Stabilise the mother, monitor the fetus, and plan delivery by caesarean for major praevia. This scenario is simplified for teaching.",
    stages: [
      {
        title: "Presentation",
        text: "A 32-year-old at 35 weeks reports two episodes of painless bright-red vaginal bleeding, soaking a pad. She is haemodynamically stable. The baby is moving normally.",
        options: [
          { text: "Perform a digital vaginal examination to assess the cervix", fb: "Never. In APH, a digital exam before the placenta is located can tear into a praevia and cause massive haemorrhage." },
          { text: "Admit, IV access and bloods, CTG, and arrange an ultrasound to locate the placenta", best: true, fb: "Correct. Stabilise and assess mother and fetus first, then locate the placenta with ultrasound before any vaginal examination." },
          { text: "Reassure and send home; bleeding often settles", fb: "A second soak of bright bleeding at 35 weeks needs admission and a diagnosis, not reassurance." },
        ],
      },
      {
        title: "Key examination points",
        text: "Her abdomen is soft and non-tender, and the presenting part is high. What does this suggest?",
        options: [
          { text: "Placental abruption", fb: "Abruption typically causes painful bleeding with a tender, woody-hard uterus. A soft non-tender uterus with painless bleeding points elsewhere." },
          { text: "Placenta praevia", best: true, fb: "Correct. Painless bleeding, soft uterus and a high presenting part (the placenta is in the way) is the classic praevia picture." },
          { text: "Cervical ectropion only", fb: "An ectropion can spot, but soaking bleeds with a high presenting part is praevia until excluded." },
        ],
      },
      {
        title: "Investigation",
        text: "What confirms the diagnosis?",
        options: [
          { text: "Speculum examination in the emergency department", fb: "A gentle speculum is sometimes done after praevia is excluded, but the first diagnostic step is ultrasound, not a speculum in an undiagnosed APH." },
          { text: "Transvaginal/transabdominal ultrasound showing the placenta covering the os", best: true, fb: "Correct. Ultrasound locates the placenta; TVUS is safe and more accurate for praevia and confirms the diagnosis and grade." },
          { text: "Kleihauer test", fb: "Kleihauer detects fetomaternal haemorrhage (useful in rhesus-negative women and trauma), not the site of the placenta." },
        ],
      },
      {
        title: "Immediate management",
        text: "Scan shows a major placenta praevia. She is stable and the CTG is reassuring. What is the plan?",
        options: [
          { text: "Admit, steroids for fetal lungs, blood available, and plan caesarean delivery; avoid vaginal examination", best: true, fb: "Correct. Major praevia at 35+ weeks with recurrent bleeding is managed with admission, steroids, crossmatched blood and planned caesarean. Vaginal delivery is contraindicated in major praevia." },
          { text: "Induce labour for a vaginal birth", fb: "Major praevia blocks the outlet; vaginal birth would cause catastrophic haemorrhage." },
          { text: "Outpatient weekly reviews until term", fb: "Recurrent bleeding with major praevia warrants inpatient care, not outpatient review." },
        ],
      },
      {
        title: "Risk counselling",
        text: "She had a previous caesarean section. Which added risk must the team plan for?",
        options: [
          { text: "Placenta accreta spectrum (abnormally adherent placenta)", best: true, fb: "Correct. Praevia plus a previous caesarean scar sharply raises the risk of accreta, which needs senior multidisciplinary planning, blood products and often a planned hysterectomy-ready approach." },
          { text: "Cephalopelvic disproportion", fb: "CPD is not the issue with a placenta covering the os; the dangerous combination is praevia plus accreta." },
          { text: "Gestational diabetes", fb: "Diabetes screening is unrelated to this presentation." },
        ],
      },
    ],
  },
  {
    id: "torsion",
    title: "Sudden pain and vomiting in a young woman",
    area: "Gynaecology",
    level: "Time-critical",
    refs: "RCOG Green-top 62 (Ovarian masses in premenopausal women).",
    chapter: "Ovarian masses",
    diagnosis: "Adnexal (ovarian) torsion on a dermoid cyst",
    discussion: "Adnexal torsion is a gynaecological emergency: sudden unilateral pain with nausea/vomiting, often with an ovarian cyst as the lead point. Ultrasound supports the diagnosis but a normal Doppler does not exclude torsion, and the diagnosis is ultimately surgical. Detorsion with ovarian preservation is preferred in young women rather than automatic oophorectomy. This scenario is simplified for teaching.",
    stages: [
      {
        title: "Presentation",
        text: "A 22-year-old wakes at 3 am with sudden severe right iliac fossa pain and repeated vomiting. She has had two shorter episodes this month that settled on their own.",
        options: [
          { text: "Treat as gastroenteritis and advise fluids", fb: "Recurrent sudden unilateral pain with vomiting is classic for intermittent torsion. A gastroenteritis label misses an ovary at risk." },
          { text: "Pregnancy test, observations, analgesia and urgent surgical/gynae review", best: true, fb: "Correct. Rule out pregnancy (ectopic is the other great mimic), assess stability, and get an urgent review: torsion is time-critical for the ovary." },
          { text: "Book an outpatient scan in 2 weeks", fb: "Two weeks risks losing the ovary. Torsion is a same-day, often same-hour, problem." },
        ],
      },
      {
        title: "Differential diagnosis",
        text: "Pregnancy test negative. She is afebrile, tender right iliac fossa with guarding. What is the most useful next investigation?",
        options: [
          { text: "Pelvic ultrasound (with Doppler)", best: true, fb: "Correct. Ultrasound looks for an ovarian cyst/mass and Doppler flow. Remember: present flow does not fully exclude torsion, and absent flow supports it." },
          { text: "CT abdomen as the first test", fb: "CT is second line in young women (radiation) when the diagnosis is unclear; ultrasound is first line for adnexal pathology." },
          { text: "No tests; observe overnight", fb: "Overnight observation of a possible torsion risks irreversible ovarian ischaemia." },
        ],
      },
      {
        title: "Scan result",
        text: "Ultrasound: 7 cm right ovarian cyst with absent Doppler flow; the uterus and left ovary look normal. What is the definitive step?",
        options: [
          { text: "Antibiotics for ovarian abscess", fb: "An abscess presents with fever and systemic signs. This picture is torsion, and antibiotics do not untwist an ovary." },
          { text: "Emergency laparoscopy", best: true, fb: "Correct. Suspected torsion goes to laparoscopy for diagnosis and treatment. Time matters for ovarian salvage." },
          { text: "Refer to the gynaecology clinic non-urgently", fb: "Absent flow plus this clinical picture is an emergency, not a clinic referral." },
        ],
      },
      {
        title: "In theatre",
        text: "At laparoscopy the right ovary is twisted twice around its pedicle and looks dusky. What is the preferred procedure in a 22-year-old?",
        options: [
          { text: "Detorsion (untwisting), with cystectomy if appropriate, even if the ovary looks dusky", best: true, fb: "Correct. In young women, detorsion with ovarian preservation is preferred: a dusky ovary often recovers function, and oophorectomy is reserved for frankly necrotic tissue or malignancy concern." },
          { text: "Automatic oophorectomy because the ovary is dusky", fb: "Appearance alone is a poor guide to viability. Removing the ovary without trying detorsion costs fertility and hormone function." },
          { text: "Close and give a week of analgesia", fb: "Leaving a torted ovary invites necrosis, sepsis and loss of the ovary." },
        ],
      },
      {
        title: "The cyst",
        text: "The cyst is a mature cystic teratoma (dermoid). What do you tell her afterwards?",
        options: [
          { text: "Dermoids are a common benign cyst and a typical cause of torsion; the other ovary should be checked at follow-up", best: true, fb: "Correct. Dermoids are common benign germ-cell tumours, often the lead point for torsion; bilateral disease occurs, so follow-up imaging is usual." },
          { text: "She has ovarian cancer and needs chemotherapy", fb: "Mature cystic teratoma is benign in the great majority. Do not label it cancer." },
          { text: "Nothing to discuss; no follow-up needed ever", fb: "A brief follow-up with imaging is usual practice to check the other ovary and recovery." },
        ],
      },
    ],
  },
  {
    id: "pcos",
    title: "Irregular periods and acne",
    area: "Gynaecology",
    level: "Outpatient",
    refs: "International Evidence-based PCOS Guideline 2023.",
    chapter: "PCOS",
    diagnosis: "Polycystic ovary syndrome (Rotterdam criteria)",
    discussion: "PCOS is diagnosed with Rotterdam criteria: at least two of ovulatory dysfunction, clinical/biochemical hyperandrogenism and polycystic ovaries on ultrasound, after excluding mimics (thyroid disease, hyperprolactinaemia, androgen-secreting tumours, NCCAH). Management is symptom-led: lifestyle first, cycle regulation and endometrial protection, letrozole first line for ovulation induction. Screen for metabolic risk. This scenario is simplified for teaching.",
    stages: [
      {
        title: "Presentation",
        text: "A 24-year-old has irregular periods (one every 2-4 months since age 15), worsening acne and facial hair, and has gained weight. She is not currently trying to conceive.",
        options: [
          { text: "Tell her irregular cycles are normal at her age", fb: "Eight years of oligomenorrhoea with hyperandrogenism is not normal variation; it deserves a workup." },
          { text: "Take a focused history and examine for signs of androgen excess", best: true, fb: "Correct. Document cycle pattern, hirsutism/acne, weight trajectory, and look for red flags of other androgen disorders before labelling PCOS." },
          { text: "Start the combined pill immediately with no assessment", fb: "The pill may well be part of management, but diagnose first and exclude mimics." },
        ],
      },
      {
        title: "Which tests?",
        text: "Which initial test set fits guideline-based assessment?",
        options: [
          { text: "Total testosterone/androgen profile, TSH, prolactin (and consider 17-hydroxyprogesterone), plus metabolic screen (lipids, glucose tolerance)", best: true, fb: "Correct. Confirm hyperandrogenism and exclude thyroid disease, hyperprolactinaemia and NCCAH, and screen for the metabolic consequences of PCOS." },
          { text: "AMH alone as a single diagnostic test", fb: "AMH is not a standalone diagnostic test for PCOS in current guidance." },
          { text: "No blood tests; diagnose on ultrasound alone", fb: "Ultrasound alone cannot diagnose PCOS; polycystic ovaries are common in healthy young women." },
        ],
      },
      {
        title: "Applying the criteria",
        text: "She has oligomenorrhoea, raised free androgen index and hirsutism. Ultrasound is not yet done. Can PCOS be diagnosed?",
        options: [
          { text: "No: PCOS always needs an ultrasound", fb: "With both ovulatory dysfunction and hyperandrogenism, two Rotterdam criteria are met; ultrasound is not mandatory for diagnosis in adults with these two." },
          { text: "Yes: irregular cycles plus hyperandrogenism satisfy Rotterdam criteria (two of three)", best: true, fb: "Correct. Two of three criteria suffice once mimics are excluded; ultrasound adds the third criterion when needed." },
          { text: "Only if she is overweight", fb: "PCOS occurs at any body weight; weight is a management factor, not a criterion." },
        ],
      },
      {
        title: "First-line management (not trying to conceive)",
        text: "What is the best initial plan?",
        options: [
          { text: "Lifestyle measures (weight, exercise) plus cycle regulation/endometrial protection, typically a combined oral contraceptive or cyclical progestogen; treat hirsutism/acne symptomatically", best: true, fb: "Correct. Lifestyle is first line for everyone; regular withdrawal bleeds protect the endometrium; COCP helps androgen symptoms, and metformin targets metabolic features." },
          { text: "Straight to letrozole", fb: "Letrozole is first line when she wants pregnancy. She does not, so ovulation induction is inappropriate now." },
          { text: "Reassure and review in 5 years", fb: "Unopposed-oestrogen anovulation for years leaves the endometrium unprotected; arrange cycle regulation and metabolic follow-up." },
        ],
      },
      {
        title: "Long-term health",
        text: "What long-term risks should you discuss?",
        options: [
          { text: "Type 2 diabetes/gestational diabetes and endometrial protection, with periodic metabolic screening", best: true, fb: "Correct. PCOS carries increased insulin resistance and diabetes risk, and chronic anovulation raises endometrial hyperplasia risk, so screen and protect." },
          { text: "No long-term issues; it is only cosmetic", fb: "PCOS is a metabolic as well as a reproductive condition; downplaying it loses the chance to prevent diabetes and endometrial disease." },
          { text: "Inevitable infertility", fb: "Most women with PCOS conceive, many with simple treatment like letrozole. 'Inevitable infertility' is wrong and frightening." },
        ],
      },
    ],
  },
];

export const DISCLAIMER = "Educational simulation only. Stages are simplified for learning and do not replace clinical guidelines, local protocols or real patient assessment.";
