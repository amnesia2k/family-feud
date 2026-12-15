import { TRUE_FALSE_OPTIONS, type QuestionKind, type QuizQuestion } from "../types.ts";

// The question card's edits, kept pure so the card stays a thin form. Each
// returns a new question; options, right answers and option pictures move
// together, because they are matched by position.

export function setKind(q: QuizQuestion, kind: QuestionKind): QuizQuestion {
  if ((q.kind ?? "quiz") === kind) return q;
  if (kind === "truefalse") {
    const answer = q.answers.find((a) => a < TRUE_FALSE_OPTIONS.length) ?? 0;
    return { ...q, kind, options: [...TRUE_FALSE_OPTIONS], answers: [answer], optionImages: undefined };
  }
  return { ...q, kind: undefined, options: ["", "", "", ""], answers: [0] };
}

export function setOptionText(q: QuizQuestion, index: number, text: string): QuizQuestion {
  return { ...q, options: q.options.map((o, i) => (i === index ? text : o)) };
}

export function setOptionImage(q: QuizQuestion, index: number, image: string | null): QuizQuestion {
  const images = q.options.map((_, i) => (i === index ? image : (q.optionImages?.[i] ?? null)));
  return { ...q, optionImages: images.some(Boolean) ? images : undefined };
}

export function addOption(q: QuizQuestion): QuizQuestion {
  return { ...q, options: [...q.options, ""], optionImages: q.optionImages ? [...q.optionImages, null] : undefined };
}

/** Drops an option and shifts the right answers after it, so they still point at the same options. */
export function removeOption(q: QuizQuestion, index: number): QuizQuestion {
  const answers = q.answers.filter((a) => a !== index).map((a) => (a > index ? a - 1 : a));
  const optionImages = q.optionImages?.filter((_, i) => i !== index);
  return { ...q, options: q.options.filter((_, i) => i !== index), answers, optionImages: optionImages?.some(Boolean) ? optionImages : undefined };
}

/** Ticks or unticks an option as right. True or false questions have exactly one. */
export function toggleAnswer(q: QuizQuestion, index: number): QuizQuestion {
  if (q.kind === "truefalse") return { ...q, answers: [index] };
  const answers = q.answers.includes(index) ? q.answers.filter((a) => a !== index) : [...q.answers, index].sort((a, b) => a - b);
  return { ...q, answers };
}
