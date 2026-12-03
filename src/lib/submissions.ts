import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  STATEMENTS,
  type AnswerChoice,
  type GenderOption,
  type QuestionnaireFormState,
} from '../data/questionnaire';
import {db, handleFirestoreError, OperationType} from './firebase';

export interface SubmissionRecord {
  id: string;
  studentName: string;
  gender: GenderOption;
  answers: Record<string, AnswerChoice>;
  openFeedback: string;
  createdAt: Date | null;
}

const SUBMISSIONS_COLLECTION = 'submissions';

export async function submitQuestionnaireResponse(
  form: QuestionnaireFormState,
): Promise<string> {
  const cleanName = form.studentName.trim().slice(0, 120);
  const cleanFeedback = form.openFeedback.trim().slice(0, 1500);

  if (!cleanName || !form.gender) {
    throw new Error('بيانات الطالب الأساسية غير مكتملة.');
  }

  const normalizedAnswers: Record<string, AnswerChoice> = {};
  for (const statement of STATEMENTS) {
    const choice = form.answers[statement.id];
    if (!choice) {
      throw new Error(`العبارة رقم ${statement.id} غير مجابة.`);
    }
    normalizedAnswers[String(statement.id)] = choice;
  }

  const newDocRef = doc(collection(db, SUBMISSIONS_COLLECTION));
  const payload = {
    studentName: cleanName,
    gender: form.gender,
    answers: normalizedAnswers,
    openFeedback: cleanFeedback,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(newDocRef, payload);
    return newDocRef.id;
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `${SUBMISSIONS_COLLECTION}/${newDocRef.id}`,
    );
  }
}

export function subscribeToSubmissions(
  onData: (records: SubmissionRecord[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const submissionsQuery = query(
    collection(db, SUBMISSIONS_COLLECTION),
    orderBy('createdAt', 'desc'),
  );

  return onSnapshot(
    submissionsQuery,
    (snapshot) => {
      const records: SubmissionRecord[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const rawCreatedAt = data.createdAt;
        let createdAtDate: Date | null = null;
        if (rawCreatedAt instanceof Timestamp) {
          createdAtDate = rawCreatedAt.toDate();
        }
        return {
          id: docSnap.id,
          studentName: typeof data.studentName === 'string' ? data.studentName : '',
          gender: data.gender === 'أنثى' ? 'أنثى' : 'ذكر',
          answers:
            data.answers && typeof data.answers === 'object'
              ? (data.answers as Record<string, AnswerChoice>)
              : {},
          openFeedback: typeof data.openFeedback === 'string' ? data.openFeedback : '',
          createdAt: createdAtDate,
        };
      });
      onData(records);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, SUBMISSIONS_COLLECTION);
      } catch (wrappedError) {
        onError(
          wrappedError instanceof Error
            ? wrappedError
            : new Error(String(wrappedError)),
        );
      }
    },
  );
}

export async function deleteSubmissionById(submissionId: string): Promise<void> {
  const path = `${SUBMISSIONS_COLLECTION}/${submissionId}`;
  try {
    await deleteDoc(doc(db, SUBMISSIONS_COLLECTION, submissionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
