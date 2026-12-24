import { useCallback, useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase } from '../lib/supabase.js'
import { Link } from '../lib/router.jsx'
import CommentModeration from '../components/CommentModeration.jsx'

const emptyForm = {
  part_number: '',
  title: '',
  preview_text: '',
  content: '',
  ig_url: '',
  cover_url: '',
  status: 'published',
}

const inputClass =
  'min-h-[48px] w-full border border-ink/50 bg-paper-cream px-3 py-3 text-base text-ink placeholder:text-ink-muted/60'
const labelClass = 'mb-1 block font-mono text-xs font-medium uppercase tracking-wide text-ink-muted'

export default function Admin() {
  const [session, setSession] = useState(undefined)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [episodes, setEpisodes] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadEpisodes = useCallback(async () => {
    const { data, error: err } = await supabase
      .from('episodes')
      .select('*')
      .order('part_number', { ascending: true })
    if (err) setError(err.message)
    else setEpisodes(data ?? [])
  }, [])

  useEffect(() => {
    document.title = 'Admin — @usumfs'
    if (!isSupabaseConfigured) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession))
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (session) loadEpisodes()
  }, [session, loadEpisodes])

  async function handleLogin(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const { error: err } = await supabase.auth.signInWithPassword({ email, password })
    if (err) setError(err.message)
    setBusy(false)
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    setEpisodes([])
    setForm(emptyForm)
    setEditingId(null)
  }

  function startEdit(episode) {
    setEditingId(episode.id)
    setForm({
      part_number: episode.part_number,
      title: episode.title ?? '',
      preview_text: episode.preview_text ?? '',
      content: episode.content ?? '',
      ig_url: episode.ig_url ?? '',
      cover_url: episode.cover_url ?? '',
      status: episode.status,
    })
    setError('')
    setNotice('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function cancelEdit() {
    setEditingId(null)
    setForm(emptyForm)
  }

  async function handleSave(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')

    const payload = {
      part_number: Number(form.part_number),
      title: form.title.trim(),
      preview_text: form.preview_text.trim(),
      content: form.content,
      ig_url: form.ig_url.trim() || null,
      cover_url: form.cover_url.trim() || null,
      status: form.status,
    }

    const { error: err } = editingId
      ? await supabase.from('episodes').update(payload).eq('id', editingId)
      : await supabase.from('episodes').insert(payload)

    if (err) {
      setError(
        err.code === '23505'
          ? `Part ${payload.part_number} sudah ada. Edit episode itu, atau pakai nomor lain.`
          : err.message,
      )
    } else {
      setNotice(editingId ? 'Episode diperbarui.' : 'Episode ditambahkan.')
      cancelEdit()
      await loadEpisodes()
    }
    setBusy(false)
  }

  async function handleDelete(episode) {
    if (!window.confirm(`Hapus Part ${episode.part_number} — ${episode.title}?`)) return
    setError('')
    setNotice('')
    const { error: err } = await supabase.from('episodes').delete().eq('id', episode.id)
    if (err) setError(err.message)
    else {
      if (editingId === episode.id) cancelEdit()
      setNotice('Episode dihapus.')
      await loadEpisodes()
    }
  }

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  return (
    <main className="mx-auto flex w-full max-w-[480px] flex-col gap-6 px-5 py-8">
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex min-h-[32px] items-center border border-ink bg-sage/35 px-2 py-1 font-mono text-xs font-medium">
          @usumfs • admin
        </span>
        <Link href="/" className="flex min-h-[48px] items-center px-2 font-mono text-xs font-medium underline decoration-sage decoration-2 underline-offset-4">
          Halaman publik ↗
        </Link>
      </div>

      <h1 className="font-serif text-[28px] font-semibold leading-[34px]">Kelola Episode</h1>

      {!isSupabaseConfigured ? (
        <p className="index-card-shadow border border-ink bg-paper-beige px-4 py-4 text-sm leading-relaxed">
          Supabase belum tersambung. Isi <code>VITE_SUPABASE_URL</code> dan{' '}
          <code>VITE_SUPABASE_ANON_KEY</code> di file <code>.env</code> (lokal) atau Environment
          Variables Vercel, lalu restart / redeploy.
        </p>
      ) : session === undefined ? (
        <p className="font-mono text-xs text-ink-muted">Memeriksa sesi…</p>
      ) : !session ? (
        <form onSubmit={handleLogin} className="index-card-shadow space-y-4 border border-ink bg-paper-beige px-4 py-5">
          <div>
            <label htmlFor="email" className={labelClass}>Email</label>
            <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} placeholder="admin@email.com" />
          </div>
          <div>
            <label htmlFor="password" className={labelClass}>Password</label>
            <input id="password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
          </div>
          {error && <p className="text-sm font-semibold text-[#8a3b2a]">{error}</p>}
          <button type="submit" disabled={busy} className="index-card-shadow flex min-h-[48px] w-full items-center justify-center border border-ink bg-sage px-4 py-3 font-mono text-sm font-medium disabled:opacity-60">
            {busy ? 'Masuk…' : 'Masuk'}
          </button>
        </form>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3">
            <p className="min-w-0 truncate font-mono text-xs text-ink-muted">{session.user.email}</p>
            <button type="button" onClick={handleLogout} className="index-card-shadow flex min-h-[48px] shrink-0 items-center border border-ink bg-paper-beige px-4 py-2 font-mono text-xs font-medium">
              Keluar
            </button>
          </div>

          <form onSubmit={handleSave} className="index-card-shadow space-y-4 border border-ink bg-paper-beige px-4 py-5">
            <h2 className="font-serif text-xl font-semibold">{editingId ? 'Edit Episode' : 'Tambah Episode'}</h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="part_number" className={labelClass}>Part</label>
                <input id="part_number" type="number" min="1" required inputMode="numeric" value={form.part_number} onChange={set('part_number')} className={inputClass} placeholder="8" />
              </div>
              <div>
                <label htmlFor="status" className={labelClass}>Status</label>
                <select id="status" value={form.status} onChange={set('status')} className={inputClass}>
                  <option value="published">published</option>
                  <option value="new">new</option>
                  <option value="coming_soon">coming_soon</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="title" className={labelClass}>Judul</label>
              <input id="title" required value={form.title} onChange={set('title')} className={inputClass} placeholder="Judul episode" />
            </div>

            <div>
              <label htmlFor="preview_text" className={labelClass}>Cuplikan (preview)</label>
              <textarea id="preview_text" rows="3" value={form.preview_text} onChange={set('preview_text')} className={`${inputClass} resize-y leading-relaxed`} placeholder="Cuplikan 2–3 baris untuk kartu di halaman depan…" />
            </div>

            <div>
              <label htmlFor="content" className={labelClass}>Isi Lengkap (content)</label>
              <textarea id="content" rows="14" value={form.content} onChange={set('content')} className={`${inputClass} resize-y font-mono text-sm leading-relaxed`} placeholder={'Paragraf pertama…\n\nParagraf berikutnya…\n\n[dm]\n@nama: pesan di kiri\n> @nama.lain: pesan di kanan\n[/dm]'} />
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                Paragraf dipisah baris kosong. Blok chat DM ditulis di antara [dm] dan [/dm],
                format <code>@nama: pesan</code> (kiri) atau <code>&gt; @nama: pesan</code> (kanan).
                Baris <code>---</code> jadi pemisah adegan.
              </p>
            </div>

            <div>
              <label htmlFor="ig_url" className={labelClass}>Link Menfess Instagram (opsional)</label>
              <input id="ig_url" type="url" value={form.ig_url} onChange={set('ig_url')} className={inputClass} placeholder="https://www.instagram.com/p/…" />
            </div>

            <div>
              <label htmlFor="cover_url" className={labelClass}>Cover URL (opsional)</label>
              <input id="cover_url" type="url" value={form.cover_url} onChange={set('cover_url')} className={inputClass} placeholder="https://…/cover.jpg" />
            </div>

            {error && <p className="text-sm font-semibold text-[#8a3b2a]">{error}</p>}
            {notice && <p className="text-sm font-semibold text-[#55663f]">{notice}</p>}

            <div className="flex gap-3">
              <button type="submit" disabled={busy} className="index-card-shadow flex min-h-[48px] flex-1 items-center justify-center border border-ink bg-sage px-4 py-3 font-mono text-sm font-medium disabled:opacity-60">
                {busy ? 'Menyimpan…' : editingId ? 'Simpan Perubahan' : 'Tambah Episode'}
              </button>
              {editingId && (
                <button type="button" onClick={cancelEdit} className="flex min-h-[48px] items-center border border-ink bg-paper-cream px-4 py-3 font-mono text-xs font-medium">
                  Batal
                </button>
              )}
            </div>
          </form>

          <section aria-labelledby="admin-list-heading">
            <h2 id="admin-list-heading" className="font-serif text-xl font-semibold">
              Episode Tersimpan ({episodes.length})
            </h2>
            <div className="mt-3 space-y-3">
              {episodes.map((episode) => (
                <div key={episode.id} className="border border-ink bg-paper-beige px-4 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-serif text-[15px] font-semibold">
                        Part {episode.part_number} — {episode.title}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] uppercase tracking-wide text-ink-muted">{episode.status}</p>
                    </div>
                    {episode.status === 'new' && (
                      <span className="shrink-0 border border-ink bg-sage/35 px-1.5 py-0.5 font-mono text-[11px] font-medium">NEW</span>
                    )}
                  </div>
                  <div className="mt-3 flex gap-3">
                    <button type="button" onClick={() => startEdit(episode)} className="flex min-h-[48px] flex-1 items-center justify-center border border-ink bg-paper-cream px-4 py-2 font-mono text-xs font-medium">
                      Edit
                    </button>
                    <button type="button" onClick={() => handleDelete(episode)} className="flex min-h-[48px] flex-1 items-center justify-center border border-dashed border-[#8a3b2a] px-4 py-2 font-mono text-xs font-medium text-[#8a3b2a]">
                      Hapus
                    </button>
                  </div>
                </div>
              ))}
              {episodes.length === 0 && (
                <p className="text-sm text-ink-muted">Belum ada episode. Tambah dari form di atas.</p>
              )}
            </div>
          </section>

          <CommentModeration />
        </>
      )}
    </main>
  )
}
