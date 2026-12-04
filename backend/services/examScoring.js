const paper1Sections = [
  { end: 4, type: 'SINGLE', positive: 3, negative: -1 },
  { end: 8, type: 'MULTIPLE', positive: 4, negative: -1, partial: true },
  { end: 12, type: 'NUMERICAL', positive: 4, negative: 0 },
  { end: 16, type: 'SINGLE', positive: 4, negative: -1 }
];

const paper2Sections = [
  { end: 4, type: 'SINGLE', positive: 3, negative: -1 },
  { end: 9, type: 'MULTIPLE', positive: 4, negative: -1, partial: true },
  { end: 14, type: 'NUMERICAL', positive: 4, negative: 0 },
  { end: 18, type: 'NUMERICAL', positive: 2, negative: 0 }
];

const getSection = (format, index) => {
  const sections = format === 'JEE-Advanced-Paper-1' ? paper1Sections :
    format === 'JEE-Advanced-Paper-2' ? paper2Sections : null;
  if (!sections) return null;
  const questionsPerSubject = format === 'JEE-Advanced-Paper-1' ? 16 : 18;
  const subjectQuestionIndex = index % questionsPerSubject;
  return sections.find(section => subjectQuestionIndex < section.end);
};

const asArray = value => (Array.isArray(value) ? value :
  (typeof value === 'string' && value.includes(',') ? value.split(',') : [value]))
  .map(item => item == null ? '' : item.toString().trim()).filter(Boolean);

const scoreAnswer = (question, answer, index, format) => {
  const section = getSection(format, index);
  const type = section ? section.type : (question.questionType || 'SINGLE');
  const attempted = Array.isArray(answer) ? answer.length > 0 : answer != null && answer.toString().trim() !== '';
  if (!attempted) return { marks: 0, attempted: false, correct: false };

  const positive = section ? section.positive : (question.marks || 0);
  const negative = section ? section.negative : -1;
  if (type === 'NUMERICAL') {
    const submitted = parseFloat(answer);
    const expected = parseFloat(question.answer);
    const correct = !Number.isNaN(submitted) && !Number.isNaN(expected) && submitted.toFixed(2) === expected.toFixed(2);
    return { marks: correct ? positive : negative, attempted: true, correct };
  }

  if (type === 'MULTIPLE') {
    const submitted = asArray(answer);
    const expected = asArray(question.answer);
    const exact = submitted.length === expected.length && submitted.every(item => expected.includes(item));
    if (exact) return { marks: positive, attempted: true, correct: true };
    if (!section) {
      const noWrongOptions = submitted.every(item => expected.includes(item));
      return { marks: noWrongOptions ? (submitted.length / Math.max(expected.length, 1)) * positive : negative, attempted: true, correct: false };
    }
    if (section && section.partial) {
      const allOptionsCorrect = expected.length === 4;
      const selectedAreCorrect = submitted.every(item => expected.includes(item));
      if (allOptionsCorrect && submitted.length === 3) return { marks: 3, attempted: true, correct: false };
      if (expected.length >= 3 && submitted.length === 2 && selectedAreCorrect) return { marks: 2, attempted: true, correct: false };
      if (expected.length >= 2 && submitted.length === 1 && selectedAreCorrect) return { marks: 1, attempted: true, correct: false };
    }
    return { marks: negative, attempted: true, correct: false };
  }

  const correct = question.answer != null && question.answer.toString().trim() === answer.toString().trim();
  return { marks: correct ? positive : negative, attempted: true, correct };
};

module.exports = { getSection, scoreAnswer };
