import { useLayoutEffect, useRef } from 'react'
import Link from '../navigation/ClubLink.jsx'

export default function ClubSelectionBar({ club, onClear }) {
  const panel = useRef(null)
  const spacer = useRef(null)
  useLayoutEffect(() => {
    const root = document.documentElement
    const previousPadding = root.style.scrollPaddingBottom
    function measure() {
      const space = `${panel.current.getBoundingClientRect().height + 24}px`
      spacer.current.style.blockSize = space
      root.style.scrollPaddingBottom = space
    }
    measure()
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    observer?.observe(panel.current)
    window.addEventListener('resize', measure)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', measure)
      root.style.scrollPaddingBottom = previousPadding
    }
  }, [club.name])
  return <>
    <div ref={spacer} data-testid="club-selection-space" aria-hidden="true" />
    <aside ref={panel} className="selection-bar" aria-label="Заявка до вибраного клубу">
      <p className="selection-bar-name" role="status"><span>Обраний клуб</span><strong>{club.name}</strong></p>
      <Link to={`/requests/new?${new URLSearchParams({ clubId: club.id })}`} className="link-button">Оформити заявку</Link>
      <button type="button" className="text-button" onClick={onClear} aria-label="Скасувати вибір" title="Скасувати вибір"><span aria-hidden="true">×</span></button>
    </aside>
  </>
}
