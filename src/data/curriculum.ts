import type {
  ConceptDefinition,
  ConceptId,
  ConceptMasteryState,
  LanguageCode,
  LanguageOption,
  MathQuestion,
  StudentProfile,
  TeacherPolicy,
} from '../types/learning.ts';

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    tier: 'verified',
    speechLocale: 'en-IN',
    sampleGreeting: 'Ready to explore math at your own pace?',
    sampleQuestion: 'How do we add 1/2 and 1/4?',
  },
  {
    code: 'kn',
    name: 'Kannada',
    nativeName: 'ಕನ್ನಡ',
    tier: 'verified',
    speechLocale: 'kn-IN',
    sampleGreeting: 'ನಿಮ್ಮ ವೇಗದಲ್ಲಿ ಗಣಿತ ಕಲಿಯಲು ಸಿದ್ಧರಿದ್ದೀರಾ?',
    sampleQuestion: 'Fractions andre enu? 1/2 + 1/4 ಹೇಗೆ ಕೂಡಿಸುವುದು?',
  },
  {
    code: 'hi',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    tier: 'verified',
    speechLocale: 'hi-IN',
    sampleGreeting: 'अपनी गति से गणित सीखने के लिए तैयार हैं?',
    sampleQuestion: 'भिन्न (Fractions) में 1/2 + 1/4 कैसे जोड़ते हैं?',
  },
  {
    code: 'mr',
    name: 'Marathi',
    nativeName: 'मराठी',
    tier: 'beta',
    speechLocale: 'mr-IN',
    sampleGreeting: 'तुमच्या गतीने गणित शिकायला तयार आहात का?',
    sampleQuestion: '1/2 आणि 1/4 कसे मिळवायचे?',
  },
  {
    code: 'ta',
    name: 'Tamil',
    nativeName: 'தமிழ்',
    tier: 'beta',
    speechLocale: 'ta-IN',
    sampleGreeting: 'உங்கள் வேகத்தில் கணிதம் கற்க தயாரா?',
    sampleQuestion: '1/2 மற்றும் 1/4 எப்படி கூட்டுவது?',
  },
  {
    code: 'te',
    name: 'Telugu',
    nativeName: 'తెలుగు',
    tier: 'beta',
    speechLocale: 'te-IN',
    sampleGreeting: 'మీ వేగంతో గణితం నేర్చుకోవడానికి సిద్ధమా?',
    sampleQuestion: '1/2 మరియు 1/4 ఎలా కలపాలి?',
  },
  {
    code: 'ml',
    name: 'Malayalam',
    nativeName: 'മലയാളം',
    tier: 'beta',
    speechLocale: 'ml-IN',
    sampleGreeting: 'നിങ്ങളുടെ വേഗതയിൽ ഗണിതം പഠിക്കാൻ തയ്യാറാണോ?',
    sampleQuestion: '1/2 ഉം 1/4 ഉം എങ്ങനെ കൂട്ടാം?',
  },
];

export const SUBJECT_OPTIONS = ['Mathematics', 'Science (Tutor Q&A)', 'General Reasoning'];

export const CONCEPTS: Record<ConceptId, ConceptDefinition> = {
  integers: {
    id: 'integers',
    title: 'Integers & Number Line',
    nativeTitles: { en: 'Integers & Number Line', kn: 'ಪೂರ್ಣಾಂಕಗಳು', hi: 'पूर्णांक और संख्या रेखा' },
    gradeRange: [6, 7],
    description: 'Adding, subtracting, and comparing positive and negative whole numbers.',
    learningObjective: 'Perform signed integer operations accurately using number-line reasoning.',
  },
  fractions: {
    id: 'fractions',
    title: 'Fractions & Equivalent Parts',
    nativeTitles: { en: 'Fractions & Equivalent Parts', kn: 'ಭಿನ್ನರಾಶಿಗಳು', hi: 'भिन्न और समतुल्य भाग' },
    gradeRange: [6, 8],
    prerequisiteId: 'integers',
    description: 'Equivalent fractions, common denominators, addition, subtraction, and word problems.',
    learningObjective: 'Convert unlike fractions to a common denominator and solve fraction operations.',
  },
  decimals_percentages: {
    id: 'decimals_percentages',
    title: 'Decimals & Percentages',
    nativeTitles: { en: 'Decimals & Percentages', kn: 'ದಶಮಾಂಶ ಮತ್ತು ಶೇಕಡಾವಾರು', hi: 'दशमलव और प्रतिशत' },
    gradeRange: [6, 8],
    prerequisiteId: 'fractions',
    description: 'Converting fractions to decimals and percentages in real-life shopping and data contexts.',
    learningObjective: 'Relate fractions, decimals, and percentages to compute discounts and quantities.',
  },
  ratios_proportions: {
    id: 'ratios_proportions',
    title: 'Ratios & Proportions',
    nativeTitles: { en: 'Ratios & Proportions', kn: 'ಅನುಪಾತ ಮತ್ತು ಸಮಾನುಪಾತ', hi: 'अनुपात और समानुपात' },
    gradeRange: [6, 8],
    prerequisiteId: 'fractions',
    description: 'Comparing quantities, simplifying ratios, and solving unitary method problems.',
    learningObjective: 'Scale quantities proportionally using simplified ratios and the unitary method.',
  },
  linear_equations: {
    id: 'linear_equations',
    title: 'Simple Linear Equations',
    nativeTitles: { en: 'Simple Linear Equations', kn: 'ಸರಳ ರೇಖೀಯ ಸಮೀಕರಣಗಳು', hi: 'सरल रैखिक समीकरण' },
    gradeRange: [7, 8],
    prerequisiteId: 'integers',
    description: 'Balancing one-variable equations and translating word statements into algebraic expressions.',
    learningObjective: 'Solve one-variable linear equations by applying inverse operations to both sides.',
  },
  geometry_angles: {
    id: 'geometry_angles',
    title: 'Lines, Angles & Triangles',
    nativeTitles: { en: 'Lines, Angles & Triangles', kn: 'ರೇಖೆಗಳು, ಕೋನಗಳು ಮತ್ತು ತ್ರಿಭುಜಗಳು', hi: 'रेखाएँ, कोण और त्रिभुज' },
    gradeRange: [6, 8],
    description: 'Complementary/supplementary angles, triangle angle-sum property, and perimeter/area basics.',
    learningObjective: 'Apply angle relationships and the 180-degree triangle sum rule to find unknown angles.',
  },
};

export const CONCEPT_LIST: ConceptDefinition[] = [
  CONCEPTS.fractions,
  CONCEPTS.integers,
  CONCEPTS.decimals_percentages,
  CONCEPTS.ratios_proportions,
  CONCEPTS.linear_equations,
  CONCEPTS.geometry_angles,
];

/**
 * Validated Class 6-8 Mathematics Question Bank.
 * Every answer is mathematically verified and tagged with misconception diagnostics.
 */
export const VALIDATED_QUESTION_BANK: MathQuestion[] = [
  // ==================== FRACTIONS (Difficulty 1, 2, 3) ====================
  {
    id: 'frac-d1-1',
    conceptId: 'fractions',
    grade: 6,
    difficulty: 1,
    format: 'mcq',
    prompt: 'A masala dosa is cut into 4 equal pieces. You eat 1 piece and your friend eats 2 pieces. What fraction of the dosa was eaten in total?',
    localizedPrompts: {
      kn: 'ಒಂದು ಮಸಾಲೆ ದೋಸೆಯನ್ನು 4 ಸಮಾನ ಭಾಗಗಳಾಗಿ ಕತ್ತರಿಸಲಾಗಿದೆ. ನೀವು 1 ಭಾಗ ಮತ್ತು ನಿಮ್ಮ ಸ್ನೇಹಿತ 2 ಭಾಗ ತಿಂದರೆ, ಒಟ್ಟು ಎಷ್ಟು ಭಿನ್ನರಾಶಿ ದೋಸೆ ತಿನ್ನಲಾಗಿದೆ?',
      hi: 'एक मसाला डोसा को 4 बराबर टुकड़ों में काटा गया है। आप 1 टुकड़ा और आपका दोस्त 2 टुकड़े खाते हैं। कुल कितना हिस्सा (भिन्न) खाया गया?',
    },
    latex: '\\frac{1}{4} + \\frac{2}{4} = ?',
    options: ['3/4', '3/8', '2/4', '1/2'],
    correctAnswer: '3/4',
    hint: 'Since the denominator (4) is already the same, add only the numerators.',
    localizedHints: {
      kn: 'ಛೇದ (4) ಒಂದೇ ಆಗಿರುವುದರಿಂದ, ಕೇವಲ ಅಂಶಗಳನ್ನು (1 + 2) ಮಾತ್ರ ಕೂಡಿಸಿ.',
      hi: 'क्योंकि हर (4) पहले से समान है, इसलिए केवल अंश (1 + 2) को जोड़ें।',
    },
    explanation: 'Like fractions share the same denominator: 1/4 + 2/4 = (1 + 2)/4 = 3/4.',
    misconceptionByOption: {
      '3/8': 'Adding both numerators and denominators directly instead of keeping the common denominator',
      '2/4': 'Counting only one person’s share instead of combining both',
      '1/2': 'Confusing 3/4 with 2/4',
    },
    defaultMisconception: 'Difficulty adding fractions with equal denominators',
    verified: true,
    source: 'validated-bank',
  },
  {
    id: 'frac-d1-2',
    conceptId: 'fractions',
    grade: 6,
    difficulty: 1,
    format: 'mcq',
    prompt: 'Which fraction is equivalent to 1/2?',
    localizedPrompts: {
      kn: 'ಕೆಳಗಿನವುಗಳಲ್ಲಿ ಯಾವ ಭಿನ್ನರಾಶಿಯು 1/2 ಗೆ ಸಮಾನವಾಗಿದೆ (equivalent)?',
      hi: 'निम्नलिखित में से कौन-सा भिन्न 1/2 के समतुल्य (equivalent) है?',
    },
    latex: '\\frac{1}{2} = \\frac{?}{6}',
    options: ['3/6', '2/6', '1/6', '4/6'],
    correctAnswer: '3/6',
    hint: 'Multiply both the top and bottom of 1/2 by the same number (3).',
    localizedHints: {
      kn: '1/2 ರ ಅಂಶ ಮತ್ತು ಛೇದ ಎರಡನ್ನೂ 3 ರಿಂದ ಗುಣಿಸಿ.',
      hi: '1/2 के अंश और हर दोनों को 3 से गुणा करें।',
    },
    explanation: 'Multiplying numerator and denominator by 3 gives (1×3)/(2×3) = 3/6.',
    misconceptionByOption: {
      '2/6': 'Adding the same number to numerator and denominator instead of multiplying',
      '1/6': 'Changing denominator without scaling numerator proportionally',
      '4/6': 'Incorrect scaling factor when creating equivalent fractions',
    },
    defaultMisconception: 'Difficulty forming equivalent fractions by scaling numerator and denominator equally',
    verified: true,
    source: 'validated-bank',
  },
  {
    id: 'frac-d1-3',
    conceptId: 'fractions',
    grade: 6,
    difficulty: 1,
    format: 'true_false',
    prompt: 'True or False: 2/5 + 1/5 equals 3/10.',
    localizedPrompts: {
      kn: 'ಸರಿ ಅಥವಾ ತಪ್ಪು: 2/5 + 1/5 = 3/10.',
      hi: 'सही या गलत: 2/5 + 1/5 का मान 3/10 होता है।',
    },
    latex: '\\frac{2}{5} + \\frac{1}{5} = \\frac{3}{10}',
    options: ['True', 'False'],
    correctAnswer: 'False',
    hint: 'Does the size of each fifth change when you add two fifths and one fifth?',
    localizedHints: {
      kn: 'ಒಂದೇ ಛೇದ ಇರುವ ಭಿನ್ನರಾಶಿಗಳನ್ನು ಕೂಡಿಸುವಾಗ ಛೇದವನ್ನು ಕೂಡಿಸಬಾರದು.',
      hi: 'समान हर वाले भिन्नों को जोड़ते समय हर को नहीं जोड़ा जाता।',
    },
    explanation: 'False. The denominator stays 5, so 2/5 + 1/5 = 3/5, not 3/10.',
    misconceptionByOption: {
      True: 'Adding both numerators and denominators directly instead of keeping the common denominator',
    },
    defaultMisconception: 'Adding denominators when adding fractions',
    verified: true,
    source: 'validated-bank',
  },
  {
    id: 'frac-d2-1',
    conceptId: 'fractions',
    grade: 7,
    difficulty: 2,
    format: 'mcq',
    prompt: 'What is the value of 1/2 + 1/4?',
    localizedPrompts: {
      kn: '1/2 + 1/4 ರ ಬೆಲೆ ಎಷ್ಟು?',
      hi: '1/2 + 1/4 का मान क्या होगा?',
    },
    latex: '\\frac{1}{2} + \\frac{1}{4} = ?',
    options: ['3/4', '2/6', '1/6', '2/4'],
    correctAnswer: '3/4',
    hint: 'First rewrite 1/2 with denominator 4: how many quarters make one half?',
    localizedHints: {
      kn: 'ಮೊದಲು 1/2 ಅನ್ನು 4 ಛೇದವಿರುವ ಸಮಾನ ಭಿನ್ನರಾಶಿಯಾಗಿ (2/4) ಬದಲಾಯಿಸಿ.',
      hi: 'पहले 1/2 को 4 हर वाले समतुल्य भिन्न (2/4) में बदलें।',
    },
    explanation: 'Convert 1/2 to 2/4 so both fractions have denominator 4. Then 2/4 + 1/4 = 3/4.',
    misconceptionByOption: {
      '2/6': 'Adding both numerators and denominators directly without finding a common denominator',
      '1/6': 'Multiplying denominators without adjusting numerators',
      '2/4': 'Using the common denominator 4 without scaling the numerator of 1/2',
    },
    defaultMisconception: 'Difficulty finding a common denominator when adding unlike fractions',
    verified: true,
    source: 'validated-bank',
  },
  {
    id: 'frac-d2-2',
    conceptId: 'fractions',
    grade: 7,
    difficulty: 2,
    format: 'mcq',
    prompt: 'Solve: 2/3 + 1/6',
    localizedPrompts: {
      kn: 'ಬಿಡಿಸಿ: 2/3 + 1/6',
      hi: 'हल करें: 2/3 + 1/6',
    },
    latex: '\\frac{2}{3} + \\frac{1}{6} = ?',
    options: ['5/6', '3/9', '3/6', '4/6'],
    correctAnswer: '5/6',
    hint: 'Convert 2/3 into sixths by multiplying top and bottom by 2.',
    localizedHints: {
      kn: '2/3 ರ ಅಂಶ ಮತ್ತು ಛೇದವನ್ನು 2 ರಿಂದ ಗುಣಿಸಿ 4/6 ಪಡೆಯಿರಿ, ನಂತರ 1/6 ಸೇರಿಸಿ.',
      hi: '2/3 के अंश और हर को 2 से गुणा करके 4/6 बनाएँ, फिर 1/6 जोड़ें।',
    },
    explanation: '2/3 = 4/6. Adding 4/6 + 1/6 gives 5/6.',
    misconceptionByOption: {
      '3/9': 'Adding both numerators and denominators directly without finding a common denominator',
      '3/6': 'Changing denominator to 6 without multiplying the numerator 2 by 2',
      '4/6': 'Forgetting to add the second numerator 1',
    },
    defaultMisconception: 'Difficulty finding a common denominator when adding unlike fractions',
    verified: true,
    source: 'validated-bank',
  },
  {
    id: 'frac-d2-3',
    conceptId: 'fractions',
    grade: 7,
    difficulty: 2,
    format: 'mcq',
    prompt: 'A farmer watered 5/6 of a field in the morning and 1/3 was already damp from rain. How much MORE did the farmer water than the rain-damp portion? (Compute 5/6 - 1/3)',
    localizedPrompts: {
      kn: '5/6 - 1/3 ರ ಬೆಲೆ ಕಂಡುಹಿಡಿಯಿರಿ.',
      hi: '5/6 - 1/3 का मान ज्ञात करें।',
    },
    latex: '\\frac{5}{6} - \\frac{1}{3} = ?',
    options: ['1/2', '4/3', '4/6', '2/3'],
    correctAnswer: '1/2',
    hint: 'Write 1/3 as 2/6, subtract from 5/6, and simplify 3/6.',
    localizedHints: {
      kn: '1/3 ಅನ್ನು 2/6 ಎಂದು ಬರೆದು, 5/6 ರಿಂದ ಕಳೆಯಿರಿ (3/6 = 1/2).',
      hi: '1/3 को 2/6 लिखकर 5/6 में से घटाएँ, और 3/6 को सरल करें।',
    },
    explanation: '5/6 - 1/3 = 5/6 - 2/6 = 3/6 = 1/2.',
    misconceptionByOption: {
      '4/3': 'Subtracting numerators and denominators separately (5-1)/(6-3)',
      '4/6': 'Subtracting 1 from 5 without converting 1/3 to 2/6',
      '2/3': 'Arithmetic slip when subtracting equivalent numerators',
    },
    defaultMisconception: 'Difficulty subtracting unlike fractions with a common denominator',
    verified: true,
    source: 'validated-bank',
  },
  {
    id: 'frac-d3-1',
    conceptId: 'fractions',
    grade: 8,
    difficulty: 3,
    format: 'mcq',
    prompt: 'Compute: 3/4 + 2/5',
    localizedPrompts: {
      kn: 'ಲೆಕ್ಕಾಚಾರ ಮಾಡಿ: 3/4 + 2/5',
      hi: 'गणना करें: 3/4 + 2/5',
    },
    latex: '\\frac{3}{4} + \\frac{2}{5} = ?',
    options: ['23/20', '5/9', '11/20', '19/20'],
    correctAnswer: '23/20',
    hint: 'Find LCM of 4 and 5 (which is 20): convert 3/4 to 15/20 and 2/5 to 8/20.',
    localizedHints: {
      kn: '4 ಮತ್ತು 5 ರ ಲ.ಸಾ.ಅ 20. 3/4 = 15/20 ಮತ್ತು 2/5 = 8/20 ಎಂದು ಬದಲಿಸಿ ಕೂಡಿಸಿ.',
      hi: '4 और 5 का ल.स. (LCM) 20 है। 3/4 = 15/20 और 2/5 = 8/20 बनाकर जोड़ें।',
    },
    explanation: '3/4 = 15/20 and 2/5 = 8/20. Together: 15/20 + 8/20 = 23/20 (or 1 3/20).',
    misconceptionByOption: {
      '5/9': 'Adding numerators and denominators directly without LCM',
      '11/20': 'Adding original numerators or scaling only one fraction',
      '19/20': 'Multiplication slip while converting to denominator 20',
    },
    defaultMisconception: 'Difficulty finding LCM and scaling both unlike fractions',
    verified: true,
    source: 'validated-bank',
  },
  {
    id: 'frac-d3-2',
    conceptId: 'fractions',
    grade: 8,
    difficulty: 3,
    format: 'mcq',
    prompt: 'Kavya walked 1 1/2 km to school and 3/4 km to the library. What is the total distance she walked?',
    localizedPrompts: {
      kn: 'ಕಾವ್ಯ ಶಾಲೆಗೆ 1 1/2 ಕಿ.ಮೀ ಮತ್ತು ಗ್ರಂಥಾಲಯಕ್ಕೆ 3/4 ಕಿ.ಮೀ ನಡೆದಳು. ಅವಳು ನಡೆದ ಒಟ್ಟು ದೂರ ಎಷ್ಟು?',
      hi: 'काव्या स्कूल तक 1 1/2 किमी और पुस्तकालय तक 3/4 किमी चली। उसने कुल कितनी दूरी तय की?',
    },
    latex: '1\\frac{1}{2} + \\frac{3}{4} = ?',
    options: ['2 1/4 km', '1 4/6 km', '2 km', '1 3/4 km'],
    correctAnswer: '2 1/4 km',
    hint: 'Rewrite 1 1/2 as 6/4, then add 3/4 to get 9/4 = 2 1/4.',
    localizedHints: {
      kn: '1 1/2 = 6/4. ಇದಕ್ಕೆ 3/4 ಸೇರಿಸಿದರೆ 9/4 = 2 1/4 ಕಿ.ಮೀ ಆಗುತ್ತದೆ.',
      hi: '1 1/2 को 6/4 लिखें, फिर 3/4 जोड़कर 9/4 = 2 1/4 प्राप्त करें।',
    },
    explanation: '1 1/2 = 3/2 = 6/4. Then 6/4 + 3/4 = 9/4 = 2 1/4 km.',
    misconceptionByOption: {
      '1 4/6 km': 'Adding numerators and denominators directly in mixed numbers',
      '2 km': 'Dropping the extra 1/4 remainder when regrouping',
      '1 3/4 km': 'Ignoring the 1/2 fractional part of 1 1/2',
    },
    defaultMisconception: 'Difficulty adding mixed numbers and regrouping improper fractions',
    verified: true,
    source: 'validated-bank',
  },

  // ==================== INTEGERS (Difficulty 1, 2, 3) ====================
  {
    id: 'int-d1-1',
    conceptId: 'integers',
    grade: 6,
    difficulty: 1,
    format: 'mcq',
    prompt: 'The temperature in Shimla is -3°C in the morning. By noon it rises by 7°C. What is the temperature at noon?',
    localizedPrompts: {
      kn: 'ಬೆಳಿಗ್ಗೆ ಶಿಮ್ಲಾದಲ್ಲಿ ತಾಪಮಾನ -3°C ಇತ್ತು. ಮಧ್ಯಾಹ್ನ 7°C ಹೆಚ್ಚಾದರೆ, ಮಧ್ಯಾಹ್ನದ ತಾಪಮಾನ ಎಷ್ಟು?',
      hi: 'सुबह शिमला का तापमान -3°C था। दोपहर तक यह 7°C बढ़ गया। दोपहर में तापमान क्या होगा?',
    },
    latex: '-3 + 7 = ?',
    options: ['4°C', '-10°C', '-4°C', '10°C'],
    correctAnswer: '4°C',
    hint: 'Start at -3 on the number line and move 7 steps to the right (3 steps reach 0, then 4 more).',
    localizedHints: {
      kn: 'ಸಂಖ್ಯಾರೇಖೆಯಲ್ಲಿ -3 ರಿಂದ ಬಲಕ್ಕೆ 7 ಹೆಜ್ಜೆ ಸರಿಯಿರಿ (3 ಹೆಜ್ಜೆ 0 ತಲುಪುತ್ತದೆ, ಇನ್ನೂ 4 ಹೆಜ್ಜೆ = 4).',
      hi: 'संख्या रेखा पर -3 से दाईं ओर 7 कदम बढ़ें (3 कदम पर 0, फिर 4 कदम और = 4)।',
    },
    explanation: '-3 + 7 = 4°C because moving 7 units right from -3 passes 0 by 4 units.',
    misconceptionByOption: {
      '-10°C': 'Adding magnitudes and keeping negative sign when signs are opposite',
      '-4°C': 'Keeping the negative sign of the smaller-magnitude number',
      '10°C': 'Ignoring the negative sign on -3',
    },
    defaultMisconception: 'Confusion with signed integer addition on the number line',
    verified: true,
    source: 'validated-bank',
  },
  {
    id: 'int-d2-1',
    conceptId: 'integers',
    grade: 7,
    difficulty: 2,
    format: 'mcq',
    prompt: 'Evaluate: 5 - (-4)',
    localizedPrompts: {
      kn: 'ಬೆಲೆ ಕಂಡುಹಿಡಿಯಿರಿ: 5 - (-4)',
      hi: 'मान ज्ञात करें: 5 - (-4)',
    },
    latex: '5 - (-4) = ?',
    options: ['9', '1', '-9', '-1'],
    correctAnswer: '9',
    hint: 'Subtracting a negative number is the same as adding its positive opposite.',
    localizedHints: {
      kn: 'ಋಣ ಸಂಖ್ಯೆಯನ್ನು ಕಳೆಯುವುದು ಎಂದರೆ ಧನ ಸಂಖ್ಯೆಯನ್ನು ಕೂಡಿಸುವುದಕ್ಕೆ ಸಮ (5 + 4).',
      hi: 'ऋणात्मक संख्या को घटाना, धनात्मक संख्या को जोड़ने के बराबर होता है (5 + 4)।',
    },
    explanation: '5 - (-4) = 5 + 4 = 9.',
    misconceptionByOption: {
      '1': 'Treating subtraction of a negative as regular subtraction (5 - 4)',
      '-9': 'Applying a negative sign to the combined sum',
      '-1': 'Reversing operands and ignoring double negative',
    },
    defaultMisconception: 'Difficulty subtracting negative integers (double negative rule)',
    verified: true,
    source: 'validated-bank',
  },
  {
    id: 'int-d3-1',
    conceptId: 'integers',
    grade: 7,
    difficulty: 3,
    format: 'numerical',
    prompt: 'Calculate (-6) × (-4) + (-10). Enter the integer answer.',
    localizedPrompts: {
      kn: 'ಲೆಕ್ಕಾಚಾರ ಮಾಡಿ: (-6) × (-4) + (-10). ಉತ್ತರವನ್ನು ಸಂಖ್ಯೆಯಲ್ಲಿ ಬರೆಯಿರಿ.',
      hi: 'गणना करें: (-6) × (-4) + (-10)। संख्यात्मक उत्तर लिखें।',
    },
    latex: '(-6) \\times (-4) + (-10) = ?',
    correctAnswer: '14',
    acceptedAnswers: ['14', '+14'],
    hint: 'First multiply (-6) × (-4) = +24, then add -10.',
    explanation: 'Negative × negative = positive: (-6) × (-4) = 24. Then 24 + (-10) = 14.',
    defaultMisconception: 'Sign error when multiplying two negative integers',
    verified: true,
    source: 'validated-bank',
  },

  // ==================== DECIMALS & PERCENTAGES ====================
  {
    id: 'dec-d1-1',
    conceptId: 'decimals_percentages',
    grade: 6,
    difficulty: 1,
    format: 'mcq',
    prompt: 'Convert the fraction 3/4 into a percentage.',
    localizedPrompts: {
      kn: '3/4 ಭಿನ್ನರಾಶಿಯನ್ನು ಶೇಕಡಾವಾರು (%) ರೂಪಕ್ಕೆ ಬದಲಾಯಿಸಿ.',
      hi: 'भिन्न 3/4 को प्रतिशत (%) में बदलें।',
    },
    latex: '\\frac{3}{4} = ?\\%',
    options: ['75%', '34%', '25%', '70%'],
    correctAnswer: '75%',
    hint: 'Multiply 3/4 by 100%, or remember that 1/4 = 25% so three quarters is 3 × 25%.',
    explanation: '3/4 × 100% = 300/4 % = 75%.',
    misconceptionByOption: {
      '34%': 'Concatenating numerator and denominator digits directly as a percent',
      '25%': 'Confusing 3/4 with 1/4 (the complement)',
      '70%': 'Rough estimation instead of exact scaling to 100',
    },
    defaultMisconception: 'Difficulty converting fractions to percentages out of 100',
    verified: true,
    source: 'validated-bank',
  },
  {
    id: 'dec-d2-1',
    conceptId: 'decimals_percentages',
    grade: 7,
    difficulty: 2,
    format: 'mcq',
    prompt: 'A school backpack costs ₹500 and has a 20% discount. What is the discount amount in rupees?',
    localizedPrompts: {
      kn: 'ಒಂದು ಶಾಲಾ ಬ್ಯಾಗ್ ಬೆಲೆ ₹500 ಮತ್ತು ಅದರ ಮೇಲೆ 20% ರಿಯಾಯಿತಿ ಇದೆ. ರಿಯಾಯಿತಿ ಮೊತ್ತ ಎಷ್ಟು?',
      hi: 'एक स्कूल बैग की कीमत ₹500 है और उस पर 20% छूट है। छूट की राशि कितनी होगी?',
    },
    latex: '20\\% \\text{ of } 500 = ?',
    options: ['₹100', '₹20', '₹400', '₹50'],
    correctAnswer: '₹100',
    hint: '10% of 500 is 50. Double that for 20%.',
    explanation: '20% of 500 = (20/100) × 500 = ₹100.',
    misconceptionByOption: {
      '₹20': 'Treating 20% as a flat ₹20 deduction regardless of price',
      '₹400': 'Giving the final sale price instead of the discount amount asked',
      '₹50': 'Computing 10% instead of 20%',
    },
    defaultMisconception: 'Confusing percentage rate with fixed currency amount',
    verified: true,
    source: 'validated-bank',
  },
  {
    id: 'dec-d3-1',
    conceptId: 'decimals_percentages',
    grade: 8,
    difficulty: 3,
    format: 'numerical',
    prompt: 'If 0.35 of a 200-page science workbook is completed, how many pages are completed? Enter a number.',
    localizedPrompts: {
      kn: '200 ಪುಟಗಳ ವಿಜ್ಞಾನ ಪುಸ್ತಕದ 0.35 ಭಾಗ ಪೂರ್ಣಗೊಂಡಿದ್ದರೆ, ಎಷ್ಟು ಪುಟಗಳು ಪೂರ್ಣಗೊಂಡಿವೆ?',
      hi: 'यदि 200 पृष्ठों की विज्ञान पुस्तिका का 0.35 भाग पूरा हो गया है, तो कितने पृष्ठ पूरे हुए?',
    },
    latex: '0.35 \\times 200 = ?',
    correctAnswer: '70',
    acceptedAnswers: ['70', '70 pages'],
    hint: '0.35 is 35/100. Multiply 35 by 2.',
    explanation: '0.35 × 200 = (35/100) × 200 = 35 × 2 = 70 pages.',
    defaultMisconception: 'Decimal place value error when multiplying decimals by hundreds',
    verified: true,
    source: 'validated-bank',
  },

  // ==================== RATIOS & PROPORTIONS ====================
  {
    id: 'rat-d1-1',
    conceptId: 'ratios_proportions',
    grade: 6,
    difficulty: 1,
    format: 'mcq',
    prompt: 'Simplify the ratio 12 : 18 to its lowest form.',
    localizedPrompts: {
      kn: '12 : 18 ಅನುಪಾತವನ್ನು ಸರಳ ರೂಪಕ್ಕೆ ತನ್ನಿ.',
      hi: 'अनुपात 12 : 18 को सरलतम रूप में लिखें।',
    },
    latex: '12 : 18 = ?',
    options: ['2 : 3', '3 : 2', '4 : 6', '1 : 6'],
    correctAnswer: '2 : 3',
    hint: 'Divide both 12 and 18 by their highest common factor (6).',
    explanation: 'HCF(12, 18) = 6. Dividing both by 6 gives 2 : 3.',
    misconceptionByOption: {
      '3 : 2': 'Reversing the order of terms in the ratio',
      '4 : 6': 'Partially simplifying without reaching lowest terms',
      '1 : 6': 'Subtracting instead of dividing both ratio parts equally',
    },
    defaultMisconception: 'Incomplete ratio simplification or reversing ratio order',
    verified: true,
    source: 'validated-bank',
  },
  {
    id: 'rat-d2-1',
    conceptId: 'ratios_proportions',
    grade: 7,
    difficulty: 2,
    format: 'mcq',
    prompt: 'If 4 notebooks cost ₹120, how much do 7 identical notebooks cost?',
    localizedPrompts: {
      kn: '4 ನೋಟ್‌ಬುಕ್‌ಗಳ ಬೆಲೆ ₹120 ಆದರೆ, ಅದೇ ರೀತಿಯ 7 ನೋಟ್‌ಬುಕ್‌ಗಳ ಬೆಲೆ ಎಷ್ಟು?',
      hi: 'यदि 4 कॉपियों की कीमत ₹120 है, तो वैसी ही 7 कॉपियों की कीमत कितनी होगी?',
    },
    latex: '\\frac{120}{4} \\times 7 = ?',
    options: ['₹210', '₹180', '₹123', '₹240'],
    correctAnswer: '₹210',
    hint: 'First find the price of 1 notebook (120 ÷ 4), then multiply by 7.',
    explanation: '1 notebook = 120 ÷ 4 = ₹30. So 7 notebooks = 30 × 7 = ₹210.',
    misconceptionByOption: {
      '₹123': 'Using additive reasoning (+3 notebooks -> +₹3) instead of proportional scaling',
      '₹180': 'Multiplying by 6 instead of 7',
      '₹240': 'Doubling 4 notebooks to 8 instead of 7',
    },
    defaultMisconception: 'Using additive instead of multiplicative unitary reasoning',
    verified: true,
    source: 'validated-bank',
  },
  {
    id: 'rat-d3-1',
    conceptId: 'ratios_proportions',
    grade: 8,
    difficulty: 3,
    format: 'numerical',
    prompt: 'A filter coffee recipe mixes milk and decoction in the ratio 3 : 2. If you use 150 ml of milk, how many ml of decoction do you need?',
    localizedPrompts: {
      kn: 'ಫಿಲ್ಟರ್ ಕಾಫಿಯಲ್ಲಿ ಹಾಲು ಮತ್ತು ಡಿಕಾಕ್ಷನ್ ಅನುಪಾತ 3 : 2 ಇದೆ. 150 ml ಹಾಲು ಬಳಸಿದರೆ ಎಷ್ಟು ml ಡಿಕಾಕ್ಷನ್ ಬೇಕು?',
      hi: 'फिल्टर कॉफी में दूध और डिकॉक्शन का अनुपात 3 : 2 है। यदि 150 ml दूध लिया जाए, तो कितना ml डिकॉक्शन चाहिए?',
    },
    latex: '\\frac{3}{2} = \\frac{150}{x}',
    correctAnswer: '100',
    acceptedAnswers: ['100', '100 ml', '100ml'],
    hint: '3 parts = 150 ml, so 1 part = 50 ml. Multiply 1 part by 2.',
    explanation: 'Each part equals 150 ÷ 3 = 50 ml. Therefore 2 parts = 2 × 50 = 100 ml.',
    defaultMisconception: 'Incorrect scaling across ratio parts',
    verified: true,
    source: 'validated-bank',
  },

  // ==================== LINEAR EQUATIONS ====================
  {
    id: 'lin-d1-1',
    conceptId: 'linear_equations',
    grade: 7,
    difficulty: 1,
    format: 'mcq',
    prompt: 'Find the value of x: x + 9 = 17',
    localizedPrompts: {
      kn: 'x ನ ಬೆಲೆ ಕಂಡುಹಿಡಿಯಿರಿ: x + 9 = 17',
      hi: 'x का मान ज्ञात करें: x + 9 = 17',
    },
    latex: 'x + 9 = 17',
    options: ['8', '26', '9', '7'],
    correctAnswer: '8',
    hint: 'Subtract 9 from both sides to isolate x.',
    explanation: 'x = 17 - 9 = 8.',
    misconceptionByOption: {
      '26': 'Adding 9 to 17 instead of using the inverse operation (subtraction)',
      '7': 'Arithmetic subtraction error',
      '9': 'Confusing the constant term with the solution',
    },
    defaultMisconception: 'Not applying the inverse operation when transposing terms',
    verified: true,
    source: 'validated-bank',
  },
  {
    id: 'lin-d2-1',
    conceptId: 'linear_equations',
    grade: 7,
    difficulty: 2,
    format: 'mcq',
    prompt: 'Solve for x: 2x + 5 = 19',
    localizedPrompts: {
      kn: 'x ಗಾಗಿ ಬಿಡಿಸಿ: 2x + 5 = 19',
      hi: 'x के लिए हल करें: 2x + 5 = 19',
    },
    latex: '2x + 5 = 19',
    options: ['7', '12', '14', '6'],
    correctAnswer: '7',
    hint: 'First subtract 5 from both sides to get 2x = 14, then divide by 2.',
    explanation: '2x = 19 - 5 = 14, so x = 14 ÷ 2 = 7.',
    misconceptionByOption: {
      '12': 'Adding 5 to 19 before dividing by 2',
      '14': 'Stopping after isolating 2x without dividing by 2',
      '6': 'Arithmetic division error',
    },
    defaultMisconception: 'Transposing sign error or forgetting the final division step',
    verified: true,
    source: 'validated-bank',
  },
  {
    id: 'lin-d3-1',
    conceptId: 'linear_equations',
    grade: 8,
    difficulty: 3,
    format: 'numerical',
    prompt: 'Solve for x: 3x - 4 = x + 10. Enter the number for x.',
    localizedPrompts: {
      kn: 'x ಗಾಗಿ ಬಿಡಿಸಿ: 3x - 4 = x + 10',
      hi: 'x के लिए हल करें: 3x - 4 = x + 10',
    },
    latex: '3x - 4 = x + 10',
    correctAnswer: '7',
    acceptedAnswers: ['7', 'x=7', 'x = 7'],
    hint: 'Subtract x from both sides (2x - 4 = 10), then add 4 (2x = 14).',
    explanation: '3x - x = 10 + 4 => 2x = 14 => x = 7.',
    defaultMisconception: 'Forgetting to flip signs when moving variables across the equals sign',
    verified: true,
    source: 'validated-bank',
  },

  // ==================== GEOMETRY & ANGLES ====================
  {
    id: 'geo-d1-1',
    conceptId: 'geometry_angles',
    grade: 6,
    difficulty: 1,
    format: 'mcq',
    prompt: 'Two angles of a triangle are 60° and 70°. What is the third angle?',
    localizedPrompts: {
      kn: 'ಒಂದು ತ್ರಿಭುಜದ ಎರಡು ಕೋನಗಳು 60° ಮತ್ತು 70° ಆಗಿದ್ದರೆ, ಮೂರನೇ ಕೋನ ಎಷ್ಟು?',
      hi: 'एक त्रिभुज के दो कोण 60° और 70° हैं। तीसरा कोण कितना होगा?',
    },
    latex: '60^\\circ + 70^\\circ + x = 180^\\circ',
    options: ['50°', '130°', '60°', '40°'],
    correctAnswer: '50°',
    hint: 'The three angles inside any triangle always add up to 180°.',
    explanation: '60° + 70° = 130°. Third angle = 180° - 130° = 50°.',
    misconceptionByOption: {
      '130°': 'Stopping at the sum of the two known angles instead of subtracting from 180°',
      '60°': 'Assuming all triangles are equilateral',
      '40°': 'Subtracting from 170° instead of 180°',
    },
    defaultMisconception: 'Difficulty applying the 180-degree triangle angle-sum property',
    verified: true,
    source: 'validated-bank',
  },
  {
    id: 'geo-d2-1',
    conceptId: 'geometry_angles',
    grade: 7,
    difficulty: 2,
    format: 'mcq',
    prompt: 'Two angles lie on a straight line (linear pair). One angle is 115°. What is the other angle?',
    localizedPrompts: {
      kn: 'ಒಂದು ಸರಳ ರೇಖೆಯ ಮೇಲಿನ ಎರಡು ಕೋನಗಳಲ್ಲಿ ಒಂದು 115° ಆದರೆ, ಇನ್ನೊಂದು ಕೋನ ಎಷ್ಟು?',
      hi: 'एक सीधी रेखा पर बने दो कोणों (रैखिक युग्म) में से एक 115° है। दूसरा कोण कितना होगा?',
    },
    latex: '115^\\circ + y = 180^\\circ',
    options: ['65°', '75°', '25°', '115°'],
    correctAnswer: '65°',
    hint: 'Angles on a straight line add up to 180°.',
    explanation: 'Supplementary angles sum to 180°: 180° - 115° = 65°.',
    misconceptionByOption: {
      '75°': 'Borrowing error when subtracting 115 from 180',
      '25°': 'Subtracting from 90° or 140° instead of 180°',
      '115°': 'Confusing linear pair angles with vertically opposite angles',
    },
    defaultMisconception: 'Confusing supplementary angles (180°) with equal or complementary angles',
    verified: true,
    source: 'validated-bank',
  },
  {
    id: 'geo-d3-1',
    conceptId: 'geometry_angles',
    grade: 8,
    difficulty: 3,
    format: 'numerical',
    prompt: 'A rectangular classroom floor is 9 m long and 6 m wide. What is its perimeter in meters?',
    localizedPrompts: {
      kn: 'ಒಂದು ಆಯತಾಕಾರದ ತರಗತಿಯ ನೆಲವು 9 ಮೀ ಉದ್ದ ಮತ್ತು 6 ಮೀ ಅಗಲವಿದೆ. ಅದರ ಸುತ್ತಳತೆ (perimeter) ಎಷ್ಟು ಮೀಟರ್?',
      hi: 'एक आयताकार कक्षा का फर्श 9 मीटर लंबा और 6 मीटर चौड़ा है। इसका परिमाप (perimeter) कितने मीटर होगा?',
    },
    latex: 'P = 2(9 + 6)',
    correctAnswer: '30',
    acceptedAnswers: ['30', '30m', '30 m'],
    hint: 'Perimeter adds all four sides: 2 × (length + width).',
    explanation: 'P = 2 × (9 + 6) = 2 × 15 = 30 meters.',
    defaultMisconception: 'Confusing perimeter (2(l+w)) with area (l×w) or adding only two sides',
    verified: true,
    source: 'validated-bank',
  },
];

// Diagnostic set: 6 focused questions spanning key Class 6-8 concepts, with 2 fraction questions to accurately diagnose denominator misconceptions!
export const DIAGNOSTIC_QUESTION_IDS: string[] = [
  'frac-d2-1', // 1/2 + 1/4
  'frac-d2-2', // 2/3 + 1/6
  'int-d1-1',  // -3 + 7
  'dec-d1-1',  // 3/4 to %
  'lin-d1-1',  // x + 9 = 17
  'geo-d1-1',  // triangle angle sum
];

// Comparable Reassessment set: parallel difficulty & concepts (2 fractions + 4 core concepts) for valid before-and-after impact!
export const REASSESSMENT_QUESTION_IDS: string[] = [
  'frac-d2-3', // 5/6 - 1/3
  'frac-d3-1', // 3/4 + 2/5
  'int-d2-1',  // 5 - (-4)
  'dec-d2-1',  // 20% of 500
  'lin-d2-1',  // 2x + 5 = 19
  'geo-d2-1',  // linear pair 115
];

export function createInitialMasteryMap(): Record<ConceptId, ConceptMasteryState> {
  const now = new Date().toISOString();
  const base = (conceptId: ConceptId, score = 45): ConceptMasteryState => ({
    conceptId,
    score,
    attempts: 0,
    correctCount: 0,
    hintAssistedCount: 0,
    consecutiveCorrect: 0,
    consecutiveIncorrect: 0,
    currentDifficulty: 1,
    remedialMode: false,
    misconceptionCounts: {},
    lastUpdated: now,
  });

  return {
    fractions: base('fractions', 45),
    integers: base('integers', 50),
    decimals_percentages: base('decimals_percentages', 50),
    ratios_proportions: base('ratios_proportions', 50),
    linear_equations: base('linear_equations', 50),
    geometry_angles: base('geometry_angles', 50),
  };
}

export function createDefaultTeacherPolicy(profileId: string): TeacherPolicy {
  return {
    profileId,
    aiTutorEnabled: true,
    socraticOnly: false,
    maxDifficulty: 3,
    allowedSubjects: ['Mathematics', 'Science (Tutor Q&A)'],
    assignedConcepts: ['fractions'],
    overrideRecommendation: '',
    teacherNote: 'Encourage visual everyday examples before showing symbolic steps.',
    updatedAt: new Date().toISOString(),
  };
}

export function createSeededDemoProfiles(): {
  profiles: StudentProfile[];
  policies: Record<string, TeacherPolicy>;
} {
  const now = new Date().toISOString();

  // Demo Student 1: Aryan — Class 7 Kannada learner ready for the full diagnostic -> fractions -> adaptive practice -> reassessment demo journey!
  const aryanMastery = createInitialMasteryMap();
  aryanMastery.fractions.score = 32;
  aryanMastery.fractions.attempts = 2;
  aryanMastery.fractions.consecutiveIncorrect = 2;
  aryanMastery.fractions.remedialMode = true;
  aryanMastery.fractions.misconceptionCounts = {
    'Adding both numerators and denominators directly without finding a common denominator': 2,
  };
  aryanMastery.integers.score = 76;
  aryanMastery.integers.attempts = 3;
  aryanMastery.integers.correctCount = 3;
  aryanMastery.geometry_angles.score = 72;
  aryanMastery.geometry_angles.attempts = 3;
  aryanMastery.geometry_angles.correctCount = 2;

  const aryan: StudentProfile = {
    id: 'student-aryan',
    nickname: 'Aryan',
    grade: 7,
    preferredLanguage: 'kn',
    subject: 'Mathematics',
    learningGoal: 'Master unlike fractions and prepare for Class 7 unit tests in Kannada.',
    avatarKey: 'aryan',
    isDemoSeed: true,
    xp: 180,
    streakDays: 3,
    dailyGoalTarget: 5,
    dailyGoalProgress: 2,
    achievements: ['First Kannada Session', 'Number Line Explorer'],
    mastery: aryanMastery,
    adaptiveDecisions: [
      {
        id: 'dec-seed-aryan-1',
        timestamp: now,
        conceptId: 'fractions',
        previousDifficulty: 2,
        newDifficulty: 1,
        previousMastery: 48,
        newMastery: 32,
        action: 'remedial_teaching',
        humanExplanation:
          'You are receiving Foundation (Level 1) fraction questions because two recent responses indicated difficulty finding a common denominator before adding fractions.',
        evidence: [
          'Missed unlike-fraction addition by combining denominators directly',
          'Mastery score in Fractions is 32/100 (Foundation tier)',
        ],
        recommendedConceptId: 'fractions',
      },
    ],
    assessments: [],
    practiceHistory: [],
    tutorMessages: [],
    completedLessons: ['integers'],
    createdAt: now,
    updatedAt: now,
  };

  // Demo Student 2: Ananya — Class 8 Hindi learner with completely separate mastery, history, and goals!
  const ananyaMastery = createInitialMasteryMap();
  ananyaMastery.fractions.score = 84;
  ananyaMastery.fractions.attempts = 5;
  ananyaMastery.fractions.correctCount = 4;
  ananyaMastery.fractions.currentDifficulty = 3;
  ananyaMastery.integers.score = 88;
  ananyaMastery.integers.attempts = 4;
  ananyaMastery.integers.correctCount = 4;
  ananyaMastery.integers.currentDifficulty = 3;
  ananyaMastery.linear_equations.score = 42;
  ananyaMastery.linear_equations.attempts = 3;
  ananyaMastery.linear_equations.correctCount = 1;
  ananyaMastery.linear_equations.currentDifficulty = 1;
  ananyaMastery.linear_equations.misconceptionCounts = {
    'Not applying the inverse operation when transposing terms': 2,
  };
  ananyaMastery.ratios_proportions.score = 74;
  ananyaMastery.ratios_proportions.attempts = 3;
  ananyaMastery.ratios_proportions.correctCount = 2;

  const ananya: StudentProfile = {
    id: 'student-ananya',
    nickname: 'Ananya',
    grade: 8,
    preferredLanguage: 'hi',
    subject: 'Mathematics',
    learningGoal: 'Strengthen simple linear equations and ratio word problems in Hindi & English.',
    avatarKey: 'ananya',
    isDemoSeed: true,
    xp: 420,
    streakDays: 6,
    dailyGoalTarget: 6,
    dailyGoalProgress: 4,
    achievements: ['Fraction Master', '6-Day Streak', 'Bilingual Thinker'],
    mastery: ananyaMastery,
    adaptiveDecisions: [
      {
        id: 'dec-seed-ananya-1',
        timestamp: now,
        conceptId: 'linear_equations',
        previousDifficulty: 2,
        newDifficulty: 1,
        previousMastery: 54,
        newMastery: 42,
        action: 'remedial_teaching',
        humanExplanation:
          'You are practicing Level 1 Linear Equations because recent attempts added constants instead of subtracting them across the equals sign.',
        evidence: [
          'Two responses showed sign-transposition errors in x + a = b equations',
          'Fractions (84%) and Integers (88%) are already Proficient',
        ],
        recommendedConceptId: 'linear_equations',
      },
    ],
    assessments: [],
    practiceHistory: [],
    tutorMessages: [],
    completedLessons: ['integers', 'fractions'],
    createdAt: now,
    updatedAt: now,
  };

  const policies: Record<string, TeacherPolicy> = {
    [aryan.id]: createDefaultTeacherPolicy(aryan.id),
    [ananya.id]: {
      ...createDefaultTeacherPolicy(ananya.id),
      assignedConcepts: ['linear_equations', 'ratios_proportions'],
      teacherNote: 'Ananya is strong in fractions; prioritize balancing equations step by step.',
    },
  };

  return { profiles: [aryan, ananya], policies };
}

export const CURATED_OFFLINE_EXPLANATIONS: Record<
  ConceptId,
  Record<'en' | 'kn' | 'hi', { explanation: string; hint: string; example: string; latex: string }>
> = {
  fractions: {
    en: {
      explanation:
        'A fraction shows equal parts of a whole. Before adding unlike fractions like 1/2 + 1/4, make their denominators equal so every slice is the same size: 1/2 = 2/4, so 2/4 + 1/4 = 3/4.',
      hint: 'Check if the denominators match first. If not, find a common multiple before adding the numerators.',
      example: 'Cut one chapati into 4 equal quarters. Half a chapati is 2 quarters. Adding 1 more quarter gives 3 quarters (3/4).',
      latex: '\\frac{1}{2} + \\frac{1}{4} = \\frac{2}{4} + \\frac{1}{4} = \\frac{3}{4}',
    },
    kn: {
      explanation:
        'ಭಿನ್ನರಾಶಿಯು ಪೂರ್ಣ ವಸ್ತುವಿನ ಸಮಾನ ಭಾಗಗಳನ್ನು ತೋರಿಸುತ್ತದೆ. 1/2 + 1/4 ನಂತಹ ಭಿನ್ನ ಛೇದಗಳಿರುವ ಭಿನ್ನರಾಶಿಗಳನ್ನು ಕೂಡಿಸುವ ಮೊದಲು, ಅವುಗಳ ಛೇದವನ್ನು ಒಂದೇ ಮಾಡಬೇಕು: 1/2 = 2/4, ಆದ್ದರಿಂದ 2/4 + 1/4 = 3/4.',
      hint: 'ಮೊದಲು ಎರಡೂ ಭಿನ್ನರಾಶಿಗಳ ಛೇದ (ಕೆಳಗಿನ ಸಂಖ್ಯೆ) ಒಂದೇ ಇದೆಯೇ ಎಂದು ನೋಡಿ. ಇಲ್ಲದಿದ್ದರೆ ಸಮಾನ ಛೇದ ಮಾಡಿ.',
      example: 'ಒಂದು ಮಸಾಲೆ ದೋಸೆಯನ್ನು 4 ಸಮಾನ ಭಾಗ ಮಾಡಿ. ಅರ್ಧ ದೋಸೆ ಎಂದರೆ 2/4. ಅದಕ್ಕೆ ಇನ್ನೂ 1/4 ಸೇರಿಸಿದರೆ 3/4 ಆಗುತ್ತದೆ.',
      latex: '\\frac{1}{2} + \\frac{1}{4} = \\frac{2}{4} + \\frac{1}{4} = \\frac{3}{4}',
    },
    hi: {
      explanation:
        'भिन्न किसी पूरे हिस्से के बराबर भागों को दिखाता है। 1/2 + 1/4 जैसे असमान हर वाले भिन्नों को जोड़ने से पहले उनका हर समान बनाना ज़रूरी है: 1/2 = 2/4, इसलिए 2/4 + 1/4 = 3/4।',
      hint: 'सबसे पहले देखें कि क्या दोनों भिन्नों के हर (नीचे की संख्या) बराबर हैं। यदि नहीं, तो समान हर बनाएँ।',
      example: 'एक रोटी के 4 बराबर टुकड़े करें। आधी रोटी का मतलब 2/4 है। इसमें 1/4 और जोड़ने पर 3/4 बनता है।',
      latex: '\\frac{1}{2} + \\frac{1}{4} = \\frac{2}{4} + \\frac{1}{4} = \\frac{3}{4}',
    },
  },
  integers: {
    en: {
      explanation:
        'Integers include negative numbers, zero, and positive numbers. Adding a positive number moves right on the number line; subtracting a negative number also moves right.',
      hint: 'Picture a thermometer or number line: moving up adds, moving down subtracts.',
      example: 'If the temperature is -3°C and rises by 7°C, it moves 3 steps to 0°C and 4 more to +4°C.',
      latex: '-3 + 7 = 4, \\quad 5 - (-4) = 5 + 4 = 9',
    },
    kn: {
      explanation:
        'ಪೂರ್ಣಾಂಕಗಳಲ್ಲಿ ಋಣ ಸಂಖ್ಯೆಗಳು, ಸೊನ್ನೆ ಮತ್ತು ಧನ ಸಂಖ್ಯೆಗಳು ಸೇರಿವೆ. ಧನ ಸಂಖ್ಯೆ ಸೇರಿಸಿದಾಗ ಸಂಖ್ಯಾರೇಖೆಯಲ್ಲಿ ಬಲಕ್ಕೆ ಚಲಿಸುತ್ತೇವೆ.',
      hint: 'ಸಂಖ್ಯಾರೇಖೆಯಲ್ಲಿ ಬಲಕ್ಕೆ ಚಲಿಸುವುದು ಕೂಡಿಸುವುದು, ಎಡಕ್ಕೆ ಚಲಿಸುವುದು ಕಳೆಯುವುದು.',
      example: 'ತಾಪಮಾನ -3°C ಇದ್ದು 7°C ಹೆಚ್ಚಾದರೆ, 3 ಹೆಜ್ಜೆ 0°C ಗೆ ಮತ್ತು ಇನ್ನೂ 4 ಹೆಜ್ಜೆ +4°C ಗೆ ತಲುಪುತ್ತದೆ.',
      latex: '-3 + 7 = 4',
    },
    hi: {
      explanation:
        'पूर्णांक में ऋणात्मक संख्याएँ, शून्य और धनात्मक संख्याएँ शामिल हैं। संख्या रेखा पर दाईं ओर जाने से मान बढ़ता है।',
      hint: 'तापमान या संख्या रेखा की कल्पना करें: ऋणात्मक संख्या घटाने पर हम दाईं ओर जाते हैं।',
      example: 'यदि तापमान -3°C से 7°C बढ़ता है, तो 3 कदम पर 0°C और 4 कदम आगे +4°C होता है।',
      latex: '-3 + 7 = 4',
    },
  },
  decimals_percentages: {
    en: {
      explanation:
        'Percent means "out of 100". To convert a fraction to a percentage, scale it to denominator 100 or multiply by 100%.',
      hint: 'Remember key benchmarks: 1/4 = 25%, 1/2 = 50%, 3/4 = 75%.',
      example: '20% discount on a ₹500 bag means ₹20 off for every ₹100, which is 5 × ₹20 = ₹100 off.',
      latex: '\\frac{3}{4} \\times 100\\% = 75\\%',
    },
    kn: {
      explanation: 'ಶೇಕಡಾವಾರು ಎಂದರೆ "100 ಕ್ಕೆ ಎಷ್ಟು" ಎಂದರ್ಥ. ಭಿನ್ನರಾಶಿಯನ್ನು 100 ರಿಂದ ಗುಣಿಸಿದರೆ ಶೇಕಡಾವಾರು ಸಿಗುತ್ತದೆ.',
      hint: '1/4 = 25%, 1/2 = 50%, 3/4 = 75% ಎಂದು ನೆನಪಿಡಿ.',
      example: '₹500 ಬೆಲೆಯ ಬ್ಯಾಗ್ ಮೇಲೆ 20% ರಿಯಾಯಿತಿ ಎಂದರೆ ಪ್ರತಿ ₹100 ಕ್ಕೆ ₹20, ಅಂದರೆ ಒಟ್ಟು ₹100 ರಿಯಾಯಿತಿ.',
      latex: '20\\% \\text{ of } 500 = 100',
    },
    hi: {
      explanation: 'प्रतिशत का अर्थ है "प्रति 100"। किसी भिन्न को प्रतिशत में बदलने के लिए उसे 100 से गुणा करते हैं।',
      hint: 'याद रखें: 1/4 = 25%, 1/2 = 50%, 3/4 = 75%।',
      example: '₹500 के बैग पर 20% छूट का मतलब हर ₹100 पर ₹20 कम, यानी कुल ₹100 की छूट।',
      latex: '\\frac{20}{100} \\times 500 = 100',
    },
  },
  ratios_proportions: {
    en: {
      explanation:
        'A ratio compares two quantities in a fixed order. To solve proportion problems, find the value of 1 unit first (unitary method), then multiply.',
      hint: 'Always keep both sides scaled by the same multiplier—never just add a constant.',
      example: 'If 4 notebooks cost ₹120, 1 notebook costs ₹30, so 7 notebooks cost 7 × ₹30 = ₹210.',
      latex: '\\frac{120}{4} = 30 \\implies 30 \\times 7 = 210',
    },
    kn: {
      explanation: 'ಅನುಪಾತವು ಎರಡು ಪ್ರಮಾಣಗಳನ್ನು ಹೋಲಿಸುತ್ತದೆ. ಮೊದಲು 1 ವಸ್ತುವಿನ ಬೆಲೆ ಕಂಡುಹಿಡಿದು ನಂತರ ಬೇಕಾದ ಸಂಖ್ಯೆಯಿಂದ ಗುಣಿಸಿ.',
      hint: 'ಎರಡೂ ಬದಿಗಳನ್ನು ಒಂದೇ ಸಂಖ್ಯೆಯಿಂದ ಗುಣಿಸಿ ಅಥವಾ ಭಾಗಿಸಿ.',
      example: '4 ನೋಟ್‌ಬುಕ್ ಬೆಲೆ ₹120 ಆದರೆ 1 ನೋಟ್‌ಬುಕ್ ಬೆಲೆ ₹30, ಆದ್ದರಿಂದ 7 ನೋಟ್‌ಬುಕ್ ಬೆಲೆ ₹210.',
      latex: '12 : 18 = 2 : 3',
    },
    hi: {
      explanation: 'अनुपात दो मात्राओं की तुलना करता है। पहले 1 इकाई का मान निकालें (ऐकिक नियम), फिर आवश्यक संख्या से गुणा करें।',
      hint: 'दोनों संख्याओं को समान गुणज से गुणा या भाग करें।',
      example: 'यदि 4 कॉपियाँ ₹120 की हैं, तो 1 कॉपी ₹30 की और 7 कॉपियाँ ₹210 की होंगी।',
      latex: '12 : 18 = 2 : 3',
    },
  },
  linear_equations: {
    en: {
      explanation:
        'An equation is like a weighing balance. Whatever operation you do to one side, do the exact same inverse operation to the other side to isolate x.',
      hint: 'Undo addition/subtraction first, then undo multiplication/division.',
      example: 'In 2x + 5 = 19, subtract 5 from both sides to get 2x = 14, then divide both sides by 2 to get x = 7.',
      latex: '2x + 5 = 19 \\implies 2x = 14 \\implies x = 7',
    },
    kn: {
      explanation: 'ಸಮೀಕರಣವು ತಕ್ಕಡಿಯಂತೆ ಸಮತೋಲನದಲ್ಲಿರುತ್ತದೆ. x ಅನ್ನು ಒಂಟಿಯಾಗಿ ಮಾಡಲು ಎರಡೂ ಬದಿಗಳಲ್ಲಿ ವಿರುದ್ಧ ಕ್ರಿಯೆಯನ್ನು ಮಾಡಿ.',
      hint: 'ಮೊದಲು + ಅಥವಾ - ತೆಗೆದುಹಾಕಿ, ನಂತರ × ಅಥವಾ ÷ ತೆಗೆದುಹಾಕಿ.',
      example: '2x + 5 = 19 ರಲ್ಲಿ ಎರಡೂ ಕಡೆ 5 ಕಳೆದರೆ 2x = 14, ನಂತರ 2 ರಿಂದ ಭಾಗಿಸಿದರೆ x = 7.',
      latex: '2x + 5 = 19 \\implies x = 7',
    },
    hi: {
      explanation: 'समीकरण एक तराजू की तरह संतुलित होता है। x का मान निकालने के लिए दोनों पक्षों पर विपरीत संक्रिया करें।',
      hint: 'पहले जोड़/घटाव हटाएँ, फिर गुणा/भाग।',
      example: '2x + 5 = 19 में दोनों तरफ से 5 घटाएँ: 2x = 14, फिर 2 से भाग दें: x = 7।',
      latex: '2x + 5 = 19 \\implies x = 7',
    },
  },
  geometry_angles: {
    en: {
      explanation:
        'Angles inside any triangle always add up to 180°, and angles on a straight line (linear pair) also sum to 180°.',
      hint: 'Add the known angles first, then subtract from 180°.',
      example: 'If two angles of a triangle are 60° and 70°, their sum is 130°, so the third angle is 180° - 130° = 50°.',
      latex: '\\angle A + \\angle B + \\angle C = 180^\\circ',
    },
    kn: {
      explanation: 'ಯಾವುದೇ ತ್ರಿಭುಜದ ಮೂರು ಒಳಕೋನಗಳ ಮೊತ್ತ ಯಾವಾಗಲೂ 180° ಆಗಿರುತ್ತದೆ.',
      hint: 'ತಿಳಿದಿರುವ ಕೋನಗಳನ್ನು ಕೂಡಿಸಿ 180° ರಿಂದ ಕಳೆಯಿರಿ.',
      example: 'ಎರಡು ಕೋನಗಳು 60° ಮತ್ತು 70° ಆದರೆ, 180° - 130° = 50°.',
      latex: '60^\\circ + 70^\\circ + 50^\\circ = 180^\\circ',
    },
    hi: {
      explanation: 'किसी भी त्रिभुज के तीनों अंतःकोणों का योग हमेशा 180° होता है, और सीधी रेखा पर बने कोणों का योग भी 180° होता है।',
      hint: 'दिए गए कोणों को जोड़कर 180° में से घटाएँ।',
      example: 'यदि दो कोण 60° और 70° हैं, तो तीसरा कोण 180° - 130° = 50° होगा।',
      latex: '60^\\circ + 70^\\circ + 50^\\circ = 180^\\circ',
    },
  },
};
