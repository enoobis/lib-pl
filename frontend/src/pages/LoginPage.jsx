import { BookOutlined } from '@ant-design/icons'
import { Button, Card, Form, Input, Segmented, Typography } from 'antd'
import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useLibrary } from '../hooks/useLibrary.js'

const authModeOptions = [
  { label: 'вход', value: 'login' },
  { label: 'заявка', value: 'request' },
]

const getHomePath = (user) =>
  user.role === 'developer' ? '/admin/panel' : user.role === 'teacher' ? '/teacher' : '/'

const LoginPage = () => {
  const [loginForm] = Form.useForm()
  const [requestForm] = Form.useForm()
  const [authMode, setAuthMode] = useState('login')
  const [submitting, setSubmitting] = useState(false)
  const { currentUser, login, register, notifyError, notifySuccess } = useLibrary()

  if (currentUser) {
    return <Navigate to={getHomePath(currentUser)} replace />
  }

  const signIn = async ({ login: loginName, password }) => {
    setSubmitting(true)

    try {
      await login(loginName, password)
    } catch (error) {
      notifyError(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  const sendRequest = async (values) => {
    setSubmitting(true)

    try {
      const result = await register(values)
      notifySuccess(result?.message || 'заявка отправлена.')
      requestForm.resetFields()
      setAuthMode('login')
    } catch (error) {
      notifyError(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-shell">
      <Card className="auth-card">
        <div className="brand-inline">
          <span className="brand-mark">
            <BookOutlined />
          </span>
          <Typography.Text strong>электронная библиотека</Typography.Text>
        </div>

        <Segmented block options={authModeOptions} value={authMode} onChange={setAuthMode} />

        {authMode === 'login' ? (
          <Form form={loginForm} layout="vertical" className="auth-form" onFinish={signIn}>
            <Form.Item name="login" label="логин" rules={[{ required: true, message: 'введите логин.' }]}>
              <Input size="large" placeholder="логин" autoComplete="username" />
            </Form.Item>
            <Form.Item name="password" label="пароль" rules={[{ required: true, message: 'введите пароль.' }]}>
              <Input.Password size="large" placeholder="пароль" autoComplete="current-password" />
            </Form.Item>
            <Button type="primary" htmlType="submit" size="large" block loading={submitting}>
              войти
            </Button>
          </Form>
        ) : (
          <Form form={requestForm} layout="vertical" className="auth-form" onFinish={sendRequest}>
            <Form.Item name="firstName" label="имя" rules={[{ required: true, message: 'введите имя.' }]}>
              <Input size="large" placeholder="имя" />
            </Form.Item>
            <Form.Item name="lastName" label="фамилия" rules={[{ required: true, message: 'введите фамилию.' }]}>
              <Input size="large" placeholder="фамилия" />
            </Form.Item>
            <Form.Item
              name="login"
              label="логин"
              rules={[
                { required: true, message: 'введите логин.' },
                { pattern: /^[a-zA-Z0-9._-]{3,32}$/, message: 'латиница, цифры, от 3 символов.' },
              ]}
            >
              <Input size="large" placeholder="логин" autoComplete="off" />
            </Form.Item>
            <Button type="primary" htmlType="submit" size="large" block loading={submitting}>
              отправить заявку
            </Button>
          </Form>
        )}
      </Card>
    </div>
  )
}

export default LoginPage
