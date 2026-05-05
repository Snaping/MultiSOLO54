import React from 'react'
import { Outlet, Link, useNavigate } from 'react-router-dom'
import { Layout as AntLayout, Menu, Button, Avatar, Dropdown, Space } from 'antd'
import {
  HomeOutlined,
  EditOutlined,
  UserOutlined,
  LogoutOutlined,
  SettingOutlined,
  CrownOutlined
} from '@ant-design/icons'
import { useAuthStore } from '../store/authStore'

const { Header, Content } = AntLayout

const Layout = () => {
  const { user, isAuthenticated, logout } = useAuthStore()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  const userMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: '个人资料',
      onClick: () => navigate('/profile')
    },
    {
      key: 'my-articles',
      icon: <EditOutlined />,
      label: '我的文章',
      onClick: () => navigate('/my-articles')
    },
    ...(user?.role === 'admin' ? [{
      key: 'admin',
      icon: <CrownOutlined />,
      label: '管理后台',
      onClick: () => navigate('/admin/users')
    }] : []),
    { type: 'divider' },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: handleLogout
    }
  ]

  return (
    <AntLayout style={{ minHeight: '100vh' }}>
      <Header style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: '#fff',
        padding: '0 24px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
        position: 'sticky',
        top: 0,
        zIndex: 1000
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          <Link to="/" style={{ fontSize: 20, fontWeight: 'bold', color: '#1890ff' }}>
            博客系统
          </Link>
          <Menu
            mode="horizontal"
            selectedKeys={[location.pathname]}
            items={[
              { key: '/', label: <Link to="/">首页</Link> },
              ...(isAuthenticated ? [
                { key: '/editor', label: <Link to="/editor">写文章</Link> },
                { key: '/my-articles', label: <Link to="/my-articles">我的文章</Link> }
              ] : [])
            ]}
            style={{ border: 'none', minWidth: 200 }}
          />
        </div>

        <div>
          {isAuthenticated ? (
            <Space>
              <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
                <Space style={{ cursor: 'pointer' }}>
                  <Avatar src={user?.avatar_url} icon={<UserOutlined />} />
                  <span>{user?.display_name || user?.username}</span>
                </Space>
              </Dropdown>
            </Space>
          ) : (
            <Space>
              <Link to="/login">
                <Button type="primary">登录</Button>
              </Link>
              <Link to="/register">
                <Button>注册</Button>
              </Link>
            </Space>
          )}
        </div>
      </Header>

      <Content style={{ padding: '24px', maxWidth: 1200, margin: '0 auto', width: '100%' }}>
        <Outlet />
      </Content>

      <AntLayout.Footer style={{ textAlign: 'center', background: '#fff', marginTop: 48 }}>
        博客内容管理系统 ©{new Date().getFullYear()}
      </AntLayout.Footer>
    </AntLayout>
  )
}

export default Layout
