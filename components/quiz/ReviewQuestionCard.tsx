import { Pressable, Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { t } from '@/lib/localization';
import type { ReviewQuestion } from '@/lib/supabase/queries/my-quizzes';

interface ReviewQuestionCardProps {
  question: ReviewQuestion;
  number: number;
  onOpenArticle: () => void;
}

export function ReviewQuestionCard({ question, number, onOpenArticle }: ReviewQuestionCardProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.prompt}>
        {number}. {question.questionText}
      </Text>
      <View
        style={[
          styles.answer,
          question.isCorrect
            ? { backgroundColor: colors.quizCorrectBg, borderColor: colors.quizCorrectBorder }
            : { backgroundColor: colors.quizIncorrectBg, borderColor: colors.quizIncorrectBorder },
        ]}
      >
        <Text style={styles.answerLabel}>{t(question.isCorrect ? 'quiz.yourAnswerCorrect' : 'quiz.yourAnswer')}</Text>
        <Text
          style={[styles.answerText, { color: question.isCorrect ? colors.quizCorrectText : colors.quizIncorrectText }]}
        >
          {question.userAnswer ?? t('quiz.notAnswered')}
        </Text>
      </View>
      {question.isCorrect ? null : (
        <View style={[styles.answer, { backgroundColor: colors.quizCorrectBg, borderColor: colors.quizCorrectBorder }]}>
          <Text style={styles.answerLabel}>{t('quiz.correctAnswer')}</Text>
          <Text style={[styles.answerText, { color: colors.quizCorrectText }]}>{question.correctAnswer}</Text>
        </View>
      )}
      <Pressable onPress={onOpenArticle} accessibilityRole="link" hitSlop={6}>
        <Text style={styles.articleLink} numberOfLines={1}>
          {question.articleTitle ?? t('quiz.readArticle')} ›
        </Text>
      </Pressable>
    </View>
  );
}

const styles = {
  card: { backgroundColor: colors.surface, borderRadius: 14, padding: 14, gap: 10 },
  prompt: { fontFamily: fonts.sansSemiBold, fontSize: 14, lineHeight: 20, color: colors.ink },
  answer: { borderRadius: 12, borderWidth: 1.5, paddingHorizontal: 12, paddingVertical: 9, gap: 2 },
  answerLabel: { fontFamily: fonts.sans, fontSize: 11, color: colors.inkSecondary },
  answerText: { fontFamily: fonts.sansSemiBold, fontSize: 13.5 },
  articleLink: { fontFamily: fonts.sansSemiBold, fontSize: 13, color: colors.accentStrong },
};
