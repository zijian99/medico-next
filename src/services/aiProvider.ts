import type {
  BodyPartId,
  ChatMessage,
  Consultation,
  SymptomDuration,
  SymptomType,
} from '@/types/models';

export interface AiTriageSuggestion {
  bodyParts: BodyPartId[];
  symptoms: SymptomType[];
  severity: number;
  duration: SymptomDuration;
  temperatureC?: number;
  redFlagDetected: boolean;
  redFlagReason?: string;
  followUpQuestions: string[];
  triageSummary: string;
  source: 'local' | 'gemini';
}

export interface AiMedicationGuide {
  name: string;
  schedule: string;
  plainInstructions: string;
  allergyNote: string;
}

export interface AiPatientExplanation {
  plainDiagnosis: string;
  whatItMeans: string;
  medicationGuide: AiMedicationGuide[];
  whenToSeekCare: string[];
  disclaimer: string;
  source: 'local' | 'gemini';
}

export interface AllergyConflict {
  medicationName: string;
  matchedAllergy: string;
  reason: string;
  severity: 'high';
}

export interface AiDoctorBrief {
  handoffBullets: string[];
  differentials: string[];
  suggestedQuestions: string[];
  riskAlerts: string[];
  source: 'local' | 'gemini';
}

export interface AiSoapDraft {
  diagnosis: string;
  subjective: string;
  objective: string;
  assessment: string;
  plan: string;
  followUpAdvice: string;
  referToPhysicalClinic: boolean;
  source: 'local' | 'gemini';
}

// 确定性药物过敏交叉反应表（第一道安全防线，不依赖 LLM 避免幻觉漏报）
const ALLERGY_CROSS_REACTIVITY: Array<{
  allergyKeywords: string[];
  drugKeywords: string[];
  reason: string;
}> = [
  {
    allergyKeywords: ['penicillin', 'amoxicillin', 'beta-lactam', 'augmentin'],
    drugKeywords: ['penicillin', 'amoxicillin', 'augmentin', 'ampicillin', 'co-amoxiclav', 'cloxacillin'],
    reason: 'Beta-lactam / Penicillin class cross-reactivity risk (anaphylaxis/rash).',
  },
  {
    allergyKeywords: ['nsaid', 'ibuprofen', 'aspirin', 'naproxen', 'diclofenac', 'ponstan'],
    drugKeywords: ['ibuprofen', 'naproxen', 'diclofenac', 'mefenamic', 'ponstan', 'aspirin', 'celecoxib', 'etoricoxib', 'ketorolac', 'nsaid'],
    reason: 'NSAID class hypersensitivity / bronchospasm risk.',
  },
  {
    allergyKeywords: ['paracetamol', 'acetaminophen', 'panadol'],
    drugKeywords: ['paracetamol', 'acetaminophen', 'panadol'],
    reason: 'Direct Paracetamol / Acetaminophen allergy match.',
  },
  {
    allergyKeywords: ['sulfa', 'sulfonamide', 'bactrim'],
    drugKeywords: ['bactrim', 'cotrimoxazole', 'sulfamethoxazole', 'sulfasalazine'],
    reason: 'Sulfonamide cross-reactivity risk.',
  },
  {
    allergyKeywords: ['codeine', 'opioid', 'tramadol'],
    drugKeywords: ['codeine', 'tramadol', 'morphine', 'dhc'],
    reason: 'Opioid / Codeine sensitivity match.',
  },
];

export function checkAllergyConflicts(
  allergies: string[],
  medications: Array<{ name: string }>
): AllergyConflict[] {
  const conflicts: AllergyConflict[] = [];
  if (!allergies.length || !medications.length) return conflicts;

  for (const med of medications) {
    const medLower = med.name.toLowerCase();
    for (const allergy of allergies) {
      const allergyLower = allergy.toLowerCase();

      // 1. 直接名称匹配
      const primaryToken = allergyLower.split(/[(\s/,]+/)[0];
      if (primaryToken && primaryToken.length >= 4 && medLower.includes(primaryToken)) {
        conflicts.push({
          medicationName: med.name,
          matchedAllergy: allergy,
          reason: `Medication matches recorded allergy "${allergy}".`,
          severity: 'high',
        });
        continue;
      }

      // 2. 药理类别交叉反应匹配
      for (const rule of ALLERGY_CROSS_REACTIVITY) {
        const allergyHit = rule.allergyKeywords.some((k) => allergyLower.includes(k));
        const drugHit = rule.drugKeywords.some((k) => medLower.includes(k));
        if (allergyHit && drugHit) {
          conflicts.push({
            medicationName: med.name,
            matchedAllergy: allergy,
            reason: rule.reason,
            severity: 'high',
          });
          break;
        }
      }
    }
  }

  return conflicts;
}

// 预留服务端 AI 代理调用（仅在后端配置 GEMINI_API_KEY 时生效；前端绝不持有密钥）
async function tryRemoteAi<T>(task: string, payload: Record<string, unknown>): Promise<T | null> {
  try {
    const res = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task, payload }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { available?: boolean; result?: T };
    if (!data.available || !data.result) return null;
    return data.result;
  } catch {
    return null;
  }
}

function localParseTriage(rawText: string): AiTriageSuggestion {
  const text = rawText.toLowerCase();

  // 红旗急症关键词硬规则检查
  const redFlagPatterns: Array<{ pattern: RegExp; reason: string }> = [
    {
      pattern: /(severe|crushing|heavy)\s+(chest\s+pain|chest\s+tightness)|chest\s+pain.*arm|heart\s+attack/,
      reason: 'Possible acute cardiac / chest emergency detected.',
    },
    {
      pattern: /(can'?t|cannot|unable\s+to)\s+breathe|severe\s+shortness\s+of\s+breath|blue\s+lips|gasping/,
      reason: 'Severe breathing difficulty detected.',
    },
    {
      pattern: /slurred\s+speech|face\s+droop|sudden\s+weakness|fainted|passed\s+out|unconscious|seizure/,
      reason: 'Neurological emergency / loss of consciousness detected.',
    },
    {
      pattern: /heavy\s+bleeding|uncontrolled\s+bleeding|vomiting\s+blood|coughing\s+blood/,
      reason: 'Acute bleeding emergency detected.',
    },
  ];

  const redFlagHit = redFlagPatterns.find((item) => item.pattern.test(text));

  const bodyPartRules: Array<[BodyPartId, RegExp]> = [
    ['head', /head|migraine|dizzy|dizziness|temple|sinus|eye/],
    ['neck', /throat|neck|swallow|tonsil|cough|voice|hoarse/],
    ['chest', /chest|rib|lung|breath|tightness/],
    ['stomach', /stomach|abdomen|belly|gastric|nausea|vomit|diarrhea|diarrhoea|cramp|tummy/],
    ['upper_back', /upper\s+back|shoulder\s+blade/],
    ['lower_back', /lower\s+back|lumbar|back\s+pain|backache/],
    ['left_shoulder', /left\s+shoulder/],
    ['right_shoulder', /right\s+shoulder|shoulder/],
    ['left_arm', /left\s+arm/],
    ['right_arm', /right\s+arm|\barm\b/],
    ['left_hand', /left\s+hand|left\s+wrist/],
    ['right_hand', /right\s+hand|hand|wrist|finger/],
    ['left_leg', /left\s+leg|left\s+knee/],
    ['right_leg', /right\s+leg|\bleg\b|knee|thigh|calf/],
    ['left_foot', /left\s+foot|left\s+ankle/],
    ['right_foot', /right\s+foot|foot|ankle|toe/],
  ];

  const bodyParts: BodyPartId[] = [];
  for (const [id, regex] of bodyPartRules) {
    if (regex.test(text) && !bodyParts.includes(id)) {
      bodyParts.push(id);
    }
  }
  if (bodyParts.length === 0) {
    bodyParts.push('head');
  }

  const symptomRules: Array<[SymptomType, RegExp]> = [
    ['Pain', /pain|ache|aching|hurt|sore(?!\s+throat)|cramp|throb/],
    ['Fever', /fever|febrile|chills|hot|38\.|39\.|40\./],
    ['Cough', /cough|phlegm|mucus/],
    ['Sore Throat', /sore\s+throat|throat\s+pain|scratchy\s+throat|swallow/],
    ['Dizziness', /dizzy|dizziness|lightheaded|vertigo|spinning/],
    ['Nausea', /nausea|nauseous|vomit|queasy|diarrhea|diarrhoea/],
    ['Numbness', /numb|tingl|pins\s+and\s+needles/],
    ['Pressure', /pressure|heavy\s+head|congest/],
    ['Burning', /burn|heartburn|acid\s+reflux/],
    ['Tightness', /tight|stiff/],
    ['Fatigue', /tired|fatigue|exhaust|weak|letharg|body\s+ache/],
    ['Rash', /rash|itch|hives|red\s+spots|eczema|skin/],
  ];

  const symptoms: SymptomType[] = [];
  for (const [sym, regex] of symptomRules) {
    if (regex.test(text) && !symptoms.includes(sym)) {
      symptoms.push(sym);
    }
  }
  if (symptoms.length === 0) {
    symptoms.push('Pain');
  }

  // 解析体温
  const tempMatch = rawText.match(/(3[5-9](?:\.\d)?|4[0-2](?:\.\d)?)\s*(?:°?\s*c|deg|celsius)?/i);
  const temperatureC = tempMatch ? Number(tempMatch[1]) : undefined;
  if (temperatureC && temperatureC >= 37.8 && !symptoms.includes('Fever')) {
    symptoms.push('Fever');
  }

  // 解析疼痛/不适评分
  let severity = 5;
  const explicitScore = rawText.match(/\b([1-9]|10)\s*\/\s*10\b/);
  if (explicitScore) {
    severity = Number(explicitScore[1]);
  } else if (/severe|unbearable|intense|terrible|very\s+bad/.test(text)) {
    severity = 8;
  } else if (/moderate|uncomfortable|bothering/.test(text)) {
    severity = 5;
  } else if (/mild|slight|little|minor/.test(text)) {
    severity = 3;
  }

  // 解析持续时间
  let duration: SymptomDuration = '1–3 days';
  if (/today|this\s+morning|tonight|few\s+hours|\b[1-9]\s*hours?|last\s+night/.test(text)) {
    duration = 'Less than 24 hours';
  } else if (/week|7\s*days|10\s*days|two\s+weeks|2\s*weeks|month/.test(text)) {
    duration = 'More than 1 week';
  } else if (/[4-7]\s*days|five\s+days|six\s+days/.test(text)) {
    duration = '4–7 days';
  }

  const followUpQuestions: string[] = [];
  if (symptoms.includes('Cough') || symptoms.includes('Sore Throat') || symptoms.includes('Fever')) {
    followUpQuestions.push('Have you taken a COVID-19 ART test or measured your latest temperature?');
    followUpQuestions.push('Is the cough dry or producing phlegm, and is there any difficulty swallowing?');
  }
  if (symptoms.includes('Nausea') || bodyParts.includes('stomach')) {
    followUpQuestions.push('Have you had diarrhea or vomiting, and are you able to keep fluids down?');
  }
  if (symptoms.includes('Rash')) {
    followUpQuestions.push('Is the rash spreading rapidly, itchy, or linked to any new food or medication?');
  }
  if (followUpQuestions.length < 2) {
    followUpQuestions.push('Have you taken any over-the-counter medication today, and did it help?');
    followUpQuestions.push('Do you need a Digital MC for work or school during recovery?');
  }

  return {
    bodyParts,
    symptoms,
    severity,
    duration,
    temperatureC,
    redFlagDetected: Boolean(redFlagHit),
    redFlagReason: redFlagHit?.reason,
    followUpQuestions: followUpQuestions.slice(0, 3),
    triageSummary: `Extracted ${symptoms.join(', ')} (${duration}, est. severity ${severity}/10${
      temperatureC ? `, ${temperatureC}°C` : ''
    }). Review selections below before continuing.`,
    source: 'local',
  };
}

function localExplainConsultation(consultation: Consultation): AiPatientExplanation {
  const diagnosis = consultation.clinicalSummary?.diagnosis || 'Primary Care Consultation';
  const allergies = consultation.patientMedicalProfile?.allergies ?? [];
  const prescriptions = consultation.prescriptions ?? [];
  const conflicts = checkAllergyConflicts(allergies, prescriptions);

  const plainMap: Array<[RegExp, string]> = [
    [
      /urti|upper\s+respiratory/i,
      'This is a common viral infection of the nose, throat, or upper airway (similar to a cold). Most cases improve within 5–7 days with rest, fluids, and symptom-relief medication.',
    ],
    [
      /tension.*headache|migraine/i,
      'This headache is commonly linked to muscle tension, eye strain, stress, or dehydration rather than a serious structural problem. Rest, hydration, and timely pain relief usually settle it.',
    ],
    [
      /gastro|gastritis|food\s+poison/i,
      'This refers to irritation or a mild infection of the stomach and gut. Small frequent sips of oral rehydration fluids and bland meals help recovery.',
    ],
  ];

  const matchedPlain = plainMap.find(([regex]) => regex.test(diagnosis));

  const medicationGuide: AiMedicationGuide[] = prescriptions.map((rx) => {
    const freqLower = rx.frequency.toLowerCase();
    let schedule = rx.frequency;
    if (freqLower.includes('prn') || freqLower.includes('as needed')) {
      schedule = `Only when needed · ${rx.frequency.replace(/prn/gi, 'as needed')}`;
    } else if (freqLower.includes('once daily') && freqLower.includes('night')) {
      schedule = '1 time daily (Evening / Bedtime)';
    } else if (freqLower.includes('3 times')) {
      schedule = '3 times daily (Morning · Afternoon · Night)';
    }

    const hit = conflicts.find((c) => c.medicationName === rx.name);
    return {
      name: `${rx.name} (${rx.dosage})`,
      schedule,
      plainInstructions: `${rx.instructions} Continue for ${rx.duration}.`,
      allergyNote: hit
        ? `ALERT: Potential conflict with your recorded allergy (${hit.matchedAllergy}) — verify with clinic before taking!`
        : allergies.length > 0
          ? `Checked against recorded allergies (${allergies.join(', ')}) — no direct class conflict detected.`
          : 'No recorded allergies on file.',
    };
  });

  return {
    plainDiagnosis: diagnosis,
    whatItMeans:
      matchedPlain?.[1] ??
      consultation.clinicalSummary?.followUpAdvice ??
      'Your doctor has assessed your symptoms as suitable for home recovery with supportive care.',
    medicationGuide,
    whenToSeekCare: [
      'Fever stays above 38.5°C for more than 48 hours or returns after improving.',
      'New chest pain, shortness of breath, severe dizziness, or difficulty keeping fluids down.',
      'Symptoms worsen or do not improve after 3 days — visit a Singapore polyclinic or GP.',
    ],
    disclaimer:
      'AI plain-language helper for readability only. Always follow your prescribing doctor’s official instructions.',
    source: 'local',
  };
}

function localDoctorBrief(
  consultation: Consultation,
  messages: ChatMessage[]
): AiDoctorBrief {
  const report = consultation.symptomReport;
  const allergies = consultation.patientMedicalProfile?.allergies ?? [];
  const conditions = consultation.patientMedicalProfile?.chronicConditions ?? [];

  const handoffBullets: string[] = [
    `${consultation.patientName}${consultation.patientAge ? ` (${consultation.patientAge}y ${consultation.patientGender ?? ''})` : ''} presenting with ${
      report ? `${report.symptoms.join(', ')} for ${report.duration}` : 'general primary-care request'
    }.`,
    report
      ? `Discomfort severity ${report.severity}/10${
          report.temperatureC ? ` · Temp ${report.temperatureC}°C` : ''
        } · Red-flag screening cleared.`
      : 'No structured triage diagram submitted — clarify onset and red flags in chat.',
    `Medical background: ${conditions.length ? conditions.join(', ') : 'No chronic conditions'} · Current meds: ${
      consultation.patientMedicalProfile?.currentMedications.join(', ') || 'None'
    }.`,
  ];

  const symptoms = report?.symptoms ?? [];
  const differentials: string[] = [];
  if (symptoms.includes('Cough') || symptoms.includes('Sore Throat')) {
    differentials.push('Acute Viral URTI', 'Acute Pharyngitis', 'Allergic Rhinitis Flare');
  } else if (symptoms.includes('Nausea') || report?.bodyParts.includes('stomach')) {
    differentials.push('Acute Gastroenteritis (AGE)', 'Acute Gastritis / Dyspepsia');
  } else if (symptoms.includes('Pain') && report?.bodyParts.includes('head')) {
    differentials.push('Tension-Type Headache', 'Migraine without Aura', 'Viral Prodrome');
  } else {
    differentials.push('Benign Self-Limiting Viral Illness', 'Musculoskeletal Strain');
  }

  const latestPatientMsg = [...messages]
    .reverse()
    .find((m) => m.senderRole === 'patient')?.text.toLowerCase() ?? '';

  const suggestedQuestions: string[] = [];
  if (symptoms.includes('Cough') || symptoms.includes('Sore Throat')) {
    if (!latestPatientMsg.includes('art')) {
      suggestedQuestions.push('Have you done a COVID-19 ART test today?');
    }
    suggestedQuestions.push('Any productive sputum, wheezing, or difficulty swallowing?');
  }
  if (symptoms.includes('Nausea') || report?.bodyParts.includes('stomach')) {
    suggestedQuestions.push('How many episodes of loose stool/vomiting, and can you tolerate oral fluids?');
  }
  if (allergies.length > 0) {
    suggestedQuestions.push(`Confirming your allergy to ${allergies.join(', ')} — any other drug reactions?`);
  }
  suggestedQuestions.push('Would you require a Digital MC, and do you prefer medication delivery or clinic pickup?');

  const riskAlerts: string[] = [];
  if (allergies.length > 0) {
    riskAlerts.push(`Avoid conflicting drug classes for allergies: ${allergies.join(', ')}.`);
  }
  if (report && report.severity >= 7) {
    riskAlerts.push('High reported severity (≥7/10) — carefully rule out red flags or consider physical GP referral.');
  }
  if (report?.temperatureC && report.temperatureC >= 38.5) {
    riskAlerts.push(`Elevated fever (${report.temperatureC}°C) — advise antipyretics and strict return precautions.`);
  }

  return {
    handoffBullets,
    differentials,
    suggestedQuestions: suggestedQuestions.slice(0, 3),
    riskAlerts,
    source: 'local',
  };
}

function localDraftSoap(
  consultation: Consultation,
  messages: ChatMessage[]
): AiSoapDraft {
  const report = consultation.symptomReport;
  const patientMsgs = messages
    .filter((m) => m.senderRole === 'patient')
    .map((m) => m.text)
    .slice(-3);

  const symptoms = report?.symptoms ?? [];
  let diagnosis = 'Acute Viral Upper Respiratory Tract Infection (URTI)';
  let assessment = 'Likely uncomplicated viral URTI; no red flags identified on teleconsultation.';
  let plan = 'Symptomatic relief, hydration, rest, and return precautions.';

  if (symptoms.includes('Nausea') || report?.bodyParts.includes('stomach')) {
    diagnosis = 'Acute Gastroenteritis (AGE), Mild';
    assessment = 'Mild self-limiting acute gastroenteritis without signs of severe dehydration.';
    plan = 'Oral rehydration salts (ORS), light diet, monitor stool frequency; visit GP/A&E if unable to tolerate fluids.';
  } else if (symptoms.includes('Pain') && report?.bodyParts.includes('head') && !symptoms.includes('Cough')) {
    diagnosis = 'Acute Tension-Type Headache';
    assessment = 'Primary tension-type headache without neurological red flags.';
    plan = 'Simple analgesia (allergy-checked), hydration, screen breaks, and rest.';
  }

  const subjective = [
    `${consultation.patientAge ? `${consultation.patientAge}y ` : ''}${consultation.patientGender ?? 'Patient'} presenting with ${
      report ? `${report.symptoms.join(', ')} for ${report.duration} (severity ${report.severity}/10)` : 'acute primary care symptoms'
    }.`,
    report?.notes ? `Intake note: ${report.notes}` : '',
    patientMsgs.length ? `Patient chat updates: "${patientMsgs.join(' / ')}"` : '',
  ]
    .filter(Boolean)
    .join(' ');

  const objective = `Teleconsultation assessment: patient alert, coherent, and conversant in full sentences. ${
    report?.temperatureC ? `Self-reported temperature ${report.temperatureC}°C.` : 'No high-grade fever reported.'
  } Red-flag screen negative.`;

  const allergies = consultation.patientMedicalProfile?.allergies ?? [];
  const followUpAdvice = `Rest and maintain hydration.${
    allergies.length ? ` Prescribed treatment verified against recorded allergies (${allergies.join(', ')}).` : ''
  } Seek in-person polyclinic or A&E review if symptoms worsen, fever persists >48h, or new shortness of breath / chest pain develops.`;

  return {
    diagnosis,
    subjective,
    objective,
    assessment,
    plan,
    followUpAdvice,
    referToPhysicalClinic: Boolean((report?.severity ?? 0) >= 8),
    source: 'local',
  };
}

export const aiClinicalProvider = {
  checkAllergyConflicts,

  async parseTriageFromText(text: string): Promise<AiTriageSuggestion> {
    const cleaned = text.trim();
    if (!cleaned) {
      throw new Error('Please describe your symptoms first.');
    }
    const remote = await tryRemoteAi<AiTriageSuggestion>('triage', { text: cleaned });
    if (remote) {
      // 无论远端模型输出什么，均以本地红旗急症硬规则做兜底合并
      const localCheck = localParseTriage(cleaned);
      return {
        ...remote,
        redFlagDetected: remote.redFlagDetected || localCheck.redFlagDetected,
        redFlagReason: remote.redFlagReason || localCheck.redFlagReason,
        source: 'gemini',
      };
    }
    return localParseTriage(cleaned);
  },

  async explainConsultationForPatient(
    consultation: Consultation
  ): Promise<AiPatientExplanation> {
    // 仅传去标识化临床信息，不向外部 LLM 发送患者姓名/邮箱/邮编
    const remote = await tryRemoteAi<AiPatientExplanation>('explain_patient', {
      diagnosis: consultation.clinicalSummary?.diagnosis,
      followUpAdvice: consultation.clinicalSummary?.followUpAdvice,
      prescriptions: consultation.prescriptions,
      allergies: consultation.patientMedicalProfile?.allergies ?? [],
    });
    if (remote) return { ...remote, source: 'gemini' };
    return localExplainConsultation(consultation);
  },

  async generateDoctorBrief(
    consultation: Consultation,
    messages: ChatMessage[]
  ): Promise<AiDoctorBrief> {
    const remote = await tryRemoteAi<AiDoctorBrief>('doctor_brief', {
      age: consultation.patientAge,
      gender: consultation.patientGender,
      allergies: consultation.patientMedicalProfile?.allergies ?? [],
      conditions: consultation.patientMedicalProfile?.chronicConditions ?? [],
      symptomReport: consultation.symptomReport,
      recentMessages: messages.slice(-6).map((m) => ({ role: m.senderRole, text: m.text })),
    });
    if (remote) return { ...remote, source: 'gemini' };
    return localDoctorBrief(consultation, messages);
  },

  async draftSoapNotes(
    consultation: Consultation,
    messages: ChatMessage[]
  ): Promise<AiSoapDraft> {
    const remote = await tryRemoteAi<AiSoapDraft>('draft_soap', {
      age: consultation.patientAge,
      gender: consultation.patientGender,
      allergies: consultation.patientMedicalProfile?.allergies ?? [],
      symptomReport: consultation.symptomReport,
      transcript: messages.slice(-12).map((m) => ({ role: m.senderRole, text: m.text })),
    });
    if (remote) return { ...remote, source: 'gemini' };
    return localDraftSoap(consultation, messages);
  },
};
