// Quiz runner shared by the lesson quiz, the reading questions and the "fill the blank" style checks:
// a question is { prompt, helper?, audioText?, word? {hanzi,pinyin,meaning}, options[], correctIndex,
// explanation?, hint? }. onDone({ correct, total }) fires once at the end.
import { h, svgIcon } from '../kit.js';
import { t } from '../../../i18n/index.js';
import { speak, speechSupported } from './speech.js';
import { speakBtn, bar, backBtn } from './bits.js';

export function QuizRunner(body, questions, { onDone, onAnswer, back } = {}) {
  let index = 0;
  let selected = null;
  let correct = 0;
  let locked = false;

  function render() {
    const q = questions[index];
    if (!q) return;
    body.replaceChildren();
    const answered = selected !== null;
    const isCorrect = answered && selected === q.correctIndex;

    body.append(
      ...(back ? [backBtn(back.onClick)] : []),
      h('div.mn-quiz-head',
        h('span.mn-chip.mn-chip-accent', t('mandarin.q.progress', { i: index + 1, n: questions.length })),
        h('span.mn-chip.mn-chip-ok', `✓ ${correct}`)),
      bar((answered ? index + 1 : index) / questions.length),
      h('div.mn-quiz-prompt',
        q.helper ? h('p.mn-quiz-helper', q.helper) : null,
        h('p.mn-quiz-text', q.prompt),
        q.audioText && speechSupported() ? h('button.btn.btn--ghost.mn-listen', {
          type: 'button', on: { click: () => speak(q.audioText) },
        }, svgIcon('sound', 20), t('mandarin.q.listen')) : null),
      h('div.mn-quiz-opts', q.options.map((opt, oi) => {
        const showOk = answered && oi === q.correctIndex;
        const showBad = answered && selected === oi && oi !== q.correctIndex;
        return h(`button.mn-opt${showOk ? '.ok' : ''}${showBad ? '.bad' : ''}`, {
          type: 'button', disabled: answered,
          dataset: { opt: String(oi) },
          on: { click: () => { if (answered || locked) return; selected = oi; if (oi === q.correctIndex) correct += 1; onAnswer?.(q, oi); render(); } },
        }, opt);
      })),
    );

    if (answered) {
      body.append(h(`div.mn-verdict${isCorrect ? '.ok' : '.bad'}`,
        h('span.mn-chip', isCorrect ? t('mandarin.q.right') : t('mandarin.q.wrong')),
        !isCorrect ? h('span.mn-quiz-answer', t('mandarin.q.answer', { a: q.options[q.correctIndex] })) : null,
        q.word ? h('div.mn-quiz-word',
          h('span.mn-hanzi', q.word.hanzi), speakBtn(q.word.hanzi),
          h('span.mn-pinyin', q.word.pinyin), h('span.mn-meaning', q.word.meaning)) : null,
        q.explanation ? h('p.mn-quiz-explain', q.explanation) : null,
        h('div.mn-quiz-foot',
          q.hint && !isCorrect ? h('small.mn-quiz-hint', `💡 ${q.hint}`) : null,
          h('button.btn', {
            type: 'button',
            on: { click: () => {
              if (index + 1 >= questions.length) { locked = true; onDone?.({ correct, total: questions.length }); return; }
              index += 1; selected = null; render();
            } },
          }, index + 1 >= questions.length ? t('mandarin.q.finish') : t('mandarin.q.next')))));
    }
  }
  render();
  return { destroy() { locked = true; } };
}
