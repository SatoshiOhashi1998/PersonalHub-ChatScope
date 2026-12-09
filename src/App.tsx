import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import Select, { type MultiValue } from 'react-select'
import './App.css'

type Video = {
  video_id: string
  title: string
  channel: string
  date: string | null
  thumbnail_url: string
  matched_count: number
}

type Chat = {
  id: number
  timestamp: string
  comment: string
  author_name: string
  date: string | null
}

type Pagination = {
  page: number
  per_page: number
  total: number
  total_pages: number
}

// ChatScope is served below /react/ChatScope/, but its API belongs to
// the PersonalHub Flask server at the host's port 5000.
const API_BASE_URL = `${window.location.protocol}//${window.location.hostname}:5000`

const apiUrl = (path: string, params: URLSearchParams) => {
  const url = new URL(path, API_BASE_URL)
  url.search = params.toString()
  return url.toString()
}

function App() {
  const initialParams = new URLSearchParams(window.location.search)
  const [locationKey, setLocationKey] = useState(0)
  const [keyword, setKeyword] = useState(initialParams.get('q') ?? '')
  const [keywordMode, setKeywordMode] = useState(initialParams.get('keyword_mode') ?? 'and')
  const [channel, setChannel] = useState<string[]>(initialParams.getAll('channel'))
  const [excludedChannel, setExcludedChannel] = useState<string[]>(initialParams.getAll('exclude_channel'))
  const [channelOptions, setChannelOptions] = useState<{ value: string; label: string }[]>([])
  const [channelsLoading, setChannelsLoading] = useState(true)
  const [titleKeyword, setTitleKeyword] = useState(initialParams.get('title') ?? '')
  const [searchMode, setSearchMode] = useState(initialParams.get('period') ?? '3months')
  const [sortOrder, setSortOrder] = useState(initialParams.get('sort') ?? 'date_desc')
  const [minCount, setMinCount] = useState(initialParams.get('min_count') ?? '1')
  const [videos, setVideos] = useState<Video[]>([])
  const [chats, setChats] = useState<Chat[]>([])
  const [video, setVideo] = useState<Video | null>(null)
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const lastSearchCacheKey = useRef<string | null>(null)
  const searchPaginationRef = useRef<Pagination | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const loadChannels = async () => {
      try {
        const response = await fetch(apiUrl('/api/chatscope/channels', new URLSearchParams()), { signal: controller.signal })
        const payload = await response.json()
        if (!response.ok) throw new Error(payload.error ?? 'チャンネル一覧を取得できませんでした。')
        setChannelOptions((payload.data.items as string[]).map((name) => ({ value: name, label: name })))
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
        console.error('Failed to load ChatScope channels:', error)
      } finally {
        if (!controller.signal.aborted) setChannelsLoading(false)
      }
    }
    void loadChannels()
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const onPopState = () => setLocationKey((value) => value + 1)
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const params = useMemo(() => new URLSearchParams(window.location.search), [locationKey])
  const detailVideoId = params.get('video_id')
  const isDetail = params.get('view') === 'detail' && Boolean(detailVideoId)

  useEffect(() => {
    const controller = new AbortController()
    const requestParams = new URLSearchParams(params)
    requestParams.delete('view')
    requestParams.delete('video_id')
    if (!requestParams.has('period')) requestParams.set('period', '3months')
    if (!requestParams.has('page')) requestParams.set('page', '1')
    requestParams.set('per_page', isDetail ? '200' : '20')

    // Returning from a detail page uses the already displayed search results.
    // A changed query (including page number) still triggers a fresh request.
    const searchCacheKey = requestParams.toString()
    if (!isDetail && lastSearchCacheKey.current === searchCacheKey) {
      setVideo(null)
      setChats([])
      setPagination(searchPaginationRef.current)
      setErrorMessage('')
      setLoading(false)
      return () => controller.abort()
    }

    const load = async () => {
      setLoading(true)
      setErrorMessage('')
      try {
        if (isDetail && detailVideoId) {
          const response = await fetch(
            apiUrl(`/api/chatscope/videos/${encodeURIComponent(detailVideoId)}/comments`, requestParams),
            { signal: controller.signal },
          )
          const payload = await response.json()
          if (!response.ok) throw new Error(payload.error ?? 'コメントを取得できませんでした。')
          setVideo({
            ...payload.data.video,
            matched_count: payload.data.pagination.total,
          })
          setChats(payload.data.items)
          setPagination(payload.data.pagination)
        } else {
          const response = await fetch(apiUrl('/api/chatscope/search', requestParams), {
            signal: controller.signal,
          })
          const payload = await response.json()
          if (!response.ok) throw new Error(payload.error ?? '検索に失敗しました。')
          setVideos(payload.data.items)
          setPagination(payload.data.pagination)
          searchPaginationRef.current = payload.data.pagination
          lastSearchCacheKey.current = searchCacheKey
          setVideo(null)
          setChats([])
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setErrorMessage(error instanceof Error ? error.message : 'データの取得に失敗しました。')
        setVideos([])
        setChats([])
        setVideo(null)
        setPagination(null)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    void load()
    return () => controller.abort()
  }, [params, locationKey, isDetail, detailVideoId])

  const buildSearchParams = (nextPage = 1) => {
    const next = new URLSearchParams()
    if (keyword.trim()) next.set('q', keyword.trim())
    next.set('keyword_mode', keywordMode)
    channel.forEach((value) => next.append('channel', value))
    excludedChannel.forEach((value) => next.append('exclude_channel', value))
    if (titleKeyword.trim()) next.set('title', titleKeyword.trim())
    next.set('period', searchMode)
    next.set('sort', sortOrder)
    next.set('min_count', minCount || '0')
    next.set('page', String(nextPage))
    return next
  }

  const navigate = (nextParams: URLSearchParams) => {
    const next = new URL(window.location.href)
    next.search = nextParams.toString()
    window.history.pushState({}, '', next)
    setLocationKey((value) => value + 1)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    navigate(buildSearchParams(1))
  }

  const openDetail = (videoId: string) => {
    const next = new URLSearchParams(params)
    next.set('view', 'detail')
    next.set('video_id', videoId)
    next.set('page', '1')
    navigate(next)
  }

  const backToSearch = () => {
    const next = new URLSearchParams(params)
    next.delete('view')
    next.delete('video_id')
    next.set('page', '1')
    navigate(next)
  }

  const changePage = (nextPage: number) => {
    const next = new URLSearchParams(params)
    next.set('page', String(nextPage))
    navigate(next)
  }

  const mediaPlayerUrl = video?.video_id
    ? `http://localhost:5000/react/MediaPlayer/watch?v=${encodeURIComponent(video.video_id)}&type=youtube`
    : ''
  const youtubeUrl = video?.video_id
    ? `https://www.youtube.com/watch?v=${encodeURIComponent(video.video_id)}`
    : ''

  return (
    <div className="app-shell">
      <header className="site-header">
        <button className="brand" onClick={backToSearch} type="button">ChatScope</button>
        <span className="header-caption">YouTube Live Chat Search</span>
      </header>

      {isDetail ? (
        <main className="page-content detail-page">
          <button className="back-link" onClick={backToSearch} type="button">← 検索結果に戻る</button>
          {loading && !video ? <div className="loading-state">動画情報を読み込んでいます…</div> : null}
          {errorMessage ? <div className="error-state">{errorMessage}</div> : null}
          {video && (
            <>
              <section className="video-heading">
                <img className="detail-thumbnail" src={video.thumbnail_url} alt="" />
                <div className="video-heading-info">
                  <p className="eyebrow">配信詳細</p>
                  <h1>{video.title}</h1>
                  <p className="muted">{video.channel} <span className="dot">·</span> {video.date ?? '配信日不明'}</p>
                  <p className="match-total">検索ヒット <strong>{video.matched_count.toLocaleString()}</strong> 件</p>
                  <div className="video-actions">
                    <a className="action-button youtube-button" href={youtubeUrl} target="_blank" rel="noreferrer">
                      <span className="youtube-mark">▶</span> YouTubeで開く <span aria-hidden="true">↗</span>
                    </a>
                    <a className="action-button player-button" href={mediaPlayerUrl} target="_blank" rel="noreferrer">
                      <span aria-hidden="true">▣</span> MediaPlayerで開く <span aria-hidden="true">↗</span>
                    </a>
                  </div>
                </div>
              </section>

              <section className="chat-section">
                <div className="section-heading">
                  <div>
                    <p className="eyebrow">MATCHED CHAT</p>
                    <h2>ヒットしたコメント</h2>
                  </div>
                  <span className="result-count">{pagination?.total.toLocaleString() ?? 0} 件</span>
                </div>
                <div className="chat-list">
                  {chats.map((chat) => (
                    <article className="chat-row" key={chat.id}>
                      <time className="chat-time">{chat.timestamp}</time>
                      <p className="chat-message">{chat.comment}</p>
                      <span className="chat-author">{chat.author_name}</span>
                    </article>
                  ))}
                  {!loading && chats.length === 0 && <div className="empty-state">条件に一致するコメントはありません。</div>}
                </div>
                <div className="pagination">
                  <button type="button" disabled={!pagination || pagination.page <= 1 || loading} onClick={() => changePage((pagination?.page ?? 1) - 1)}>前へ</button>
                  <span>{pagination?.page ?? 1} / {pagination?.total_pages ?? 1}</span>
                  <button type="button" disabled={!pagination || pagination.page >= pagination.total_pages || loading} onClick={() => changePage((pagination?.page ?? 1) + 1)}>次へ</button>
                </div>
              </section>
            </>
          )}
        </main>
      ) : (
        <main className="page-content">
          <section className="intro">
            <p className="eyebrow">YOUTUBE LIVE CHAT SEARCH</p>
            <h1>チャット検索</h1>
            <p>保存されたYouTube Liveチャットから、キーワードや配信条件でコメントを検索します。</p>
          </section>

          <form className="search-panel" onSubmit={submitSearch}>
            <div className="panel-title"><span className="panel-title-icon">⌕</span> 検索条件</div>
            <div className="search-grid">
              <label className="field field-wide">
                <span>キーワード</span>
                <input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="コメント本文のキーワード（スペース区切り）" />
              </label>
              <label className="field">
                <span>キーワード検索モード</span>
                <select value={keywordMode} onChange={(event) => setKeywordMode(event.target.value)}>
                  <option value="and">AND検索</option>
                  <option value="or">OR検索</option>
                </select>
              </label>
              <div className="field">
                <span>チャンネル名</span>
                <Select className="chatscope-select" classNamePrefix="chatscope-select" options={channelOptions}
                  value={channel.map((value) => channelOptions.find((option) => option.value === value) ?? { value, label: value })}
                  onChange={(options: MultiValue<{ value: string; label: string }>) => setChannel(options.map((option) => option.value))}
                  isMulti isClearable isSearchable isLoading={channelsLoading}
                  placeholder="チャンネル名を入力して検索..." noOptionsMessage={() => '該当するチャンネルがありません'} />
              </div>
              <div className="field">
                <span>対象外チャンネル名</span>
                <Select className="chatscope-select" classNamePrefix="chatscope-select" options={channelOptions}
                  value={excludedChannel.map((value) => channelOptions.find((option) => option.value === value) ?? { value, label: value })}
                  onChange={(options: MultiValue<{ value: string; label: string }>) => setExcludedChannel(options.map((option) => option.value))}
                  isMulti isClearable isSearchable isLoading={channelsLoading}
                  placeholder="除外するチャンネルを検索..." noOptionsMessage={() => '該当するチャンネルがありません'} />
              </div>
              <label className="field">
                <span>検索期間</span>
                <select value={searchMode} onChange={(event) => setSearchMode(event.target.value)}>
                  <option value="3months">直近三カ月</option>
                  <option value="1month">直近一カ月</option>
                  <option value="1year">直近一年</option>
                  <option value="all">全期間</option>
                </select>
              </label>
              <label className="field">
                <span>並び順</span>
                <select value={sortOrder} onChange={(event) => setSortOrder(event.target.value)}>
                  <option value="date_desc">配信日降順</option>
                  <option value="date_asc">配信日昇順</option>
                  <option value="count_desc">ヒットコメント数降順</option>
                </select>
              </label>
              <label className="field">
                <span>最低ヒットコメント数</span>
                <input type="number" min="0" value={minCount} onChange={(event) => setMinCount(event.target.value)} />
              </label>
              <label className="field">
                <span>動画タイトル検索ワード</span>
                <input value={titleKeyword} onChange={(event) => setTitleKeyword(event.target.value)} placeholder="動画タイトルに含む文字列" />
              </label>
            </div>
            <div className="search-footer">
              <p className="field-help">チャンネル名を指定しない場合は、すべてのチャンネルが対象です。</p>
              <button className="search-button" type="submit"><span aria-hidden="true">⌕</span> 検索する</button>
            </div>
          </form>

          <section className="results-section">
            <div className="section-heading">
              <div>
                <p className="eyebrow">SEARCH RESULTS</p>
                <h2>検索結果</h2>
              </div>
              <span className="result-count">{pagination?.total.toLocaleString() ?? 0} 件</span>
            </div>
            {loading && <div className="loading-state">検索しています…</div>}
            {errorMessage && <div className="error-state">{errorMessage}</div>}
            <div className="result-list">
              {!loading && !errorMessage && videos.map((item) => (
                <article className="video-card" key={item.video_id}>
                  <button className="thumbnail-button" onClick={() => openDetail(item.video_id)} type="button" aria-label={`${item.title}の詳細を開く`}>
                    <img src={item.thumbnail_url} alt="" />
                    <span className="thumbnail-play">▶</span>
                  </button>
                  <div className="video-card-info">
                    <button className="video-title" onClick={() => openDetail(item.video_id)} type="button">{item.title}</button>
                    <p className="video-channel">{item.channel}</p>
                    <p className="video-date">{item.date ?? '配信日不明'}</p>
                    <button className="matched-link" onClick={() => openDetail(item.video_id)} type="button">
                      <strong>{item.matched_count.toLocaleString()} コメント</strong><span>該当コメントを見る →</span>
                    </button>
                  </div>
                </article>
              ))}
              {!loading && !errorMessage && videos.length === 0 && (
                <div className="empty-state">
                  <span className="empty-icon">⌕</span>
                  <h3>条件に一致する配信がありません</h3>
                  <p>検索条件を変更するか、COMMENTS_DB_PATHの設定を確認してください。</p>
                </div>
              )}
            </div>
            <div className="pagination">
              <button type="button" disabled={!pagination || pagination.page <= 1 || loading} onClick={() => changePage((pagination?.page ?? 1) - 1)}>前へ</button>
              <span>{pagination?.page ?? 1} / {pagination?.total_pages ?? 1}</span>
              <button type="button" disabled={!pagination || pagination.page >= pagination.total_pages || loading} onClick={() => changePage((pagination?.page ?? 1) + 1)}>次へ</button>
            </div>
          </section>
        </main>
      )}
      <footer className="site-footer">ChatScope <span>·</span> PersonalHub</footer>
    </div>
  )
}

export default App
