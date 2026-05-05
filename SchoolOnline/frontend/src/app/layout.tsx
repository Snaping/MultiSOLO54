import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SchoolOnline - 在线教育平台',
  description: '专业的在线学习平台，提供优质课程视频和在线答题功能',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-gray-50">
        <nav className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16 items-center">
              <div className="flex items-center">
                <a href="/" className="text-2xl font-bold text-primary-600">
                  SchoolOnline
                </a>
                <div className="hidden md:flex ml-10 space-x-8">
                  <a href="/courses" className="text-gray-700 hover:text-primary-600 px-3 py-2">
                    课程
                  </a>
                </div>
              </div>
              <div className="flex items-center space-x-4">
                <a
                  href="/login"
                  className="text-gray-700 hover:text-primary-600 px-3 py-2"
                >
                  登录
                </a>
                <a
                  href="/register"
                  className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700"
                >
                  注册
                </a>
              </div>
            </div>
          </div>
        </nav>
        <main>{children}</main>
        <footer className="bg-white border-t mt-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <p className="text-center text-gray-500">
              © 2024 SchoolOnline. All rights reserved.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
