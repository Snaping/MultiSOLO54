'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { courseApi } from '@/services/api';
import type { Course } from '@/types';

export default function HomePage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCourses();
  }, []);

  const loadCourses = async () => {
    try {
      const data = await courseApi.getCourses();
      setCourses(data);
    } catch (error) {
      console.error('加载课程失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: string) => {
    const num = parseFloat(price);
    return num === 0 ? '免费' : `¥${num}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      {/* Hero 区域 */}
      <section className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center animate-fadeIn">
            <h1 className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-6">
              开启你的学习之旅
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
              从这里开始，探索优质课程，提升自己
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/courses" className="btn-primary bg-gradient-to-r from-blue-600 to-blue-700 text-white px-8 py-4 rounded-xl font-medium hover:from-blue-700 hover:to-blue-800 transform hover:scale-105 transition-all shadow-lg">
                开始学习
              </Link>
              <Link href="/register" className="border-2 border-blue-600 text-blue-600 px-8 py-4 rounded-xl font-medium hover:bg-blue-50 transition-colors">
                免费注册
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 特性区域 */}
      <section className="py-16 px-4 bg-white">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
            为什么选择我们
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: '📚',
                title: '丰富课程',
                desc: '多种课程选择，从基础到进阶',
              },
              {
                icon: '🎥',
                title: '视频学习',
                desc: '高质量视频课程，流畅播放体验',
              },
              {
                icon: '📝',
                title: '在线答题',
                desc: '课后习题，自动批改',
              },
            ].map((feature, index) => (
              <div
                key={index}
                className="bg-gradient-to-br from-blue-50 to-purple-50 p-8 rounded-2xl border border-blue-100 animate-fadeIn hover:shadow-lg transition-all hover:-translate-y-2"
                style={{ animationDelay: `${index * 0.2 + 0.1}s` }}
              >
                <div className="text-4xl mb-4">{feature.icon}</div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-gray-600">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 热门课程 */}
      <section className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-4">
            热门课程
          </h2>
          <p className="text-center text-gray-600 mb-12">探索我们精心准备的优质课程</p>

          {loading ? (
            <div className="flex justify-center items-center py-20">
              <div className="loading-spinner"></div>
            </div>
          ) : courses.length === 0 ? (
            <div className="text-center py-20 text-gray-500">
              <div className="text-6xl mb-4">📚</div>
              <p className="text-lg">暂无课程，敬请期待</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {courses.slice(0, 6).map((course, index) => (
                <Link
                  key={course.id}
                  href={`/courses/${course.id}`}
                  className="course-card bg-white rounded-2xl overflow-hidden shadow-lg animate-scaleIn"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  {course.thumbnail && (
                    <div className="aspect-video overflow-hidden">
                      <img
                        src={course.thumbnail}
                        alt={course.title}
                        className="w-full h-full object-cover course-thumbnail"
                      />
                    </div>
                  )}
                  <div className="p-6">
                    <h3 className="text-xl font-bold text-gray-900 mb-2 line-clamp-1">{course.title}</h3>
                    <p className="text-gray-600 text-sm mb-4 line-clamp-2">{course.description}</p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-blue-600">👨‍🏫</span>
                        <span className="text-gray-600 text-sm">{course.teacher}</span>
                      </div>
                      <span className={`font-bold ${parseFloat(course.price) === 0 ? 'text-green-600' : 'text-blue-600'}`}>
                        {formatPrice(course.price)}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {courses.length > 0 && (
            <div className="text-center mt-12">
              <Link href="/courses" className="btn-primary bg-gradient-to-r from-blue-600 to-blue-700 text-white px-8 py-4 rounded-xl font-medium hover:from-blue-700 hover:to-blue-800 transition-all">
                查看全部课程 →
              </Link>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
