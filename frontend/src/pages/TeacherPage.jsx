import { DeleteOutlined } from '@ant-design/icons'
import { Button, Card, Empty, Form, Input, Modal, Result, Skeleton, Space, Switch, Table, Tag, Typography } from 'antd'
import { useEffect, useState } from 'react'
import Upload from '../components/Upload.jsx'
import { useLibrary } from '../hooks/useLibrary.js'

const TeacherPage = () => {
  const [categoryForm] = Form.useForm()
  const {
    currentUser,
    categories,
    stats,
    isBootstrapping,
    loadBooks,
    deleteBook,
    togglePublish,
    createCategory,
    deleteCategory,
    notifyError,
    notifySuccess,
    openBook,
  } = useLibrary()

  const [books, setBooks] = useState([])
  const [loading, setLoading] = useState(true)
  const [categoriesOpen, setCategoriesOpen] = useState(false)

  const teacherStats = stats?.teacherStats || {}

  const fetchBooks = async () => {
    setLoading(true)

    try {
      const data = await loadBooks({ sort: 'new' })
      setBooks(data)
    } catch (error) {
      notifyError(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let disposed = false

    const bootstrap = async () => {
      try {
        const data = await loadBooks({ sort: 'new' })
        if (!disposed) {
          setBooks(data)
        }
      } catch (error) {
        if (!disposed) {
          notifyError(error.message)
        }
      } finally {
        if (!disposed) {
          setLoading(false)
        }
      }
    }

    if (currentUser?.role === 'teacher') {
      void bootstrap()
    }

    return () => {
      disposed = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.role])

  const handleTogglePublish = async (book) => {
    try {
      await togglePublish(book)
      await fetchBooks()
    } catch (error) {
      notifyError(error.message)
    }
  }

  const confirmDelete = (book) => {
    Modal.confirm({
      title: 'удалить книгу?',
      content: book.title,
      okText: 'удалить',
      cancelText: 'отмена',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await deleteBook(book.id)
          await fetchBooks()
        } catch (error) {
          notifyError(error.message)
        }
      },
    })
  }

  const columns = [
    {
      title: 'книга',
      dataIndex: 'title',
      key: 'title',
      render: (value, record) => (
        <div>
          <Button type="link" style={{ padding: 0, height: 'auto' }} onClick={() => void openBook(record)}>
            {value}
          </Button>
          <br />
          <Typography.Text className="muted-copy">{record.author}</Typography.Text>
        </div>
      ),
    },
    {
      title: 'статус',
      dataIndex: 'published',
      key: 'published',
      width: 220,
      render: (value, record) => (
        <Space>
          <Switch checked={Boolean(value)} onChange={() => void handleTogglePublish(record)} />
          <Typography.Text className="muted-copy">{value ? 'опубликована' : 'черновик'}</Typography.Text>
        </Space>
      ),
    },
    {
      title: 'просмотры',
      dataIndex: 'openCount',
      key: 'openCount',
      width: 120,
    },
    {
      title: '',
      key: 'actions',
      width: 56,
      align: 'right',
      render: (_, record) => (
        <Button danger type="text" icon={<DeleteOutlined />} onClick={() => confirmDelete(record)} />
      ),
    },
  ]

  if (isBootstrapping) {
    return <Skeleton active paragraph={{ rows: 8 }} />
  }

  if (currentUser?.role !== 'teacher') {
    return <Result status="403" title="нет доступа" subTitle="студенты не могут заходить в фонд." />
  }

  return (
    <Space direction="vertical" size={20} style={{ width: '100%' }}>
      <div className="section-head" style={{ marginBottom: 0 }}>
        <Typography.Text className="muted-copy">
          книг: {teacherStats.totalBooks || 0} · опубликовано: {teacherStats.publishedCount || 0} · черновиков:{' '}
          {teacherStats.draftCount || 0} · просмотров: {teacherStats.totalViews || 0}
        </Typography.Text>
        <Button onClick={() => setCategoriesOpen(true)}>разделы</Button>
      </div>

      <Upload embedded onUploaded={fetchBooks} />

      <Card className="feature-surface">
        <Table
          loading={loading}
          rowKey="id"
          columns={columns}
          dataSource={books}
          pagination={false}
          locale={{ emptyText: <Empty description="книг пока нет" /> }}
        />
      </Card>

      <Modal title="разделы" open={categoriesOpen} onCancel={() => setCategoriesOpen(false)} footer={null}>
        <Form
          form={categoryForm}
          onFinish={async ({ name }) => {
            try {
              await createCategory(name)
              notifySuccess('раздел создан.')
              categoryForm.resetFields()
            } catch (error) {
              notifyError(error.message)
            }
          }}
        >
          <Space.Compact style={{ width: '100%' }}>
            <Form.Item
              name="name"
              rules={[{ required: true, message: 'введите название.' }]}
              style={{ flex: 1, marginBottom: 0 }}
            >
              <Input placeholder="новый раздел" />
            </Form.Item>
            <Button type="primary" htmlType="submit">
              добавить
            </Button>
          </Space.Compact>
        </Form>

        <Space wrap style={{ marginTop: 20 }}>
          {categories.length ? (
            categories.map((category) => (
              <Tag
                key={category.id}
                closable
                onClose={(event) => {
                  event.preventDefault()
                  deleteCategory(category.id)
                    .then(() => notifySuccess('раздел удален.'))
                    .catch((error) => notifyError(error.message))
                }}
              >
                {category.name}
              </Tag>
            ))
          ) : (
            <Typography.Text className="muted-copy">разделов пока нет</Typography.Text>
          )}
        </Space>
      </Modal>
    </Space>
  )
}

export default TeacherPage
