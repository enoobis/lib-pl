import { CopyOutlined, DeleteOutlined, LogoutOutlined, PlusOutlined } from '@ant-design/icons'
import { Button, Empty, Form, Input, Modal, Popconfirm, Select, Space, Table, Tabs, Typography } from 'antd'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLibrary } from '../hooks/useLibrary.js'
import { formatDateTime } from '../utils/formatters.js'

const roleOptions = [
  { label: 'студент', value: 'student' },
  { label: 'преподаватель', value: 'teacher' },
]

const fullName = (item) => [item.firstName, item.lastName].filter(Boolean).join(' ') || item.email

const Person = ({ item }) => (
  <div>
    <div>{fullName(item)}</div>
    <Typography.Text type="secondary">{item.email}</Typography.Text>
  </div>
)

const AdminPage = () => {
  const navigate = useNavigate()
  const [addForm] = Form.useForm()
  const {
    currentUser,
    loadAdminUsers,
    updateAdminUserRole,
    deleteAdminUser,
    createAdminUser,
    resetAdminUserPassword,
    loadAdminRequests,
    approveAdminRequest,
    rejectAdminRequest,
    logout,
    notifyError,
  } = useLibrary()

  const [tab, setTab] = useState('requests')
  const [requests, setRequests] = useState([])
  const [allUsers, setAllUsers] = useState([])
  const [requestRoles, setRequestRoles] = useState({})
  const [search, setSearch] = useState('')
  const [adding, setAdding] = useState(false)
  const [busy, setBusy] = useState(false)
  const [credentials, setCredentials] = useState(null)

  const isAdmin = currentUser?.role === 'developer'

  const refreshRequests = async () => {
    try {
      setRequests(await loadAdminRequests())
    } catch (error) {
      notifyError(error.message)
    }
  }

  const refreshUsers = async () => {
    try {
      setAllUsers(await loadAdminUsers())
    } catch (error) {
      notifyError(error.message)
    }
  }

  useEffect(() => {
    if (!isAdmin) {
      return
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refreshRequests()
    void refreshUsers()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin])

  const run = async (action) => {
    setBusy(true)

    try {
      await action()
    } catch (error) {
      notifyError(error.message)
    } finally {
      setBusy(false)
    }
  }

  const showCredentials = (item, password) =>
    setCredentials({ name: fullName(item), email: item.email, password })

  const approve = (item) =>
    run(async () => {
      const result = await approveAdminRequest(item.id, { role: requestRoles[item.id] || 'student' })
      showCredentials(result.user, result.password)
      await Promise.all([refreshRequests(), refreshUsers()])
    })

  const reject = (item) =>
    run(async () => {
      await rejectAdminRequest(item.id)
      await refreshRequests()
    })

  const addUser = (values) =>
    run(async () => {
      const result = await createAdminUser({
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
        role: values.role,
        password: values.password || '',
      })
      showCredentials(result.user, result.password)
      setAdding(false)
      addForm.resetFields()
      await Promise.all([refreshRequests(), refreshUsers()])
    })

  const resetPassword = (item) =>
    run(async () => {
      const result = await resetAdminUserPassword(item.id)
      showCredentials(item, result.password)
    })

  const changeRole = (item, role) =>
    run(async () => {
      await updateAdminUserRole(item.id, role)
      await refreshUsers()
    })

  const remove = (item) =>
    run(async () => {
      await deleteAdminUser(item.id)
      await refreshUsers()
    })

  const copyCredentials = async () => {
    try {
      await navigator.clipboard.writeText(`${credentials.email}\n${credentials.password}`)
    } catch {
      notifyError('не удалось скопировать.')
    }
  }

  const query = search.trim().toLowerCase()
  const users = allUsers.filter(
    (item) => item.role !== 'developer' && (!query || `${fullName(item)} ${item.email}`.toLowerCase().includes(query)),
  )

  const requestColumns = [
    { title: 'заявка', key: 'person', render: (_, item) => <Person item={item} /> },
    { title: 'дата', dataIndex: 'createdAt', key: 'date', width: 170, render: formatDateTime },
    {
      title: 'роль',
      key: 'role',
      width: 170,
      render: (_, item) => (
        <Select
          value={requestRoles[item.id] || 'student'}
          options={roleOptions}
          onChange={(role) => setRequestRoles((prev) => ({ ...prev, [item.id]: role }))}
          style={{ width: 150 }}
        />
      ),
    },
    {
      key: 'actions',
      width: 210,
      align: 'right',
      render: (_, item) => (
        <Space>
          <Button type="primary" disabled={busy} onClick={() => approve(item)}>
            одобрить
          </Button>
          <Button disabled={busy} onClick={() => reject(item)}>
            отклонить
          </Button>
        </Space>
      ),
    },
  ]

  const userColumns = [
    { title: 'пользователь', key: 'person', render: (_, item) => <Person item={item} /> },
    {
      title: 'роль',
      key: 'role',
      width: 170,
      render: (_, item) => (
        <Select
          value={item.role}
          options={roleOptions}
          disabled={busy}
          onChange={(role) => changeRole(item, role)}
          style={{ width: 150 }}
        />
      ),
    },
    {
      key: 'actions',
      width: 210,
      align: 'right',
      render: (_, item) => (
        <Space>
          <Popconfirm
            title="выдать новый пароль?"
            description="старый перестанет работать."
            okText="выдать"
            cancelText="отмена"
            onConfirm={() => resetPassword(item)}
          >
            <Button disabled={busy}>новый пароль</Button>
          </Popconfirm>
          <Popconfirm
            title="удалить пользователя?"
            okText="удалить"
            cancelText="отмена"
            okButtonProps={{ danger: true }}
            onConfirm={() => remove(item)}
          >
            <Button danger icon={<DeleteOutlined />} disabled={busy} aria-label="удалить" />
          </Popconfirm>
        </Space>
      ),
    },
  ]

  const empty = (text) => ({ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={text} /> })

  const tabItems = [
    {
      key: 'requests',
      label: requests.length ? `заявки (${requests.length})` : 'заявки',
      children: (
        <Table
          rowKey="id"
          columns={requestColumns}
          dataSource={requests}
          pagination={false}
          locale={empty('заявок нет')}
          scroll={{ x: 'max-content' }}
        />
      ),
    },
    {
      key: 'users',
      label: 'пользователи',
      children: (
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <Input.Search
            allowClear
            placeholder="поиск"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Table
            rowKey="id"
            columns={userColumns}
            dataSource={users}
            pagination={users.length > 20 ? { pageSize: 20, showSizeChanger: false } : false}
            locale={empty('никого нет')}
            scroll={{ x: 'max-content' }}
          />
        </Space>
      ),
    },
  ]

  return (
    <div style={{ maxWidth: 960, margin: '0 auto', padding: '32px 16px' }}>
      <Space style={{ width: '100%', justifyContent: 'space-between', marginBottom: 16 }} wrap>
        <Typography.Title level={3} style={{ margin: 0 }}>
          администратор
        </Typography.Title>
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setAdding(true)}>
            добавить
          </Button>
          <Button type="text" onClick={() => navigate('/__dev/libhub-admin')}>
            книги и база
          </Button>
          <Button type="text" icon={<LogoutOutlined />} onClick={() => logout()} aria-label="выйти" />
        </Space>
      </Space>

      <Tabs activeKey={tab} onChange={setTab} items={tabItems} />

      <Modal
        open={adding}
        title="новый пользователь"
        okText="создать"
        cancelText="отмена"
        confirmLoading={busy}
        onOk={() => addForm.submit()}
        onCancel={() => setAdding(false)}
        destroyOnHidden
      >
        <Form form={addForm} layout="vertical" initialValues={{ role: 'student' }} onFinish={addUser}>
          <Form.Item name="firstName" label="имя" rules={[{ required: true, message: 'введите имя.' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="lastName" label="фамилия" rules={[{ required: true, message: 'введите фамилию.' }]}>
            <Input />
          </Form.Item>
          <Form.Item
            name="email"
            label="email"
            rules={[
              { required: true, message: 'введите email.' },
              { type: 'email', message: 'проверьте email.' },
            ]}
          >
            <Input />
          </Form.Item>
          <Form.Item name="role" label="роль">
            <Select options={roleOptions} />
          </Form.Item>
          <Form.Item name="password" label="пароль" extra="если пусто, сгенерируем сами.">
            <Input />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        open={Boolean(credentials)}
        title="данные для входа"
        okText="готово"
        cancelButtonProps={{ style: { display: 'none' } }}
        closable={false}
        maskClosable={false}
        onOk={() => setCredentials(null)}
      >
        {credentials ? (
          <Space direction="vertical" size={4}>
            <Typography.Text type="secondary">{credentials.name}</Typography.Text>
            <Typography.Text>{credentials.email}</Typography.Text>
            <Typography.Text strong code copyable={false} style={{ fontSize: 20 }}>
              {credentials.password}
            </Typography.Text>
            <Button icon={<CopyOutlined />} onClick={copyCredentials} style={{ marginTop: 8 }}>
              копировать
            </Button>
            <Typography.Text type="secondary" style={{ marginTop: 8 }}>
              пароль виден только сейчас.
            </Typography.Text>
          </Space>
        ) : null}
      </Modal>
    </div>
  )
}

export default AdminPage
