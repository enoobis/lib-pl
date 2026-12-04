import { FileAddOutlined, PictureOutlined, UploadOutlined } from '@ant-design/icons'
import { Button, Card, Col, Form, Input, InputNumber, Row, Select, Space, Switch, Typography } from 'antd'
import { useRef, useState } from 'react'
import { useLibrary } from '../hooks/useLibrary.js'

const today = () => new Date().toISOString().slice(0, 10)

const defaultValues = () => ({
  estimatedMinutes: 15,
  coverTone: '#4F46E5',
  publishDate: today(),
  published: true,
})

const readFileAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('не удалось прочитать файл обложки.'))
    reader.readAsDataURL(file)
  })

const Upload = ({ embedded = false, onUploaded }) => {
  const [form] = Form.useForm()
  const { categories, uploadBook, notifyError, notifySuccess, openBook } = useLibrary()
  const [bookFile, setBookFile] = useState(null)
  const [coverFileName, setCoverFileName] = useState('')
  const [coverPreview, setCoverPreview] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showMore, setShowMore] = useState(false)
  const [uploadedBook, setUploadedBook] = useState(null)
  const bookInputRef = useRef(null)
  const coverInputRef = useRef(null)

  const handleCoverChange = async (event) => {
    const file = event.target.files?.[0] || null

    if (!file) {
      setCoverFileName('')
      setCoverPreview('')
      return
    }

    try {
      setCoverPreview(await readFileAsDataUrl(file))
      setCoverFileName(file.name)
    } catch (error) {
      setCoverFileName('')
      setCoverPreview('')
      notifyError(error.message)
    }
  }

  const resetForm = () => {
    form.resetFields()
    form.setFieldsValue(defaultValues())
    setBookFile(null)
    setCoverFileName('')
    setCoverPreview('')
    if (bookInputRef.current) bookInputRef.current.value = ''
    if (coverInputRef.current) coverInputRef.current.value = ''
  }

  const handleSubmit = async (values) => {
    if (!bookFile) {
      notifyError('выберите pdf или epub файл.')
      return
    }

    setSubmitting(true)

    try {
      const nextBook = await uploadBook({
        file: bookFile,
        title: values.title || bookFile.name.replace(/\.[^.]+$/, ''),
        author: values.author || '',
        categoryId: values.categoryId,
        theme: values.theme || '',
        description: values.description || '',
        published: values.published,
        estimatedMinutes: values.estimatedMinutes,
        coverTone: values.coverTone,
        coverImage: coverPreview,
        publishDate: values.publishDate,
      })

      setUploadedBook(nextBook)
      notifySuccess('книга добавлена в фонд.')
      resetForm()
      await onUploaded?.(nextBook)
    } catch (error) {
      notifyError(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card className={`feature-surface upload-card${embedded ? ' upload-card-embedded' : ''}`}>
      <Form form={form} layout="vertical" initialValues={defaultValues()} onFinish={handleSubmit}>
        <div className="upload-field">
          <span className="upload-field-label">файл книги</span>
          <Space wrap>
            <Button icon={<FileAddOutlined />} onClick={() => bookInputRef.current?.click()}>
              выбрать файл
            </Button>
            <Typography.Text className="muted-copy">{bookFile ? bookFile.name : 'pdf или epub'}</Typography.Text>
          </Space>
          <input
            ref={bookInputRef}
            type="file"
            hidden
            accept=".pdf,.epub,application/pdf,application/epub+zip"
            onChange={(event) => setBookFile(event.target.files?.[0] || null)}
          />
        </div>

        <Row gutter={16} style={{ marginTop: 20 }}>
          <Col xs={24} md={12}>
            <Form.Item name="title" label="название">
              <Input placeholder="если пусто, возьмем из файла" />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item name="author" label="автор">
              <Input />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Form.Item
              name="categoryId"
              label="раздел"
              rules={[{ required: true, message: 'выберите раздел.' }]}
            >
              <Select
                placeholder="выберите раздел"
                options={categories.map((category) => ({ value: category.id, label: category.name }))}
              />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item name="published" label="сразу опубликовать" valuePropName="checked">
              <Switch />
            </Form.Item>
          </Col>
        </Row>

        <div hidden={!showMore}>
          <Form.Item name="description" label="описание">
            <Input.TextArea rows={3} />
          </Form.Item>

          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="theme" label="тема">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                name="publishDate"
                label="дата публикации"
                rules={[{ required: true, message: 'укажите дату.' }]}
              >
                <Input type="date" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="estimatedMinutes" label="минут на чтение">
                <InputNumber min={5} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="coverTone" label="цвет фона">
                <Input type="color" />
              </Form.Item>
            </Col>
          </Row>

          <div className="upload-field" style={{ marginBottom: 24 }}>
            <span className="upload-field-label">обложка</span>
            <Space wrap>
              <Button icon={<PictureOutlined />} onClick={() => coverInputRef.current?.click()}>
                выбрать обложку
              </Button>
              <Typography.Text className="muted-copy">{coverFileName || 'png, jpg или webp'}</Typography.Text>
            </Space>
            <input
              ref={coverInputRef}
              type="file"
              hidden
              accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
              onChange={handleCoverChange}
            />
          </div>
        </div>

        <Space wrap>
          <Button type="primary" icon={<UploadOutlined />} htmlType="submit" loading={submitting}>
            загрузить
          </Button>
          <Button type="link" onClick={() => setShowMore((value) => !value)}>
            {showMore ? 'скрыть параметры' : 'еще параметры'}
          </Button>
        </Space>
      </Form>

      {uploadedBook ? (
        <div className="upload-result" style={{ marginTop: 20 }}>
          <Typography.Text strong>{uploadedBook.title} — добавлена</Typography.Text>
          {uploadedBook.id ? (
            <Button type="link" style={{ padding: 0, width: 'fit-content' }} onClick={() => void openBook(uploadedBook)}>
              открыть книгу
            </Button>
          ) : null}
        </div>
      ) : null}
    </Card>
  )
}

export default Upload
