import { SearchOutlined } from '@ant-design/icons'
import { Button, Card, Col, Empty, Input, Row, Skeleton, Space, Typography } from 'antd'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLibrary } from '../hooks/useLibrary.js'
import { getBookCoverStyle, getBookPublicationLabel } from '../utils/formatters.js'

const HomePage = () => {
  const navigate = useNavigate()
  const { categories, loadBooks, notifyError, openBook } = useLibrary()
  const [books, setBooks] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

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

    void bootstrap()

    return () => {
      disposed = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const latestBooks = books.slice(0, 4)
  const popularBooks = useMemo(
    () => [...books].sort((left, right) => right.openCount - left.openCount).slice(0, 6),
    [books],
  )

  const openSearch = () => {
    const trimmedSearch = search.trim()
    navigate(trimmedSearch ? `/library?search=${encodeURIComponent(trimmedSearch)}` : '/library')
  }

  return (
    <Space direction="vertical" size={24} style={{ width: '100%' }}>
      <div className="hero-search">
        <Input
          size="large"
          value={search}
          placeholder="поиск книги, автора или темы"
          onChange={(event) => setSearch(event.target.value)}
          onPressEnter={openSearch}
        />
        <Button type="primary" size="large" icon={<SearchOutlined />} onClick={openSearch}>
          найти
        </Button>
      </div>

      <Card className="feature-surface">
        <div className="section-head">
          <Typography.Title level={3} style={{ margin: 0 }}>
            новые поступления
          </Typography.Title>
          <Button onClick={() => navigate('/library')}>все книги</Button>
        </div>

        {loading ? (
          <Skeleton active paragraph={{ rows: 6 }} />
        ) : latestBooks.length ? (
          <div className="catalog-grid">
            {latestBooks.map((book) => (
              <Card key={book.id} className="catalog-card">
                <div className="book-cover" style={getBookCoverStyle(book)}>
                  <span className="book-year">{getBookPublicationLabel(book)}</span>
                  <strong>{book.title}</strong>
                  <span>{book.author}</span>
                </div>
                <div className="catalog-card-body">
                  <Typography.Text strong>{book.title}</Typography.Text>
                  <Typography.Text className="muted-copy">{book.author}</Typography.Text>
                  <Button type="primary" onClick={() => void openBook(book)}>
                    открыть
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Empty description="книги пока не загружены" />
        )}
      </Card>

      <Row gutter={[20, 20]}>
        <Col xs={24} xl={15}>
          <Card className="feature-surface full-height-card">
            <div className="section-head">
              <Typography.Title level={3} style={{ margin: 0 }}>
                популярные
              </Typography.Title>
            </div>

            {loading ? (
              <Skeleton active paragraph={{ rows: 8 }} />
            ) : popularBooks.length ? (
              <div className="rank-list">
                {popularBooks.map((book, index) => (
                  <button key={book.id} type="button" className="rank-item" onClick={() => void openBook(book)}>
                    <span className="rank-number">{String(index + 1).padStart(2, '0')}</span>
                    <div className="rank-copy">
                      <strong>{book.title}</strong>
                      <span>{book.author}</span>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <Empty description="пока пусто" />
            )}
          </Card>
        </Col>

        <Col xs={24} xl={9}>
          <Card className="feature-surface full-height-card">
            <div className="section-head">
              <Typography.Title level={3} style={{ margin: 0 }}>
                разделы
              </Typography.Title>
            </div>

            <div className="category-grid">
              {categories.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  className="category-tile"
                  onClick={() => navigate(`/library?categoryId=${category.id}`)}
                >
                  <strong>{category.name}</strong>
                  <span>{category.bookCount || 0} книг</span>
                </button>
              ))}
            </div>
          </Card>
        </Col>
      </Row>
    </Space>
  )
}

export default HomePage
