export function ConfigMissing() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-paper-dim px-5">
      <div className="max-w-md rounded-[20px] border border-amber-300 bg-amber-50 p-5 text-sm text-amber-900">
        <h1 className="text-base font-bold">Configuração da Neon ausente</h1>
        <p className="mt-2">
          Defina <code className="rounded bg-amber-100 px-1 py-0.5">VITE_NEON_AUTH_URL</code> e{' '}
          <code className="rounded bg-amber-100 px-1 py-0.5">VITE_NEON_DATA_API_URL</code> em um
          arquivo <code className="rounded bg-amber-100 px-1 py-0.5">.env.local</code> na pasta{' '}
          <code className="rounded bg-amber-100 px-1 py-0.5">app/</code> e reinicie o servidor de
          desenvolvimento.
        </p>
        <p className="mt-2">
          Veja <code className="rounded bg-amber-100 px-1 py-0.5">app/README.md</code> para o
          passo a passo.
        </p>
      </div>
    </div>
  )
}
