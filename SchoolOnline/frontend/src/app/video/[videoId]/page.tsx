'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import VideoPlayer from '@/components/VideoPlayer';
import { videoApi } from '@/services/api';
import type { Video, VideoStream, LearningProgress, Question } from '@/types';

export default function VideoPage() {
  const params = useParams();
  const videoId = parseInt(params.videoId as string);

  const [video, setVideo] = useState<Video | null>(null);
  const [stream, setStream] = useState<VideoStream | null>(null);
  const [progress, setProgress] = useState<LearningProgress | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastPosition, setLastPosition] = useState(0);
  const [showQuiz, setShowQuiz] = useState(false);

  useEffect(() => {
    loadVideoData();
  }, [videoId]);

  const loadVideoData = async () => {
    try {
      const [videoData, streamData, progressData, questionsData] = await Promise.all([
        videoApi.getVideo(videoId),
        videoApi.getVideoStream(videoId),
        videoApi.getVideoProgress(videoId).catch(() => null),
        videoApi.getVideoQuestions(videoId).catch(() => []),
      ]);

      setVideo(videoData);
      setStream(streamData);
      setProgress(progressData);
      setQuestions(questionsData);

      if (progressData?.last_position) {
        setLastPosition(progressData.last_position);
      }
    } catch (error) {
      console.error('加载视频数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleVideoProgress = (position: number, duration: number) => {
    if (duration === 0) return;

    const progressPercent = (position / duration) * 100;
    const isCompleted = progressPercent >= 80;

    try {
      videoApi.updateVideoProgress(videoId, {
        progress: progressPercent,
        last_position: Math.floor(position),
        is_completed: isCompleted,
      });
    } catch (error) {
      console.error('保存进度失败:', error);
    }
  };

  const handleVideoEnded = () => {
    setShowQuiz(questions.length > 0);
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!video || !stream) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900">视频未找到</h2>
          <Link href="/courses" className="text-primary-600 hover:underline mt-4 inline-block">
            返回课程列表
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-4">
        <Link href="/courses" className="text-primary-600 hover:underline text-sm">
          ← 返回课程列表
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className="bg-black rounded-lg overflow-hidden mb-6">
            <VideoPlayer
              src={stream.url}
              initialPosition={lastPosition}
              onProgress={handleVideoProgress}
              onEnded={handleVideoEnded}
            />
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">{video.title}</h1>
            {video.description && (
              <p className="text-gray-600 mb-4">{video.description}</p>
            )}
            <div className="flex items-center gap-4 text-sm text-gray-500">
              <span>视频时长: {formatDuration(video.duration)}</span>
              {progress && (
                <span className={progress.is_completed ? 'text-green-600' : ''}>
                  进度: {Math.round(progress.progress)}%
                  {progress.is_completed && ' ✓ 已完成'}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-1">
          {questions.length > 0 && (
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-gray-900">课后练习</h2>
                <button
                  onClick={() => setShowQuiz(!showQuiz)}
                  className="text-primary-600 hover:underline text-sm"
                >
                  {showQuiz ? '收起' : '答题'}
                </button>
              </div>
              {showQuiz && (
                <QuizSection videoId={videoId} questions={questions} />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface QuizSectionProps {
  videoId: number;
  questions: Question[];
}

function QuizSection({ videoId, questions }: QuizSectionProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleAnswerChange = (questionId: number, answer: string) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId.toString()]: answer,
    }));
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const submitResult = await videoApi.submitQuiz(videoId, answers);
      setResult(submitResult);
      setSubmitted(true);
    } catch (error) {
      console.error('提交答案失败:', error);
      alert('提交失败，请重试');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted && result) {
    return (
      <div className="space-y-4">
        <div
          className={`p-4 rounded-lg ${
            result.is_passed ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
          }`}
        >
          <p className="font-bold text-lg">
            {result.is_passed ? '恭喜！答题通过' : '很遗憾，未通过'}
          </p>
          <p className="mt-2">
            得分: {result.score} / {result.total_score}
          </p>
          {result.total_score > 0 && (
            <p>正确率: {Math.round((result.score / result.total_score) * 100)}%</p>
          )}
        </div>
        <button
          onClick={() => {
            setSubmitted(false);
            setResult(null);
            setAnswers({});
          }}
          className="w-full bg-primary-600 text-white py-2 rounded-lg hover:bg-primary-700"
        >
          重新答题
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {questions.map((question, index) => (
        <div key={question.id} className="border-b border-gray-200 pb-4 last:border-b-0">
          <p className="font-medium text-gray-900 mb-3">
            {index + 1}. {question.question_text}
            <span className="text-sm text-gray-500 ml-2">({question.score}分)</span>
          </p>

          {question.question_type === 'choice' && question.options && (
            <div className="space-y-2">
              {question.options.map((option, optIndex) => (
                <label
                  key={optIndex}
                  className={`question-option flex items-center ${
                    answers[question.id.toString()] === option ? 'selected' : ''
                  }`}
                >
                  <input
                    type="radio"
                    name={`question-${question.id}`}
                    value={option}
                    checked={answers[question.id.toString()] === option}
                    onChange={() => handleAnswerChange(question.id, option)}
                    className="mr-3"
                  />
                  {option}
                </label>
              ))}
            </div>
          )}

          {question.question_type === 'true_false' && (
            <div className="space-y-2">
              {['正确', '错误'].map((option) => (
                <label
                  key={option}
                  className={`question-option flex items-center ${
                    answers[question.id.toString()] === option ? 'selected' : ''
                  }`}
                >
                  <input
                    type="radio"
                    name={`question-${question.id}`}
                    value={option}
                    checked={answers[question.id.toString()] === option}
                    onChange={() => handleAnswerChange(question.id, option)}
                    className="mr-3"
                  />
                  {option}
                </label>
              ))}
            </div>
          )}

          {question.question_type === 'blank' && (
            <input
              type="text"
              value={answers[question.id.toString()] || ''}
              onChange={(e) => handleAnswerChange(question.id, e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="请输入答案"
            />
          )}
        </div>
      ))}

      <button
        onClick={handleSubmit}
        disabled={submitting || Object.keys(answers).length < questions.length}
        className="w-full bg-primary-600 text-white py-3 rounded-lg hover:bg-primary-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
      >
        {submitting ? '提交中...' : '提交答案'}
      </button>
    </div>
  );
}
