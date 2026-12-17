/*
  NotFoundPage.tsx — shown for an address the site doesn't have (a typo, or an old link).
  Points students to every topic instead of a dead end.
*/
import { Link, useLocation } from 'react-router-dom'
import SiteFooter from '../components/SiteFooter'
import { COURSES } from '../nav/courses'
import './HomePage.css'
import './AboutPage.css'

export default function NotFoundPage() {
  const { pathname } = useLocation()
  return (
    <div className="about">
      <article className="container about-body">
        <header className="about-head">
          <p className="eyebrow">Page not found</p>
          <h1>There’s no page at this address.</h1>
          <p className="about-lead">
            Nothing lives at <span className="mono">{pathname}</span>. It may be a typo, or an old link. Here is everything on the site:
          </p>
        </header>
        {COURSES.map((c) => (
          <section key={c.id} aria-labelledby={`nf-${c.id}`}>
            <h2 id={`nf-${c.id}`}>{c.name}</h2>
            <ul className="about-list">
              {c.topics.map((t) => (
                <li key={t.to}>
                  <Link to={t.to}>{t.title}</Link>: {t.desc}
                </li>
              ))}
            </ul>
          </section>
        ))}
        <p>
          <Link className="btn btn-primary" to="/">
            Go to the home page
          </Link>{' '}
          <Link className="btn" to="/practice">
            Practice
          </Link>
        </p>
      </article>
      <SiteFooter />
    </div>
  )
}
