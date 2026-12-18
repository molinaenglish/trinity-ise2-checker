module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { format, title, prompt, text, passcode } = req.body || {};

    // 1. Verify Class Passcode
    const requiredPasscode = (process.env.CLASS_PASSCODE || '').trim();
    if (requiredPasscode && (passcode || '').trim() !== requiredPasscode) {
      return res.status(401).json({
        error: 'Incorrect class passcode. Please check with your teacher and try again.'
      });
    }

    // 2. Verify Gemini API Key
    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      return res.status(500).json({
        error: 'Server configuration error: GEMINI_API_KEY is missing in Vercel Environment Variables.'
      });
    }

    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'Please enter your writing text before checking.' });
    }

    // 3. Deterministic word count (body text only)
    const words = text.trim().split(/\s+/).filter(Boolean);
    const wordCount = words.length;

    const formatRules = {
      'Essay': '1 title, 4 paragraphs (P1: introduction, P2 & P3: content points, P4: conclusion/opinion). Tone: formal or semi-formal. Contractions: avoid in formal; very limited/none preferred.',
      'Article': '1 catchy title, 4 paragraphs (P1: introduction, P2 & P3: content points, P4: conclusion/opinion). Tone: semi-formal. Contractions: some contractions are acceptable.',
      'Review': '1 title, 4 paragraphs (P1: introduction, P2 & P3: content points, P4: conclusion/opinion with a clear recommendation). Tone: semi-formal. Contractions: some contractions are acceptable.',
      'Report': 'NO general title. 4 paragraphs (P1: introduction, P2 & P3: content points, P4: conclusion/opinion), and EACH paragraph MUST have its own heading. Bullet points are acceptable. Tone: formal. Contractions: NOT allowed.',
      'Formal Email': 'NO title. Must include formal salutation, standard formal opening and closing lines, and formal sign-off/greeting. Tone: formal. Contractions: NOT allowed.',
      'Informal Email': 'NO title. Must include informal salutation, standard informal opening and closing lines, and informal sign-off/greeting. Tone: informal. Contractions: allowed and encouraged.'
    };

    const selectedRule = formatRules[format] || formatRules['Essay'];

    const systemInstruction = `You are a strict, thorough Trinity ISE II (CEFR B2) English Writing Examiner.
Evaluate the student's writing carefully according to these rules:

UNIVERSAL RULES:
1. Target word count: 150-180 words (exact body word count is ${wordCount} words).
2. Spelling standard: Accept either British English or American English, as long as the student is consistent throughout.
3. Explanation language: Always write all feedback and explanations in clear, encouraging, B2-friendly English.
4. Required 5 Grammar Structures (must check all 5 in EVERY format):
   - Modal verbs (e.g., should, must, might, could, ought to, have to)
   - Reported speech (e.g., said that..., told me that..., experts agree/argue/claim that..., they say that...)
   - Relative clauses (e.g., who, which, that, where, whose)
   - Passive voice (e.g., is made, are encouraged, could be resolved, should be banned)
   - Conditional sentences (e.g., If..., unless..., provided that... with a result clause)

STRICT CORRECTION RULES (DO NOT BE LENIENT):
- Inspect EVERY sentence carefully like a real B2 English teacher marking an exam paper.
- You MUST catch and list:
  1. Spelling mistakes and typos (including British/American inconsistency).
  2. Grammar errors (verb tenses, subject-verb agreement, articles a/an/the, singular/plural consistency, relative pronouns like who vs that for people, passive voice misuse).
  3. Wrong prepositions (e.g., "time of learning from", "encouraged by children", "focus of bullying by performing").
  4. Unnatural collocations or false friends (e.g., "implanting good values" -> "instilling good values", "the sports subject" -> "PE / sports").
  5. Punctuation errors (missing commas around linkers like "in my opinion", run-on sentences, extra spaces).
  6. Awkward or overly informal phrasing for the chosen format.
- Keep the student's original ideas and paragraph structure intact, and do NOT insert missing grammar structures into "correctedText".
- EVERY single change you make between the student's original text and "correctedText" MUST appear as an item in the "corrections" array, in the EXACT order it appears in the text. Never return an empty "corrections" array if there are any grammar, preposition, collocation, punctuation, or phrasing issues.

CRITICAL ACCURACY RULES FOR GRAMMAR CHECKLIST:
- NEVER invent, rewrite, or imagine an example sentence that the student did not actually write.
- Every string in "examples" MUST be an EXACT, word-for-word quote copied directly from "correctedText".
- If the student did NOT actually use a structure in their text, you MUST set "found": false, "examples": [], and provide a minimal-change suggestion in "missingSuggestion" wrapping ONLY the newly added words in <RED>...</RED> tags.
- Your "scores.grammar" score and feedback MUST 100% match your "grammarChecklist" AND the number/severity of errors in "corrections".

SELECTED FORMAT: ${format}
FORMAT RULES: ${selectedRule}

SCORING RULES (5 criteria, each scored 0 to 5):
- format: 5 if layout, paragraphs, title/headings/salutations match the format rules perfectly; reduce for missing elements.
- wordCount: 5 if within 150-180 words; 4 if slightly outside (140-149 or 181-190); 3 if moderately outside (130-139 or 191-205); 2 or lower if far outside.
- tone: 5 if tone, register, and contraction usage match the format rules; reduce for tone slips or inappropriate contractions.
- vocabulary: 5 if B2-level, task-appropriate, varied with minimal repetition; reduce for repetition, basic A2/B1 phrasing, or wrong collocations/word choices.
- grammar: 5 if ALL 5 target grammar structures are "found": true and used accurately with almost no errors; reduce by at least 1 point for each missing structure ("found": false) or for multiple grammar/spelling corrections.

OUTPUT FORMAT:
Return ONLY a valid JSON object matching this exact schema (no markdown code fences, no extra text):
{
  "correctedText": "The full corrected body text with all spelling, grammar, preposition, collocation, punctuation, and phrasing issues fixed.",
  "corrections": [
    {
      "original": "exact wrong or awkward phrase from student text",
      "corrected": "corrected phrase",
      "explanation": "Short B2-friendly explanation of why it was changed"
    }
  ],
  "grammarChecklist": [
    {
      "structure": "Modal verbs",
      "found": true,
      "examples": ["exact quote from correctedText"],
      "missingSuggestion": ""
    },
    {
      "structure": "Reported speech",
      "found": true,
      "examples": ["exact quote from correctedText"],
      "missingSuggestion": ""
    },
    {
      "structure": "Relative clauses",
      "found": true,
      "examples": ["exact quote from correctedText"],
      "missingSuggestion": ""
    },
    {
      "structure": "Passive voice",
      "found": true,
      "examples": ["exact quote from correctedText"],
      "missingSuggestion": ""
    },
    {
      "structure": "Conditional sentences",
      "found": false,
      "examples": [],
      "missingSuggestion": "In paragraph 4, you could add: '<RED>If schools limited hours, students would benefit more.</RED>'"
    }
  ],
  "scores": {
    "format": { "score": 4, "feedback": "B2-friendly explanation..." },
    "wordCount": { "score": 5, "feedback": "B2-friendly explanation..." },
    "tone": { "score": 4, "feedback": "B2-friendly explanation..." },
    "vocabulary": { "score": 4, "feedback": "B2-friendly explanation..." },
    "grammar": { "score": 3, "feedback": "Must match grammarChecklist and corrections above." }
  },
  "overallFeedback": "2-3 sentences of encouraging, actionable B2-friendly summary advice."
}`;

    const userContent = `Format: ${format}
Title: ${title ? title : '(None provided)'}
Task Prompt: ${prompt ? prompt : '(No prompt provided)'}
Exact Body Word Count: ${wordCount}

Student Text:
${text}`;

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`;

    const geminiRes = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: 'user', parts: [{ text: userContent }] }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json'
        }
      })
    });

    if (!geminiRes.ok) {
      const errData = await geminiRes.json().catch(() => ({}));
      const msg = errData?.error?.message || `Gemini API error (${geminiRes.status})`;
      return res.status(502).json({ error: msg });
    }

    const geminiData = await geminiRes.json();
    const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      return res.status(502).json({ error: 'The AI returned an empty response. Please try again.' });
    }

    let parsed;
    try {
      const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
      parsed = JSON.parse(cleaned);
    } catch (e) {
      return res.status(502).json({ error: 'Could not parse AI feedback. Please try clicking Check Writing again.' });
    }

    // Enforce strict Pass/Fail rule in code: every criterion must be >= 3
    const s = parsed.scores || {};
    const scoreVals = [
      Number(s.format?.score ?? 0),
      Number(s.wordCount?.score ?? 0),
      Number(s.tone?.score ?? 0),
      Number(s.vocabulary?.score ?? 0),
      Number(s.grammar?.score ?? 0)
    ];
    const passed = scoreVals.every((v) => v >= 3);
    const totalScore = scoreVals.reduce((a, b) => a + b, 0);

    return res.status(200).json({
      ...parsed,
      wordCount,
      passed,
      totalScore
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Unexpected server error.' });
  }
};
