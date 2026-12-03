import {useRef, useState, type FormEvent} from 'react';
import {MotionConfig} from 'motion/react';
import {AlertCircle, Lock, Send} from 'lucide-react';
import {AdminDashboard} from './components/AdminDashboard';
import {AdminPinModal} from './components/AdminPinModal';
import {QuestionRow} from './components/QuestionRow';
import {SummaryScreen} from './components/SummaryScreen';
import {
  GENDER_OPTIONS,
  OPEN_QUESTION_LABEL,
  STATEMENTS,
  STATEMENTS_SUBTITLE,
  SUBMIT_BUTTON_LABEL,
  WELCOME_MESSAGE,
  WELCOME_TITLE,
  type AnswerChoice,
  type GenderOption,
  type QuestionnaireFormState,
} from './data/questionnaire';
import {submitQuestionnaireResponse} from './lib/submissions';

const INITIAL_FORM_STATE: QuestionnaireFormState = {
  studentName: '',
  gender: null,
  answers: {},
  openFeedback: '',
};

function buildGentleValidationMessage(
  missingName: boolean,
  missingGender: boolean,
  missingStatementIds: number[],
): string {
  const parts: string[] = [];
  if (missingName) {
    parts.push('كتابة الاسم أو الرمز');
  }
  if (missingGender) {
    parts.push('اختيار النوع');
  }
  if (missingStatementIds.length === 1) {
    parts.push(`الإجابة عن العبارة رقم ${missingStatementIds[0]}`);
  } else if (missingStatementIds.length > 1) {
    parts.push(`الإجابة عن العبارات (${missingStatementIds.join('، ')})`);
  }
  return `لطفاً، يتبقى ${parts.join(' و')} لإتمام الاستبيان بكل هدوء.`;
}

export default function App() {
  const [formState, setFormState] = useState<QuestionnaireFormState>(INITIAL_FORM_STATE);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);

  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [isDashboardUnlocked, setIsDashboardUnlocked] = useState(false);

  const nameInputRef = useRef<HTMLInputElement>(null);

  const missingName = hasAttemptedSubmit && !formState.studentName.trim();
  const missingGender = hasAttemptedSubmit && formState.gender === null;
  const missingStatementIds = hasAttemptedSubmit
    ? STATEMENTS.filter((s) => !formState.answers[s.id]).map((s) => s.id)
    : [];
  const hasMissingFields =
    missingName || missingGender || missingStatementIds.length > 0;

  const handleNameChange = (value: string) => {
    setFormState((prev) => ({...prev, studentName: value}));
    if (submitError) setSubmitError(null);
  };

  const handleGenderSelect = (gender: GenderOption) => {
    setFormState((prev) => ({...prev, gender}));
    if (submitError) setSubmitError(null);
  };

  const handleStatementSelect = (statementId: number, choice: AnswerChoice) => {
    setFormState((prev) => ({
      ...prev,
      answers: {
        ...prev.answers,
        [statementId]: choice,
      },
    }));
    if (submitError) setSubmitError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    const needsName = !formState.studentName.trim();
    const needsGender = formState.gender === null;
    const unansweredIds = STATEMENTS.filter(
      (s) => !formState.answers[s.id],
    ).map((s) => s.id);

    if (needsName || needsGender || unansweredIds.length > 0) {
      setHasAttemptedSubmit(true);

      requestAnimationFrame(() => {
        if (needsName) {
          const card = document.getElementById('basic-info-card');
          card?.scrollIntoView({behavior: 'smooth', block: 'center'});
          nameInputRef.current?.focus({preventScroll: true});
        } else if (needsGender) {
          const genderEl = document.getElementById('gender-selector-group');
          genderEl?.scrollIntoView({behavior: 'smooth', block: 'center'});
        } else if (unansweredIds.length > 0) {
          const firstMissingRow = document.getElementById(
            `statement-row-${unansweredIds[0]}`,
          );
          firstMissingRow?.scrollIntoView({behavior: 'smooth', block: 'center'});
        }
      });

      return;
    }

    setHasAttemptedSubmit(false);
    setIsSubmitting(true);

    try {
      await submitQuestionnaireResponse(formState);
      setIsSubmitted(true);
      window.scrollTo({top: 0, behavior: 'smooth'});
    } catch {
      setSubmitError(
        'تعذر حفظ الإجابات حالياً بسبب الاتصال، يرجى المحاولة مرة أخرى بعد لحظات.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditAnswers = () => {
    setIsSubmitted(false);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  if (isDashboardUnlocked) {
    return (
      <MotionConfig reducedMotion="user">
        <AdminDashboard
          onExit={() => {
            setIsDashboardUnlocked(false);
            window.scrollTo({top: 0, behavior: 'smooth'});
          }}
        />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F8FAFC] relative flex flex-col">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,_rgba(14,165,233,0.08)_0%,_rgba(16,185,129,0.04)_45%,_transparent_75%)]"
        />

        <main className="relative mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
          {isSubmitted ? (
            <SummaryScreen
              formState={formState}
              onEditAnswers={handleEditAnswers}
            />
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              {/* First: Title & Welcome Card */}
              <header className="rounded-2xl bg-white p-6 sm:p-8 shadow-[0_4px_24px_-4px_rgba(15,23,42,0.06)]">
                <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-medium text-[#0369A1] mb-3">
                  <span>١٠ عبارات قصيرة</span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span>أقل من دقيقة واحدة</span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className="text-[#047857]">إجابات سرية تماماً</span>
                </div>

                <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
                  {WELCOME_TITLE}
                </h1>

                <p className="mt-4 text-[15.5px] sm:text-base leading-[1.9] text-slate-600">
                  {WELCOME_MESSAGE}
                </p>
              </header>

              {/* Second: Basic Information Card (Single Coordinated Row) */}
              <section
                id="basic-info-card"
                aria-label="البيانات الأساسية"
                className="rounded-2xl bg-white p-6 sm:p-7 shadow-[0_4px_24px_-4px_rgba(15,23,42,0.06)]"
              >
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                  {/* Name or Code Input */}
                  <div className="md:col-span-7">
                    <label
                      htmlFor="student-name-input"
                      className="block text-sm font-semibold text-slate-800 mb-2"
                    >
                      الاسم (أو الرمز الخاص بك)
                      <span className="text-[#0EA5E9] mr-1" aria-hidden="true">
                        *
                      </span>
                    </label>
                    <input
                      ref={nameInputRef}
                      id="student-name-input"
                      type="text"
                      required
                      maxLength={120}
                      value={formState.studentName}
                      onChange={(e) => handleNameChange(e.target.value)}
                      placeholder="اكتب اسمك أو الرمز الخاص بك هنا..."
                      className={`w-full h-12 rounded-xl px-4 text-[15px] text-slate-900 placeholder:text-slate-400 transition-all duration-150 focus:outline-none ${
                        missingName
                          ? 'bg-[#FFFBEB] border-2 border-[#F59E0B] focus:ring-4 focus:ring-[#F59E0B]/15'
                          : 'bg-slate-50/70 border border-slate-200 focus:bg-white focus:border-[#0EA5E9] focus:ring-4 focus:ring-[#0EA5E9]/10'
                      }`}
                    />
                    {missingName && (
                      <p className="mt-1.5 text-xs font-medium text-[#92400E]">
                        يرجى كتابة الاسم أو الرمز الخاص بك.
                      </p>
                    )}
                  </div>

                  {/* Gender Selector Buttons */}
                  <div id="gender-selector-group" className="md:col-span-5">
                    <span className="block text-sm font-semibold text-slate-800 mb-2">
                      النوع
                      <span className="text-[#0EA5E9] mr-1" aria-hidden="true">
                        *
                      </span>
                    </span>
                    <div
                      role="radiogroup"
                      aria-label="النوع"
                      className={`grid grid-cols-2 gap-2.5 rounded-xl ${
                        missingGender
                          ? 'p-1 bg-[#FFFBEB] ring-2 ring-[#FCD34D]'
                          : ''
                      }`}
                    >
                      {GENDER_OPTIONS.map((option) => {
                        const isSelected = formState.gender === option;
                        return (
                          <button
                            key={option}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            onClick={() => handleGenderSelect(option)}
                            className={`h-12 rounded-xl text-[15px] font-medium whitespace-nowrap transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] focus-visible:ring-offset-2 ${
                              isSelected
                                ? 'bg-[#E0F2FE] border-2 border-[#0EA5E9] text-[#0369A1] font-semibold shadow-xs'
                                : 'bg-slate-50/70 border border-slate-200 text-slate-700 hover:bg-[#F0F9FF] hover:border-[#7DD3FC] hover:text-[#0369A1]'
                            }`}
                          >
                            {option}
                          </button>
                        );
                      })}
                    </div>
                    {missingGender && (
                      <p className="mt-1.5 text-xs font-medium text-[#92400E]">
                        يرجى اختيار النوع للمتابعة.
                      </p>
                    )}
                  </div>
                </div>
              </section>

              {/* Third: Questionnaire Statements Card */}
              <section
                aria-label="عبارات الاستبيان"
                className="rounded-2xl bg-white p-5 sm:p-7 shadow-[0_4px_24px_-4px_rgba(15,23,42,0.06)]"
              >
                <div className="pb-4 mb-2 border-b border-slate-100">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    {STATEMENTS_SUBTITLE}
                  </h2>
                </div>

                <div className="divide-y divide-slate-100 space-y-1">
                  {STATEMENTS.map((statement) => (
                    <QuestionRow
                      key={statement.id}
                      statement={statement}
                      selectedAnswer={formState.answers[statement.id]}
                      isHighlightedMissing={missingStatementIds.includes(statement.id)}
                      onSelect={handleStatementSelect}
                    />
                  ))}
                </div>
              </section>

              {/* Fourth: Optional Open-Ended Question */}
              <section
                aria-label="سؤال ختامي اختياري"
                className="rounded-2xl bg-white p-6 sm:p-7 shadow-[0_4px_24px_-4px_rgba(15,23,42,0.06)]"
              >
                <label
                  htmlFor="open-feedback-input"
                  className="block font-display text-[15.5px] sm:text-base font-semibold text-slate-800 mb-3 leading-relaxed"
                >
                  {OPEN_QUESTION_LABEL}
                </label>
                <textarea
                  id="open-feedback-input"
                  rows={3}
                  maxLength={1500}
                  value={formState.openFeedback}
                  onChange={(e) =>
                    setFormState((prev) => ({...prev, openFeedback: e.target.value}))
                  }
                  placeholder="اكتب هنا بكل حرية واختصار إن أحببت..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-[15px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#10B981] focus:outline-none focus:ring-4 focus:ring-[#10B981]/10 transition-all duration-150 resize-y"
                />
              </section>

              {/* Fifth: Gentle Validation Notice & Submit Action */}
              <section className="pt-1 pb-4 space-y-4">
                {(hasMissingFields || submitError) && (
                  <div
                    role="alert"
                    className="rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] px-5 py-4 flex items-start gap-3 text-[#92400E]"
                  >
                    <AlertCircle
                      className="h-5 w-5 shrink-0 mt-0.5 text-[#D97706]"
                      aria-hidden="true"
                    />
                    <p className="text-sm sm:text-[15px] font-medium leading-relaxed">
                      {submitError ??
                        buildGentleValidationMessage(
                          missingName,
                          missingGender,
                          missingStatementIds,
                        )}
                    </p>
                  </div>
                )}

                <div className="flex flex-col items-center gap-3">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full sm:w-auto min-w-[280px] min-h-[54px] inline-flex items-center justify-center gap-2.5 rounded-2xl bg-[#0284C7] hover:bg-[#0369A1] disabled:opacity-70 active:scale-[0.99] px-8 py-4 text-base sm:text-lg font-bold text-white shadow-[0_8px_24px_-6px_rgba(14,165,233,0.45)] transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] focus-visible:ring-offset-2 whitespace-nowrap"
                  >
                    <Send className="h-5 w-5 shrink-0 rtl:-scale-x-100" aria-hidden="true" />
                    <span>
                      {isSubmitting ? 'جاري حفظ إجاباتك...' : SUBMIT_BUTTON_LABEL}
                    </span>
                  </button>

                  <p className="text-xs sm:text-sm text-slate-500 text-center">
                    لا توجد إجابات صحيحة أو خاطئة — خذ وقتك وأجب بهدوء
                  </p>
                </div>
              </section>
            </form>
          )}
        </main>

        {/* Discreet, unobtrusive footer entry point at the very bottom */}
        <footer className="mt-16 pb-6 pt-4 flex justify-center">
          <button
            type="button"
            onClick={() => setIsPinModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium text-slate-400 hover:text-slate-600 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300"
          >
            <Lock className="h-3 w-3" aria-hidden="true" />
            <span>لوحة التحكم</span>
          </button>
        </footer>

        <AdminPinModal
          isOpen={isPinModalOpen}
          onClose={() => setIsPinModalOpen(false)}
          onUnlock={() => {
            setIsPinModalOpen(false);
            setIsDashboardUnlocked(true);
            window.scrollTo({top: 0, behavior: 'smooth'});
          }}
        />
      </div>
    </MotionConfig>
  );
}
