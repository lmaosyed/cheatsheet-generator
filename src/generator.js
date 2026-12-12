const STOPWORDS = new Set([
  "a",
  "about",
  "above",
  "after",
  "again",
  "against",
  "all",
  "also",
  "am",
  "an",
  "and",
  "any",
  "are",
  "as",
  "at",
  "be",
  "because",
  "been",
  "before",
  "being",
  "below",
  "between",
  "both",
  "but",
  "by",
  "can",
  "could",
  "did",
  "do",
  "does",
  "doing",
  "down",
  "during",
  "each",
  "few",
  "for",
  "from",
  "further",
  "had",
  "has",
  "have",
  "having",
  "he",
  "her",
  "here",
  "hers",
  "herself",
  "him",
  "himself",
  "his",
  "how",
  "i",
  "if",
  "in",
  "into",
  "is",
  "it",
  "its",
  "itself",
  "just",
  "me",
  "more",
  "most",
  "my",
  "myself",
  "no",
  "nor",
  "not",
  "now",
  "of",
  "off",
  "on",
  "once",
  "only",
  "or",
  "other",
  "our",
  "ours",
  "ourselves",
  "out",
  "over",
  "own",
  "same",
  "she",
  "should",
  "so",
  "some",
  "such",
  "than",
  "that",
  "the",
  "their",
  "theirs",
  "them",
  "themselves",
  "then",
  "there",
  "these",
  "they",
  "this",
  "those",
  "through",
  "to",
  "too",
  "under",
  "until",
  "up",
  "very",
  "was",
  "we",
  "were",
  "what",
  "when",
  "where",
  "which",
  "while",
  "who",
  "whom",
  "why",
  "will",
  "with",
  "you",
  "your",
  "yours",
  "yourself",
  "yourselves",
]);

function cleanLine(value) {
  return value.replace(/\s+/g, " ").trim();
}

function lineSplit(text) {
  return text
    .split(/\n+/)
    .map(cleanLine)
    .filter(Boolean);
}

function sentenceSplit(text) {
  return text
    .split(/\n+/)
    .flatMap((line) => line.split(/(?<=[.!?])\s+/))
    .map(cleanLine)
    .filter(Boolean);
}

function unique(items, limit) {
  return [...new Set(items.filter(Boolean))].slice(0, limit);
}

function titleCase(line) {
  return line.replace(/\b\w/g, (char) => char.toUpperCase());
}

function normalizeBullet(line) {
  const cleaned = line
    .replace(/^\s*(?:[-*•]|(?:\d+|[A-Za-z])[\).\s-]+)\s*/, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return "";
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

function isLikelyHeading(line) {
  const wordCount = line.split(/\s+/).length;
  if (wordCount === 0 || wordCount > 10) return false;
  if (line.length > 90) return false;
  if (/[.!?]$/.test(line)) return false;

  return (
    /^[A-Z][A-Za-z0-9 ,/&()%-]+$/.test(line) ||
    /^(unit|module|chapter|topic|introduction|overview|definition|types|classification|features|advantages|disadvantages|applications|functions|steps|process|algorithm|testing|conclusion)\b/i.test(line)
  );
}

function isBulletLike(line) {
  return (
    /^\s*(?:[-*•]|(?:\d+|[A-Za-z])[\).\s-]+)/.test(line) ||
    /\b(advantages|disadvantages|types|features|functions|applications|steps|characteristics|components)\b/i.test(line)
  );
}

function isDefinitionSentence(line) {
  return /\b(is|are|means|refers to|defined as|can be defined as)\b/i.test(line);
}

function extractKeywords(text) {
  const counts = new Map();
  const tokens = text.toLowerCase().match(/[a-z][a-z-]{2,}/g) || [];

  for (const token of tokens) {
    if (STOPWORDS.has(token)) continue;
    counts.set(token, (counts.get(token) || 0) + 1);
  }

  return [...counts.entries()]
    .sort((left, right) => right[1] - left[1])
    .slice(0, 14)
    .map(([word]) => word);
}

function buildSections(lines) {
  const sections = [];
  let current = null;

  for (const line of lines) {
    if (isLikelyHeading(line)) {
      if (current && (current.items.length > 0 || current.summary)) {
        sections.push(current);
      }

      current = {
        title: normalizeBullet(line),
        summary: "",
        items: [],
      };
      continue;
    }

    if (!current) {
      current = {
        title: "Main Topic",
        summary: "",
        items: [],
      };
    }

    if (!current.summary && line.split(/\s+/).length >= 6 && isDefinitionSentence(line)) {
      current.summary = normalizeBullet(line);
      continue;
    }

    if (isBulletLike(line) || line.split(/\s+/).length <= 18) {
      current.items.push(normalizeBullet(line));
      continue;
    }

    if (!current.summary) {
      current.summary = normalizeBullet(line);
    } else if (current.items.length < 6) {
      current.items.push(normalizeBullet(line));
    }
  }

  if (current && (current.items.length > 0 || current.summary)) {
    sections.push(current);
  }

  return sections
    .map((section) => ({
      title: section.title,
      summary: cleanLine(section.summary),
      items: unique(section.items.map(normalizeBullet), 8),
    }))
    .filter((section) => section.title || section.summary || section.items.length > 0)
    .slice(0, 12);
}

function buildOverview(sections, sentences, keywords) {
  const overview = [];

  for (const section of sections) {
    if (section.summary) {
      overview.push(`${section.title}: ${section.summary}`);
    } else if (section.items.length > 0) {
      overview.push(`${section.title}: ${section.items.slice(0, 2).join("; ")}`);
    }

    if (overview.length >= 4) break;
  }

  if (overview.length === 0) {
    for (const sentence of sentences) {
      if (sentence.split(/\s+/).length >= 8) {
        overview.push(sentence);
      }

      if (overview.length >= 4) break;
    }
  }

  if (overview.length === 0 && keywords.length > 0) {
    overview.push(`This topic mainly focuses on ${keywords.slice(0, 6).join(", ")}.`);
  }

  return unique(overview, 4);
}

function buildKeyConcepts(sections, keywords) {
  const concepts = [];

  for (const section of sections) {
    if (section.summary) {
      concepts.push(`${section.title}: ${section.summary}`);
    } else if (section.items.length > 0) {
      concepts.push(`${section.title}: ${section.items[0]}`);
    } else {
      concepts.push(section.title);
    }
  }

  for (const keyword of keywords.slice(0, 4)) {
    concepts.push(`${titleCase(keyword)} is an important recurring term in the material.`);
  }

  return unique(concepts, 8);
}

function buildDetailedNotes(sections) {
  const notes = [];

  for (const section of sections) {
    if (section.items.length >= 2) {
      notes.push(`${section.title}: ${section.items.slice(0, 4).join("; ")}`);
    } else if (section.summary && section.items.length === 1) {
      notes.push(`${section.title}: ${section.summary}; ${section.items[0]}`);
    } else if (section.summary) {
      notes.push(`${section.title}: ${section.summary}`);
    }
  }

  return unique(notes, 10);
}

function buildMustRemember(sections) {
  const points = [];

  for (const section of sections) {
    if (section.summary) {
      points.push(`${section.title}: ${section.summary}`);
    }

    for (const item of section.items.slice(0, 3)) {
      points.push(`${section.title}: ${item}`);
    }

    if (points.length >= 10) break;
  }

  return unique(points, 10);
}

function buildQuickFlow(sections) {
  const flow = [];

  for (const section of sections) {
    for (const item of section.items) {
      if (/^(first|second|third|finally|step|phase|stage)\b/i.test(item) || /^\d+/.test(item)) {
        flow.push(item);
      }
    }
  }

  if (flow.length === 0) {
    for (const section of sections) {
      if (section.items.length >= 3) {
        flow.push(...section.items.slice(0, 4));
        break;
      }
    }
  }

  return unique(flow, 8);
}

function buildLikelyQuestions(sections, keywords) {
  const questions = [];

  for (const section of sections.slice(0, 5)) {
    questions.push(`Explain ${section.title.toLowerCase()}.`);

    if (section.items.length >= 2) {
      questions.push(`Write short notes on ${section.title.toLowerCase()} and list its main points.`);
    }
  }

  if (keywords.length >= 2) {
    questions.push(`Differentiate between ${keywords[0]} and ${keywords[1]}.`);
  }

  return unique(questions, 8);
}

function buildReadyAnswers(sections) {
  const answers = [];

  for (const section of sections.slice(0, 5)) {
    const bulletSet = section.items.slice(0, 4);

    if (section.summary && bulletSet.length > 0) {
      answers.push(
        `${section.title}: start with "${section.summary}" and then write ${bulletSet.join(", ")}.`,
      );
    } else if (section.summary) {
      answers.push(`${section.title}: start with "${section.summary}" and add a short explanation.`);
    } else if (bulletSet.length > 0) {
      answers.push(`${section.title}: write the answer around ${bulletSet.join(", ")}.`);
    }
  }

  return unique(answers, 8);
}

function buildAnswerFrame(sections) {
  const titles = unique(sections.map((section) => section.title), 4);

  return [
    "Start with a one-line definition or introduction.",
    titles.length > 0
      ? `Use subheadings such as ${titles.join(", ")} where relevant.`
      : "Use short subheadings to break the answer into clear parts.",
    "Write 3 to 5 direct bullet points from the notes instead of long paragraphs.",
    "If there are types, steps, features, or advantages, list them in order.",
    "End with one short concluding line on importance or use.",
  ];
}

function buildRawPreview(lines) {
  return unique(lines.slice(0, 20).map(normalizeBullet), 16);
}

function generateCheatsheet(extracted) {
  const text = extracted.text || "";

  if (!text.trim()) {
    throw new Error("The file text could not be extracted cleanly.");
  }

  const lines = lineSplit(text);
  const sentences = sentenceSplit(text);
  const sections = buildSections(lines);
  const keywords = extractKeywords(text);

  return {
    title: "Cheatsheet for Exam Ready Notes",
    overview: buildOverview(sections, sentences, keywords),
    keywords,
    keyConcepts: buildKeyConcepts(sections, keywords),
    detailedNotes: buildDetailedNotes(sections),
    mustRemember: buildMustRemember(sections),
    quickFlow: buildQuickFlow(sections),
    likelyQuestions: buildLikelyQuestions(sections, keywords),
    readyAnswers: buildReadyAnswers(sections),
    answerFrame: buildAnswerFrame(sections),
    rawPreview: buildRawPreview(lines),
  };
}

module.exports = {
  generateCheatsheet,
};
