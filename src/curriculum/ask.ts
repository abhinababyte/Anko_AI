/**
 * Clickable "Ask Tutor Anything" suggestions: 3 realistic, exam-specific student doubts
 * for every (exam, subject) pair. English-subject doubts stay in English; Bengali-subject
 * doubts keep their Bengali grammar terms.
 */
import type { ExamId, SubjectId } from "./taxonomy.js";

export interface AskSuggestion {
  en: string;
  bn: string;
}

type AskMap = { [E in ExamId]: Partial<Record<SubjectId, AskSuggestion[]>> };

const q = (en: string, bn: string): AskSuggestion => ({ en, bn });

export const ASK_SUGGESTIONS: AskMap = {
  madhyamik: {
    mathematics: [
      q("Why can't I add 1/2 + 1/3 by adding the tops and the bottoms?", "1/2 + 1/3 করতে লবে লব আর হরে হর যোগ করা যায় না কেন?"),
      q("How do I find both roots of x² − 5x + 6 = 0 using Sridhar Acharya's formula?", "শ্রীধর আচার্যের সূত্রে x² − 5x + 6 = 0-এর দুটি বীজ কীভাবে বের করব?"),
      q("Is sin 30° + sin 60° greater than sin 90°? Show the values.", "sin 30° + sin 60° কি sin 90°-এর চেয়ে বড়? মানগুলো দেখাও।"),
    ],
    physical_science: [
      q("Why must I add 273 to °C before using Charles' law?", "চার্লসের সূত্র ব্যবহারের আগে °C-এর সঙ্গে 273 যোগ করতে হয় কেন?"),
      q("How do I find the molar mass of a gas from PV = nRT?", "PV = nRT থেকে গ্যাসের মোলার ভর কীভাবে নির্ণয় করব?"),
      q("If the angle of incidence is 45° and refraction is 30°, what is the deviation?", "আপতন কোণ 45° ও প্রতিসরণ কোণ 30° হলে চ্যুতি কত?"),
    ],
    life_science: [
      q("What is the difference between the 3 : 1 and the 1 : 2 : 1 ratio in Mendel's cross?", "মেন্ডেলের সংকরায়ণে 3 : 1 আর 1 : 2 : 1 অনুপাতের পার্থক্য কী?"),
      q("How many types of gametes does an RrYy plant make, and why?", "RrYy গাছ কত ধরনের গ্যামেট তৈরি করে এবং কেন?"),
      q("Why does a dihybrid F₂ give 9 : 3 : 3 : 1?", "দ্বিসংকর F₂-তে 9 : 3 : 3 : 1 অনুপাত আসে কেন?"),
    ],
    bengali: [
      q("How do I tell বহুব্রীহি from কর্মধারয় সমাস from the ব্যাসবাক্য?", "ব্যাসবাক্য দেখে বহুব্রীহি আর কর্মধারয় সমাস কীভাবে আলাদা করব?"),
      q("Why is ‘মেঘে ঢাকা’ করণ তৎপুরুষ and not কর্মধারয়?", "‘মেঘে ঢাকা’ কর্মধারয় না হয়ে করণ তৎপুরুষ কেন?"),
      q("What is অলোপ সমাস? Give an example.", "অলোপ সমাস কী? একটি উদাহরণ দাও।"),
    ],
    english: [
      q("When do I use ‘had entered’ instead of ‘have entered’?", "‘have entered’-এর বদলে ‘had entered’ কখন লিখব?"),
      q("How do I change “What have you written?” into indirect speech?", "“What have you written?”-কে indirect speech-এ কীভাবে বদলাব?"),
      q("Does the tense change when I change the voice of a sentence?", "Voice বদলালে কি tense-ও বদলায়?"),
    ],
    history: [
      q("Why was Mohun Bagan's 1911 IFA Shield win important for nationalism?", "মোহনবাগানের ১৯১১ সালের শিল্ড জয় জাতীয়তাবাদের জন্য গুরুত্বপূর্ণ কেন?"),
      q("What did the Bengal Technical Institute (1906) have to do with national education?", "বেঙ্গল টেকনিক্যাল ইন্সটিটিউট (১৯০৬)-এর সঙ্গে জাতীয় শিক্ষার সম্পর্ক কী?"),
      q("How can I stop mixing up 1857, 1858 and 1905 in MCQs?", "MCQ-তে ১৮৫৭, ১৮৫৮ আর ১৯০৫ গুলিয়ে ফেলা কীভাবে বন্ধ করব?"),
    ],
    geography: [
      q("What is the difference between aggradation and degradation?", "আরোহণ আর অবরোহণ প্রক্রিয়ার পার্থক্য কী?"),
      q("Why is the cold wall (হিমপ্রাচীর) formed where currents meet?", "স্রোত মেলার জায়গায় হিমপ্রাচীর তৈরি হয় কেন?"),
      q("How are apogee, perigee and aphelion different?", "অ্যাপোজি, পেরিজি আর অপসূরের পার্থক্য কী?"),
    ],
  },
  hs: {
    mathematics: [
      q("Why is the principal value of sin⁻¹(sin 5π/6) equal to π/6?", "sin⁻¹(sin 5π/6)-এর মুখ্য মান π/6 কেন?"),
      q("Why is |kA| = k³|A| for a 3 × 3 matrix?", "3 × 3 ম্যাট্রিক্সে |kA| = k³|A| কেন?"),
      q("Why is ∫₀^π |cos x| dx equal to 2 and not 0?", "∫₀^π |cos x| dx-এর মান 0 না হয়ে 2 কেন?"),
    ],
    physics: [
      q("When is the force on a current-carrying wire in a magnetic field maximum?", "চৌম্বকক্ষেত্রে তড়িৎবাহী তারের উপর বল কখন সর্বাধিক?"),
      q("Why does a charge moving along the field feel no magnetic force?", "ক্ষেত্র বরাবর চলমান আধান কোনো চৌম্বক বল অনুভব করে না কেন?"),
      q("Why is soft iron used for electromagnets?", "তড়িৎচুম্বক তৈরিতে নরম লোহা ব্যবহার করা হয় কেন?"),
    ],
    chemistry: [
      q("Why do tertiary alkyl halides react fastest by SN1?", "টার্শিয়ারি অ্যালকাইল হ্যালাইড SN1-এ দ্রুততম বিক্রিয়া করে কেন?"),
      q("Why is CH₃Cl the fastest in SN2 reactions?", "SN2 বিক্রিয়ায় CH₃Cl দ্রুততম কেন?"),
      q("Why is a square planar complex dsp² and not sp³?", "সামতলিক বর্গাকার জটিল যৌগে সংকরায়ণ dsp² কেন, sp³ নয়?"),
    ],
    biology: [
      q("What is the karyotype difference between Turner and Klinefelter syndromes?", "টার্নার আর ক্লাইনফেল্টার সিনড্রোমের ক্যারিওটাইপের পার্থক্য কী?"),
      q("Why is the dihybrid test-cross ratio 1 : 1 : 1 : 1?", "দ্বিসংকর টেস্ট ক্রসের অনুপাত 1 : 1 : 1 : 1 কেন?"),
      q("What does the Rho protein do in transcription?", "ট্রান্সক্রিপশনে Rho প্রোটিনের কাজ কী?"),
    ],
    computer_science: [
      q("What is the difference between a database schema and an instance?", "ডেটাবেসের স্কিমা আর ইনস্ট্যান্সের পার্থক্য কী?"),
      q("Does INSERT change the schema or the instance?", "INSERT কি স্কিমা বদলায় না ইনস্ট্যান্স?"),
      q("Why does range(1, 5) in Python stop at 4?", "পাইথনে range(1, 5) কেন 4-এ থামে?"),
    ],
    bengali: [
      q("স্বাধীন রূপমূল আর পরাধীন রূপমূলের পার্থক্য কী?", "স্বাধীন রূপমূল আর পরাধীন রূপমূলের পার্থক্য কী?"),
      q("Why is the suffix ‘-ওয়ালা’ a পরাধীন রূপমূল?", "‘-ওয়ালা’ প্রত্যয় পরাধীন রূপমূল কেন?"),
      q("বাক্যের অব্যবহিত উপাদান বিশ্লেষণ কাকে বলে?", "বাক্যের অব্যবহিত উপাদান বিশ্লেষণ কাকে বলে?"),
    ],
    english: [
      q("Is it ‘revealed to me by my father’ or ‘revealed by me to my father’?", "‘revealed to me by my father’ নাকি ‘revealed by me to my father’ — কোনটি ঠিক?"),
      q("Why do we say ‘there exists a divine power’ and not ‘the divine power’?", "‘the divine power’ না বলে ‘there exists a divine power’ বলি কেন?"),
      q("Which is correct: ‘Few girls can resist flattery’ or ‘flattering’?", "কোনটি ঠিক: ‘Few girls can resist flattery’ নাকি ‘flattering’?"),
    ],
  },
  wbjee: {
    mathematics: [
      q("Why is the number of reflexive relations on n elements 2^(n(n−1))?", "n পদের সেটে স্বসম সম্বন্ধের সংখ্যা 2^(n(n−1)) কেন?"),
      q("How many symmetric relations are there on a set with 3 elements?", "3 পদের সেটে কতগুলি প্রতিসম সম্বন্ধ আছে?"),
      q("If cos⁻¹α + cos⁻¹β + cos⁻¹γ = 3π, what are α, β and γ?", "cos⁻¹α + cos⁻¹β + cos⁻¹γ = 3π হলে α, β, γ কত?"),
    ],
    physics: [
      q("Why is a 220 V supply written as 220√2 cos(100πt)?", "220 V সরবরাহকে 220√2 cos(100πt) লেখা হয় কেন?"),
      q("What is the RMS value of i = 10 sin(100πt)?", "i = 10 sin(100πt)-এর RMS মান কত?"),
      q("How do I find the maximum speed of a charge in E = E₀ sin ωt?", "E = E₀ sin ωt ক্ষেত্রে আধানের সর্বোচ্চ বেগ কীভাবে বের করব?"),
    ],
    chemistry: [
      q("How do I get the formula of a compound from atom positions in a cubic cell?", "ঘনকীয় কোশে পরমাণুর অবস্থান থেকে যৌগের সংকেত কীভাবে বের করব?"),
      q("Why does an fcc unit cell contain 4 atoms?", "fcc একক কোশে 4টি পরমাণু থাকে কেন?"),
      q("How many terminal and bridging hydrogens does B₂H₆ have?", "B₂H₆-এ কতগুলি প্রান্তীয় ও ব্রিজিং হাইড্রোজেন থাকে?"),
    ],
  },
  neet: {
    biology: [
      q("Why is malonate a competitive inhibitor of succinic dehydrogenase?", "ম্যালোনেট সাকসিনিক ডিহাইড্রোজিনেজের প্রতিযোগিতামূলক সংদমক কেন?"),
      q("How do Km and Vmax change in competitive vs non-competitive inhibition?", "প্রতিযোগিতামূলক ও নন-কম্পিটিটিভ সংদমনে Km ও Vmax কীভাবে বদলায়?"),
      q("What is the difference between feedback inhibition and competitive inhibition?", "ফিডব্যাক সংদমন আর প্রতিযোগিতামূলক সংদমনের পার্থক্য কী?"),
    ],
    physics: [
      q("Why does the n = 3 → 2 transition give the longest Balmer wavelength?", "n = 3 → 2 রূপান্তরে বামার শ্রেণির দীর্ঘতম তরঙ্গদৈর্ঘ্য কেন?"),
      q("Which hydrogen series lies in the ultraviolet, and why?", "হাইড্রোজেনের কোন্ শ্রেণি অতিবেগুনিতে থাকে এবং কেন?"),
      q("What is the magnetic susceptibility range of a diamagnetic material?", "তিরশ্চৌম্বক পদার্থের চৌম্বক প্রবণতার পরিসর কত?"),
    ],
    chemistry: [
      q("Which has more atoms: 4 g of helium or 4 mol of helium?", "কোনটিতে বেশি পরমাণু: 4 g হিলিয়াম নাকি 4 মোল হিলিয়াম?"),
      q("How many molecules are in 18 g of water?", "18 g জলে কতগুলি অণু আছে?"),
      q("Why does H₂O have a higher boiling point than H₂S?", "H₂S-এর চেয়ে H₂O-এর স্ফুটনাঙ্ক বেশি কেন?"),
    ],
  },
};

/** The 3 suggestions for one (exam, subject), or [] when the pair is not in the matrix. */
export function askSuggestionsFor(examId: ExamId, subjectId: SubjectId): AskSuggestion[] {
  return ASK_SUGGESTIONS[examId][subjectId] ?? [];
}
