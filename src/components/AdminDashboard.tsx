import {useEffect, useMemo, useState} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  ArrowRight,
  BarChart3,
  Copy,
  Download,
  Eye,
  Lock,
  LogIn,
  LogOut,
  MessageSquareText,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  ANSWER_CHOICES,
  buildSummaryText,
  STATEMENTS,
  type AnswerChoice,
  type GenderOption,
} from '../data/questionnaire';
import {ADMIN_EMAIL, auth, googleProvider} from '../lib/firebase';
import {
  deleteSubmissionById,
  subscribeToSubmissions,
  type SubmissionRecord,
} from '../lib/submissions';

interface AdminDashboardProps {
  onExit: () => void;
}

type DashboardTab = 'responses' | 'analytics';
type GenderFilter = 'الكل' | GenderOption;
type SortOrder = 'newest' | 'oldest';

function formatArabicDateTime(date: Date | null): string {
  if (!date) return 'الآن';
  return new Intl.DateTimeFormat('ar-EG', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function escapeCsvCell(value: string): string {
  const escaped = value.replace(/"/g, '""');
  return `"${escaped}"`;
}

function countChoicesForSubmission(record: SubmissionRecord): Record<AnswerChoice, number> {
  const counts: Record<AnswerChoice, number> = {
    دائماً: 0,
    أحياناً: 0,
    نادراً: 0,
  };
  for (const statement of STATEMENTS) {
    const val = record.answers[String(statement.id)];
    if (val && val in counts) {
      counts[val] += 1;
    }
  }
  return counts;
}

export function AdminDashboard({onExit}: AdminDashboardProps) {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);

  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<DashboardTab>('responses');
  const [searchQuery, setSearchQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState<GenderFilter>('الكل');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');

  const [selectedRecord, setSelectedRecord] = useState<SubmissionRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedRecordId, setCopiedRecordId] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const isVerifiedAdmin = Boolean(
    user &&
      user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() &&
      user.emailVerified,
  );

  useEffect(() => {
    if (!authReady || !isVerifiedAdmin) {
      setSubmissions([]);
      setIsLoadingData(false);
      return;
    }

    setIsLoadingData(true);
    setDataError(null);

    const unsubscribe = subscribeToSubmissions(
      (records) => {
        setSubmissions(records);
        setIsLoadingData(false);
      },
      (err) => {
        setDataError(err.message);
        setIsLoadingData(false);
      },
    );

    return () => unsubscribe();
  }, [authReady, isVerifiedAdmin]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as {code: unknown}).code)
          : '';
      if (code === 'auth/unauthorized-domain') {
        setAuthError(
          `النطاق الحالي (${window.location.hostname}) غير مضاف بعد في قائمة النطاقات المصرح بها داخل Firebase Console -> Authentication -> Settings -> Authorized domains.`,
        );
      } else if (code === 'auth/popup-closed-by-user') {
        setAuthError('تم إغلاق نافذة تسجيل الدخول قبل إتمام التحقق.');
      } else {
        setAuthError('تعذر إتمام تسجيل الدخول حالياً، يرجى المحاولة مرة أخرى.');
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setSelectedRecord(null);
  };

  const filteredSubmissions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = submissions.filter((item) => {
      if (genderFilter !== 'الكل' && item.gender !== genderFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.studentName.toLowerCase().includes(q) ||
        item.openFeedback.toLowerCase().includes(q)
      );
    });

    if (sortOrder === 'oldest') {
      return [...list].reverse();
    }
    return list;
  }, [submissions, searchQuery, genderFilter, sortOrder]);

  const stats = useMemo(() => {
    const total = submissions.length;
    const males = submissions.filter((s) => s.gender === 'ذكر').length;
    const females = submissions.filter((s) => s.gender === 'أنثى').length;
    const withFeedback = submissions.filter((s) => s.openFeedback.trim().length > 0).length;

    let topStatementId: number | null = null;
    let topAlwaysCount = 0;

    const perStatement = STATEMENTS.map((st) => {
      const counts: Record<AnswerChoice, number> = {
        دائماً: 0,
        أحياناً: 0,
        نادراً: 0,
      };
      for (const sub of submissions) {
        const ans = sub.answers[String(st.id)];
        if (ans && ans in counts) {
          counts[ans] += 1;
        }
      }
      if (counts['دائماً'] > topAlwaysCount) {
        topAlwaysCount = counts['دائماً'];
        topStatementId = st.id;
      }
      return {
        statement: st,
        counts,
      };
    });

    return {
      total,
      males,
      females,
      withFeedback,
      topStatementId,
      topAlwaysCount,
      perStatement,
    };
  }, [submissions]);

  const handleExportCsv = () => {
    if (submissions.length === 0) return;

    const headers = [
      'الاسم / الرمز',
      'النوع',
      'تاريخ الإرسال',
      ...STATEMENTS.map((s) => `س${s.id}: ${s.text}`),
      'الملاحظة الختامية',
    ];

    const rows = submissions.map((item) => [
      item.studentName,
      item.gender,
      formatArabicDateTime(item.createdAt),
      ...STATEMENTS.map((s) => item.answers[String(s.id)] ?? ''),
      item.openFeedback,
    ]);

    const csvContent =
      '\uFEFF' +
      [headers, ...rows]
        .map((row) => row.map((cell) => escapeCsvCell(String(cell))).join(','))
        .join('\n');

    const blob = new Blob([csvContent], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `test-anxiety-responses-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleConfirmDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await deleteSubmissionById(id);
      if (selectedRecord?.id === id) {
        setSelectedRecord(null);
      }
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  const handleCopyStudentReport = async (record: SubmissionRecord) => {
    const numericKeyAnswers: Record<number, AnswerChoice> = {};
    for (const s of STATEMENTS) {
      const val = record.answers[String(s.id)];
      if (val) numericKeyAnswers[s.id] = val;
    }
    const text = buildSummaryText({
      studentName: record.studentName,
      gender: record.gender,
      answers: numericKeyAnswers,
      openFeedback: record.openFeedback,
    });

    try {
      await navigator.clipboard.writeText(text);
      setCopiedRecordId(record.id);
      setTimeout(() => setCopiedRecordId((prev) => (prev === record.id ? null : prev)), 2500);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedRecordId(record.id);
      setTimeout(() => setCopiedRecordId((prev) => (prev === record.id ? null : prev)), 2500);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-bold text-slate-900 truncate">
                لوحة تحكم استبيان قلق الاختبارات
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {isVerifiedAdmin && submissions.length > 0 && (
              <button
                type="button"
                onClick={handleExportCsv}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">تصدير Excel (CSV)</span>
                <span className="sm:hidden">تصدير</span>
              </button>
            )}

            <button
              type="button"
              onClick={onExit}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>العودة للاستبيان</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {!authReady ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-500">
            جاري التحقق من الجلسة...
          </div>
        ) : !isVerifiedAdmin ? (
          <section className="mx-auto max-w-md rounded-2xl bg-white border border-slate-200 p-7 text-center space-y-5 mt-8">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#E0F2FE] text-[#0369A1]">
              <Lock className="h-6 w-6" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <h2 className="font-display text-lg font-bold text-slate-900">
                تأكيد هوية المشرف لعرض البيانات الحقيقية
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                تم فتح البوابة بالرمز السري بنجاح. لحماية خصوصية إجابات الطلاب ومنع أي وصول غير مصرح به لقاعدة البيانات، يرجى تأكيد الدخول بحساب المشرف المعتمد.
              </p>
            </div>

            {user && !isVerifiedAdmin && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900 leading-relaxed">
                الحساب المسجل حالياً ({user.email}) غير مصرح له بالاطلاع على نتائج الطلاب. يرجى تسجيل الدخول بحساب المشرف المعتمد ({ADMIN_EMAIL}).
              </div>
            )}

            {authError && (
              <div
                role="alert"
                className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs text-red-800 leading-relaxed text-right"
              >
                {authError}
              </div>
            )}

            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                disabled={isSigningIn}
                onClick={handleGoogleSignIn}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] disabled:opacity-60 px-5 py-3 text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {isSigningIn
                    ? 'جاري فتح نافذة تسجيل الدخول...'
                    : 'تأكيد الدخول بحساب جوجل للمشرف'}
                </span>
              </button>

              {user && (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>تسجيل الخروج من الحساب الحالي</span>
                </button>
              )}
            </div>
          </section>
        ) : (
          <div className="space-y-6">
            {/* Sub-header & View Switcher */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-500">
                <span>المشرف: {user?.email}</span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="text-slate-600 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
                >
                  تبديل الحساب
                </button>
              </div>

              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setActiveTab('responses')}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'responses'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>سجل المشاركات</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('analytics')}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'analytics'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <BarChart3 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>تحليل العبارات العشر</span>
                </button>
              </div>
            </div>

            {/* 4 KPI Cards (Real Firestore Counts Only) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl bg-white border border-slate-200 p-4 sm:p-5">
                <span className="block text-xs font-medium text-slate-500">
                  إجمالي المشاركات
                </span>
                <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums font-display">
                  {stats.total}
                </div>
              </div>

              <div className="rounded-xl bg-white border border-slate-200 p-4 sm:p-5">
                <span className="block text-xs font-medium text-slate-500">
                  توزيع المشاركين حسب النوع
                </span>
                <div className="mt-2 flex items-baseline gap-3 text-sm font-semibold text-slate-800 tabular-nums">
                  <span>ذكر: {stats.males}</span>
                  <span className="text-slate-300" aria-hidden="true">
                    /
                  </span>
                  <span>أنثى: {stats.females}</span>
                </div>
              </div>

              <div className="rounded-xl bg-white border border-slate-200 p-4 sm:p-5">
                <span className="block text-xs font-medium text-slate-500">
                  أكثر عبارة تسجيلاً لـ «دائماً»
                </span>
                <div className="mt-2 text-base font-bold text-slate-900 tabular-nums">
                  {stats.topStatementId !== null
                    ? `العبارة رقم ${stats.topStatementId} (${stats.topAlwaysCount})`
                    : '—'}
                </div>
              </div>

              <div className="rounded-xl bg-white border border-slate-200 p-4 sm:p-5">
                <span className="block text-xs font-medium text-slate-500">
                  الملاحظات المفتوحة المسجلة
                </span>
                <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums font-display">
                  {stats.withFeedback}
                </div>
              </div>
            </div>

            {dataError && (
              <div
                role="alert"
                className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-800"
              >
                تعذر تحميل المشاركات: {dataError}
              </div>
            )}

            {activeTab === 'responses' ? (
              <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
                {/* Filter & Search Toolbar */}
                <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                  <div className="relative flex-1 max-w-md">
                    <Search
                      className="h-4 w-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="ابحث بالاسم أو الرمز أو نص الملاحظة..."
                      className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50 pr-10 pl-3 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0EA5E9] focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100">
                      {(['الكل', 'ذكر', 'أنثى'] as GenderFilter[]).map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => setGenderFilter(g)}
                          className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                            genderFilter === g
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {g}
                        </button>
                      ))}
                    </div>

                    <select
                      aria-label="ترتيب العرض"
                      value={sortOrder}
                      onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                      className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-[#0EA5E9] focus:outline-none cursor-pointer"
                    >
                      <option value="newest">الأحدث أولاً</option>
                      <option value="oldest">الأقدم أولاً</option>
                    </select>
                  </div>
                </div>

                {/* Loading / Empty / Table */}
                {isLoadingData ? (
                  <div className="p-6 space-y-3">
                    {[1, 2, 3, 4].map((row) => (
                      <div
                        key={row}
                        className="h-12 rounded-xl bg-slate-100 animate-pulse"
                      />
                    ))}
                  </div>
                ) : filteredSubmissions.length === 0 ? (
                  <div className="p-12 text-center space-y-2">
                    <p className="font-display text-base font-semibold text-slate-800">
                      {submissions.length === 0
                        ? 'لا توجد مشاركات مسجلة حتى الآن'
                        : 'لا توجد نتائج مطابقة للبحث'}
                    </p>
                    <p className="text-sm text-slate-500">
                      {submissions.length === 0
                        ? 'بمجرد أن يقوم أي طالب بإرسال الاستبيان من أي جهاز، ستظهر إجاباته هنا مباشرة.'
                        : 'جرب تغيير كلمة البحث أو تصفية النوع.'}
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-right border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                          <th className="py-3 px-4 whitespace-nowrap">الطالب / الرمز</th>
                          <th className="py-3 px-4 whitespace-nowrap">النوع</th>
                          <th className="py-3 px-4 whitespace-nowrap">تاريخ الإرسال</th>
                          <th className="py-3 px-4 whitespace-nowrap">ملخص الإجابات</th>
                          <th className="py-3 px-4 whitespace-nowrap">الملاحظة الختامية</th>
                          <th className="py-3 px-4 whitespace-nowrap text-left">إجراءات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {filteredSubmissions.map((record) => {
                          const counts = countChoicesForSubmission(record);
                          const isConfirmingDelete = confirmDeleteId === record.id;

                          return (
                            <tr
                              key={record.id}
                              className="hover:bg-slate-50/80 transition-colors"
                            >
                              <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">
                                {record.studentName}
                              </td>
                              <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                                {record.gender}
                              </td>
                              <td className="py-3 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                                {formatArabicDateTime(record.createdAt)}
                              </td>
                              <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                                <span>دائماً: {counts['دائماً']}</span>
                                <span className="mx-1.5 text-slate-300">·</span>
                                <span>أحياناً: {counts['أحياناً']}</span>
                                <span className="mx-1.5 text-slate-300">·</span>
                                <span>نادراً: {counts['نادراً']}</span>
                              </td>
                              <td className="py-3 px-4 text-xs text-slate-600 max-w-[220px] truncate">
                                {record.openFeedback.trim() || '—'}
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedRecord(record)}
                                    className="min-h-[36px] inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-sky-50 hover:border-sky-200 hover:text-[#0369A1] px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
                                  >
                                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>عرض</span>
                                  </button>

                                  {isConfirmingDelete ? (
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        disabled={deletingId === record.id}
                                        onClick={() => handleConfirmDelete(record.id)}
                                        className="min-h-[36px] rounded-lg bg-red-600 hover:bg-red-700 px-2.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
                                      >
                                        تأكيد
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(null)}
                                        className="min-h-[36px] rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2 py-1.5 text-xs text-slate-600 cursor-pointer"
                                      >
                                        إلغاء
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(record.id)}
                                      aria-label={`حذف مشاركة ${record.studentName}`}
                                      className="min-h-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-red-50 hover:border-red-200 hover:text-red-600 px-2 py-1.5 text-slate-500 transition-colors cursor-pointer"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            ) : (
              /* Analytics Tab: Statement-by-Statement Breakdown + Open Reflections */
              <div className="space-y-6">
                <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <h2 className="font-display text-base font-bold text-slate-900">
                      توزيع الاستجابات لكل عبارة
                    </h2>
                    <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" />
                        دائماً
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-xs bg-[#0EA5E9]" />
                        أحياناً
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-xs bg-[#10B981]" />
                        نادراً
                      </span>
                    </div>
                  </div>

                  {submissions.length === 0 ? (
                    <p className="py-8 text-center text-sm text-slate-500">
                      ستظهر الإحصائيات التفصيلية فور تسجيل أول مشاركة في الاستبيان.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 space-y-4">
                      {stats.perStatement.map(({statement, counts}) => {
                        const total = submissions.length;
                        const alwaysPct = Math.round((counts['دائماً'] / total) * 100);
                        const sometimesPct = Math.round((counts['أحياناً'] / total) * 100);
                        const rarelyPct = Math.round((counts['نادراً'] / total) * 100);

                        return (
                          <div key={statement.id} className="pt-4 first:pt-0 space-y-2.5">
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
                              <p className="text-sm font-medium text-slate-800">
                                <span className="text-slate-400 font-semibold ml-1.5 tabular-nums">
                                  {statement.id}.
                                </span>
                                {statement.text}
                              </p>
                              <div className="flex items-center gap-3 text-xs text-slate-600 tabular-nums shrink-0">
                                <span>دائماً: {counts['دائماً']}</span>
                                <span>أحياناً: {counts['أحياناً']}</span>
                                <span>نادراً: {counts['نادراً']}</span>
                              </div>
                            </div>

                            <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
                              {counts['دائماً'] > 0 && (
                                <div
                                  style={{width: `${(counts['دائماً'] / total) * 100}%`}}
                                  title={`دائماً: ${alwaysPct}%`}
                                  className="bg-amber-500 transition-all duration-200"
                                />
                              )}
                              {counts['أحياناً'] > 0 && (
                                <div
                                  style={{width: `${(counts['أحياناً'] / total) * 100}%`}}
                                  title={`أحياناً: ${sometimesPct}%`}
                                  className="bg-[#0EA5E9] transition-all duration-200"
                                />
                              )}
                              {counts['نادراً'] > 0 && (
                                <div
                                  style={{width: `${(counts['نادراً'] / total) * 100}%`}}
                                  title={`نادراً: ${rarelyPct}%`}
                                  className="bg-[#10B981] transition-all duration-200"
                                />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* Open-Ended Qualitative Reflections */}
                <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
                  <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                    <MessageSquareText
                      className="h-4 w-4 text-slate-500"
                      aria-hidden="true"
                    />
                    <h2 className="font-display text-base font-bold text-slate-900">
                      ملاحظات الطلاب المفتوحة
                    </h2>
                  </div>

                  {stats.withFeedback === 0 ? (
                    <p className="py-6 text-center text-sm text-slate-500">
                      لم يضف أي طالب ملاحظات في السؤال الختامي المفتوح حتى الآن.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {submissions
                        .filter((s) => s.openFeedback.trim().length > 0)
                        .map((s) => (
                          <div
                            key={s.id}
                            className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 space-y-2"
                          >
                            <div className="flex items-center justify-between text-xs text-slate-500">
                              <span className="font-semibold text-slate-800">
                                {s.studentName} · {s.gender}
                              </span>
                              <span className="tabular-nums">
                                {formatArabicDateTime(s.createdAt)}
                              </span>
                            </div>
                            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                              {s.openFeedback}
                            </p>
                          </div>
                        ))}
                    </div>
                  )}
                </section>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Detail Modal for Individual Student Submission */}
      {selectedRecord && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="student-detail-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-4"
          onClick={() => setSelectedRecord(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl border border-slate-200 space-y-5"
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <h2
                  id="student-detail-title"
                  className="font-display text-lg font-bold text-slate-900"
                >
                  تفاصيل إجابات: {selectedRecord.studentName}
                </h2>
                <p className="mt-1 text-xs text-slate-500 tabular-nums">
                  {selectedRecord.gender} · {formatArabicDateTime(selectedRecord.createdAt)}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopyStudentReport(selectedRecord)}
                  className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {copiedRecordId === selectedRecord.id
                      ? 'تم النسخ'
                      : 'نسخ التقرير'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedRecord(null)}
                  aria-label="إغلاق التفاصيل"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {STATEMENTS.map((statement) => {
                const val = selectedRecord.answers[String(statement.id)];
                const pillStyle =
                  val === 'دائماً'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : val === 'أحياناً'
                      ? 'bg-[#E0F2FE] text-[#0369A1] border-[#BAE6FD]'
                      : 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]';

                return (
                  <div
                    key={statement.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                  >
                    <p className="text-sm text-slate-700 leading-relaxed">
                      <span className="font-semibold text-slate-400 ml-1.5 tabular-nums">
                        {statement.id}.
                      </span>
                      {statement.text}
                    </p>
                    <span
                      className={`inline-flex items-center justify-center min-w-[74px] shrink-0 rounded-lg border px-2.5 py-1 text-xs font-semibold ${pillStyle}`}
                    >
                      {val ?? '—'}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-slate-100">
              <h3 className="text-xs font-semibold text-slate-500 mb-1.5">
                السؤال الختامي المفتوح
              </h3>
              <p className="rounded-xl bg-slate-50 p-3.5 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                {selectedRecord.openFeedback.trim() || 'لم تتم إضافة ملاحظة.'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
