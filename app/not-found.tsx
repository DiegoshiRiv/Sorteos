import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-4 text-center">
      <h1 className="text-3xl font-bold text-slate-900">No encontrado</h1>
      <p className="mt-2 text-slate-600">La comunidad o evento no existe.</p>
      <Link href="/" className="btn-primary mt-6">
        Volver al inicio
      </Link>
    </main>
  )
}
