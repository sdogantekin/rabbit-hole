import { useQuery } from '@tanstack/react-query';

import { supabase } from '@/lib/supabase/client';

export interface MyQuiz {
  quizSessionId: string;
  title: string | null;
  completedAt: string;
  score: number;
  totalQuestions: number;
  // Null when the quiz has never been shared.
  sharedQuizId: string | null;
  // Excludes the owner's own row, which share-quiz adds to every shared quiz.
  friendPlayCount: number;
}

async function fetchMyQuizzes(userId: string): Promise<MyQuiz[]> {
  const [{ data: sessions, error: sessionsError }, { data: shares, error: sharesError }] = await Promise.all([
    supabase
      .from('quiz_sessions')
      .select('id, title, completed_at, score, total_questions')
      // Not left to RLS: other people's sessions are readable too once they are shared.
      .eq('user_id', userId)
      .not('completed_at', 'is', null)
      .order('completed_at', { ascending: false }),
    supabase.from('shared_quizzes').select('id, source_quiz_session_id').eq('owner_user_id', userId),
  ]);
  if (sessionsError) throw sessionsError;
  if (sharesError) throw sharesError;

  const friendPlays = new Map<string, number>();
  if (shares && shares.length > 0) {
    const { data: plays, error: playsError } = await supabase
      .from('quiz_plays')
      .select('shared_quiz_id')
      .in(
        'shared_quiz_id',
        shares.map((s) => s.id),
      )
      .neq('player_user_id', userId);
    if (playsError) throw playsError;
    for (const play of plays ?? []) {
      friendPlays.set(play.shared_quiz_id, (friendPlays.get(play.shared_quiz_id) ?? 0) + 1);
    }
  }
  const shareIdBySession = new Map((shares ?? []).map((s) => [s.source_quiz_session_id, s.id]));

  return (sessions ?? []).map((s) => {
    const sharedQuizId = shareIdBySession.get(s.id) ?? null;
    return {
      quizSessionId: s.id,
      title: s.title,
      completedAt: s.completed_at!,
      score: s.score,
      totalQuestions: s.total_questions,
      sharedQuizId,
      friendPlayCount: sharedQuizId ? (friendPlays.get(sharedQuizId) ?? 0) : 0,
    };
  });
}

export function useMyQuizzesQuery(userId: string | undefined) {
  return useQuery({
    queryKey: ['my-quizzes', userId],
    queryFn: () => fetchMyQuizzes(userId!),
    enabled: !!userId,
    // The Supabase client already retries reads; retrying again here would hide a failure for
    // over 30 seconds before the screen could say so.
    retry: false,
  });
}

export interface ReviewQuestion {
  id: string;
  questionText: string;
  // Null if the question was somehow left unanswered.
  userAnswer: string | null;
  correctAnswer: string;
  isCorrect: boolean;
  articlePageId: number;
  articleTitle: string | null;
}

export interface QuizReview {
  title: string | null;
  completedAt: string;
  score: number;
  totalQuestions: number;
  sharedQuizId: string | null;
  questions: ReviewQuestion[];
}

async function fetchQuizReview(quizSessionId: string, userId: string): Promise<QuizReview> {
  const [
    { data: session, error: sessionError },
    { data: questions, error: questionsError },
    { data: share, error: shareError },
  ] = await Promise.all([
    supabase
      .from('quiz_sessions')
      .select('title, completed_at, score, total_questions')
      .eq('id', quizSessionId)
      .eq('user_id', userId)
      .not('completed_at', 'is', null)
      .single(),
    supabase
      .from('quiz_questions')
      .select('id, question_text, options, correct_option_index, user_answer_index, article_pageid')
      .eq('quiz_session_id', quizSessionId)
      .order('question_order'),
    supabase
      .from('shared_quizzes')
      .select('id')
      .eq('source_quiz_session_id', quizSessionId)
      .eq('owner_user_id', userId)
      .maybeSingle(),
  ]);
  if (sessionError) throw sessionError;
  if (questionsError) throw questionsError;
  if (shareError) throw shareError;

  // No FK between quiz_questions and articles_cache, so the titles are looked up separately.
  const { data: articles, error: articlesError } = await supabase
    .from('articles_cache')
    .select('wikipedia_pageid, title')
    .eq('lang', 'en')
    .in('wikipedia_pageid', [...new Set((questions ?? []).map((q) => q.article_pageid))]);
  if (articlesError) throw articlesError;
  const titleByPageId = new Map((articles ?? []).map((a) => [a.wikipedia_pageid, a.title]));

  return {
    title: session.title,
    completedAt: session.completed_at!,
    score: session.score,
    totalQuestions: session.total_questions,
    sharedQuizId: share?.id ?? null,
    questions: (questions ?? []).map((q) => ({
      id: q.id,
      questionText: q.question_text,
      userAnswer: q.user_answer_index === null ? null : (q.options[q.user_answer_index] ?? null),
      correctAnswer: q.options[q.correct_option_index],
      isCorrect: q.user_answer_index === q.correct_option_index,
      articlePageId: q.article_pageid,
      articleTitle: titleByPageId.get(q.article_pageid) ?? null,
    })),
  };
}

export function useQuizReviewQuery(quizSessionId: string | undefined, userId: string | undefined) {
  return useQuery({
    queryKey: ['quiz-review', quizSessionId, userId],
    queryFn: () => fetchQuizReview(quizSessionId!, userId!),
    enabled: !!quizSessionId && !!userId,
    retry: false,
  });
}
