/**
 * Exam → Subject → Chapter taxonomy (অঙ্ক AI V2).
 *
 * Chapters come from the official syllabi in `Questions & Syllabus/`:
 *  - Madhyamik: WBBSE Syllabus IX & X (2025) — Class X chapters ONLY.
 *  - HS: WBCHSE semester syllabi — Class XII (Semester III + IV) ONLY.
 *  - WBJEE / NEET: full Class XI + XII entrance syllabi.
 */

export type ExamId = "madhyamik" | "hs" | "wbjee" | "neet";

export type SubjectId =
  | "mathematics"
  | "physical_science"
  | "life_science"
  | "physics"
  | "chemistry"
  | "biology"
  | "computer_science"
  | "bengali"
  | "english"
  | "history"
  | "geography";

export interface ExamMeta {
  id: ExamId;
  nameEn: string;
  nameBn: string;
  /** Short label for pills / badges. */
  shortEn: string;
  shortBn: string;
  board: string;
  classLevel: string;
}

export const EXAM_META: Record<ExamId, ExamMeta> = {
  madhyamik: {
    id: "madhyamik",
    nameEn: "Secondary (Madhyamik) · Class X",
    nameBn: "মাধ্যমিক · দশম শ্রেণি",
    shortEn: "Madhyamik",
    shortBn: "মাধ্যমিক",
    board: "WBBSE",
    classLevel: "Class X",
  },
  hs: {
    id: "hs",
    nameEn: "Higher Secondary (HS Science) · Class XII",
    nameBn: "উচ্চ মাধ্যমিক (বিজ্ঞান) · দ্বাদশ শ্রেণি",
    shortEn: "HS Science",
    shortBn: "উচ্চ মাধ্যমিক",
    board: "WBCHSE",
    classLevel: "Class XII",
  },
  wbjee: {
    id: "wbjee",
    nameEn: "WBJEE · Engineering & Pharmacy",
    nameBn: "WBJEE · ইঞ্জিনিয়ারিং ও ফার্মেসি",
    shortEn: "WBJEE",
    shortBn: "WBJEE",
    board: "WBJEEB",
    classLevel: "Class XI + XII",
  },
  neet: {
    id: "neet",
    nameEn: "NEET UG · Medical",
    nameBn: "NEET UG · মেডিক্যাল",
    shortEn: "NEET",
    shortBn: "NEET",
    board: "NTA",
    classLevel: "Class XI + XII",
  },
};

export interface SubjectMeta {
  id: SubjectId;
  nameEn: string;
  nameBn: string;
}

export const SUBJECT_META: Record<SubjectId, SubjectMeta> = {
  mathematics: { id: "mathematics", nameEn: "Mathematics", nameBn: "গণিত" },
  physical_science: { id: "physical_science", nameEn: "Physical Science", nameBn: "ভৌতবিজ্ঞান" },
  life_science: { id: "life_science", nameEn: "Life Science", nameBn: "জীবনবিজ্ঞান" },
  physics: { id: "physics", nameEn: "Physics", nameBn: "পদার্থবিদ্যা" },
  chemistry: { id: "chemistry", nameEn: "Chemistry", nameBn: "রসায়ন" },
  biology: { id: "biology", nameEn: "Biology", nameBn: "জীববিদ্যা" },
  computer_science: { id: "computer_science", nameEn: "Computer Science", nameBn: "কম্পিউটার বিজ্ঞান" },
  bengali: { id: "bengali", nameEn: "Bengali", nameBn: "বাংলা" },
  english: { id: "english", nameEn: "English", nameBn: "ইংরেজি" },
  history: { id: "history", nameEn: "History", nameBn: "ইতিহাস" },
  geography: { id: "geography", nameEn: "Geography", nameBn: "ভূগোল" },
};

/** The exact exam → subject matrix (7 + 7 + 3 + 3 = 20 pairs). HS is Science + compulsory languages only. */
export const EXAM_SUBJECTS: Record<ExamId, readonly SubjectId[]> = {
  madhyamik: ["mathematics", "physical_science", "life_science", "bengali", "english", "history", "geography"],
  hs: ["mathematics", "physics", "chemistry", "biology", "computer_science", "bengali", "english"],
  wbjee: ["mathematics", "physics", "chemistry"],
  neet: ["biology", "physics", "chemistry"],
};

export const EXAM_IDS = Object.keys(EXAM_META) as ExamId[];
export const SUBJECT_IDS = Object.keys(SUBJECT_META) as SubjectId[];

export function isExamId(v: unknown): v is ExamId {
  return typeof v === "string" && v in EXAM_META;
}

export function isSubjectId(v: unknown): v is SubjectId {
  return typeof v === "string" && v in SUBJECT_META;
}

/** True when `subject` is taught for `exam` in the matrix above. */
export function examHasSubject(exam: ExamId, subject: SubjectId): boolean {
  return EXAM_SUBJECTS[exam].includes(subject);
}

/** Every valid (exam, subject) pair, in matrix order. */
export function examSubjectPairs(): Array<{ examId: ExamId; subjectId: SubjectId }> {
  return EXAM_IDS.flatMap((examId) => EXAM_SUBJECTS[examId].map((subjectId) => ({ examId, subjectId })));
}

export interface ChapterDef {
  id: string;
  examId: ExamId;
  subjectId: SubjectId;
  titleEn: string;
  titleBn: string;
  order: number;
}

type ChapterRow = [id: string, titleEn: string, titleBn: string];

function chapters(examId: ExamId, subjectId: SubjectId, rows: ChapterRow[]): ChapterDef[] {
  return rows.map(([id, titleEn, titleBn], i) => ({ id, examId, subjectId, titleEn, titleBn, order: i + 1 }));
}

export const CHAPTERS: ChapterDef[] = [
  // ---------------- Madhyamik (WBBSE, Class X only) ----------------
  ...chapters("madhyamik", "mathematics", [
    ["m_quadratic", "Quadratic Equation in One Variable", "একচলবিশিষ্ট দ্বিঘাত সমীকরণ"],
    ["m_simple_interest", "Simple Interest", "সরল সুদকষা"],
    ["m_ratio", "Ratio and Proportion", "অনুপাত ও সমানুপাত"],
    ["m_compound_interest", "Compound Interest and Uniform Rate of Increase or Decrease", "চক্রবৃদ্ধি সুদ ও সমহার বৃদ্ধি বা হ্রাস"],
    ["m_surd", "Quadratic Surd", "দ্বিঘাত করণী"],
    ["m_circle_theorems", "Theorems related to Circle", "বৃত্ত সম্পর্কিত উপপাদ্য"],
    ["m_trig", "Trigonometric Ratios and Trigonometric Identities", "ত্রিকোণমিতিক অনুপাত এবং ত্রিকোণমিতিক অভেদাবলি"],
    ["m_heights_distances", "Application of Trigonometric Ratios: Heights and Distances", "ত্রিকোণমিতিক অনুপাতের প্রয়োগ: উচ্চতা ও দূরত্ব"],
    ["m_statistics", "Statistics: Mean, Median, Ogive, Mode", "রাশিবিজ্ঞান: গড়, মধ্যমা, ওজাইভ, সংখ্যাগুরুমান"],
  ]),
  ...chapters("madhyamik", "physical_science", [
    ["ps_environment", "Concerns about Our Environment", "পরিবেশের জন্য ভাবনা"],
    ["ps_gas", "Behaviour of Gases", "গ্যাসের আচরণ"],
    ["ps_chem_calc", "Chemical Calculations", "রাসায়নিক গণনা"],
    ["ps_light", "Light", "আলো"],
    ["ps_current", "Current Electricity", "চলতড়িৎ"],
    ["ps_nucleus", "Atomic Nucleus", "পরমাণুর নিউক্লিয়াস"],
    ["ps_organic", "Organic Chemistry", "জৈব রসায়ন"],
  ]),
  ...chapters("madhyamik", "life_science", [
    ["ls_control", "Control and Coordination in Living Organisms", "জীবজগতে নিয়ন্ত্রণ ও সমন্বয়"],
    ["ls_cell_division", "Continuity of Life: Cell Division and Cell Cycle", "জীবনের প্রবহমানতা: কোশ বিভাজন ও কোশচক্র"],
    ["ls_reproduction", "Continuity of Life: Reproduction", "জীবনের প্রবহমানতা: জনন"],
    ["ls_heredity", "Heredity and Some Common Genetic Diseases", "বংশগতি এবং কয়েকটি সাধারণ জিনগত রোগ"],
    ["ls_evolution", "Evolution and Adaptation", "অভিব্যক্তি ও অভিযোজন"],
    ["ls_environment", "Environment, its Resources and their Conservation", "পরিবেশ, তার সম্পদ এবং তাদের সংরক্ষণ"],
  ]),
  ...chapters("madhyamik", "bengali", [
    ["bn_sahitya", "Sahitya Sanchayan (Prose and Poetry)", "সাহিত্য সঞ্চয়ন (গদ্য ও পদ্য)"],
    ["bn_koni", "Supplementary Reader: Koni", "সহায়ক পাঠ: কোনি"],
    ["bn_karak", "Karak and Akarak Relations", "কারক ও অকারক সম্পর্ক"],
    ["bn_samas", "Samas (Compound Words)", "সমাস"],
    ["bn_bakya", "Sentence Types and Transformation", "বাক্যের শ্রেণিবিভাগ ও বাক্য পরিবর্তন"],
    ["bn_bachya", "Voice (Bachya) and its Change", "বাচ্য ও বাচ্য পরিবর্তন"],
  ]),
  ...chapters("madhyamik", "english", [
    ["en_bliss_prose", "Bliss: Prose (Father's Help, The Passing Away of Bapu, Our Runaway Kite)", "Bliss: গদ্যাংশ"],
    ["en_bliss_poetry", "Bliss: Poetry (Fable, My Own True Family, Sea Fever, The Snail)", "Bliss: কবিতা"],
    ["en_grammar", "Grammar: Tense, Voice and Narration", "ব্যাকরণ: Tense, Voice ও Narration"],
    ["en_vocabulary", "Vocabulary: Phrasal Verbs, Articles and Prepositions", "শব্দভান্ডার: Phrasal Verb, Article ও Preposition"],
    ["en_writing", "Writing Skill", "রচনা দক্ষতা (Writing)"],
  ]),
  ...chapters("madhyamik", "history", [
    ["h_ideas", "Ideas of History", "ইতিহাসের ধারণা"],
    ["h_reform", "Reform: Characteristics and Observations", "সংস্কার: বৈশিষ্ট্য ও পর্যালোচনা"],
    ["h_resistance", "Resistance and Rebellion: Characteristics and Analyses", "প্রতিরোধ ও বিদ্রোহ: বৈশিষ্ট্য ও বিশ্লেষণ"],
    ["h_collective_action", "Early Stages of Collective Action", "সংঘবদ্ধতার গোড়ার কথা"],
    ["h_alt_ideas", "Alternative Ideas and Initiatives (mid-19th to early 20th Century)", "বিকল্প চিন্তা ও উদ্যোগ"],
    ["h_peasant_worker", "Peasant, Working Class and Left Movements in 20th Century India", "বিশ শতকের ভারতে কৃষক, শ্রমিক ও বামপন্থী আন্দোলন"],
    ["h_women_students", "Movements by Women, Students and Marginal People", "বিশ শতকের ভারতে নারী, ছাত্র ও প্রান্তিক জনগোষ্ঠীর আন্দোলন"],
    ["h_post_colonial", "Post-Colonial India (1947–1964)", "উত্তর-ঔপনিবেশিক ভারত (১৯৪৭–১৯৬৪)"],
  ]),
  ...chapters("madhyamik", "geography", [
    ["g_exogenetic", "Exogenetic Processes and their Resultant Landforms", "বহির্জাত প্রক্রিয়া ও তাদের দ্বারা সৃষ্ট ভূমিরূপ"],
    ["g_atmosphere", "Atmosphere", "বায়ুমণ্ডল"],
    ["g_hydrosphere", "Hydrosphere", "বারিমণ্ডল"],
    ["g_waste", "Waste Management", "বর্জ্য ব্যবস্থাপনা"],
    ["g_india", "India: Physical and Economic Environment", "ভারতের প্রাকৃতিক ও অর্থনৈতিক পরিবেশ"],
    ["g_satellite_map", "Satellite Imagery and Topographical Map", "উপগ্রহ চিত্র ও ভূবৈচিত্র্যসূচক মানচিত্র"],
  ]),

  // ---------------- HS (WBCHSE, Class XII only: Semester III + IV) ----------------
  ...chapters("hs", "mathematics", [
    ["hm_relations", "Relations and Functions", "সম্বন্ধ ও অপেক্ষক"],
    ["hm_inverse_trig", "Inverse Trigonometric Functions", "বিপরীত ত্রিকোণমিতিক অপেক্ষক"],
    ["hm_matrices", "Matrices", "ম্যাট্রিক্স"],
    ["hm_determinants", "Determinants", "নির্ণায়ক"],
    ["hm_continuity", "Continuity and Differentiability", "সন্তততা ও অবকলনযোগ্যতা"],
    ["hm_app_derivatives", "Application of Derivatives", "অবকলজের প্রয়োগ"],
    ["hm_integrals", "Integrals and their Applications", "সমাকলন ও তার প্রয়োগ"],
    ["hm_diff_eq", "Differential Equations", "অবকল সমীকরণ"],
    ["hm_vectors_3d", "Vectors and Three-Dimensional Geometry", "ভেক্টর ও ত্রিমাত্রিক জ্যামিতি"],
    ["hm_lpp", "Linear Programming", "রৈখিক প্রোগ্রামবিধি"],
  ]),
  ...chapters("hs", "physics", [
    ["hp_electrostatics", "Electrostatics and Capacitance", "স্থিরতড়িৎ ও ধারকত্ব"],
    ["hp_current", "Current Electricity", "চলতড়িৎ"],
    ["hp_magnetic", "Magnetic Effects of Current and Magnetism", "তড়িৎপ্রবাহের চৌম্বকীয় ক্রিয়া ও চুম্বকত্ব"],
    ["hp_emi_ac", "Electromagnetic Induction and Alternating Current", "তড়িৎচুম্বকীয় আবেশ ও পরিবর্তী প্রবাহ"],
    ["hp_em_waves", "Electromagnetic Waves", "তড়িৎচুম্বকীয় তরঙ্গ"],
    ["hp_optics", "Ray and Wave Optics", "রশ্মি ও তরঙ্গ আলোকবিজ্ঞান"],
    ["hp_dual_nature", "Dual Nature of Radiation and Matter", "বিকিরণ ও পদার্থের দ্বৈত প্রকৃতি"],
    ["hp_atoms_nuclei", "Atoms and Nuclei", "পরমাণু ও নিউক্লিয়াস"],
    ["hp_semiconductors", "Semiconductor Electronics", "অর্ধপরিবাহী ইলেকট্রনিক্স"],
  ]),
  ...chapters("hs", "chemistry", [
    ["hc_liquid", "Liquid State", "তরল অবস্থা"],
    ["hc_pblock", "p-Block Elements (Groups 15–18)", "p-ব্লক মৌল (শ্রেণি ১৫–১৮)"],
    ["hc_haloalkanes", "Haloalkanes and Haloarenes", "হ্যালোঅ্যালকেন ও হ্যালোঅ্যারিন"],
    ["hc_alcohols", "Alcohols, Phenols and Ethers", "অ্যালকোহল, ফেনল ও ইথার"],
    ["hc_electrochem", "Electrochemistry", "তড়িৎরসায়ন"],
    ["hc_kinetics", "Chemical Kinetics", "রাসায়নিক গতিবিদ্যা"],
    ["hc_d_f_block", "d- and f-Block Elements", "d- ও f-ব্লক মৌল"],
    ["hc_coordination", "Coordination Compounds", "সন্নিবেশ যৌগ"],
    ["hc_carbonyl", "Aldehydes, Ketones and Carboxylic Acids", "অ্যালডিহাইড, কিটোন ও কার্বক্সিলিক অ্যাসিড"],
    ["hc_nitrogen", "Organic Compounds containing Nitrogen", "নাইট্রোজেনযুক্ত জৈব যৌগ"],
  ]),
  ...chapters("hs", "biology", [
    ["hb_plant_repro", "Sexual Reproduction in Flowering Plants", "সপুষ্পক উদ্ভিদের যৌন জনন"],
    ["hb_human_repro", "Human Reproduction and Reproductive Health", "মানব জনন ও জনন স্বাস্থ্য"],
    ["hb_inheritance", "Principles of Inheritance and Variation", "বংশগতি ও প্রকরণের নীতি"],
    ["hb_molecular", "Molecular Basis of Inheritance", "বংশগতির আণবিক ভিত্তি"],
    ["hb_evolution", "Evolution", "অভিব্যক্তি"],
    ["hb_health", "Human Health and Diseases", "মানব স্বাস্থ্য ও রোগ"],
    ["hb_biotech", "Biotechnology and its Applications", "জৈবপ্রযুক্তি ও তার প্রয়োগ"],
    ["hb_ecology", "Organisms, Populations and Ecosystem", "জীব, জনসংখ্যা ও বাস্তুতন্ত্র"],
  ]),
  ...chapters("hs", "computer_science", [
    ["hcs_python", "Python Programming", "পাইথন প্রোগ্রামিং"],
    ["hcs_ecommerce", "E-Commerce", "ই-কমার্স"],
    ["hcs_dbms", "Database Management System", "ডেটাবেস ম্যানেজমেন্ট সিস্টেম"],
    ["hcs_ai", "Foundation of Artificial Intelligence", "কৃত্রিম বুদ্ধিমত্তার ভিত্তি"],
  ]),
  ...chapters("hs", "bengali", [
    ["hbn_golpo", "Short Stories (গল্প)", "গল্প"],
    ["hbn_probondho", "Essays (প্রবন্ধ)", "প্রবন্ধ"],
    ["hbn_kobita", "Poetry (কবিতা)", "কবিতা"],
    ["hbn_bharatiyo", "Indian Stories and International Poetry", "ভারতীয় গল্প ও আন্তর্জাতিক কবিতা"],
    ["hbn_bhasha", "Language Study: Phonology, Morphology, Syntax, Semantics (ভাষা)", "ভাষা: ধ্বনিতত্ত্ব, রূপতত্ত্ব, বাক্যতত্ত্ব, শব্দার্থতত্ত্ব"],
    ["hbn_itihas", "History of Bengali Art, Literature and Culture", "বাংলা শিল্প-সাহিত্য ও সংস্কৃতির ইতিহাস"],
  ]),
  ...chapters("hs", "english", [
    ["he_prose", "Prose", "গদ্য (Prose)"],
    ["he_verse", "Verse", "কবিতা (Verse)"],
    ["he_drama", "Drama", "নাটক (Drama)"],
    ["he_textual_grammar", "Textual Grammar", "পাঠ্যভিত্তিক ব্যাকরণ (Textual Grammar)"],
    ["he_nontextual_grammar", "Non-Textual Grammar: Articles, Prepositions, Error Correction", "পাঠ্যবহির্ভূত ব্যাকরণ: Article, Preposition, ভুল সংশোধন"],
    ["he_writing", "Writing", "রচনা (Writing)"],
  ]),

  // ---------------- WBJEE (Class XI + XII) ----------------
  ...chapters("wbjee", "mathematics", [
    ["wm_algebra", "Algebra: Sets, Relations, Functions and Matrices", "বীজগণিত: সেট, সম্বন্ধ, অপেক্ষক ও ম্যাট্রিক্স"],
    ["wm_trig", "Trigonometry", "ত্রিকোণমিতি"],
    ["wm_stats_prob", "Statistics and Probability", "রাশিবিজ্ঞান ও সম্ভাবনা"],
    ["wm_coord_2d", "Coordinate Geometry of Two Dimensions", "দ্বিমাত্রিক স্থানাঙ্ক জ্যামিতি"],
    ["wm_coord_3d", "Coordinate Geometry of Three Dimensions", "ত্রিমাত্রিক স্থানাঙ্ক জ্যামিতি"],
    ["wm_calculus", "Calculus", "কলনবিদ্যা"],
  ]),
  ...chapters("wbjee", "physics", [
    ["wp_mechanics", "Kinematics, Laws of Motion and Gravitation", "গতিবিদ্যা, গতিসূত্র ও মহাকর্ষ"],
    ["wp_thermal", "Thermal Physics and Kinetic Theory", "তাপ ও গ্যাসের গতীয় তত্ত্ব"],
    ["wp_electrostatics", "Electrostatics", "স্থিরতড়িৎ"],
    ["wp_current", "Current Electricity", "চলতড়িৎ"],
    ["wp_emi_ac", "Electromagnetic Induction and Alternating Current", "তড়িৎচুম্বকীয় আবেশ ও পরিবর্তী প্রবাহ"],
    ["wp_optics", "Optics", "আলোকবিজ্ঞান"],
    ["wp_modern", "Modern Physics", "আধুনিক পদার্থবিদ্যা"],
  ]),
  ...chapters("wbjee", "chemistry", [
    ["wc_mole", "Atoms, Molecules and Chemical Arithmetic", "পরমাণু, অণু ও রাসায়নিক গণনা"],
    ["wc_atomic", "Atomic Structure", "পরমাণুর গঠন"],
    ["wc_bonding", "Chemical Bonding and Molecular Structure", "রাসায়নিক বন্ধন ও আণবিক গঠন"],
    ["wc_solid_state", "Solid State", "কঠিন অবস্থা"],
    ["wc_coordination", "Coordination Compounds", "সন্নিবেশ যৌগ"],
    ["wc_redox", "Ionic and Redox Equilibria", "আয়নীয় ও জারণ-বিজারণ সাম্য"],
    ["wc_organic", "Chemistry of Carbon Compounds", "কার্বন যৌগের রসায়ন"],
  ]),

  // ---------------- NEET (Class XI + XII) ----------------
  ...chapters("neet", "physics", [
    ["np_kinematics", "Kinematics and Laws of Motion", "গতিবিদ্যা ও গতিসূত্র"],
    ["np_electrostatics", "Electrostatics", "স্থিরতড়িৎ"],
    ["np_current", "Current Electricity", "চলতড়িৎ"],
    ["np_magnetism", "Magnetic Effects of Current and Magnetism", "তড়িৎপ্রবাহের চৌম্বকীয় ক্রিয়া ও চুম্বকত্ব"],
    ["np_optics", "Optics", "আলোকবিজ্ঞান"],
    ["np_dual_nature", "Dual Nature of Matter and Radiation", "পদার্থ ও বিকিরণের দ্বৈত প্রকৃতি"],
    ["np_atoms_nuclei", "Atoms and Nuclei", "পরমাণু ও নিউক্লিয়াস"],
    ["np_electronics", "Electronic Devices", "ইলেকট্রনিক যন্ত্রাংশ"],
  ]),
  ...chapters("neet", "chemistry", [
    ["nc_basic", "Some Basic Concepts in Chemistry", "রসায়নের কয়েকটি মৌলিক ধারণা"],
    ["nc_atomic", "Atomic Structure", "পরমাণুর গঠন"],
    ["nc_bonding", "Chemical Bonding and Molecular Structure", "রাসায়নিক বন্ধন ও আণবিক গঠন"],
    ["nc_equilibrium", "Equilibrium", "সাম্যাবস্থা"],
    ["nc_coordination", "Co-ordination Compounds", "সন্নিবেশ যৌগ"],
    ["nc_organic_basics", "Some Basic Principles of Organic Chemistry", "জৈব রসায়নের মূলনীতি"],
    ["nc_biomolecules", "Biomolecules", "জৈব অণু"],
  ]),
  ...chapters("neet", "biology", [
    ["nb_diversity", "Diversity in Living World", "জীবজগতের বৈচিত্র্য"],
    ["nb_cell", "Cell Structure and Function (incl. Biomolecules and Enzymes)", "কোশের গঠন ও কাজ (জৈব অণু ও উৎসেচক সহ)"],
    ["nb_plant_physiology", "Plant Physiology", "উদ্ভিদ শারীরবিদ্যা"],
    ["nb_human_physiology", "Human Physiology", "মানব শারীরবিদ্যা"],
    ["nb_reproduction", "Reproduction", "জনন"],
    ["nb_genetics", "Genetics and Evolution", "বংশগতি ও অভিব্যক্তি"],
    ["nb_biotech", "Biotechnology and its Applications", "জৈবপ্রযুক্তি ও তার প্রয়োগ"],
    ["nb_ecology", "Ecology and Environment", "বাস্তুবিদ্যা ও পরিবেশ"],
  ]),
];

const CHAPTER_INDEX = new Map(CHAPTERS.map((c) => [c.id, c]));

export function findChapter(id: string): ChapterDef | undefined {
  return CHAPTER_INDEX.get(id);
}

/** Chapters of one (exam, subject), in syllabus order. */
export function chaptersFor(examId: ExamId, subjectId: SubjectId): ChapterDef[] {
  return CHAPTERS.filter((c) => c.examId === examId && c.subjectId === subjectId).sort((a, b) => a.order - b.order);
}
