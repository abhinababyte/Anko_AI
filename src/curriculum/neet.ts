/**
 * NEET UG (Class XI + XII) traps and questions.
 * Anchor items come from `Questions & Syllabus/NEET Questions/NEET-2024-Question-Paper.pdf`
 * (code S6), plus NEET-style variants on the same NCERT chapter.
 */
import { mcq, misconception, written } from "./builders.js";
import type { MisconceptionDef, QuestionItem } from "./types.js";

const NEET = "NEET UG 2024";
const STYLE = "NEET · NCERT-style";

// ---------------------------------------------------------------------------
// Physics — λ ∝ 1/ΔE in atomic spectra (NEET 2024 Q1)
// ---------------------------------------------------------------------------

const wavelength_energy_inverse = misconception({
  id: "wavelength_energy_inverse",
  examId: "neet",
  subjectId: "physics",
  chapterId: "np_atoms_nuclei",
  topic: "Atomic Spectra",
  topicBn: "পারমাণবিক বর্ণালি",
  titleEn: "Thinking a bigger energy jump gives a longer wavelength",
  titleBn: "বেশি শক্তির লাফে বেশি তরঙ্গদৈর্ঘ্য ভাবা",
  explanationEn: "Matches larger transitions (n = 6 → 2) with larger wavelengths. Since E = hc/λ, the bigger the energy gap, the SHORTER the wavelength.",
  explanationBn: "বড় রূপান্তরকে (n = 6 → 2) বড় তরঙ্গদৈর্ঘ্যের সঙ্গে মেলানো। E = hc/λ, তাই শক্তির পার্থক্য যত বেশি, তরঙ্গদৈর্ঘ্য তত কম।",
  remedyEn: "λ = hc/ΔE: more energy → shorter λ. In the Balmer series 3 → 2 is the longest line (656.3 nm), 6 → 2 the shortest listed (410.2 nm).",
  remedyBn: "λ = hc/ΔE: শক্তি বেশি → λ কম। বামার শ্রেণিতে 3 → 2 দীর্ঘতম রেখা (656.3 nm), 6 → 2 তালিকার ক্ষুদ্রতম (410.2 nm)।",
  reasoningKeywords: {
    en: ["bigger jump bigger wavelength", "higher level longer wavelength", "more energy longer wavelength", "wavelength increases with energy", "matched in order", "smallest jumps give the shortest wavelength"],
    bn: ["বড় লাফে বেশি তরঙ্গদৈর্ঘ্য", "শক্তি বেশি তরঙ্গদৈর্ঘ্য বেশি", "ক্রম অনুযায়ী মিলিয়েছি", "ছোট লাফে ক্ষুদ্রতম তরঙ্গদৈর্ঘ্য"],
    banglish: ["boro laf e beshi wavelength", "energy beshi wavelength beshi", "order onujayi miliyechi", "choto laf e shortest wavelength"],
  },
  topicKeywords: ["wavelength", "spectral line", "balmer", "lyman", "photon energy", "hydrogen spectrum", "তরঙ্গদৈর্ঘ্য", "বর্ণালি"],
});

const PHYSICS_QUESTIONS: QuestionItem[] = [
  mcq({
    id: "spec_1",
    misconception: wavelength_energy_inverse,
    examSourceBadge: `${NEET} · Physics Q1`,
    promptEn:
      "Match List I (spectral lines of hydrogen for transitions from) with List II (wavelengths in nm): A. n₂ = 3 to n₁ = 2, B. n₂ = 4 to n₁ = 2, C. n₂ = 5 to n₁ = 2, D. n₂ = 6 to n₁ = 2 | I. 410.2, II. 434.1, III. 656.3, IV. 486.1",
    promptBn:
      "তালিকা I (হাইড্রোজেনের রূপান্তরের বর্ণালি রেখা) ও তালিকা II (তরঙ্গদৈর্ঘ্য, nm) মেলাও: A. n₂ = 3 থেকে n₁ = 2, B. n₂ = 4 থেকে n₁ = 2, C. n₂ = 5 থেকে n₁ = 2, D. n₂ = 6 থেকে n₁ = 2 | I. 410.2, II. 434.1, III. 656.3, IV. 486.1",
    options: [
      ["A", "A-I, B-II, C-III, D-IV", "(1) A-I, B-II, C-III, D-IV", "(1) A-I, B-II, C-III, D-IV"],
      ["B", "A-II, B-I, C-IV, D-III", "(2) A-II, B-I, C-IV, D-III", "(2) A-II, B-I, C-IV, D-III"],
      ["C", "A-III, B-IV, C-II, D-I", "(3) A-III, B-IV, C-II, D-I", "(3) A-III, B-IV, C-II, D-I"],
      ["D", "A-IV, B-III, C-I, D-II", "(4) A-IV, B-III, C-I, D-II", "(4) A-IV, B-III, C-I, D-II"],
    ],
    correct: "C",
    traps: ["A"],
    hintEn: "The smallest jump (3 → 2) has the least energy, hence the longest wavelength (656.3 nm).",
    hintBn: "ক্ষুদ্রতম লাফ (3 → 2)-এর শক্তি সবচেয়ে কম, তাই তরঙ্গদৈর্ঘ্য দীর্ঘতম (656.3 nm)।",
    reasoningChips: {
      en: ["Bigger jump bigger wavelength, so A-I … D-IV.", "λ ∝ 1/ΔE: 3→2 is longest (656.3), 6→2 shortest (410.2): option (3).", "Matched in order, more energy longer wavelength."],
      bn: ["বড় লাফে বেশি তরঙ্গদৈর্ঘ্য ভেবে A-I … D-IV।", "λ ∝ 1/ΔE: 3→2 দীর্ঘতম (656.3), 6→2 ক্ষুদ্রতম (410.2)।", "ক্রম অনুযায়ী মিলিয়েছি।"],
      banglish: ["boro laf e beshi wavelength bhebe A-I … D-IV.", "λ ∝ 1/ΔE: 3→2 longest, 6→2 shortest.", "order onujayi miliyechi."],
    },
  }),
  mcq({
    id: "spec_2",
    misconception: wavelength_energy_inverse,
    examSourceBadge: `${STYLE} · Atoms`,
    promptEn: "Which spectral series of hydrogen lies at the shortest wavelengths?",
    promptBn: "হাইড্রোজেনের কোন্ বর্ণালি শ্রেণির তরঙ্গদৈর্ঘ্য সবচেয়ে কম?",
    options: [
      ["A", "lyman", "Lyman (ultraviolet)", "লাইম্যান (অতিবেগুনি)"],
      ["B", "balmer", "Balmer (visible)", "বামার (দৃশ্যমান)"],
      ["C", "paschen", "Paschen (infrared)", "পাশেন (অবলোহিত)"],
      ["D", "brackett", "Brackett (infrared)", "ব্র্যাকেট (অবলোহিত)"],
    ],
    correct: "A",
    traps: ["D"],
    hintEn: "Lyman transitions end on n = 1, the biggest energy gaps → shortest wavelengths (UV).",
    hintBn: "লাইম্যান রূপান্তর n = 1-এ শেষ হয়, শক্তির পার্থক্য সর্বাধিক → তরঙ্গদৈর্ঘ্য ক্ষুদ্রতম (UV)।",
    reasoningChips: {
      en: ["Smallest jumps give the shortest wavelength, so Brackett.", "Lyman (to n = 1) has the biggest ΔE, so the shortest λ.", "Wavelength increases with energy, so Brackett."],
      bn: ["ছোট লাফে ক্ষুদ্রতম তরঙ্গদৈর্ঘ্য ভেবে ব্র্যাকেট।", "লাইম্যানে ΔE সর্বাধিক, তাই λ ক্ষুদ্রতম।", "শক্তি বেশি তরঙ্গদৈর্ঘ্য বেশি ভেবেছি।"],
      banglish: ["choto laf e shortest wavelength bhebe brackett.", "lyman e ΔE sobcheye beshi, tai λ shortest.", "energy beshi wavelength beshi bhebechi."],
    },
  }),
  mcq({
    id: "spec_3",
    misconception: wavelength_energy_inverse,
    examSourceBadge: `${STYLE} · Dual Nature / Atoms`,
    promptEn: "Photon P has energy 2 eV and photon Q has energy 4 eV. Which has the longer wavelength?",
    promptBn: "ফোটন P-এর শক্তি 2 eV এবং ফোটন Q-এর শক্তি 4 eV। কোনটির তরঙ্গদৈর্ঘ্য বেশি?",
    options: [
      ["A", "P", "P (2 eV)", "P (2 eV)"],
      ["B", "Q", "Q (4 eV)", "Q (4 eV)"],
      ["C", "equal", "Both are equal", "দুটিই সমান"],
      ["D", "intensity", "It depends on intensity", "তীব্রতার উপর নির্ভর করে"],
    ],
    correct: "A",
    traps: ["B"],
    alsoAccept: ["p (2 ev)"],
    hintEn: "λ = hc/E ≈ 1240/E nm: P → 620 nm, Q → 310 nm.",
    hintBn: "λ = hc/E ≈ 1240/E nm: P → 620 nm, Q → 310 nm।",
    reasoningChips: {
      en: ["More energy longer wavelength, so Q.", "λ = 1240/E: P (2 eV) = 620 nm is longer.", "Wavelength increases with energy."],
      bn: ["শক্তি বেশি তরঙ্গদৈর্ঘ্য বেশি, তাই Q।", "λ = 1240/E: P (2 eV) = 620 nm, বেশি।", "শক্তির সঙ্গে তরঙ্গদৈর্ঘ্য বাড়ে ভেবেছি।"],
      banglish: ["energy beshi wavelength beshi, tai Q.", "λ = 1240/E: P = 620 nm, beshi.", "energy r sathe wavelength bare bhebechi."],
    },
  }),
];

// ---------------------------------------------------------------------------
// Chemistry — moles vs grams vs u (NEET 2024 Q79)
// ---------------------------------------------------------------------------

const mole_mass_confusion = misconception({
  id: "mole_mass_confusion",
  examId: "neet",
  subjectId: "chemistry",
  chapterId: "nc_basic",
  topic: "Mole Concept",
  topicBn: "মোল ধারণা",
  titleEn: "Treating grams, moles and atomic mass units as interchangeable",
  titleBn: "গ্রাম, মোল ও পারমাণবিক ভর একক (u) একই ভাবা",
  explanationEn: "Reads ‘4 g of helium’ as 4 mol, or ‘4 u’ as a large amount. 4 g of He = 1 mol, 4 u = a single He atom, 4 mol = 4 Nₐ atoms.",
  explanationBn: "‘4 g হিলিয়াম’-কে 4 মোল বা ‘4 u’-কে বড় পরিমাণ ভাবা। 4 g He = 1 মোল, 4 u = একটি He পরমাণু, 4 মোল = 4 Nₐ পরমাণু।",
  remedyEn: "Convert everything to moles first: n = mass ÷ molar mass; n = V ÷ 22.4 L at STP; 1 u is the mass of ONE particle scale. Then atoms = n × Nₐ.",
  remedyBn: "আগে সবকিছু মোলে বদলাও: n = ভর ÷ মোলার ভর; STP-তে n = V ÷ 22.4 L; 1 u একটি কণার স্কেল। তারপর পরমাণু = n × Nₐ।",
  reasoningKeywords: {
    en: ["4 g is 4 mol", "grams are moles", "same number 4", "biggest number wins", "u means grams", "multiplied by molar mass"],
    bn: ["গ্রাম আর মোল এক", "৪ গ্রাম মানে ৪ মোল", "u মানে গ্রাম"],
    banglish: ["gram ar mole ek", "4 gram mane 4 mole", "u mane gram"],
  },
  topicKeywords: ["mole", "avogadro", "molar mass", "atomic mass unit", "মোল", "অ্যাভোগাড্রো", "মোলার ভর"],
});

const CHEM_QUESTIONS: QuestionItem[] = [
  mcq({
    id: "mole_1",
    misconception: mole_mass_confusion,
    examSourceBadge: `${NEET} · Chemistry Q79`,
    promptEn: "The highest number of helium atoms is in",
    promptBn: "সর্বাধিক সংখ্যক হিলিয়াম পরমাণু আছে",
    options: [
      ["A", "2.271098 L of helium at STP", "(1) 2.271098 L of helium at STP", "(1) STP-তে 2.271098 L হিলিয়ামে"],
      ["B", "4 mol of helium", "(2) 4 mol of helium", "(2) 4 মোল হিলিয়ামে"],
      ["C", "4 u of helium", "(3) 4 u of helium", "(3) 4 u হিলিয়ামে"],
      ["D", "4 g of helium", "(4) 4 g of helium", "(4) 4 g হিলিয়ামে"],
    ],
    correct: "B",
    traps: ["D", "C"],
    alsoAccept: ["4 mol"],
    hintEn: "In moles: 2.27 L ≈ 0.1 mol, 4 mol = 4 mol, 4 u = 1 atom, 4 g = 1 mol.",
    hintBn: "মোলে: 2.27 L ≈ 0.1 মোল, 4 মোল = 4 মোল, 4 u = 1টি পরমাণু, 4 g = 1 মোল।",
    reasoningChips: {
      en: ["4 g is 4 mol, same as option 2, so 4 g.", "Convert to moles: 4 mol is the most (4 g is only 1 mol, 4 u is one atom).", "u means grams, so 4 u is a lot."],
      bn: ["৪ গ্রাম মানে ৪ মোল ভেবেছি।", "মোলে বদলাও: 4 মোলই সবচেয়ে বেশি (4 g = 1 মোল, 4 u = একটি পরমাণু)।", "u মানে গ্রাম ভেবেছি।"],
      banglish: ["4 gram mane 4 mole bhebechi.", "mole e bodlao: 4 mol-i sobcheye beshi.", "u mane gram bhebechi."],
    },
  }),
  written({
    id: "mole_2",
    misconception: mole_mass_confusion,
    examSourceBadge: `${STYLE} · Some Basic Concepts`,
    promptEn: "How many moles of helium are present in 4 g of helium (molar mass 4 g mol⁻¹)?",
    promptBn: "4 g হিলিয়ামে (মোলার ভর 4 g mol⁻¹) কত মোল হিলিয়াম আছে?",
    canonicalAnswer: "1",
    acceptedAnswers: ["1 mol", "one"],
    commonTrapAnswers: ["4", "16"],
    hintEn: "n = mass ÷ molar mass = 4 ÷ 4.",
    hintBn: "n = ভর ÷ মোলার ভর = 4 ÷ 4।",
    reasoningChips: {
      en: ["4 g is 4 mol.", "n = 4 g ÷ 4 g mol⁻¹ = 1 mol.", "Multiplied by molar mass: 16."],
      bn: ["৪ গ্রাম মানে ৪ মোল।", "n = 4 ÷ 4 = 1 মোল।", "মোলার ভর দিয়ে গুণ করেছি: 16।"],
      banglish: ["4 gram mane 4 mole.", "n = 4 ÷ 4 = 1 mol.", "molar mass diye gun korechi: 16."],
    },
  }),
  mcq({
    id: "mole_3",
    misconception: mole_mass_confusion,
    examSourceBadge: `${STYLE} · Some Basic Concepts`,
    promptEn: "The number of water molecules in 18 g of water is",
    promptBn: "18 g জলে জলের অণুর সংখ্যা হল",
    options: [
      ["A", "6.022*10^23", "6.022 × 10^23", "6.022 × 10^23"],
      ["B", "18*6.022*10^23", "18 × 6.022 × 10^23", "18 × 6.022 × 10^23"],
      ["C", "3*6.022*10^23", "3 × 6.022 × 10^23", "3 × 6.022 × 10^23"],
      ["D", "6.022*10^23/18", "6.022 × 10^23 / 18", "6.022 × 10^23 / 18"],
    ],
    correct: "A",
    traps: ["B"],
    alsoAccept: ["6.022 × 10^23", "na"],
    hintEn: "18 g of H₂O = 1 mol = Nₐ molecules.",
    hintBn: "18 g H₂O = 1 মোল = Nₐ-টি অণু।",
    reasoningChips: {
      en: ["Grams are moles: 18 × Nₐ.", "18 g is 1 mol of water, so Nₐ = 6.022 × 10^23 molecules.", "Counted 3 atoms per molecule: 3 × Nₐ."],
      bn: ["গ্রাম আর মোল এক: 18 × Nₐ।", "18 g জল = 1 মোল, তাই Nₐ = 6.022 × 10^23।", "প্রতি অণুতে ৩টি পরমাণু ধরে 3 × Nₐ।"],
      banglish: ["gram ar mole ek: 18 × Nₐ.", "18 g jol = 1 mol, tai Nₐ.", "3 ta atom dhore 3 × Nₐ."],
    },
  }),
];

// ---------------------------------------------------------------------------
// Biology — enzyme inhibition (NEET 2024 Q125)
// ---------------------------------------------------------------------------

const enzyme_inhibition_type = misconception({
  id: "enzyme_inhibition_type",
  examId: "neet",
  subjectId: "biology",
  chapterId: "nb_cell",
  topic: "Enzyme Inhibition",
  topicBn: "উৎসেচক সংদমন",
  titleEn: "Calling substrate-analogue inhibition ‘feedback’ or ‘non-competitive’",
  titleBn: "সাবস্ট্রেট-সদৃশ সংদমনকে ‘ফিডব্যাক’ বা ‘নন-কম্পিটিটিভ’ বলা",
  explanationEn:
    "Malonate resembles succinate and competes for the active site of succinic dehydrogenase: competitive inhibition (Km ↑, Vmax unchanged), not feedback or non-competitive inhibition.",
  explanationBn:
    "ম্যালোনেট সাকসিনেটের মতো দেখতে এবং সাকসিনিক ডিহাইড্রোজিনেজের সক্রিয় স্থানের জন্য প্রতিযোগিতা করে: প্রতিযোগিতামূলক সংদমন (Km ↑, Vmax অপরিবর্তিত), ফিডব্যাক বা নন-কম্পিটিটিভ নয়।",
  remedyEn: "Ask: does the inhibitor look like the substrate and sit in the active site? Yes → competitive (beaten by excess substrate). End product switching off an earlier enzyme → feedback.",
  remedyBn: "প্রশ্ন করো: সংদমক কি সাবস্ট্রেটের মতো এবং সক্রিয় স্থানে বসে? হ্যাঁ → প্রতিযোগিতামূলক (বেশি সাবস্ট্রেটে কাটে)। শেষ উৎপাদ আগের উৎসেচক বন্ধ করলে → ফিডব্যাক।",
  reasoningKeywords: {
    en: ["it is feedback", "classic feedback", "end product stops", "non-competitive", "vmax decreases", "cofactor is blocked"],
    bn: ["ফিডব্যাক ভেবেছি", "শেষ উৎপাদ থামায়", "নন-কম্পিটিটিভ"],
    banglish: ["feedback bhebechi", "end product thamay", "non competitive"],
  },
  topicKeywords: ["enzyme", "inhibition", "inhibitor", "malonate", "succinate", "km", "vmax", "উৎসেচক", "সংদমন"],
});

const BIO_QUESTIONS: QuestionItem[] = [
  mcq({
    id: "enz_1",
    misconception: enzyme_inhibition_type,
    examSourceBadge: `${NEET} · Biology Q125`,
    promptEn: "Inhibition of succinic dehydrogenase enzyme by malonate is a classical example of:",
    promptBn: "ম্যালোনেট দ্বারা সাকসিনিক ডিহাইড্রোজিনেজ উৎসেচকের সংদমন কীসের একটি ক্লাসিক উদাহরণ?",
    options: [
      ["A", "enzyme activation", "(1) Enzyme activation", "(1) উৎসেচক সক্রিয়করণ"],
      ["B", "cofactor inhibition", "(2) Cofactor inhibition", "(2) সহকারক সংদমন"],
      ["C", "feedback inhibition", "(3) Feedback inhibition", "(3) ফিডব্যাক সংদমন"],
      ["D", "competitive inhibition", "(4) Competitive inhibition", "(4) প্রতিযোগিতামূলক সংদমন"],
    ],
    correct: "D",
    traps: ["C"],
    hintEn: "Malonate is a look-alike of succinate and competes for the same active site.",
    hintBn: "ম্যালোনেট সাকসিনেটের সদৃশ, একই সক্রিয় স্থানের জন্য প্রতিযোগিতা করে।",
    reasoningChips: {
      en: ["It is a classic feedback example.", "Malonate looks like succinate and competes for the active site: competitive.", "End product stops the enzyme, so feedback."],
      bn: ["ফিডব্যাক ভেবেছি।", "ম্যালোনেট সাকসিনেটের মতো, সক্রিয় স্থানের জন্য প্রতিযোগিতা করে: প্রতিযোগিতামূলক।", "শেষ উৎপাদ থামায় ভেবেছি।"],
      banglish: ["feedback bhebechi.", "malonate succinate er moto, active site e competition: competitive.", "end product thamay bhebechi."],
    },
  }),
  mcq({
    id: "enz_2",
    misconception: enzyme_inhibition_type,
    examSourceBadge: `${STYLE} · Biomolecules (Enzymes)`,
    promptEn: "A competitive inhibitor changes the kinetic constants of an enzyme as follows:",
    promptBn: "প্রতিযোগিতামূলক সংদমক উৎসেচকের গতিগত ধ্রুবকে কী পরিবর্তন ঘটায়?",
    options: [
      ["A", "km increases vmax unchanged", "Km increases, Vmax unchanged", "Km বাড়ে, Vmax অপরিবর্তিত"],
      ["B", "km unchanged vmax decreases", "Km unchanged, Vmax decreases", "Km অপরিবর্তিত, Vmax কমে"],
      ["C", "km decreases vmax increases", "Km decreases, Vmax increases", "Km কমে, Vmax বাড়ে"],
      ["D", "both decrease", "Both Km and Vmax decrease", "Km ও Vmax দুটিই কমে"],
    ],
    correct: "A",
    traps: ["B"],
    hintEn: "Excess substrate can still reach Vmax, but more substrate is needed for half-maximal rate (Km rises).",
    hintBn: "বেশি সাবস্ট্রেটে Vmax-এ পৌঁছানো যায়, কিন্তু অর্ধ-সর্বোচ্চ হারের জন্য বেশি সাবস্ট্রেট লাগে (Km বাড়ে)।",
    reasoningChips: {
      en: ["Vmax decreases because the enzyme is blocked (non-competitive).", "Substrate can out-compete it: Km ↑, Vmax unchanged.", "It is feedback, so Vmax falls."],
      bn: ["উৎসেচক আটকে যায় তাই Vmax কমে — নন-কম্পিটিটিভ ভেবেছি।", "সাবস্ট্রেট প্রতিযোগিতায় জিততে পারে: Km ↑, Vmax অপরিবর্তিত।", "ফিডব্যাক ভেবেছি।"],
      banglish: ["vmax kome, non competitive bhebechi.", "substrate competition e jitte pare: Km ↑, Vmax same.", "feedback bhebechi."],
    },
  }),
  mcq({
    id: "enz_3",
    misconception: enzyme_inhibition_type,
    examSourceBadge: `${STYLE} · Biomolecules (Enzymes)`,
    promptEn: "Adding a large excess of succinate removes the inhibition caused by malonate. This shows that the inhibition is",
    promptBn: "প্রচুর অতিরিক্ত সাকসিনেট যোগ করলে ম্যালোনেটের সংদমন দূর হয়। এটি দেখায় যে সংদমনটি",
    options: [
      ["A", "irreversible", "Irreversible", "অপ্রত্যাবর্তী"],
      ["B", "non-competitive", "Non-competitive", "নন-কম্পিটিটিভ"],
      ["C", "competitive", "Competitive", "প্রতিযোগিতামূলক"],
      ["D", "allosteric feedback", "Allosteric feedback", "অ্যালোস্টেরিক ফিডব্যাক"],
    ],
    correct: "C",
    traps: ["B", "D"],
    hintEn: "Only competitive inhibition is overcome by raising substrate concentration.",
    hintBn: "শুধু প্রতিযোগিতামূলক সংদমনই সাবস্ট্রেটের ঘনত্ব বাড়িয়ে কাটানো যায়।",
    reasoningChips: {
      en: ["Non-competitive, it binds elsewhere.", "Excess substrate wins back the active site, so it is competitive.", "It is feedback from the end product."],
      bn: ["নন-কম্পিটিটিভ — অন্য জায়গায় বসে ভেবেছি।", "বেশি সাবস্ট্রেট সক্রিয় স্থান ফিরে পায়, তাই প্রতিযোগিতামূলক।", "শেষ উৎপাদের ফিডব্যাক ভেবেছি।"],
      banglish: ["non competitive bhebechi.", "beshi substrate active site ferot pay, tai competitive.", "end product er feedback bhebechi."],
    },
  }),
];

export const NEET_MISCONCEPTIONS: MisconceptionDef[] = [wavelength_energy_inverse, mole_mass_confusion, enzyme_inhibition_type];
export const NEET_QUESTIONS: QuestionItem[] = [...PHYSICS_QUESTIONS, ...CHEM_QUESTIONS, ...BIO_QUESTIONS];
