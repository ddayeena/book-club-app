import { Link } from 'react-router'
import PageHeading from '../components/ui/PageHeading.jsx'

export default function AboutPage() {
  return <article className="about-page">
    <header className="about-intro">
      <p className="eyebrow">Історія між сторінками</p>
      <PageHeading title="Про ReadHub" />
      <p className="page-lead">Книга стає початком розмови.</p>
      <p>ReadHub створено як навчальний проєкт про книжкові клуби. Його ідея проста: зібрати в одному місці вибір спільноти, плани читання та розмови про прочитане.</p>
    </header>
    <div className="about-chapters">
      <section><p className="eyebrow">Розділ 01</p><h2>Знайти своїх читачів</h2><p>Переглядайте клуби за жанром, мовою та форматом зустрічей. Оберіть спільноту й подайте заявку або створіть власний клуб.</p></section>
      <section><p className="eyebrow">Розділ 02</p><h2>Читати й планувати разом</h2><p>Зберігайте книги на клубній полиці, голосуйте за наступне читання та плануйте зустрічі.</p></section>
      <section><p className="eyebrow">Розділ 03</p><h2>Продовжити розмову</h2><p>Створюйте теми обговорень, діліться думками в коментарях і стежте за внутрішніми сповіщеннями про події клубу.</p></section>
    </div>
    <p><Link to="/clubs" className="link-button">Знайти книжковий клуб</Link></p>
  </article>
}
