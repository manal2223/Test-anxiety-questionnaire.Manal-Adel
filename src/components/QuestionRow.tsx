import {ANSWER_CHOICES, type AnswerChoice, type StatementItem} from '../data/questionnaire';

interface QuestionRowProps {
  statement: StatementItem;
  selectedAnswer: AnswerChoice | undefined;
  isHighlightedMissing: boolean;
  onSelect: (statementId: number, choice: AnswerChoice) => void;
}

export function QuestionRow({
  statement,
  selectedAnswer,
  isHighlightedMissing,
  onSelect,
}: QuestionRowProps) {
  const labelId = `statement-label-${statement.id}`;

  return (
    <div
      id={`statement-row-${statement.id}`}
      className={`rounded-xl px-3 py-4 sm:px-4 transition-colors duration-200 ${
        isHighlightedMissing
          ? 'bg-[#FFFBEB] ring-2 ring-[#FCD34D]'
          : selectedAnswer
            ? 'bg-[#F0F9FF]/45'
            : 'hover:bg-slate-50/80'
      }`}
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-6">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <span
            aria-hidden="true"
            className={`mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-sm font-semibold tabular-nums transition-colors duration-150 ${
              selectedAnswer
                ? 'bg-[#E0F2FE] text-[#0369A1]'
                : isHighlightedMissing
                  ? 'bg-[#FEF3C7] text-[#92400E]'
                  : 'bg-slate-100 text-slate-600'
            }`}
          >
            {statement.id}
          </span>
          <p
            id={labelId}
            className="text-[15.5px] leading-[1.7] font-medium text-slate-800"
          >
            {statement.text}
          </p>
        </div>

        <div
          role="radiogroup"
          aria-labelledby={labelId}
          className="grid grid-cols-3 gap-2 w-full md:w-[276px] shrink-0"
        >
          {ANSWER_CHOICES.map((choice) => {
            const isSelected = selectedAnswer === choice;
            return (
              <button
                key={choice}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onSelect(statement.id, choice)}
                className={`min-h-[44px] px-3 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] focus-visible:ring-offset-2 ${
                  isSelected
                    ? 'bg-[#E0F2FE] border-2 border-[#0EA5E9] text-[#0369A1] font-semibold shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:border-[#7DD3FC] hover:bg-[#F0F9FF] hover:text-[#0369A1]'
                }`}
              >
                {choice}
              </button>
            );
          })}
        </div>
      </div>

      {isHighlightedMissing && (
        <p className="mt-2 pr-10 text-xs font-medium text-[#92400E]">
          يرجى اختيار الإجابة الأقرب لشعورك لهذه العبارة.
        </p>
      )}
    </div>
  );
}
