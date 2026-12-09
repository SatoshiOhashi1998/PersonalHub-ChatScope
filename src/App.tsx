import { useEffect, useMemo, useState, type FormEvent } from 'react'
import './App.css'

type Video = {
  videoId: string
  title: string
  channel: string
  date: string
  thumbnail: string
  matchedCount: number
}

type Chat = {
  id: number
  time: string
  message: string
  author: string
}

const sampleVideos: Video[] = [
  {
    videoId: 'sample_live_001',
    title: '【雑談】最近の出来事を振り返る！',
    channel: 'サンプルチャンネル',
    date: '2026/12/08 21:03',
    thumbnail: 'https://i.ytimg.com/vi/ScMzIvxBSi4/hqdefault.jpg',
    matchedCount: 128,
  },
  {
    videoId: 'sample_live_002',
    title: '【ゲーム配信】初見でチャレンジ！',
    channel: 'テスト配信チャンネル',
    date: '2026/12/07 20:03',
    thumbnail: 'https://i.ytimg.com/vi/jfKfPfyJRdk/hqdefault.jpg',
    matchedCount: 42,
  },
  {
    videoId: 'sample_live_003',
    title: '【歌枠】リクエスト歓迎',
    channel: 'サンプルチャンネル',
    date: '2026/12/06 19:30',
    thumbnail: 'https://i.ytimg.com/vi/5qap5aO4i9A/hqdefault.jpg',
    matchedCount: 17,
  },
]

const sampleChats: Chat[] = [
  { id: 1, time: '00:01:23', message: 'これは面白い！', author: 'viewer_01' },
  { id: 2, time: '00:02:45', message: 'ここ好き', author: 'viewer_02' },
  { id: 3, time: '00:03:12', message: 'なるほど、そういうことか', author: 'viewer_03' },
  { id: 4, time: '00:05:08', message: 'ｗｗｗｗｗ', author: 'viewer_04' },
  { id: 5, time: '00:08:41', message: 'この展開は予想してなかった', author: 'viewer_05' },
  { id: 6, time: '00:12:06', message: 'ナイス！', author: 'viewer_06' },
  { id: 7, time: '00:15:32', message: 'たしかにその方法がよさそう', author: 'viewer_07' },
  { id: 8, time: '00:18:19', message: '続きが気になる', author: 'viewer_08' },
]

const mediaPlayerUrl = (videoId: string) =>
  `http://localhost:5000/react/MediaPlayer/watch?v=${encodeURIComponent(videoId)}&type=youtube`

function App() {
  const [locationKey, setLocationKey] = useState(0)
  const [keyword, setKeyword] = useState('')
  const [channel, setChannel] = useState('')
  const [excludedChannel, setExcludedChannel] = useState('')
  const [titleKeyword, setTitleKeyword] = useState('')
  const [searchMode, setSearchMode] = useState('直近三カ月')
  const [sortOrder, setSortOrder] = useState('配信日降順')
  const [minCount, setMinCount] = useState('1')
  const [page, setPage] = useState(1)
  const [searched, setSearched] = useState(false)

  useEffect(() => {
    const onPopState = () => setLocationKey((value) => value + 1)
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const params = new URLSearchParams(window.location.search)
  const detailVideoId = params.get('video_id')
  const isDetail = params.get('view') === 'detail' && Boolean(detailVideoId)
  const selectedVideo = sampleVideos.find((video) => video.videoId === detailVideoId) ?? sampleVideos[0]

  const visibleVideos = useMemo(() => {
    let videos = [...sampleVideos]
    const q = keyword.trim().toLocaleLowerCase()
    const title = titleKeyword.trim().toLocaleLowerCase()
    if (q) videos = videos.filter((video) => video.title.toLocaleLowerCase().includes(q) || video.channel.toLocaleLowerCase().includes(q))
    if (title) videos = videos.filter((video) => video.title.toLocaleLowerCase().includes(title))
    if (channel.trim()) videos = videos.filter((video) => video.channel.includes(channel.trim()))
    if (excludedChannel.trim()) videos = videos.filter((video) => !video.channel.includes(excludedChannel.trim()))
    const minimum = Number(minCount)
    if (Number.isFinite(minimum)) videos = videos.filter((video) => video.matchedCount >= minimum)
    if (sortOrder === '配信日昇順') videos.reverse()
    if (sortOrder === 'コメント数降順') videos.sort((a, b) => b.matchedCount - a.matchedCount)
    return videos
  }, [keyword, titleKeyword, channel, excludedChannel, minCount, sortOrder])

  const openDetail = (videoId: string) => {
    const next = new URL(window.location.href)
    next.searchParams.set('view', 'detail')
    next.searchParams.set('video_id', videoId)
    window.history.pushState({}, '', next)
    setLocationKey((value) => value + 1)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  const backToSearch = () => {
    const next = new URL(window.location.href)
    next.searchParams.delete('view')
    next.searchParams.delete('video_id')
    window.history.pushState({}, '', next)
    setLocationKey((value) => value + 1)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setPage(1)
    setSearched(true)
  }

  // locationKey intentionally triggers a render after browser history navigation.
  void locationKey

  return (
    <div className="app-shell">
      <header className="site-header">
        <button className="brand" onClick={backToSearch} type="button">ChatScope</button>
        <span className="header-caption">YouTube Live Chat Search</span>
      </header>

      {isDetail ? (
        <main className="page-content detail-page">
          <button className="back-link" onClick={backToSearch} type="button">← 検索結果に戻る</button>
          <section className="video-heading">
            <img className="detail-thumbnail" src={selectedVideo.thumbnail} alt="" />
            <div className="video-heading-info">
              <p className="eyebrow">配信詳細</p>
              <h1>{selectedVideo.title}</h1>
              <p className="muted">{selectedVideo.channel} <span className="dot">·</span> {selectedVideo.date}</p>
              <p className="match-total">検索ヒット <strong>{selectedVideo.matchedCount.toLocaleString()}</strong> 件</p>
              <div className="video-actions">
                <a className="action-button youtube-button" href={`https://www.youtube.com/watch?v=${encodeURIComponent(selectedVideo.videoId)}`} target="_blank" rel="noreferrer">
                  <span className="youtube-mark">▶</span> YouTubeで開く <span aria-hidden="true">↗</span>
                </a>
                <a className="action-button player-button" href={mediaPlayerUrl(selectedVideo.videoId)} target="_blank" rel="noreferrer">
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
              <span className="result-count">{sampleChats.length} 件を表示（サンプル）</span>
            </div>
            <div className="chat-list">
              {sampleChats.map((chat) => (
                <article className="chat-row" key={chat.id}>
                  <time className="chat-time">{chat.time}</time>
                  <p className="chat-message">{chat.message}</p>
                  <span className="chat-author">{chat.author}</span>
                </article>
              ))}
            </div>
            <p className="data-notice">現在は画面確認用のサンプルデータを表示しています。実際のチャットデータはAPI連携後に表示します。</p>
          </section>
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
                <input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="コメント本文・チャンネル名を検索" />
              </label>
              <label className="field">
                <span>チャンネル名</span>
                <input value={channel} onChange={(event) => setChannel(event.target.value)} placeholder="チャンネル名" />
              </label>
              <label className="field">
                <span>対象外チャンネル名</span>
                <input value={excludedChannel} onChange={(event) => setExcludedChannel(event.target.value)} placeholder="除外するチャンネル名" />
              </label>
              <label className="field">
                <span>検索期間</span>
                <select value={searchMode} onChange={(event) => setSearchMode(event.target.value)}>
                  <option>直近三カ月</option>
                  <option>直近一カ月</option>
                  <option>直近一年</option>
                  <option>全期間</option>
                </select>
              </label>
              <label className="field">
                <span>並び順</span>
                <select value={sortOrder} onChange={(event) => setSortOrder(event.target.value)}>
                  <option>配信日降順</option>
                  <option>配信日昇順</option>
                  <option>コメント数降順</option>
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
              <span className="result-count">{visibleVideos.length} 件</span>
            </div>
            <div className="result-list">
              {visibleVideos.length ? visibleVideos.map((video) => (
                <article className="video-card" key={video.videoId}>
                  <button className="thumbnail-button" onClick={() => openDetail(video.videoId)} type="button" aria-label={`${video.title}の詳細を開く`}>
                    <img src={video.thumbnail} alt="" />
                    <span className="thumbnail-play">▶</span>
                  </button>
                  <div className="video-card-info">
                    <button className="video-title" onClick={() => openDetail(video.videoId)} type="button">{video.title}</button>
                    <p className="video-channel">{video.channel}</p>
                    <p className="video-date">{video.date}</p>
                    <button className="matched-link" onClick={() => openDetail(video.videoId)} type="button">
                      <strong>{video.matchedCount.toLocaleString()} コメント</strong><span>該当コメントを見る →</span>
                    </button>
                  </div>
                </article>
              )) : (
                <div className="empty-state">
                  <span className="empty-icon">⌕</span>
                  <h3>条件に一致する配信がありません</h3>
                  <p>検索キーワードや最低コメント数を変更して、もう一度検索してください。</p>
                </div>
              )}
            </div>
            <div className="pagination">
              <button type="button" disabled={page === 1} onClick={() => setPage(1)}>前へ</button>
              <span>{page} / 1</span>
              <button type="button" disabled>次へ</button>
            </div>
            {searched && <p className="data-notice">現在は画面確認用のサンプルデータを検索しています。実際の検索処理はAPI連携時に実装します。</p>}
          </section>
        </main>
      )}
      <footer className="site-footer">ChatScope <span>·</span> PersonalHub</footer>
    </div>
  )
}

export default App
