import { SafetyCertificateOutlined } from '@ant-design/icons'
import { Button, Card, Form, Input, Typography } from 'antd'
import { Navigate } from 'react-router-dom'
import { useLibrary } from '../hooks/useLibrary.js'

const ADMIN_PANEL_ROUTE = '/admin/panel'

const DeveloperLoginPage = () => {
  const [form] = Form.useForm()
  const { currentUser, loginDeveloper, notifyError } = useLibrary()

  if (currentUser?.role === 'developer') {
    return <Navigate to={ADMIN_PANEL_ROUTE} replace />
  }

  if (currentUser) {
    return <Navigate to={currentUser.role === 'teacher' ? '/teacher' : '/'} replace />
  }

  return (
    <div className="auth-shell auth-shell-admin">
      <Card className="auth-card">
        <div className="brand-inline">
          <span className="brand-mark">
            <SafetyCertificateOutlined />
          </span>
          <Typography.Text strong>администратор</Typography.Text>
        </div>

        <Form
          form={form}
          layout="vertical"
          className="auth-form"
          onFinish={async ({ password }) => {
            try {
              await loginDeveloper(password)
            } catch (error) {
              notifyError(error.message)
            }
          }}
        >
          <Form.Item name="password" label="пароль" rules={[{ required: true, message: 'введите пароль.' }]}>
            <Input.Password size="large" placeholder="пароль" autoFocus />
          </Form.Item>

          <Button type="primary" htmlType="submit" size="large" block>
            войти
          </Button>
        </Form>
      </Card>
    </div>
  )
}

export default DeveloperLoginPage
