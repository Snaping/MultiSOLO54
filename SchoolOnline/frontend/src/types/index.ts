export interface Course {
  id: number;
  title: string;
  description: string;
  thumbnail: string | null;
  teacher: string;
  price: string;
  is_published: boolean;
  chapter_count?: number;
  created_at?: string;
  updated_at?: string;
  chapters?: Chapter[];
}

export interface Chapter {
  id: number;
  title: string;
  order: number;
  videos: Video[];
}

export interface Video {
  id: number;
  title: string;
  description: string;
  video_url: string;
  duration: number;
  order: number;
  created_at: string;
}

export interface Question {
  id: number;
  question_type: 'choice' | 'true_false' | 'blank';
  question_text: string;
  options: string[] | null;
  score: number;
  order: number;
  correct_answer?: string;
  explanation?: string;
}

export interface LearningProgress {
  id: number;
  video: number;
  video_title: string;
  progress: number;
  last_position: number;
  is_completed: boolean;
  updated_at: string;
}

export interface QuizAttempt {
  id: number;
  video: number;
  video_title: string;
  answers: Record<string, string>;
  score: number;
  total_score: number;
  is_passed: boolean;
  submitted_at: string;
}

export interface VideoStream {
  url: string;
  duration: number;
  title: string;
}

export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
}
