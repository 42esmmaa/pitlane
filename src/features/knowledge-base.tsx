import { useState } from 'react'
import { ArrowLeft, ArrowUpRight, Search } from 'lucide-react'
import { Badge, Empty, PageHeading } from '../components/ui'
import { articles } from '../knowledge'

const feedbackKey = 'pitlane.knowledge.feedback'
const href = (id: string) => `#knowledge-base/${id}`

export function KnowledgeBase({ id }: { id?: string }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [feedback, setFeedback] = useState<Record<string, string>>(() => {
    try { return JSON.parse(localStorage.getItem(feedbackKey) ?? '{}') || {} } catch { return {} }
  })
  const [storageError, setStorageError] = useState(false)
  const article = articles.find(item => item.id === id)

  function vote(id: string, value: string) {
    const next = { ...feedback, [id]: value }
    setFeedback(next)
    try { localStorage.setItem(feedbackKey, JSON.stringify(next)); setStorageError(false) }
    catch { setStorageError(true) }
  }

  if (id) return <>
    <a className="detail-back" href="#knowledge-base"><ArrowLeft size={16} /> Back to Knowledge Base</a>
    {article ? <>
      <PageHeading title={article.title} description={article.category + ' · Fictional workspace guidance'} />
      <div className="detail-grid">
        <section className="panel detail-section">
          <h2>Steps</h2>
          <ol className="kb-steps">{article.steps.map(step => <li key={step}>{step}</li>)}</ol>
          <h2>Was this article helpful?</h2>
          <div className="kb-votes">{['Helpful', 'Not helpful'].map(value => <button key={value} className="button secondary" aria-pressed={feedback[id] === value} onClick={() => vote(id, value)}>{value}</button>)}</div>
          {storageError && <p role="status">Feedback is available in this tab only.</p>}
        </section>
        <section className="panel detail-section"><h2>Related articles</h2><ul className="linked-tickets">
          {article.related.map(id => <li key={id}><a className="table-link" href={href(id)}>{articles.find(item => item.id === id)?.title}<ArrowUpRight size={14} /></a></li>)}
        </ul></section>
      </div>
    </> : <div className="panel"><Empty title="Article not found">Return to the Knowledge Base to browse available guides.</Empty></div>}
  </>

  const visible = articles.filter(item => (!category || item.category === category)
    && [item.title, item.keywords, ...item.steps].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  return <>
    <PageHeading title="Knowledge Base" description="Find answers to common workplace IT questions." />
    <section className="panel">
      <div className="toolbar">
        <label className="search"><Search size={17} /><input type="search" aria-label="Search articles" placeholder="Search articles…" value={query} onChange={event => setQuery(event.target.value)} /></label>
        <div className="filters"><select aria-label="Article category" value={category} onChange={event => setCategory(event.target.value)}>
          <option value="">All categories</option>{[...new Set(articles.map(item => item.category))].map(item => <option key={item}>{item}</option>)}
        </select></div>
      </div>
      {visible.length ? <ul className="kb-results">{visible.map(item => <li key={item.id}>
        <a className="table-link" href={href(item.id)}>{item.title}<ArrowUpRight size={14} /></a><Badge>{item.category}</Badge>
      </li>)}</ul> : <Empty title="No articles found">Try a different search or category.</Empty>}
    </section>
  </>
}
