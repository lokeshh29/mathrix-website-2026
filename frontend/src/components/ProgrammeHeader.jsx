import { NavLink } from 'react-router-dom'
import { CalendarDays, LayoutGrid } from 'lucide-react'
import EditionTitle from './EditionTitle'

export default function ProgrammeHeader() {
  return (
    <EditionTitle tools={
      <div className="view-switch" role="group" aria-label="Programme views">
        <NavLink to="/events"><LayoutGrid />All events</NavLink>
        <NavLink to="/schedule"><CalendarDays />Schedule</NavLink>
      </div>
    }>
      Events <em>&amp; Schedule</em>
    </EditionTitle>
  )
}
