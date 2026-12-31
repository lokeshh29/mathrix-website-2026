import { NavLink } from 'react-router-dom'
import { CalendarDays, Download, LayoutGrid } from 'lucide-react'
import rulebook from "../assets/MATHRIXRulebook'27.pdf"
import EditionTitle from './EditionTitle'

export default function ProgrammeHeader() {
  return (
    <EditionTitle tools={
      <div className="flex flex-wrap items-center gap-3 max-[760px]:w-full">
        <div className="view-switch" role="group" aria-label="Programme views">
          <NavLink to="/events"><LayoutGrid />All events</NavLink>
          <NavLink to="/schedule"><CalendarDays />Schedule</NavLink>
        </div>
        <a href={rulebook} download="Mathrix-2027-Rulebook.pdf"
          className="inline-flex items-center justify-center gap-2 min-h-11 px-4 rounded-lg border border-[var(--line-strong)] text-[var(--mint)] text-sm font-semibold hover:bg-white/5 max-[760px]:w-full">
          <Download size={17} aria-hidden="true" /> Download 2027 rulebook (PDF)
        </a>
      </div>
    }>
      Events <em>&amp; Schedule</em>
    </EditionTitle>
  )
}
