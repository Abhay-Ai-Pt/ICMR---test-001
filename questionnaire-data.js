// ICMR STS Questionnaire Data — Updated from Questionnaire.docx
// Encrypted Credential Vault & Questionnaire Definitions

function _getVaultKeyBytes() {
  const parts = [
    [73, 67, 77, 82, 35, 83, 84, 83, 36, 50, 48, 50, 54, 33],
    [86, 97, 117, 108, 116, 75, 101, 121, 42, 57, 57, 95],
    [65, 98, 104, 97, 121, 95, 83, 101, 99, 117, 114, 101]
  ];
  const out = [];
  for (const p of parts) {
    for (const b of p) out.push(b);
  }
  return out;
}

function _rc4Bytes(dataBytes, keyBytes) {
  const S = new Uint8Array(256);
  for (let i = 0; i < 256; i++) S[i] = i;
  let j = 0;
  for (let i = 0; i < 256; i++) {
    j = (j + S[i] + keyBytes[i % keyBytes.length]) & 0xff;
    const t = S[i]; S[i] = S[j]; S[j] = t;
  }
  let i = 0;
  j = 0;
  const out = new Uint8Array(dataBytes.length);
  for (let idx = 0; idx < dataBytes.length; idx++) {
    i = (i + 1) & 0xff;
    j = (j + S[i]) & 0xff;
    const t = S[i]; S[i] = S[j]; S[j] = t;
    const k = S[(S[i] + S[j]) & 0xff];
    out[idx] = dataBytes[idx] ^ k;
  }
  return out;
}

function _icmrEncryptVault(plainStr) {
  const bytes = new TextEncoder().encode(plainStr);
  const enc = _rc4Bytes(bytes, _getVaultKeyBytes());
  let bin = '';
  for (let i = 0; i < enc.length; i++) bin += String.fromCharCode(enc[i]);
  return typeof btoa === 'function' ? btoa(bin) : Buffer.from(bin, 'binary').toString('base64');
}

function _icmrDecryptVault(b64Str) {
  const binStr = typeof atob === 'function' ? atob(b64Str) : Buffer.from(b64Str, 'base64').toString('binary');
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
  const dec = _rc4Bytes(bytes, _getVaultKeyBytes());
  return new TextDecoder().decode(dec);
}

function _icmrAuthHash(code, password) {
  const s = 'ICMR_STS_2026::' + String(code).trim().toUpperCase() + '::' + String(password).trim() + '::v1';
  const seeds = new Uint32Array([0x811c9dc5, 0x9e3779b9, 0x85ebca6b, 0xc2b2ae35]);
  const primes = new Uint32Array([0x01000193, 0x165667b1, 0x27d4eb2d, 0x045d9f3b]);
  for (let r = 0; r < 64; r++) {
    for (let idx = 0; idx < s.length; idx++) {
      const c = (s.charCodeAt(idx) + r * 17 + idx * 31) >>> 0;
      for (let lane = 0; lane < 4; lane++) {
        let h = (seeds[lane] ^ ((c + lane * 53) >>> 0)) >>> 0;
        h = Math.imul(h, primes[lane]) >>> 0;
        h = (((h << 13) | (h >>> 19)) ^ seeds[(lane + 1) & 3]) >>> 0;
        seeds[lane] = h;
      }
    }
  }
  return Array.from(seeds).map(x => x.toString(16).padStart(8, '0')).join('');
}

const _ENC_CRED_VAULT = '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';
const CREDENTIALS = JSON.parse(_icmrDecryptVault(_ENC_CRED_VAULT));
const INVIGILATOR_AUTH = CREDENTIALS;

function verifyInvigilatorPassword(code, pass) {
  const userCred = CREDENTIALS[String(code).trim().toUpperCase()];
  if (!userCred) return false;
  if (userCred.authHash) {
    return _icmrAuthHash(code, pass) === userCred.authHash;
  }
  return pass === (userCred.password || userCred.pass);
}

const QUESTIONS = [
  // === PRE-SCREENING ===
  {
    id: 'PS0', section: 'PS', sectionTitle: 'Pre-Screening — Eligibility Check',
    text: 'Is the participant eligible for the study?',
    instruction: 'Criteria: (1) Not currently pregnant, (2) Aged 18–65 years, (3) No other member from this household already enrolled. Pre-screening questions are only asked if "Not Eligible" is ticked.',
    type: 'single', required: true,
    options: [
      { value: 'Eligible', label: 'Eligible — Proceed to Questionnaire', hint: 'Meets all criteria (Age 18–65, not pregnant, first in household)' },
      { value: 'Not Eligible', label: 'Not Eligible — Ask Pre-Screening Questions', hint: 'Tick only if participant does not meet eligibility criteria' }
    ]
  },
  {
    id: 'PS1', section: 'PS', sectionTitle: 'Pre-Screening',
    text: 'Is the participant currently pregnant?',
    instruction: 'Complete BEFORE Q1. If criteria are not met, exclude.',
    type: 'single', required: true,
    conditions: [{ qId: 'PS0', op: 'eq', val: 'Not Eligible' }],
    excludeIf: 'Yes',
    options: [
      { value: 'Yes', label: 'Yes — thank and exclude' },
      { value: 'No', label: 'No — continue' }
    ]
  },
  {
    id: 'PS2', section: 'PS', sectionTitle: 'Pre-Screening',
    text: 'Is the participant aged 18–65 years?',
    type: 'single', required: true,
    conditions: [{ qId: 'PS0', op: 'eq', val: 'Not Eligible' }],
    excludeIf: 'No',
    options: [
      { value: 'Yes', label: 'Yes — continue' },
      { value: 'No', label: 'No (<18 or >65) — thank and exclude' }
    ]
  },
  {
    id: 'PS3', section: 'PS', sectionTitle: 'Pre-Screening',
    text: 'Is there already an enrolled participant from this household?',
    instruction: 'Applies when persons from different occupational groups are pre-selected.',
    type: 'single', required: true,
    conditions: [{ qId: 'PS0', op: 'eq', val: 'Not Eligible' }],
    excludeIf: 'Yes',
    options: [
      { value: 'Yes', label: 'Yes — thank and exclude' },
      { value: 'No', label: 'No — continue' }
    ]
  },

  // === SECTION A — Sociodemographic and Occupational Profile ===
  {
    id: 'Q1', section: 'A', sectionTitle: 'Section A — Sociodemographic & Occupational Profile',
    text: 'Age (in completed years):',
    instruction: 'Eligible: 18–65 years only',
    type: 'number', required: true,
    validation: { min: 18, max: 65 },
    placeholder: 'Enter age (18-65)'
  },
  {
    id: 'Q2', section: 'A', sectionTitle: 'Section A — Sociodemographic & Occupational Profile',
    text: 'Gender:',
    type: 'single', required: true,
    options: [
      { value: 'Male', label: 'Male' },
      { value: 'Female', label: 'Female' },
      { value: 'Other', label: 'Other' }
    ]
  },
  {
    id: 'Q3', section: 'A', sectionTitle: 'Section A — Sociodemographic & Occupational Profile',
    text: 'Highest educational qualification:',
    type: 'single', required: true,
    options: [
      { value: 'No formal education', label: 'No formal education' },
      { value: 'Primary', label: 'Primary (up to Class 5)' },
      { value: 'Secondary', label: 'Secondary (Class 6–10)' },
      { value: 'Higher Secondary', label: 'Higher Secondary (Class 11–12)' },
      { value: 'Graduate or above', label: 'Graduate or above' }
    ]
  },
  {
    id: 'Q4', section: 'A', sectionTitle: 'Section A — Sociodemographic & Occupational Profile',
    text: 'Approximate distance from your home to the nearest government healthcare facility:',
    type: 'single', required: true,
    options: [
      { value: '<5 km', label: 'Less than 5 km' },
      { value: '5-15 km', label: '5–15 km' },
      { value: '16-30 km', label: '16–30 km' },
      { value: '>30 km', label: 'More than 30 km' }
    ]
  },
  {
    id: 'Q4a', section: 'A', sectionTitle: 'Section A — Sociodemographic & Occupational Profile',
    text: 'When you need medical treatment, where do you USUALLY go first?',
    type: 'single', required: true,
    options: [
      { value: 'PHC/Sub-centre', label: 'Primary Health Centre (PHC) / Sub-centre' },
      { value: 'CHC/Rural Hospital', label: 'Community Health Centre (CHC) / Rural Hospital' },
      { value: 'District Hospital/GMC', label: 'District Hospital / Government Medical College' },
      { value: 'Private doctor/Clinic', label: 'Private doctor / Clinic' },
      { value: 'Pharmacy/Chemist', label: 'Directly to Pharmacy / chemist counter' },
      { value: 'Informal practitioner', label: 'Informal / unqualified local practitioner' },
      { value: 'Manage at home', label: 'I usually manage at home without visiting anyone' }
    ]
  },
  {
    id: 'Q4b', section: 'A', sectionTitle: 'Section A — Sociodemographic & Occupational Profile',
    text: 'When did you last visit a doctor or healthcare facility?',
    type: 'single', required: true,
    options: [
      { value: 'Within 1 month', label: 'Within last 1 month' },
      { value: '1-3 months', label: '1–3 months ago' },
      { value: '3-6 months', label: '3–6 months ago' },
      { value: '>6 months', label: 'More than 6 months ago' }
    ]
  },
  {
    id: 'Q5', section: 'A', sectionTitle: 'Section A — Sociodemographic & Occupational Profile',
    text: 'What is your PRIMARY occupation? (Select ONE only)',
    instruction: 'Occupational overlap: classify by the activity contributing the largest share of household income in the preceding 3 months, even if that share is below 50%.',
    type: 'single', required: true,
    options: [
      { value: 'Agri wage labourer', label: 'Agricultural wage labourer — landless, paid per day (sugarcane cutter, farm helper, harvester)' },
      { value: 'Cultivator/Farmer', label: 'Cultivator / Farmer — own or leased land, seasonal income (crop, dairy, horticulture)' },
      { value: 'Informal daily-wage', label: 'Informal daily-wage worker — non-farm, daily paid (construction, vendor, loader, contract factory)' },
      { value: 'Salaried professional', label: 'Salaried professional — monthly salary (permanent factory, government, private sector, teacher)' }
    ]
  },
  {
    id: 'Q6a', section: 'A', sectionTitle: 'Section A — Sociodemographic & Occupational Profile',
    text: 'Total number of people currently living in your household (including yourself):',
    type: 'number', required: true,
    validation: { min: 1, max: 30 },
    placeholder: 'Enter household size'
  },
  {
    id: 'Q6b', section: 'A', sectionTitle: 'Section A — Sociodemographic & Occupational Profile',
    text: 'Total monthly household income from ALL earning members combined (in ₹):',
    instruction: 'If income varies by season, ask participant to estimate average monthly income over the past 3 months.',
    type: 'number', required: true,
    validation: { min: 0, max: 10000000 },
    placeholder: 'Enter total monthly income in ₹'
  },
  {
    id: 'Q6_SES', section: 'A', sectionTitle: 'Section A — Sociodemographic & Occupational Profile',
    text: 'B.G. Prasad SES Classification',
    instruction: 'Auto-calculated from PCMI = Q6b ÷ Q6a. Apply CPI-IW value current at time of data collection.',
    type: 'display_ses', required: false
  },
  {
    id: 'Q6c', section: 'A', sectionTitle: 'Section A — Sociodemographic & Occupational Profile',
    text: 'Do you currently have any antibiotics at home?',
    instruction: 'Ask participant to locate their medicine box or storage shelf now and keep it accessible for the rest of the interview.',
    type: 'single', required: true,
    options: [
      { value: 'Yes - leftover prescribed', label: 'Yes — leftover from a previous prescription' },
      { value: 'Yes - bought without Rx', label: 'Yes — bought without a prescription' },
      { value: 'No', label: 'No' }
    ]
  },
  {
    id: 'Q7', section: 'A', sectionTitle: 'Section A — Sociodemographic & Occupational Profile',
    text: 'Do you have fixed work timings that make it difficult to visit a health facility during its working hours?',
    type: 'single', required: true,
    options: [
      { value: 'Yes', label: 'Yes — my work timings make it difficult to visit a health facility' },
      { value: 'No', label: 'No — I can visit a health facility during working hours' },
      { value: 'Not applicable', label: 'Not applicable — I set my own work schedule' }
    ]
  },

  // === SECTION B — Antibiotic Use History ===
  {
    id: 'Q8a', section: 'B', sectionTitle: 'Section B — Antibiotic Use History',
    text: 'How often have you developed infections requiring treatment in the past 3 months?',
    instruction: 'Before asking, explain: "Antibiotics are medicines used to treat bacterial infections such as Azithromycin (Azee), Amoxicillin, Ciprofloxacin (Ciplox), or Metronidazole (Flagyl). They are different from pain or fever medicines like Crocin or Combiflam." Show antibiotic packaging examples if available.',
    type: 'single', required: true,
    options: [
      { value: 'Never or very rarely', label: 'Never or very rarely (once or less)' },
      { value: 'Occasionally', label: 'Occasionally (2–3 times)' },
      { value: 'Frequently', label: 'Frequently (more than 3 times)' }
    ]
  },
  {
    id: 'Q8b', section: 'B', sectionTitle: 'Section B — Antibiotic Use History',
    text: 'How many times have you taken antibiotics in the past 3 months?',
    instruction: 'If NEVER → Skip to SECTION E (Q15). Sections B, C, and D do not apply.',
    type: 'single', required: true,
    options: [
      { value: 'Never', label: 'Never', hint: 'If NEVER → Skip to Section E (Q15). Sections B, C, D do not apply.' },
      { value: 'Once', label: 'Once' },
      { value: 'Twice', label: 'Twice' },
      { value: 'Three or more', label: 'Three or more times' }
    ]
  },
  {
    id: 'Q8c', section: 'B', sectionTitle: 'Section B — Antibiotic Use History',
    text: 'For these antibiotic episodes — were they prescribed by a qualified doctor?',
    instruction: 'Qualified doctor = registered allopathic doctor. A pharmacist or chemist recommending medicine does NOT count as a prescription.',
    type: 'single', required: true,
    conditions: [{ qId: 'Q8b', op: 'neq', val: 'Never' }],
    options: [
      { value: 'All prescribed', label: 'All were prescribed by a qualified doctor', hint: '→ Continue to Q9, then skip to Section D' },
      { value: 'Some prescribed', label: 'Some prescribed, some taken on my own', hint: '→ Continue to Q9' },
      { value: 'All self-medicated', label: 'All were taken on my own without prescription', hint: '→ Continue to Q9' }
    ]
  },
  {
    id: 'Q8d', section: 'B', sectionTitle: 'Section B — Antibiotic Use History',
    text: 'Can you show a prescription slip, antibiotic packaging, or pharmacy bill?',
    instruction: 'Optional — do not insist. Refer to medicine box located at Q6c.',
    type: 'single', required: false,
    conditions: [{ qId: 'Q8b', op: 'neq', val: 'Never' }],
    options: [
      { value: 'Verified', label: 'Yes — shown and verified' },
      { value: 'Unclear', label: 'Shown but name / details unclear' },
      { value: 'Not available', label: 'No — not available' }
    ]
  },
  {
    id: 'Q9', section: 'B', sectionTitle: 'Section B — Antibiotic Use History',
    text: 'What illness or symptom(s) did you take antibiotics for? (Select all that apply)',
    instruction: 'For your last 2–3 antibiotic episodes combined — both prescribed AND self-medicated.',
    type: 'multi', required: true,
    conditions: [{ qId: 'Q8b', op: 'neq', val: 'Never' }],
    hasOther: true,
    options: [
      { value: 'Fever / body ache', label: 'Fever / body ache' },
      { value: 'Suspected typhoid', label: 'Suspected typhoid / prolonged or high fever' },
      { value: 'Cough / cold / sore throat', label: 'Cough / cold / sore throat' },
      { value: 'Diarrhoea / stomach infection', label: 'Diarrhoea / stomach infection' },
      { value: 'UTI', label: 'Urinary tract infection (burning during urination)' },
      { value: 'Skin infection', label: 'Skin infection / wound / cut' },
      { value: 'Toothache', label: 'Toothache / dental / mouth infection' },
      { value: 'Eye/ear infection', label: 'Eye infection / ear infection' }
    ]
  },
  {
    id: 'Q9a', section: 'B', sectionTitle: 'Section B — Antibiotic Use History',
    text: 'Do you remember the name of the antibiotic, or can you show the packaging?',
    instruction: 'Most recent episode only. Optional — use symptom from Q9 to guide recall (e.g., for URTI probe for Azee/Azithromycin; for UTI probe for Ciplox/Ciprofloxacin).',
    type: 'single', required: false,
    conditions: [{ qId: 'Q8b', op: 'neq', val: 'Never' }],
    options: [
      { value: 'Yes', label: 'Yes — name / brand recalled or shown' },
      { value: 'Uncertain', label: 'Uncertain / partially recalls' },
      { value: 'No', label: 'No, cannot recall' }
    ]
  },
  {
    id: 'Q9a_class', section: 'B', sectionTitle: 'Section B — Antibiotic Use History',
    text: 'Classify the antibiotic using best available information:',
    instruction: 'Interviewer to classify based on name/packaging from Q9a.',
    type: 'single', required: false,
    conditions: [
      { qId: 'Q8b', op: 'neq', val: 'Never' },
      { qId: 'Q9a', op: 'neq', val: 'No' }
    ],
    options: [
      { value: 'Penicillins', label: 'Penicillins (amoxicillin, amoxicillin-clavulanate)' },
      { value: 'Macrolides', label: 'Macrolides (azithromycin, clarithromycin)' },
      { value: 'Fluoroquinolones', label: 'Fluoroquinolones (ciprofloxacin, norfloxacin)' },
      { value: 'Nitroimidazoles', label: 'Nitroimidazoles (metronidazole, tinidazole)' },
      { value: 'Cephalosporins', label: 'Cephalosporins (cefixime, cefpodoxime)' },
      { value: 'Sulphonamides', label: 'Sulphonamides (cotrimoxazole)' },
      { value: 'Tetracyclines', label: 'Tetracyclines (doxycycline)' },
      { value: 'Unable to classify', label: 'Unable to classify' }
    ],
    hasOther: true
  },

  // === SECTION C — Self-Medication Practices ===
  {
    id: 'Q10', section: 'C', sectionTitle: 'Section C — Self-Medication Practices',
    text: 'Who advised or influenced your decision to take the antibiotic without a prescription? (Select all that apply)',
    instruction: 'Ask Q10–Q12 ONLY if Q8c shows any self-medicated (unprescribed) episodes. Most recent episode.',
    type: 'multi', required: true, hasOther: true,
    conditions: [
      { qId: 'Q8b', op: 'neq', val: 'Never' },
      { qId: 'Q8c', op: 'neq', val: 'All prescribed' }
    ],
    options: [
      { value: 'Pharmacist', label: 'Pharmacist / chemist at the shop' },
      { value: 'Family/friend', label: 'Family member / friend / neighbour' },
      { value: 'ASHA/ANM', label: 'ASHA / community health worker / ANM' },
      { value: 'Own experience', label: 'Decided on my own based on past experience' },
      { value: 'Internet/AI', label: 'Internet / Google / ChatGPT or other AI tool' },
      { value: 'WhatsApp/social media', label: 'WhatsApp message / social media group recommendation' },
      { value: 'Local practitioner', label: 'Local / informal practitioner' }
    ]
  },
  {
    id: 'Q11', section: 'C', sectionTitle: 'Section C — Self-Medication Practices',
    text: 'Where did you obtain the antibiotic? (Select all that apply)',
    type: 'multi', required: true, hasOther: true,
    conditions: [
      { qId: 'Q8b', op: 'neq', val: 'Never' },
      { qId: 'Q8c', op: 'neq', val: 'All prescribed' }
    ],
    options: [
      { value: 'Pharmacy without Rx', label: 'Bought directly from pharmacy without prescription' },
      { value: 'Leftover', label: 'Used leftover antibiotics from a previous course' },
      { value: 'Borrowed', label: 'Borrowed from family member / friend / neighbour' },
      { value: 'Injection by compounder', label: 'Given as injection by local compounder / practitioner (without prescription)' },
      { value: 'Ordered online', label: 'Ordered online (PharmEasy, 1mg, etc.)' }
    ]
  },
  {
    id: 'Q12', section: 'C', sectionTitle: 'Section C — Self-Medication Practices',
    text: 'What was the MAIN reason you did NOT consult a doctor first? (Select up to 3)',
    type: 'multi', required: true, hasOther: true, maxSelect: 3,
    conditions: [
      { qId: 'Q8b', op: 'neq', val: 'Never' },
      { qId: 'Q8c', op: 'neq', val: 'All prescribed' }
    ],
    options: [
      { value: 'Fear of losing wages', label: 'Fear of losing daily wages / income by taking time off work' },
      { value: 'Work timings difficult', label: 'Work timings made it difficult to visit a health facility' },
      { value: 'Peak work period', label: 'Peak work period (harvest / exams / year-end deadlines) — could not leave work' },
      { value: 'Too exhausted', label: 'Too exhausted after physical work to travel to a health facility' },
      { value: 'Facility too far', label: 'Health facility too far from home' },
      { value: 'Too expensive', label: 'Consultation and medicines too expensive' },
      { value: 'Long waiting', label: 'Long waiting time at health facility' },
      { value: 'Felt minor', label: 'Condition felt minor — did not seem necessary' },
      { value: 'Previous success', label: 'Previous successful experience with the same antibiotic' }
    ]
  },

  // === SECTION D — Antibiotic Course Adherence ===
  {
    id: 'Q13', section: 'D', sectionTitle: 'Section D — Antibiotic Course Adherence',
    text: 'Did you complete the full antibiotic course?',
    instruction: 'For prescribed episodes: "completing the full course" means finishing what the doctor directed. For self-medicated episodes: "completing the full course" means finishing the duration the participant intended when they started.',
    type: 'single', required: true,
    conditions: [{ qId: 'Q8b', op: 'neq', val: 'Never' }],
    options: [
      { value: 'Yes', label: 'Yes — completed the full course', hint: '→ Skip to Section E (Q15)' },
      { value: 'No', label: 'No — stopped before finishing', hint: '→ Continue to Q14' },
      { value: 'Dont know', label: "Don't know / Not sure", hint: 'Treated as non-adherent for analysis → Continue to Q14' }
    ]
  },
  {
    id: 'Q14', section: 'D', sectionTitle: 'Section D — Antibiotic Course Adherence',
    text: 'Why did you stop the antibiotic before completing the full course? (Select all that apply)',
    type: 'multi', required: true, hasOther: true,
    conditions: [
      { qId: 'Q8b', op: 'neq', val: 'Never' },
      { qId: 'Q13', op: 'neq', val: 'Yes' }
    ],
    options: [
      { value: 'Felt better', label: 'Felt better — symptoms improved' },
      { value: 'Return to work', label: 'Had to return to work — no time to collect remaining medicines' },
      { value: 'Could not afford', label: 'Could not afford to buy remaining medicines' },
      { value: 'Forgot', label: 'Forgot to take the remaining doses' },
      { value: 'Side effects', label: 'Experienced side effects (nausea, stomach upset, rash, etc.)' },
      { value: 'Medicine finished', label: 'Medicine finished / ran out — could not find at pharmacy' },
      { value: 'Told to stop', label: 'Was told by someone that stopping was sufficient' }
    ]
  },

  // === SECTION E — Healthcare Access Barriers ===
  {
    id: 'Q15', section: 'E', sectionTitle: 'Section E — Healthcare Access Barriers',
    text: 'How much total time does ONE complete visit to a doctor or health facility typically take? (Including travel, waiting, and consultation)',
    instruction: 'Answer based on your usual situation for accessing healthcare.',
    type: 'single', required: true,
    options: [
      { value: '<2 hours', label: 'Less than 2 hours' },
      { value: '2-4 hours', label: '2–4 hours (approximately half a day)' },
      { value: '>4 hours', label: 'More than 4 hours (full day)' }
    ]
  },
  {
    id: 'Q16', section: 'E', sectionTitle: 'Section E — Healthcare Access Barriers',
    text: 'When you take time off work to visit a doctor or health facility, do you lose income?',
    type: 'single', required: true,
    options: [
      { value: 'Full day wages', label: 'Yes — I lose a full day\'s wages or income' },
      { value: 'Partial income', label: 'Yes — I lose partial income' },
      { value: 'Paid leave', label: 'No — my employer provides paid medical leave / salary continues' },
      { value: 'Not applicable', label: 'Not applicable — I have no regular income / I am not currently employed' }
    ]
  },
  {
    id: 'Q17', section: 'E', sectionTitle: 'Section E — Healthcare Access Barriers',
    text: 'Approximately how much does ONE complete visit to a doctor or health facility cost you in total? (Travel + consultation + medicines, in ₹)',
    type: 'single', required: true,
    options: [
      { value: '<200', label: 'Less than ₹200' },
      { value: '200-500', label: '₹200 – ₹500' },
      { value: '501-1000', label: '₹501 – ₹1,000' },
      { value: '>1000', label: 'More than ₹1,000' }
    ]
  },
  {
    id: 'Q18', section: 'E', sectionTitle: 'Section E — Healthcare Access Barriers',
    text: 'During your BUSIEST work period (harvest / year-end deadlines / peak construction / exam period) — is it harder to visit a doctor or health facility?',
    type: 'single', required: true,
    options: [
      { value: 'Very difficult', label: 'Yes — very difficult during my busiest work period' },
      { value: 'Somewhat difficult', label: 'Somewhat difficult' },
      { value: 'Can manage', label: 'No — I can manage to go even during busy periods' },
      { value: 'Not applicable', label: 'Not applicable — my work does not have predictable busy periods' }
    ]
  },

  // === SECTION F — Antibiotic Knowledge Score ===
  {
    id: 'QK1', section: 'F', sectionTitle: 'Section F — Antibiotic Knowledge Score',
    text: 'Antibiotics are effective for treating viral infections like the common cold and flu.',
    instruction: 'Read each statement aloud. Ask: TRUE, FALSE, or DON\'T KNOW. There are no right or wrong answers.',
    type: 'single', required: true, correctAnswer: 'False',
    options: [
      { value: 'True', label: 'True' },
      { value: 'False', label: 'False' },
      { value: 'Dont know', label: "Don't Know" }
    ]
  },
  {
    id: 'QK2', section: 'F', sectionTitle: 'Section F — Antibiotic Knowledge Score',
    text: 'Even if you feel better, you should complete the full course of antibiotics as prescribed.',
    instruction: 'Read aloud. Ask: TRUE, FALSE, or DON\'T KNOW.',
    type: 'single', required: true, correctAnswer: 'True',
    options: [
      { value: 'True', label: 'True' },
      { value: 'False', label: 'False' },
      { value: 'Dont know', label: "Don't Know" }
    ]
  },
  {
    id: 'QK3', section: 'F', sectionTitle: 'Section F — Antibiotic Knowledge Score',
    text: 'Taking antibiotics when not needed can make bacteria resistant and harder to treat in the future.',
    instruction: 'Read aloud. Ask: TRUE, FALSE, or DON\'T KNOW.',
    type: 'single', required: true, correctAnswer: 'True',
    options: [
      { value: 'True', label: 'True' },
      { value: 'False', label: 'False' },
      { value: 'Dont know', label: "Don't Know" }
    ]
  },
  {
    id: 'QK4', section: 'F', sectionTitle: 'Section F — Antibiotic Knowledge Score',
    text: 'It is safe to use leftover antibiotics from a previous illness if you have similar symptoms again.',
    instruction: 'Read aloud. Ask: TRUE, FALSE, or DON\'T KNOW.',
    type: 'single', required: true, correctAnswer: 'False',
    options: [
      { value: 'True', label: 'True' },
      { value: 'False', label: 'False' },
      { value: 'Dont know', label: "Don't Know" }
    ]
  },
  {
    id: 'QK5', section: 'F', sectionTitle: 'Section F — Antibiotic Knowledge Score',
    text: 'Antibiotics should only be taken when prescribed by a qualified doctor.',
    instruction: 'Read aloud. Ask: TRUE, FALSE, or DON\'T KNOW.',
    type: 'single', required: true, correctAnswer: 'True',
    options: [
      { value: 'True', label: 'True' },
      { value: 'False', label: 'False' },
      { value: 'Dont know', label: "Don't Know" }
    ]
  },

  // === INVESTIGATOR SUMMARY ===
  {
    id: 'nonadherence_type', section: 'summary', sectionTitle: 'Investigator Summary',
    text: 'Non-adherence type:',
    instruction: 'Classify based on Q13 and Q14 responses.',
    type: 'single', required: false,
    options: [
      { value: 'Intentional', label: 'Intentional — active choice to stop (e.g., felt better, told it was enough)' },
      { value: 'Unintentional', label: 'Unintentional — supply, cost, or recall failure (e.g., ran out, forgot, too expensive)' },
      { value: 'N/A', label: 'N/A' }
    ]
  },
  {
    id: 'interview_language', section: 'summary', sectionTitle: 'Investigator Summary',
    text: 'Language of interview:',
    type: 'single', required: true,
    options: [
      { value: 'Marathi', label: 'Marathi' },
      { value: 'Hindi', label: 'Hindi' },
      { value: 'English', label: 'English' }
    ]
  },
  {
    id: 'notes', section: 'summary', sectionTitle: 'Investigator Summary',
    text: 'Any issues or notes from the interview:',
    instruction: 'Optional — record any observations or difficulties.',
    type: 'textarea', required: false,
    placeholder: 'Enter notes here (optional)...'
  }
];

// SES Classification helper
function calculateSES(pcmi) {
  if (pcmi > 9500) return { class: 'I', label: 'Class I (Upper)', pcmi };
  if (pcmi >= 4700) return { class: 'II', label: 'Class II (Upper Middle)', pcmi };
  if (pcmi >= 2820) return { class: 'III', label: 'Class III (Middle)', pcmi };
  if (pcmi >= 1410) return { class: 'IV', label: 'Class IV (Lower Middle)', pcmi };
  return { class: 'V', label: 'Class V (Lower)', pcmi };
}

// Knowledge score helper
function calculateKnowledgeScore(answers) {
  const knowledgeQs = QUESTIONS.filter(q => q.correctAnswer);
  let score = 0;
  knowledgeQs.forEach(q => {
    if (answers[q.id] === q.correctAnswer) score++;
  });
  return score;
}
