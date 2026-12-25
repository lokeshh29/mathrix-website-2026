import { useChangeMotion, useTabHighlight } from './useChangeMotion'
import { useState } from 'react'
import { ChevronLeft, ChevronRight, Grid3X3, LayoutDashboard, X } from 'lucide-react'
import images from '../generated-gallery'
import EditionTitle from './EditionTitle'
import Modal from './Modal'

export default function GallerySection({ preview = false }) {
  const [index, setIndex] = useState(null)
  const [grid, setGrid] = useState(false)
  const tabs = useTabHighlight(grid)
  const layout = useChangeMotion(grid, { distance: 0 })
  const photo = useChangeMotion(index, { distance: 0 })
  const move = delta => setIndex(i => (i + images.length + delta) % images.length)

  return (
    <section className="container photo-book">
      <EditionTitle heading={preview ? 'h2' : 'h1'}
        tools={<div ref={tabs} className="view-switch sliding-tabs" role="group" aria-label="Photo layout">
          <button aria-pressed={!grid} onClick={() => setGrid(false)}><LayoutDashboard />Mosaic</button>
          <button aria-pressed={grid} onClick={() => setGrid(true)}><Grid3X3 />Grid</button>
        </div>}>
        Mathrix <em>in pictures</em>
      </EditionTitle>
      <div ref={layout} className={'photo-grid' + (grid ? '' : ' mosaic')}>
        {images.map(([src, large], i) => (
          <button key={src} onClick={() => setIndex(i)} aria-label={'Open photo ' + (i + 1)}>
            <img src={src} srcSet={src + ' 360w, ' + large + ' 720w'}
              sizes="auto, (max-width: 640px) 50vw, 30vw" alt=""
              loading="lazy" decoding="async" />
            <span>{String(i + 1).padStart(2, '0')}</span>
          </button>
        ))}
      </div>
      {index !== null && (
        <Modal label="Photo viewer" className="photo-viewer" onClose={() => setIndex(null)}>
          <div onKeyDown={e => {
            if (e.key === 'ArrowRight') move(1)
            if (e.key === 'ArrowLeft') move(-1)
          }}>
            <button className="sheet-close" aria-label="Close gallery" onClick={() => setIndex(null)}><X /></button>
            <img ref={photo} src={images[index][2]} srcSet={images[index][1] + ' 720w, ' + images[index][2] + ' 1600w'}
              sizes="(max-width: 1200px) 94vw, 1150px" alt={'Mathrix highlight ' + (index + 1)} />
            <div>
              <button aria-label="Previous photo" onClick={() => move(-1)}><ChevronLeft /></button>
              <output>{index + 1} / {images.length}</output>
              <button aria-label="Next photo" onClick={() => move(1)}><ChevronRight /></button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  )
}
