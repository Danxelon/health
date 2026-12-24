/**
 * Bilingual specialty symptom-guide metadata keyed by Supabase `specialties.slug`.
 *
 * The live `specialties` table owns the canonical IDs, slugs, and names.
 * This file only enriches those rows with plain-language symptom descriptions
 * for citizen guidance — never hardcoding database IDs.
 */

import type { Specialty } from "@/domain/types.ts";
import type { RefSpecialty } from "@/api/reference.ts";

export interface SpecialtyGuideCopy {
  en: string;
  bn: string;
  symptoms_bn: string;
  symptoms_en: string;
  description_bn: string;
  description_en: string;
  common_concerns_bn: string[];
  icon_name: string;
}

export const SPECIALTY_GUIDE_BY_SLUG: Record<string, SpecialtyGuideCopy> = {
  "general-medicine": {
    en: "General Medicine",
    bn: "মেডিসিন",
    symptoms_bn: "জ্বর, সর্দি, কাশি, ডেঙ্গু, মাথা ব্যথা, পেটের সমস্যা, শারীরিক দুর্বলতা, সংক্রমণ",
    symptoms_en: "Fever, cold, cough, dengue, headache, stomach issues, physical weakness, infections",
    description_bn: "সাধারণ রোগব্যাধি, সংক্রামক ব্যাধি ও প্রাথমিক চিকিৎসার বিশেষজ্ঞ পরামর্শ ও সেবা।",
    description_en: "Diagnosis and treatment for common illnesses, infectious diseases, and internal medicine conditions.",
    common_concerns_bn: ["জ্বর ও সর্দি", "ডেঙ্গু ও দুর্বলতা", "মাথা ও পেট ব্যথা"],
    icon_name: "Stethoscope",
  },
  pediatrics: {
    en: "Paediatrics",
    bn: "শিশু রোগ",
    symptoms_bn: "নবজাতক ও শিশুর জ্বর, নিউমোনিয়া, পাতলা পায়খানা, টিকা, শিশুর সঠিক বিকাশ",
    symptoms_en: "Infant and child fever, pneumonia, diarrhea, vaccination, healthy child growth and development",
    description_bn: "নবজাতক ও শিশুদের রোগ প্রতিরোধ, শারীরিক ও মানসিক বিকাশ এবং জটিল রোগের সমন্বিত চিকিৎসা।",
    description_en: "Comprehensive medical care, developmental assessment, and treatment for infants, children, and adolescents.",
    common_concerns_bn: ["শিশুর জ্বর", "নিউমোনিয়া ও ঠান্ডা", "টিকা ও শিশুর বিকাশ"],
    icon_name: "Baby",
  },
  gynecology: {
    en: "Gynaecology & Obstetrics",
    bn: "স্ত্রীরোগ ও প্রসূতি",
    symptoms_bn: "গর্ভাবস্থা, প্রসবপূর্ব সেবা, অনিয়মিত ঋতুস্রাব, জরায়ুর সমস্যা, বন্ধ্যাত্ব",
    symptoms_en: "Pregnancy, prenatal care, irregular menstruation, uterine complications, infertility",
    description_bn: "নারীর প্রজনন স্বাস্থ্য, নিরাপদ মাতৃত্ব, গর্ভকালীন সেবা এবং জটিল স্ত্রীরোগের নির্ভরযোগ্য চিকিৎসা।",
    description_en: "Compassionate women's health services covering prenatal care, safe maternity, and gynecological treatments.",
    common_concerns_bn: ["গর্ভাবস্থা ও প্রসব", "অনিয়মিত মাসিক", "জরায়ু ও বন্ধ্যাত্ব"],
    icon_name: "User",
  },
  cardiology: {
    en: "Cardiology",
    bn: "হৃদরোগ",
    symptoms_bn: "বুকে ব্যথা, বুক ধড়ফড়ানি, শ্বাসকষ্ট, উচ্চ রক্তচাপ, হার্ট অ্যাটাক পরবর্তী যত্ন",
    symptoms_en: "Chest pain, shortness of breath, palpitations, high blood pressure, heart attack risk",
    description_bn: "হৃদপিণ্ড, রক্তনালী ও রক্তচাপ সংক্রান্ত সকল জটিলতার বিশেষজ্ঞ পরামর্শ ও চিকিৎসা।",
    description_en: "Diagnosis and treatment for heart, cardiovascular system, and hypertension issues.",
    common_concerns_bn: ["বুকে চাপ", "উচ্চ প্রেশার", "দ্রুত শ্বাস"],
    icon_name: "HeartPulse",
  },
  neurology: {
    en: "Neurology",
    bn: "নিউরোলজি ও স্নায়ুরোগ",
    symptoms_bn: "তীব্র মাথাব্যথা, মাইগ্রেন, স্ট্রোক, খিঁচুনি, হাত-পা অবশ হওয়া, মাথা ঘোরা",
    symptoms_en: "Severe headache, migraine, stroke recovery, seizures, numbness, dizziness",
    description_bn: "মস্তিষ্ক, স্নায়ু ও মেরুদণ্ড সংক্রান্ত রোগের বিশেষজ্ঞ পরামর্শ ও চিকিৎসা।",
    description_en: "Specialist care for brain, nerve, migraine, stroke, and neurological conditions.",
    common_concerns_bn: ["মাইগ্রেন ও মাথাব্যথা", "স্ট্রোক ও প্যারালাইসিস", "খিঁচুনি ও অবশ ভাব"],
    icon_name: "Brain",
  },
  dermatology: {
    en: "Dermatology",
    bn: "চর্মরোগ",
    symptoms_bn: "ত্বকের চুলকানি, অ্যালার্জি, দাউদ, একজিমা, সোরায়াসিস, চুল পড়া, যৌন রোগ",
    symptoms_en: "Skin itching, allergies, ringworm, eczema, psoriasis, hair fall, sexually transmitted infections",
    description_bn: "ত্বক, চুল, নখ ও অ্যালার্জির নানা দীর্ঘমেয়াদী ও তাৎক্ষণিক সমস্যার বিশেষজ্ঞ চিকিৎসা ও সমাধান।",
    description_en: "Specialist dermatological care for skin allergies, fungal infections, hair loss, and complex dermatoses.",
    common_concerns_bn: ["ত্বকে চুলকানি ও অ্যালার্জি", "চুল পড়া", "দাউদ ও একজিমা"],
    icon_name: "Sparkles",
  },
  orthopedics: {
    en: "Orthopaedics",
    bn: "অর্থোপেডিক",
    symptoms_bn: "হাড় ভাঙা, মচকানো, জয়েন্টে বা হাঁটুতে তীব্র ব্যথা, বাত, মেরুদণ্ড ও কোমরে ব্যথা",
    symptoms_en: "Bone fractures, sprains, severe joint or knee pain, arthritis, spinal and lower back pain",
    description_bn: "হাড়, জোড়, মাংসপেশি, লিগামেন্ট ও মেরুদণ্ডের সকল প্রকার ব্যথা ও আঘাতের আধুনিক চিকিৎসা।",
    description_en: "Advanced orthopedic care for bone fractures, joint problems, sports injuries, and spinal disorders.",
    common_concerns_bn: ["কোমরে ও পিঠে ব্যথা", "হাঁটু ও জয়েন্টে ব্যথা", "হাড় ভাঙা ও মচকানো"],
    icon_name: "Bone",
  },
  ophthalmology: {
    en: "Ophthalmology",
    bn: "চোখ",
    symptoms_bn: "চোখে ঝাপসা দেখা, চোখ লাল হওয়া বা পানি পড়া, ছানি, চোখের প্রেসার",
    symptoms_en: "Blurred vision, red or watery eyes, cataracts, glaucoma, eye pressure",
    description_bn: "দৃষ্টিশক্তির সমস্যা, চোখের ছানি, গ্লুকোমা ও চোখের সংক্রমণের বিশেষজ্ঞ পরীক্ষা ও চিকিৎসা।",
    description_en: "Comprehensive eye care including vision correction, cataract evaluation, glaucoma management, and optical health.",
    common_concerns_bn: ["চোখে ঝাপসা দেখা", "চোখ লাল ও পানি পড়া", "ছানি ও চোখের প্রেসার"],
    icon_name: "Eye",
  },
  psychiatry: {
    en: "Psychiatry",
    bn: "মানসিক রোগ",
    symptoms_bn: "অতিরিক্ত দুশ্চিন্তা, বিষণ্ণতা, ঘুমের সমস্যা, প্যানিক অ্যাটাক, মানসিক চাপ",
    symptoms_en: "Excessive anxiety, depression, insomnia, panic attacks, psychological stress",
    description_bn: "মানসিক স্বাস্থ্য, উদ্বেগ, বিষণ্ণতা এবং মানসিক ভারসাম্য রক্ষায় সহমর্মিতাপূর্ণ কাউন্সেলিং ও চিকিৎসা।",
    description_en: "Clinical psychiatric care, psychotherapeutic counseling, and management for mood and anxiety disorders.",
    common_concerns_bn: ["অতিরিক্ত দুশ্চিন্তা", "ঘুমের সমস্যা ও অনিদ্রা", "বিষণ্ণতা ও প্যানিক অ্যাটাক"],
    icon_name: "Brain",
  },
  surgery: {
    en: "General Surgery",
    bn: "সার্জারি",
    symptoms_bn: "অ্যাপেন্ডিসাইটিস, হার্নিয়া, পিত্তথলির পাথর, ফোঁড়া বা টিউমার, অপারেশন পরবর্তী যত্ন",
    symptoms_en: "Appendicitis, hernia, gallstones, abscess or lump, post-operative surgical consultation",
    description_bn: "সাধারণ শল্যচিকিৎসা, অপারেশন-পূর্ব মূল্যায়ন ও অপারেশন-পরবর্তী পরামর্শ সেবা।",
    description_en: "Consultation for general surgical conditions, pre-op assessment, and post-operative follow-up.",
    common_concerns_bn: ["হার্নিয়া ও পাথর", "ফোঁড়া বা টিউমার", "অপারেশন পরামর্শ"],
    icon_name: "Activity",
  },
};

/** Maps a real DB specialty row onto the enriched `Specialty` shape used by the guide. */
export function enrichSpecialty(row: RefSpecialty): Specialty {
  const guide = SPECIALTY_GUIDE_BY_SLUG[row.slug];
  return {
    id: row.id,
    slug: row.slug,
    en: row.name_en || guide?.en || row.slug,
    bn: row.name_bn || guide?.bn || row.name_en,
    symptoms_bn: guide?.symptoms_bn ?? row.name_bn,
    symptoms_en: guide?.symptoms_en ?? row.name_en,
    description_bn: guide?.description_bn ?? row.name_bn,
    description_en: guide?.description_en ?? row.name_en,
    common_concerns_bn: guide?.common_concerns_bn ?? [],
    icon_name: row.icon || guide?.icon_name || "Stethoscope",
  };
}
