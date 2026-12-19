import { Card } from '../../components/ui/Card'
import { CORPORATE } from '../../config/corporate'

export default function AboutPage() {
  return (
    <>
      <h1>Acerca de</h1>
      <Card>
        <img className="about-logo" src="/brand/quetzdrak-q.png" alt="Logotipo de QUETZDRAK" />
        <h2>{CORPORATE.product}</h2>
        {CORPORATE.aboutLines.map((l) => <p key={l}>{l}</p>)}
        <p>Diseño y desarrollo de software por {CORPORATE.company}.</p>
        <p className="muted">{CORPORATE.slogan}</p>
        <p>Sitio oficial: <a href={CORPORATE.website} target="_blank" rel="noopener noreferrer">{CORPORATE.website}</a></p>
      </Card>
    </>
  )
}
