export default function EditionTitle({ children, tools, heading = 'h1' }) {
  const Heading = heading
  return (
    <header className="edition-title">
      <Heading>{children}</Heading>
      {tools}
    </header>
  )
}
