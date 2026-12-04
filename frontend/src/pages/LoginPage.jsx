import { BookOutlined } from '@ant-design/icons'
import { Button, Card, Form, Input, Segmented, Typography } from 'antd'
import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useLibrary } from '../hooks/useLibrary.js'

const authModeOptions = [
  { label: 'вход', value: 'login' },
  { label: 'заявка', value: 'request' },
]

const LoginPage = ({ allowedRole = 'student' }) => {
  const [loginForm] = Form.useForm()
  const [requestForm] = Form.useForm()
  const [authMode, setAuthMode] = useState('login')
  const [submitting, setSubmitting] = useState(false)
  const { currentUser, login, register, notifyError, notifySuccess } = useLibrary()

  const isTeacherEntrance = allowedRole === 'teacher'
  const redirectPath = currentUser?.role === 'teacher' ? '/teacher' : '/'

  if (currentUser) {
    return <Navigate to={redirectPath} replace />
  }

  const sendRequest = async (values) => {
    setSubmitting(true)

    try {
      const result = await register({
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
      })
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

        {isTeacherEntrance ? null : (
          <Segmented block options={authModeOptions} value={authMode} onChange={setAuthMode} />
        )}

        {isTeacherEntrance || authMode === 'login' ? (
          <Form
            form={loginForm}
            layout="vertical"
            className="auth-form"
            onFinish={async ({ email, password }) => {
              try {
                await login(email, password, allowedRole)
              } catch (error) {
                notifyError(error.message)
              }
            }}
          >
            <Form.Item name="email" label="email" rules={[{ required: true, message: 'введите email.' }]}>
              <Input size="large" placeholder="email" />
            </Form.Item>
            <Form.Item name="password" label="пароль" rules={[{ required: true, message: 'введите пароль.' }]}>
              <Input.Password size="large" placeholder="пароль" />
            </Form.Item>
            <Button type="primary" htmlType="submit" size="large" block>
              {isTeacherEntrance ? 'войти в кабинет' : 'войти'}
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
              name="email"
              label="email"
              rules={[
                { required: true, message: 'введите email.' },
                { type: 'email', message: 'проверьте email.' },
              ]}
            >
              <Input size="large" placeholder="email" />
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
