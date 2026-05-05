'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { courseApi } from '@/services/api';
import type { Course, Chapter, Video } from '@/types';

export default function CourseDetailPage() {
  const params = useParams();
  const courseId = parseInt(params.courseId as string);
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedChapter, setExpandedChapter] = useState<number | null>(null);

  useEffect(() => {
    loadCourse();
  }, [courseId]);

  const loadCourse = async () => {
    try {
      const data = await courseApi.getCourse(courseId);
      setCourse(data);
      if (data.chapters && data.chapters.length > 0) {
        setExpandedChapter(data.chapters[0].id);
      }
    } catch (error) {
      console.error('加载课程详情失败:', error);
    } finally {
      setLoading(false);
    }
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

  if (!course) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900">课程未找到</h2>
          <Link href="/courses" className="text-primary-600 hover:underline mt-4 inline-block">
            返回课程列表
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8">
        <Link href="/courses" className="text-primary-600 hover:underline">
          ← 返回课程列表
        </Link>
      </div>

      <div className="bg-white rounded-lg shadow-lg overflow-hidden mb-8">
        {course.thumbnail && (
          <div className="aspect-video bg-gray-200">
            <img
              src={course.thumbnail}
              alt={course.title}
              className="w-full h-full object-cover"
            />
          </div>
        )}
        <div className="p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">{course.title}</h1>
          <p className="text-gray-600 mb-6">{course.description}</p>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <span className="text-gray-600">授课教师: {course.teacher}</span>
              <span className="text-gray-400">|</span>
              <span className="text-gray-600">
                {course.chapters?.length || 0} 个章节
              </span>
            </div>
            <div className="text-2xl font-bold text-primary-600">
              {parseFloat(course.price) === 0 ? '免费' : `¥${course.price}`}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-6">课程章节</h2>
        <div className="space-y-4">
          {course.chapters?.map((chapter: Chapter) => (
            <div key={chapter.id} className="border border-gray-200 rounded-lg">
              <button
                onClick={() => setExpandedChapter(expandedChapter === chapter.id ? null : chapter.id)}
                className="w-full px-6 py-4 flex justify-between items-center hover:bg-gray-50"
              >
                <span className="font-semibold text-gray-900">{chapter.title}</span>
                <span className="text-gray-500">
                  {expandedChapter === chapter.id ? '−' : '+'}
                </span>
              </button>
              {expandedChapter === chapter.id && (
                <div className="border-t border-gray-200">
                  {chapter.videos && chapter.videos.length > 0 ? (
                    chapter.videos.map((video: Video) => (
                      <Link
                        key={video.id}
                        href={`/video/${video.id}`}
                        className="block px-6 py-4 hover:bg-gray-50 border-b border-gray-100 last:border-b-0"
                      >
                        <div className="flex justify-between items-center">
                          <div>
                            <span className="text-gray-900">{video.title}</span>
                            {video.description && (
                              <p className="text-sm text-gray-500 mt-1">{video.description}</p>
                            )}
                          </div>
                          <div className="text-sm text-gray-400">
                            {formatDuration(video.duration)}
                          </div>
                        </div>
                      </Link>
                    ))
                  ) : (
                    <div className="px-6 py-4 text-gray-500">暂无视频</div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
