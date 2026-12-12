import { useState } from 'react'
import { ArrowLeft, ArrowUpRight, Search } from 'lucide-react'
import { Badge, Empty, PageHeading } from '../components/ui'
import { articles } from '../knowledge'
import { categories } from '../model'
import { useI18n } from '../i18n'

const feedbackKey = 'pitlane.knowledge.feedback'
const href = (id: string) => `#knowledge-base/${id}`
const votes = ['Helpful', 'Not helpful'] as const

export function KnowledgeBase({ id }: { id?: string }) {
  const { t, locale } = useI18n()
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
    <a className="detail-back" href="#knowledge-base"><ArrowLeft size={16} /> {t.knowledge.back}</a>
    {article ? <>
      <PageHeading title={article.text[locale].title} description={t.knowledge.guidance(t.category[article.category])} />
      <div className="detail-grid">
        <section className="panel detail-section">
          <h2>{t.knowledge.steps}</h2>
          <ol className="kb-steps">{article.text[locale].steps.map(step => <li key={step}>{step}</li>)}</ol>
          <h2>{t.knowledge.helpfulQuestion}</h2>
          <div className="kb-votes">{votes.map(value => <button key={value} className="button secondary" aria-pressed={feedback[id] === value} onClick={() => vote(id, value)}>{t.knowledge[value]}</button>)}</div>
          {storageError && <p role="status">{t.knowledge.feedbackTabOnly}</p>}
        </section>
        <section className="panel detail-section"><h2>{t.knowledge.related}</h2><ul className="linked-tickets">
          {article.related.map(id => <li key={id}><a className="table-link" href={href(id)}>{articles.find(item => item.id === id)?.text[locale].title}<ArrowUpRight size={14} /></a></li>)}
        </ul></section>
      </div>
    </> : <div className="panel"><Empty title={t.knowledge.notFound}>{t.knowledge.notFoundDetail}</Empty></div>}
  </>

  const visible = articles.filter(item => (!category || item.category === category)
    && [item.text[locale].title, item.text[locale].keywords, ...item.text[locale].steps].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const used = categories.filter(item => articles.some(article => article.category === item))
  return <>
    <PageHeading title={t.knowledge.title} description={t.knowledge.description} />
    <section className="panel">
      <div className="toolbar">
        <label className="search"><Search size={17} /><input type="search" aria-label={t.knowledge.search} placeholder={t.knowledge.searchPlaceholder} value={query} onChange={event => setQuery(event.target.value)} /></label>
        <div className="filters"><select aria-label={t.knowledge.category} value={category} onChange={event => setCategory(event.target.value)}>
          <option value="">{t.knowledge.allCategories}</option>{used.map(item => <option key={item} value={item}>{t.category[item]}</option>)}
        </select></div>
      </div>
      {visible.length ? <ul className="kb-results">{visible.map(item => <li key={item.id}>
        <a className="table-link" href={href(item.id)}>{item.text[locale].title}<ArrowUpRight size={14} /></a><Badge value={item.category}>{t.category[item.category]}</Badge>
      </li>)}</ul> : <Empty title={t.knowledge.empty}>{t.knowledge.emptyDetail}</Empty>}
    </section>
  </>
}
