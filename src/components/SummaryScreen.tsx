import {motion} from 'motion/react';
import {Edit3, HeartHandshake} from 'lucide-react';
import {
  STATEMENTS,
  THANK_YOU_MESSAGE,
  type QuestionnaireFormState,
} from '../data/questionnaire';

interface SummaryScreenProps {
  formState: QuestionnaireFormState;
  onEditAnswers: () => void;
}

export function SummaryScreen({formState, onEditAnswers}: SummaryScreenProps) {
  return (
    <motion.div
      initial={{opacity: 0, y: 10}}
      animate={{opacity: 1, y: 0}}
      transition={{duration: 0.25, ease: [0.16, 1, 0.3, 1]}}
      className="space-y-6"
    >
      {/* Warm Thank You Card */}
      <section className="rounded-2xl bg-white p-6 sm:p-8 text-center shadow-[0_4px_24px_-4px_rgba(15,23,42,0.06)]">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#059669]">
          <HeartHandshake className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 leading-relaxed text-balance max-w-2xl mx-auto">
          {THANK_YOU_MESSAGE}
        </h1>
      </section>

      {/* Clean Text Summary Card (Word-Only, Zero Scores or Numbers) */}
      <section
        aria-label="ملخص إجاباتك"
        className="rounded-2xl bg-white p-6 sm:p-8 shadow-[0_4px_24px_-4px_rgba(15,23,42,0.06)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <h2 className="font-display text-lg font-bold text-slate-900">
            ملخص إجاباتك
          </h2>
          <button
            type="button"
            onClick={onEditAnswers}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg text-sm font-medium text-[#0369A1] hover:bg-[#F0F9FF] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9]"
          >
            <Edit3 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>العودة لتعديل الإجابات</span>
          </button>
        </div>

        {/* Basic Info Summary Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-b border-slate-100">
          <div className="rounded-xl bg-slate-50/80 px-4 py-3">
            <span className="block text-xs font-medium text-slate-500 mb-1">
              الاسم (أو الرمز الخاص بك)
            </span>
            <span className="text-base font-semibold text-slate-900">
              {formState.studentName.trim()}
            </span>
          </div>
          <div className="rounded-xl bg-slate-50/80 px-4 py-3">
            <span className="block text-xs font-medium text-slate-500 mb-1">
              النوع
            </span>
            <span className="text-base font-semibold text-slate-900">
              {formState.gender}
            </span>
          </div>
        </div>

        {/* 10 Statements Word-Only Responses */}
        <div className="divide-y divide-slate-100 mt-2">
          {STATEMENTS.map((statement) => {
            const answerWord = formState.answers[statement.id];
            return (
              <div
                key={statement.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4"
              >
                <div className="flex items-start gap-2.5 flex-1">
                  <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs font-semibold text-slate-600 tabular-nums">
                    {statement.id}
                  </span>
                  <p className="text-[15px] leading-relaxed text-slate-700">
                    {statement.text}
                  </p>
                </div>
                <div className="pr-8 sm:pr-0 shrink-0">
                  <span className="inline-flex items-center justify-center min-w-[78px] rounded-lg bg-[#E0F2FE]/80 border border-[#BAE6FD] px-3 py-1.5 text-sm font-semibold text-[#0369A1]">
                    {answerWord}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Open Feedback Summary */}
        <div className="mt-4 pt-4 border-t border-slate-100">
          <h3 className="text-sm font-semibold text-slate-700 mb-2">
            ما أكثر شيء يُشعرك بالقلق أو التوتر قبل الاختبار أو أثناءه؟
          </h3>
          <p className="rounded-xl bg-slate-50/80 px-4 py-3 text-[15px] leading-relaxed text-slate-700 whitespace-pre-wrap">
            {formState.openFeedback.trim()
              ? formState.openFeedback.trim()
              : 'لم تتم إضافة ملاحظة.'}
          </p>
        </div>
      </section>
    </motion.div>
  );
}
