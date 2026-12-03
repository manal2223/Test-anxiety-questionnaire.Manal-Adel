export type GenderOption = 'ذكر' | 'أنثى';

export type AnswerChoice = 'دائماً' | 'أحياناً' | 'نادراً';

export interface StatementItem {
  id: number;
  text: string;
}

export interface QuestionnaireFormState {
  studentName: string;
  gender: GenderOption | null;
  answers: Record<number, AnswerChoice>;
  openFeedback: string;
}

export const WELCOME_TITLE = 'استبيان قلق الاختبارات';

export const WELCOME_MESSAGE =
  'أهلاً بكم جميعاً! يهدف هذا الاستبيان البسيط إلى التعرف على مشاعركم ومواقفكم قبل وأثناء الاختبارات؛ وذلك لمساعدتنا في إيجاد حلول عملية للتغلب على هذه المشكلة، وتحديد الأشخاص الذين يعانون منها بدرجة أكبر لتقديم الدعم المناسب لهم. لا توجد إجابة صحيحة أو خاطئة، وإجاباتكم سرية تماماً ولن تُستخدم إلا لأغراض البحث العلمي فقط.. نرجو الإجابة بكل صراحة وهدوء.';

export const GENDER_OPTIONS: GenderOption[] = ['ذكر', 'أنثى'];

export const ANSWER_CHOICES: AnswerChoice[] = ['دائماً', 'أحياناً', 'نادراً'];

export const STATEMENTS_SUBTITLE = 'اختر الإجابة الأقرب لشعورك أمام كل عبارة:';

export const STATEMENTS: StatementItem[] = [
  {
    id: 1,
    text: 'أشعر بالتوتر والخوف بمجرد أن يعلن المعلم عن موعد اختبار قادم.',
  },
  {
    id: 2,
    text: 'تزداد سرعة ضربات قلبي أو أشعر بآلام في معدتي ليلة الاختبار أو صباح يومه.',
  },
  {
    id: 3,
    text: 'أشعر برغبة في الخروج من الفصل أو التسرع في تسليم الورقة للتخلص من جو الاختبار.',
  },
  {
    id: 4,
    text: 'أتوتر بشدة عندما أرى زملائي يكتبون بسرعة أو يسلمون أوراقهم قبلي.',
  },
  {
    id: 5,
    text: 'أخاف من ردة فعل أسرتي أو لومهم لي إذا لم أحصل على الدرجة النهائية.',
  },
  {
    id: 6,
    text: 'أنسى المعلومات التي ذاكرتها جيداً بمجرد استلام ورقة الأسئلة، ثم أتذكرها بعد الخروج من اللجنة.',
  },
  {
    id: 7,
    text: 'تتشتت أفكاري وأجد صعوبة في فهم السؤال من المرة الأولى بسبب الخوف.',
  },
  {
    id: 8,
    text: 'تسيطر عليّ أفكار سلبية قبل الاختبار مثل: "الأسئلة ستكون صعبة ولن أستطيع الحل".',
  },
  {
    id: 9,
    text: 'أرتبك ولا أستطيع تنظيم وقتي بين الأسئلة، فأجد الوقت ينتهي قبل أن أراجع إجاباتي.',
  },
  {
    id: 10,
    text: 'أشعر أن شكل الأسئلة وطريقة الاختبارات في هذه المرحلة أصعب مما تعودت عليه سابقاً.',
  },
];

export const OPEN_QUESTION_LABEL =
  'ما أكثر شيء يُشعرك بالقلق أو التوتر قبل الاختبار أو أثناءه؟ (اكتب باختصار - اختياري)';

export const SUBMIT_BUTTON_LABEL = 'إنهاء وإرسال الإجابات';

export const THANK_YOU_MESSAGE =
  'شكراً جزيلاً لصراحتك وتعاونك! إجاباتك ستساعدنا كثيراً في تقديم أفضل دعم ممكن لكم.';

export const COPY_BUTTON_LABEL = 'نسخ ملخص إجاباتي لإرساله للمعلم';

export const COPY_SUCCESS_MESSAGE = 'تم النسخ بنجاح! يمكنك الآن لصقه وإرساله';

export function buildSummaryText(form: QuestionnaireFormState): string {
  const lines: string[] = [
    'ملخص استبيان قلق الاختبارات',
    '────────────────────',
    `الاسم (أو الرمز): ${form.studentName.trim()}`,
    `النوع: ${form.gender ?? ''}`,
    '',
    'إجابات العبارات:',
  ];

  for (const statement of STATEMENTS) {
    const chosenWord = form.answers[statement.id] ?? '';
    lines.push(`${statement.id}. ${statement.text}`);
    lines.push(`   الإجابة: ${chosenWord}`);
  }

  lines.push('');
  const trimmedOpen = form.openFeedback.trim();
  lines.push('أكثر ما يثير القلق أو التوتر قبل الاختبار أو أثناءه:');
  lines.push(trimmedOpen ? trimmedOpen : 'لم تتم إضافة ملاحظة.');

  return lines.join('\n');
}
